import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatarMoeda } from '../data/formatadores'
import { corPorPosicao } from '../data/cores'
import { somarValores } from '../data/financeiro'
import { filtrarFinanciadores } from '../data/filtros'
import { linhasExportacaoFinanciadores } from '../data/exportacao'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import { useFinanciadores, useFinanciadoresComInativos, useProjetos } from '../hooks/useDados'
import { FiltroInativos } from '../components/FiltroInativos'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import Paginacao from '../components/Paginacao'
import { useFiltrosNaUrl } from '../hooks/useFiltrosNaUrl'
import { BotaoEditar, BotaoIcone } from '../components/Botoes'
import { BotaoReativar } from '../components/BotaoReativar'
import { CaixaDeBusca } from '../components/CaixaDeBusca'

// `aoNovaConta`/`aoNovoProjeto`: criar já a partir do financiador (o formulário abre com ele preenchido), em vez de ir ao
// "+" geral e escolher o financiador de novo. Só para financiadores ativos.
function CartaoFinanciador({ financiador: f, projetos, aoEditar, aoNovaConta, aoNovoProjeto, cor }) {
  const orcado = somarValores(projetos, 'valorOrcado')
  const iniciais = (f.sigla || f.nome).slice(0, 3).toUpperCase()
  const [logoQuebrada, setLogoQuebrada] = useState(false) // URL da logo inválida: volta para as iniciais

  return (
    <article
      className="flex min-h-[220px] max-w-[480px] flex-col overflow-hidden rounded-xl border border-border bg-white p-4 pt-[18px] shadow-sm"
      style={{ opacity: f.ativo === false ? 0.7 : 1, borderTop: `3px solid ${cor.cor}` }}
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg font-mono text-sm font-semibold"
          style={{ background: cor.fundo, color: cor.cor }}
        >
          {f.logoUrl && !logoQuebrada ? (
            <img src={f.logoUrl} alt="" className="h-full w-full object-contain" onError={() => setLogoQuebrada(true)} />
          ) : (
            iniciais
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 min-h-[2lh] text-[17px] font-semibold leading-snug" title={f.nome}>
            {f.nome}
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-3">
            {f.sigla && <span className="font-mono">{f.sigla}</span>}
            {f.ativo === false && <span className="rounded-full bg-app-bg px-2 py-0.5 font-semibold">Inativo</span>}
          </div>
        </div>
        {f.ativo === false ? (
          <BotaoReativar recurso="financiadores" id={f.id} tipo="Financiador" nome={f.nome} />
        ) : (
          <BotaoEditar rotulo={`Editar ${f.nome}`} onClick={aoEditar} />
        )}
      </div>

      <p className="mt-2.5 line-clamp-3 min-h-[3lh] text-sm text-muted-3">{f.descricao || 'Sem descrição.'}</p>

      {/* a linha do site sempre ocupa o mesmo espaço, com ou sem site, pra os cartões ficarem iguais */}
      <div className="mb-3 mt-1.5 h-5 min-w-0">
        {f.site && (
          <a
            href={f.site}
            target="_blank"
            rel="noopener noreferrer"
            className="block min-w-0 truncate text-sm leading-5 text-accent hover:underline"
          >
            {f.site.replace(/^https?:\/\//, '')}
          </a>
        )}
      </div>

      {/* empurra o rodapé pro final do cartão, não importa o tamanho da descrição acima (cartões esticam
          até a altura do maior da linha, na grade) */}
      {/* rodapé de altura fixa: contagem + botão na primeira linha e o valor aprovado, sem quebrar, na segunda */}
      <div className="mt-auto border-t border-border-faint pt-3">
        <div className="flex h-9 items-center justify-between gap-3">
          <div className="text-sm font-semibold">
            {projetos.length} {projetos.length === 1 ? 'projeto' : 'projetos'}
          </div>
          {projetos.length > 0 && (
            <Link
              to={`/projetos?financiador=${f.id}`}
              className="shrink-0 rounded-lg border border-border-soft px-3 py-1.5 text-sm font-medium text-accent hover:bg-app-bg"
            >
              Ver projetos
            </Link>
          )}
        </div>
        <div className="mt-1 truncate font-mono text-xs text-muted-4">
          {projetos.length > 0 ? `${formatarMoeda(orcado)} aprovados` : 'Nenhum projeto vinculado'}
        </div>
        {f.ativo !== false && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <button
              type="button"
              onClick={aoNovaConta}
              aria-label={`Nova conta de ${f.sigla || f.nome}`}
              className="font-medium text-accent hover:underline"
            >
              + Nova conta
            </button>
            <button
              type="button"
              onClick={aoNovoProjeto}
              aria-label={`Novo projeto de ${f.sigla || f.nome}`}
              className="font-medium text-accent hover:underline"
            >
              + Novo projeto
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

export default function Financiadores() {
  // A busca fica na URL (?q=...): sobrevive ao F5 e pode ser compartilhada.
  const { params, definir, definirPagina } = useFiltrosNaUrl()
  const busca = params.get('q') ?? ''
  const ui = useUi()
  const mostrarInativos = params.get('inativos') === '1'
  const ativosQ = useFinanciadores()
  const comInativosQ = useFinanciadoresComInativos({ enabled: mostrarInativos })
  const consulta = mostrarInativos ? comInativosQ : ativosQ
  const projetosQ = useProjetos()
  const financiadores = consulta.data ?? []
  const projetos = projetosQ.data ?? []
  const filtrados = filtrarFinanciadores(financiadores, busca)
  const { exportar, exportando } = useExportarPlanilha({
    nome: 'financiadores.xlsx',
    linhas: () => linhasExportacaoFinanciadores(filtrados, projetos),
  })
  const { pagina, totalPaginas, visiveis } = paginar(filtrados, Number(params.get('pagina')) || 1)

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-serif text-[26px] font-semibold">Financiadores</h2>
        <CaixaDeBusca
          rotuloForm="Buscar financiadores"
          valor={busca}
          aoMudar={(v) => definir('q', v)}
          placeholder="buscar por nome, sigla ou site"
          rotuloInput="Buscar financiador por nome, sigla ou site"
          className="min-w-[240px] sm:max-w-md"
        />
        <FiltroInativos marcado={mostrarInativos} aoMudar={(v) => definir('inativos', v ? '1' : '')} />
        <BotaoIcone icone="adicionar" rotulo="Novo financiador" onClick={() => ui.openForm('financiador')} />
        <BotaoIcone
          contorno
          icone="download"
          rotulo="Exportar financiadores filtrados"
          onClick={() => exportar()}
          disabled={filtrados.length === 0 || exportando}
        />
      </div>

      {consulta.isPending ? (
        <Carregando texto="Carregando financiadores…" forma="cartoes" />
      ) : consulta.isError ? (
        <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />
      ) : financiadores.length === 0 ? (
        <p className="text-sm text-muted-4">Nenhum financiador cadastrado ainda.</p>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-3 text-sm text-muted-3" aria-live="polite">
            <span>
              {filtrados.length} de {financiadores.length} financiadores
            </span>
            {busca && (
              <button type="button" onClick={() => definir('q', '')} className="font-medium text-accent hover:underline">
                Limpar busca
              </button>
            )}
          </div>

          {filtrados.length === 0 ? (
            <p className="text-muted-3">Nenhum financiador corresponde à busca.</p>
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
                {visiveis.map((f) => (
                  <CartaoFinanciador
                    key={f.id}
                    financiador={f}
                    projetos={projetos.filter((p) => p.financiadorId === f.id)}
                    aoEditar={() => ui.openForm('financiador', f)}
                    aoNovaConta={() => ui.openForm('conta', { financiadorId: f.id })}
                    aoNovoProjeto={() => ui.openForm('projeto', { financiadorId: f.id })}
                    cor={corPorPosicao(financiadores, f.id)}
                  />
                ))}
              </div>
              <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
            </>
          )}
        </>
      )}
    </div>
  )
}
