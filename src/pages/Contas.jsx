import { corPorPosicao } from '../data/cores'
import { filtrarContas } from '../data/filtros'
import { linhasExportacaoContas } from '../data/exportacao'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import { useContas, useContasComInativos, useFinanciadores } from '../hooks/useDados'
import { FiltroInativos } from '../components/FiltroInativos'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import Paginacao from '../components/Paginacao'
import { useFiltrosNaUrl } from '../hooks/useFiltrosNaUrl'
import { BotaoEditar, BotaoIcone } from '../components/Botoes'
import { BotaoReativar } from '../components/BotaoReativar'
import { CaixaDeBusca } from '../components/CaixaDeBusca'

// Cartão retangular e compacto, sem ícone nem imagem: financiador no alto, o nome e os dados da conta (banco,
// agência, número e observação) logo abaixo, sem espaços vazios entre eles.
function CartaoConta({ conta: c, aoEditar, cor }) {
  const dados = [c.banco, c.agencia ? `Ag. ${c.agencia}` : null, c.conta ? `CC ${c.conta}` : null, c.observacao].filter(Boolean)

  return (
    <article
      className="relative flex flex-col gap-2 rounded-xl border border-border p-4 shadow-sm"
      // O card todo ganha a cor do financiador da conta (a mesma do cartão dele), bem diluída em branco.
      style={{
        opacity: c.ativo === false ? 0.7 : 1,
        background: cor ? `color-mix(in srgb, ${cor.cor} 14%, var(--color-surface))` : 'var(--color-surface)',
      }}
    >
      {c.ativo === false ? (
        <BotaoReativar recurso="contas" id={c.id} tipo="Conta" nome={c.nome} feminino className="absolute right-3 top-3" />
      ) : (
        <BotaoEditar rotulo={`Editar ${c.nome}`} onClick={aoEditar} className="absolute right-3 top-3" />
      )}

      <div className={`min-w-0 text-xs font-medium uppercase tracking-wide text-muted-3 ${c.ativo === false ? 'pr-24' : 'pr-9'}`}>
        {c.financiador}
        {c.ativo === false && <span className="ml-2 rounded-full bg-app-bg px-2 py-0.5 font-semibold normal-case">Inativa</span>}
      </div>

      <h3 className="line-clamp-2 min-w-0 text-[19px] font-semibold leading-snug" title={c.nome}>
        {c.nome}
      </h3>

      <ul className="min-w-0 space-y-0.5 border-t border-border-soft pt-2 text-sm text-muted-3">
        {dados.length > 0 ? (
          dados.map((d) => (
            <li key={d} className="truncate" title={d}>
              {d}
            </li>
          ))
        ) : (
          <li>Sem dados bancários cadastrados.</li>
        )}
      </ul>
    </article>
  )
}

// Contas bancárias (de quem é o dinheiro: um financiador externo, ou a própria ITCBio quando ela executa
// diretamente): mesmo molde de Financiadores.jsx.
export default function Contas() {
  // A busca fica na URL (?q=...): sobrevive ao F5 e pode ser compartilhada.
  const { params, definir, definirPagina } = useFiltrosNaUrl()
  const busca = params.get('q') ?? ''
  const ui = useUi()
  const mostrarInativos = params.get('inativos') === '1'
  const ativasQ = useContas()
  const comInativasQ = useContasComInativos({ enabled: mostrarInativos })
  const consulta = mostrarInativos ? comInativasQ : ativasQ
  const financiadores = useFinanciadores().data ?? []
  const contas = consulta.data ?? []
  const filtradas = filtrarContas(contas, busca)
  const { exportar, exportando } = useExportarPlanilha({
    nome: 'contas.xlsx',
    linhas: () => linhasExportacaoContas(filtradas),
  })
  const { pagina, totalPaginas, visiveis } = paginar(filtradas, Number(params.get('pagina')) || 1)

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-serif text-[26px] font-semibold">Contas</h2>
        <CaixaDeBusca
          rotuloForm="Buscar contas"
          valor={busca}
          aoMudar={(v) => definir('q', v)}
          placeholder="buscar por nome, banco, conta ou financiador"
          rotuloInput="Buscar conta por nome, banco, conta ou financiador"
          className="min-w-[240px] sm:max-w-md"
        />
        <FiltroInativos marcado={mostrarInativos} aoMudar={(v) => definir('inativos', v ? '1' : '')} />
        <BotaoIcone icone="adicionar" rotulo="Nova conta" onClick={() => ui.openForm('conta')} />
        <BotaoIcone
          contorno
          icone="download"
          rotulo="Exportar contas filtradas"
          onClick={() => exportar()}
          disabled={filtradas.length === 0 || exportando}
        />
      </div>

      {consulta.isPending ? (
        <Carregando texto="Carregando contas…" forma="cartoes" />
      ) : consulta.isError ? (
        <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />
      ) : contas.length === 0 ? (
        <p className="text-sm text-muted-4">Nenhuma conta cadastrada ainda.</p>
      ) : (
        <>
          <div className="mb-3 flex items-center gap-3 text-sm text-muted-3" aria-live="polite">
            <span>
              {filtradas.length} de {contas.length} contas
            </span>
            {busca && (
              <button type="button" onClick={() => definir('q', '')} className="font-medium text-accent hover:underline">
                Limpar busca
              </button>
            )}
          </div>

          {filtradas.length === 0 ? (
            <p className="text-muted-3">Nenhuma conta corresponde à busca.</p>
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
                {visiveis.map((c) => (
                  <CartaoConta
                    key={c.id}
                    conta={c}
                    aoEditar={() => ui.openForm('conta', c)}
                    cor={corPorPosicao(financiadores, c.financiadorId)}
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
