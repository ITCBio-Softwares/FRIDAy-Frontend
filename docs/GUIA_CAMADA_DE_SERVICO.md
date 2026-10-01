# Guia: como construir a camada de serviço do SIGPRO (backend)

Para quem vai implementar `repositories/`, `services/` e `routers/` no `SIGPRO---Backend`. Escrito pelo lado do front, com base no que o backend tem hoje (commit `a02068e`) e no que o front já chama.

**Prazo combinado:** quinta, 12h, com financiadores e projetos primeiro. Plano completo em [`CRONOGRAMA_MVP.md`](./CRONOGRAMA_MVP.md); o que o front exige, em [`VALIDACAO_BACKEND_MVP.md`](./VALIDACAO_BACKEND_MVP.md); campos de cada recurso, em [`CONTRATO_API.md`](./CONTRATO_API.md).

## 1. Onde estamos

Existe: `models/` (10 tabelas), `schemas/` (DTOs Pydantic v2), `core/` (config, `get_db`, JWT e bcrypt) e as migrações. **Não existe:** `repositories/`, `services/`, `routers/`, `tests/`. `main.py` só tem `/` e `/health`.

Arquitetura já decidida em `docs/files/ARQUITETURA_E_TECNOLOGIAS.md`: **Router → Service → Repository → Model**.

| Camada | Faz | Não faz |
|---|---|---|
| `routers/` | URLs, parâmetros, `Depends`, códigos HTTP | regra de negócio, SQL |
| `services/` | regras (unicidade, bloqueios, cálculos, numeração), levanta erros de negócio | HTTP, SQL longo |
| `repositories/` | consultas e gravação SQLAlchemy | decidir regra |
| `schemas/` | validação e formato (JSON ⇄ Python) | acessar banco |

## 2. Atalho para cumprir o prazo: base genérica + ganchos

São 9 recursos com CRUD quase igual. Escreva a base **uma vez** e faça cada recurso só sobrescrever o que é diferente. Os trechos abaixo são um ponto de partida (ajuste nomes se preferir).

### 2.1 Erros de negócio (`src/core/erros.py`)

```python
class ErroDeNegocio(Exception):
    status_code = 422

    def __init__(self, mensagem: str):
        super().__init__(mensagem)
        self.mensagem = mensagem


class NaoEncontrado(ErroDeNegocio):
    status_code = 404


class Conflito(ErroDeNegocio):
    status_code = 409
```

Registre no `main.py` (a mensagem vai em `detail`, que é o que o front mostra na tela):

```python
from fastapi import Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError
from src.core.erros import ErroDeNegocio


@app.exception_handler(ErroDeNegocio)
async def tratar_erro_de_negocio(_: Request, erro: ErroDeNegocio):
    return JSONResponse(status_code=erro.status_code, content={"detail": erro.mensagem})


@app.exception_handler(IntegrityError)
async def tratar_integridade(_: Request, erro: IntegrityError):
    # Rede de segurança: unicidade ou chave estrangeira que o service não previu.
    return JSONResponse(
        status_code=409,
        content={"detail": "Operação recusada: o registro conflita com outro já existente ou está em uso."},
    )
```

### 2.2 Repositório genérico (`src/repositories/base_repository.py`)

```python
from typing import Generic, Optional, Type, TypeVar
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from src.core.database import Base

M = TypeVar("M", bound=Base)


class BaseRepository(Generic[M]):
    """CRUD genérico. Repositórios específicos só acrescentam as consultas próprias."""

    def __init__(self, model: Type[M], db: Session):
        self.model = model
        self.db = db

    def obter(self, id: UUID) -> Optional[M]:
        return self.db.get(self.model, id)

    def consulta(self, *filtros):
        """Devolve um `select` (o router pagina com fastapi-pagination)."""
        return select(self.model).where(*filtros)

    def adicionar(self, obj: M) -> M:
        self.db.add(obj)
        self.db.commit()
        self.db.refresh(obj)
        return obj

    def salvar(self, obj: M) -> M:
        self.db.commit()
        self.db.refresh(obj)
        return obj

    def remover(self, obj: M) -> None:
        self.db.delete(obj)
        self.db.commit()
```

Se um `commit` falhar, faça `self.db.rollback()` antes de deixar o erro subir (senão a sessão fica inutilizável): envolva em `try/except IntegrityError: self.db.rollback(); raise`.

### 2.3 Serviço CRUD genérico (`src/services/crud_service.py`)

```python
from typing import Generic, Type, TypeVar
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy.orm import Session

from src.core.database import Base
from src.core.erros import NaoEncontrado
from src.repositories.base_repository import BaseRepository

M = TypeVar("M", bound=Base)


class CrudService(Generic[M]):
    model: Type[M]
    nome: str = "Registro"          # usado nas mensagens ("Projeto não encontrado.")
    ordenar_por = None               # coluna para a ordem estável da paginação (ex.: Projeto.nome)

    def __init__(self, db: Session):
        self.db = db
        self.repo = BaseRepository(self.model, db)

    # --- leitura ---
    def consulta(self):
        stmt = self.repo.consulta()
        return stmt.order_by(self.ordenar_por) if self.ordenar_por is not None else stmt

    def obter(self, id: UUID) -> M:
        obj = self.repo.obter(id)
        if obj is None:
            raise NaoEncontrado(f"{self.nome} não encontrado(a).")
        return obj

    # --- escrita ---
    def criar(self, dados: BaseModel) -> M:
        valores = dados.model_dump()
        self.antes_de_criar(valores)
        return self.repo.adicionar(self.model(**valores))

    def atualizar(self, id: UUID, dados: BaseModel) -> M:
        obj = self.obter(id)
        valores = dados.model_dump(exclude_unset=True)   # PATCH: só o que veio
        self.antes_de_atualizar(obj, valores)
        for campo, valor in valores.items():
            setattr(obj, campo, valor)
        return self.repo.salvar(obj)

    def excluir(self, id: UUID) -> None:
        obj = self.obter(id)
        self.antes_de_excluir(obj)
        self.repo.remover(obj)

    # --- ganchos: cada recurso sobrescreve só o que precisa ---
    def antes_de_criar(self, valores: dict) -> None: ...
    def antes_de_atualizar(self, obj: M, valores: dict) -> None: ...
    def antes_de_excluir(self, obj: M) -> None: ...
```

Observações importantes sobre o `PATCH`:
- Use sempre `model_dump(exclude_unset=True)`: o front manda só o que mudou, e **campos apagados chegam como `null`** (e devem virar `NULL` no banco).
- `Projeto.status` é uma **lista** (tabela `projetos_status`). `setattr(projeto, "status", [...])` usa o setter do modelo e **substitui a lista inteira**; é o comportamento esperado.

### 2.4 Fábrica de routers (`src/routers/crud_router.py`)

```python
from typing import Optional, Type
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from fastapi_pagination import Page
from fastapi_pagination.ext.sqlalchemy import paginate
from pydantic import BaseModel
from sqlalchemy.orm import Session

from src.core.database import get_db
from src.services.crud_service import CrudService


def criar_router_crud(
    *,
    prefixo: str,
    tag: str,
    service: Type[CrudService],
    criar: Type[BaseModel],
    atualizar: Type[BaseModel],
    resposta: Type[BaseModel],
    detalhe: Optional[Type[BaseModel]] = None,
    permitir_excluir: bool = True,
) -> APIRouter:
    router = APIRouter(prefix=prefixo, tags=[tag])

    def get_service(db: Session = Depends(get_db)) -> CrudService:
        return service(db)

    @router.get("", response_model=Page[resposta])
    def listar(svc: CrudService = Depends(get_service), db: Session = Depends(get_db)):
        return paginate(db, svc.consulta())

    @router.get("/{id}", response_model=detalhe or resposta)
    def obter(id: UUID, svc: CrudService = Depends(get_service)):
        return svc.obter(id)

    @router.post("", response_model=resposta, status_code=status.HTTP_201_CREATED)
    def criar_registro(dados: criar, svc: CrudService = Depends(get_service)):
        return svc.criar(dados)

    @router.patch("/{id}", response_model=resposta)
    def atualizar_registro(id: UUID, dados: atualizar, svc: CrudService = Depends(get_service)):
        return svc.atualizar(id, dados)

    if permitir_excluir:
        @router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
        def excluir_registro(id: UUID, svc: CrudService = Depends(get_service)):
            svc.excluir(id)
            return Response(status_code=status.HTTP_204_NO_CONTENT)

    return router
```

E a ligação no `main.py`:

```python
from fastapi_pagination import add_pagination
from src.routers.registro import todos_os_routers   # lista dos routers acima, um por recurso

for r in todos_os_routers:
    app.include_router(r)
add_pagination(app)
```

Pontos de atenção da paginação: o front pede `?page=N&size=100` e **junta todas as páginas** (`pages` na resposta). Se preferir devolver array simples, também funciona, mas então não limite a 50 itens por padrão. **Defina sempre `ORDER BY`** nas listas, senão a paginação repete ou perde itens.

Rotas fixas (ex.: `/usuarios/exportar`) devem ser declaradas **antes** das de `/{id}`.

## 3. Os caminhos que o front chama

| Recurso | Prefixo | Métodos | Schemas (já existem) | Prioridade |
|---|---|---|---|---|
| Financiadores | `/financiadores` | GET, POST, GET/PATCH/DELETE `/{id}` | `financiador_schema` | **P0 (1º)** |
| Projetos | `/projetos` | idem; `GET /{id}` devolve `ProjetoDetalhadoResponse` (com `financiador` e `limiares`) | `projeto_schema` | **P0 (1º)** |
| Rubricas | `/rubricas` | idem | `rubrica_schema` | P0 |
| Deduções | `/deducoes` | idem | `deducao_schema` | P0 |
| Limiares | `/limiares` | idem | `limiar_projeto_schema` | P0 |
| Metas | `/metas` | idem | `meta_schema` | P1 |
| Etapas | `/etapas` | idem | `etapa_schema` | P1 |
| Produtos | `/produtos` | idem | `produto_schema` (ver seção 6) | P1 |
| Usuários | `/usuarios` | GET, POST, GET/PATCH `/{id}` (**sem DELETE**) | `usuario_schema` | P1 |
| Alertas | `/alertas` | GET | `alerta_schema` | P1 |
| Dashboard | `/dashboard` | GET | a criar | P1 |

Respostas que o front espera:

| Situação | Resposta |
|---|---|
| Criar | `201` com o registro completo |
| Editar (`PATCH`) | `200` com o registro completo |
| Excluir | `204` sem corpo |
| Não existe | `404` + `{"detail": "texto"}` |
| Regra recusa (duplicado, em uso) | `409` + `{"detail": "texto legível"}` (aparece no diálogo de exclusão e no formulário) |
| Validação | `422` no formato padrão do FastAPI (`detail: [{loc, msg}]`); a mensagem aparece sob o campo |

Se preferir **outros caminhos ou `PUT`**, avise a Gabriela hoje: o front muda em `src/api/servicos.js`, um único arquivo.

## 4. Regras por recurso (o que cada serviço faz além do CRUD)

Sobrescreva os ganchos. Exemplos prontos:

```python
# src/services/financiador_service.py
from sqlalchemy import func, select
from src.core.erros import Conflito
from src.models.financiador import Financiador
from src.models.projeto import Projeto
from src.services.crud_service import CrudService


class FinanciadorService(CrudService[Financiador]):
    model = Financiador
    nome = "Financiador"
    ordenar_por = Financiador.nome

    def antes_de_criar(self, valores):
        self._garantir_nome_livre(valores["nome"])

    def antes_de_atualizar(self, obj, valores):
        if "nome" in valores and valores["nome"] != obj.nome:
            self._garantir_nome_livre(valores["nome"])

    def antes_de_excluir(self, obj):
        total = self.db.scalar(select(func.count()).select_from(Projeto).where(Projeto.financiador_id == obj.id))
        if total:
            raise Conflito(f"Não é possível excluir: há {total} projeto(s) vinculado(s) a este financiador.")

    def _garantir_nome_livre(self, nome):
        if self.db.scalar(select(Financiador.id).where(func.lower(Financiador.nome) == nome.lower())):
            raise Conflito("Já existe um financiador com este nome.")
```

| Recurso | Regra |
|---|---|
| **Financiador** | `nome` único → `409`. Excluir com projetos → `409` (o FK é `RESTRICT`). |
| **Projeto** | `nome` e `apelido` únicos → `409`. `financiador_id`, se vier, tem de existir (`404`/`422`). `status` é lista, sem duplicatas (o schema já remove). Excluir com deduções → `409` ("altere o status para CANCELADO", como no `PADROES_DE_PROJETO.md`); sem deduções, apaga em cascata rubricas, metas, etapas, produtos, limiares e alertas. `GET /{id}` carrega `financiador` e `limiares` (os `limiares` já são `lazy="selectin"`). |
| **Rubrica** | `projeto_id` tem de existir. Excluir com deduções → `409`. |
| **Dedução** | `rubrica_id` tem de existir. Existe a restrição `uq_rubrica_competencia` (`rubrica_id` + `competencia`) **só na migração** `a21c266825cf`; o modelo `Deducao` não a declara. Decidam com a Gabriela se pode haver mais de um lançamento por rubrica no mesmo mês; se sim, remova a restrição (migração nova). Se não, traduza o erro para `409` com "já existe lançamento desta rubrica nesta competência". |
| **Limiar** | `projeto_id` tem de existir. `porcentagem` 0 a 100 para `ORCAMENTO`; `dias_antecedencia` ≥ 1 para `CRONOGRAMA` (o front já exige). |
| **Meta / Etapa** | `numero` **vazio → serviço numera sozinho**: `max(numero)+1` por `projeto_id` (meta) ou por `meta_id` (etapa), conforme a especificação. Para isso o schema `numero` precisa ser opcional na criação (seção 6). Excluir meta apaga as etapas e os produtos dela; excluir etapa deixa os produtos sem etapa (`SET NULL`). |
| **Produto** | `meta_id` obrigatório e existente; `etapa_id` opcional e da mesma meta. |
| **Usuário** | Na criação, `senha_hash = get_password_hash(senha)` (`core/security.py`); nunca devolver o hash. `email` único → `409`. **Sem DELETE:** inativar por `PATCH {"status": "INATIVO"}`. Se vier `senha` no `PATCH`, refaça o hash. |

Numeração automática (`cronograma_service.py`):

```python
from sqlalchemy import func, select

def proximo_numero_meta(db, projeto_id) -> int:
    atual = db.scalar(select(func.coalesce(func.max(Meta.numero), 0)).where(Meta.projeto_id == projeto_id))
    return atual + 1
```

## 5. Números calculados (sem colunas novas)

A arquitetura manda **calcular saldos e semáforos na hora**, não guardar. O front hoje mostra "—" porque o `ProjetoResponse` não traz isso. Adicione campos **opcionais** aos schemas de resposta (não quebra nada) e preencha no service:

```
executado(rubrica) = gasto_anterior + soma(valor das deduções ativas da rubrica)
saldo(rubrica)     = valor_previsto - executado
consumo(rubrica)   = executado / valor_previsto * 100          (0 se valor_previsto = 0)
```

| Onde | Campos | Observação |
|---|---|---|
| `RubricaResponse` | `executado`, `saldo`, `consumo`, `status` | `status` do semáforo: `"OK"`, `"ATENÇÃO"` ou `"CRÍTICO"`, comparando `consumo` com os limiares `ORCAMENTO` ativos do projeto: `consumo >= limiar CRITICO` → `CRÍTICO`; `>= AVISO/ATENCAO` → `ATENÇÃO`; senão `OK` |
| `ProjetoResponse` | `executado`, `saldo`, `consumo` | somando as rubricas do projeto |
| `GET /dashboard` | ver abaixo | cálculo por projeto ou global |

Forma que o front lê em `GET /dashboard` (`adaptarDashboard` em `src/api/servicos.js`; aceita estes nomes em snake_case):

```json
{
  "kpis": { "total_orcado": "0.00", "total_executado": "0.00", "saldo_global": "0.00", "taxa_execucao": "0.0" },
  "distribuicao_financiadores": [{ "financiador": "BNB", "valor": "1000000.00" }],
  "execucao_trimestral": [{ "trimestre": "2026-T1", "orcado": "0.00", "executado": "0.00" }],
  "curva_s": [{ "competencia": "2026-06", "previsto_acum": "0.00", "real_acum": "0.00" }]
}
```

Quando o `Dashboard` do front estiver sem dados, ele mostra "Sem dados suficientes"; nada quebra se faltar um bloco.

`GET /alertas` devolve a lista de `AlertaResponse` (`id`, `projeto_id`, `tipo`, `nivel`, `titulo`, `mensagem`, `criado_em`). O motor de alertas (Strategy, no `PADROES_DE_PROJETO.md`) pode vir depois; para o MVP basta listar o que existir na tabela.

## 6. Correções nos schemas (o front já assume)

1. **`ProdutoCreate`:** o schema exige `projeto_id`, mas o modelo `Produto` **não tem essa coluna** (liga à `meta`). Criar produto falharia ao gravar. Tire `projeto_id` de `ProdutoBase` e torne `meta_id` obrigatório. O front não envia `projeto_id`.
2. **`MetaCreate` e `EtapaCreate`:** `numero` deve ser **opcional** (hoje é obrigatório) para a numeração automática da seção 4.
3. **CORS:** adicionar `expose_headers=["Content-Disposition"]` no `CORSMiddleware` (nome do arquivo da exportação). Origens: o `.env.example` do backend já libera `localhost:3000`, `5173` e `8080`.
4. **Padrão de dedução:** o schema usa `PAGO`, o DBML diz `A_PAGAR`. O front não assume padrão (campo obrigatório), mas combinem um.

## 7. Armadilhas do código atual

- **SQLite sem chaves estrangeiras:** `core/database.py` não liga `PRAGMA foreign_keys=ON`. Sem isso, `ON DELETE CASCADE`/`RESTRICT` **não funcionam em desenvolvimento** (funcionam no PostgreSQL). Adicione:

  ```python
  from sqlalchemy import event

  if is_sqlite:
      @event.listens_for(engine, "connect")
      def _ligar_chaves_estrangeiras(conexao, _):
          cursor = conexao.cursor()
          cursor.execute("PRAGMA foreign_keys=ON")
          cursor.close()
  ```

  Mesmo com isso, **cheque as regras no service** (mensagem clara em vez de erro de banco).
- `get_db` não faz `commit`: quem grava é o repositório (como acima). `expire_on_commit=False` já está configurado, então os objetos continuam utilizáveis depois do `commit`.
- Respostas já saem no formato certo: `Decimal` como texto e datas `DD/MM/AAAA` (os `field_serializer` dos schemas). O front converte; **não mude isso**.
- IDs são UUID na URL: use `id: UUID` nos parâmetros para devolver `422` em vez de `500` com id inválido.
- Evite `SELECT` por item em lista (N+1): para a listagem de projetos com `financiador`, use `selectinload`/`joinedload` na consulta.

## 8. Autenticação (fora do MVP; deixe o gancho pronto)

O front **não tem login** por enquanto. Sem token, a API fica aberta: só mostrar em rede local ou restrita. Quando entrar:

- `POST /auth/login` (`UsuarioLogin` → `TokenResponse`) e `GET /auth/me`, usando `verify_password` e `create_access_token` de `core/security.py`; usuário `INATIVO` → `403`; limite de tentativas com `slowapi` (`429`).
- Uma dependência `get_usuario_atual` aplicada nos routers com `dependencies=[Depends(...)]`; por isso, **crie os routers sempre dentro de funções/fábricas** (como acima), para trocar tudo num ponto só.
- Deixe os services preparados para receber `usuario_atual` opcional (a auditoria em `logs_auditoria` virá depois, com o decorator do `PADROES_DE_PROJETO.md`).

## 9. Testes (`tests/`)

`tests/conftest.py` com SQLite em memória e `TestClient` (já há `pytest` e `httpx` nas dependências de dev):

```python
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from src.core.database import Base, get_db
from src.main import app

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
Sessao = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture()
def client():
    Base.metadata.create_all(engine)

    def _db():
        db = Sessao()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _db
    yield TestClient(app)
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
```

Um teste por regra, pelo menos:

```python
def test_financiador_duplicado_da_409(client):
    assert client.post("/financiadores", json={"nome": "BNB"}).status_code == 201
    r = client.post("/financiadores", json={"nome": "BNB"})
    assert r.status_code == 409 and "nome" in r.json()["detail"].lower()

def test_excluir_financiador_com_projeto_da_409(client):
    f = client.post("/financiadores", json={"nome": "BNB"}).json()
    client.post("/projetos", json={"nome": "Projeto de teste", "financiador_id": f["id"]})
    assert client.delete(f"/financiadores/{f['id']}").status_code == 409

def test_numeracao_automatica_de_meta(client): ...
def test_patch_envia_null_e_limpa_o_campo(client): ...
def test_id_inexistente_da_404(client): ...
```

## 10. Ordem de entrega e como conferir com o front

1. **Financiadores e projetos** (marco 1): rodar o `main`, abrir `/docs` e testar à mão; avisar a Gabriela.
2. **Rubricas, deduções, limiares** (marco 2, quinta 12h).
3. **Metas, etapas, produtos, usuários** e os cálculos da seção 5 (marco 3, quinta à tarde).
4. Corte final quinta 16h: o que não estiver funcionando sai do MVP.

A cada marco, a Gabriela roda, do lado do front, `npm run validar-backend` (enums, campos e limites contra os schemas; hoje 0 erros) e liga o front à API com `VITE_USE_MOCKS=false` e `VITE_API_URL=http://localhost:8080`. O roteiro de aceite de sexta está em `VALIDACAO_BACKEND_MVP.md` (seção 8).

Responda à Gabriela assim que definir: os **caminhos finais** (se mudarem), `PATCH` para editar, e se a exclusão é **física** ou só `ativo = false` (o front assume `DELETE` físico com `409` nas travas).

## 11. Checklist por recurso

- [ ] Rota existe e aparece no `/docs` (Swagger)
- [ ] Lista paginada com `ORDER BY`; `GET /{id}` devolve `404` quando não existe
- [ ] `POST` devolve `201` e o registro completo; `PATCH` só altera o que veio; `DELETE` devolve `204`
- [ ] Duplicado → `409`; em uso → `409`; pai inexistente → `404`/`422`; sempre com `{"detail": "texto"}`
- [ ] Teste automatizado das regras acima
- [ ] Avisou a Gabriela para conferir com `npm run validar-backend`
