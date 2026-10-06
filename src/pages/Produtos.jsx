import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  corPrioridade,
  corStatusProduto,
  formatarData,
  prioridadeOpcoes,
  rotuloDe,
  statusProdutoOpcoes,
} from '../data/dados'
import { paginar } from '../data/paginacao'
import { useAtualizarParcial, useProdutos } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import { Carregando, ErroCarga } from '../components/Estados'
import DialogoConfirmacao from '../components/DialogoConfirmacao'
import SeletorCentral from '../components/SeletorCentral'
import Paginacao from '../components/Paginacao'
import Icon, { IconeColorido } from '../components/Icon'
import IconeElemento from '../components/IconeElemento'

export default function Produtos() {
  const [aba, setAba] = useState('planejado')
  const [seletor, setSeletor] = useState(null) // produto cujo status/prioridade está sendo escolhido (center peek)
  const [pendente, setPendente] = useState(null) // { produto, campo, valor } aguardando confirmação
  const [params, setParams] = useSearchParams()
  const ui = useUi()
  const consulta = useProdutos()
  const atualizar = useAtualizarParcial('produtos')
  const produtos = consulta.data ?? []
  const real = aba === 'real'
  const { pagina, totalPaginas, visiveis } = paginar(produtos, Number(params.get('pagina')) || 1)
  const definirPagina = (valor) => {
    const proximo = new URLSearchParams(params)
    if (valor > 1) proximo.set('pagina', String(valor))
    else proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  // Escolher uma opção no seletor não grava: abre a confirmação (a troca de status/prioridade só vale ao confirmar).
  const escolher = (produto, campo, valor) => {
    setSeletor(null)
    if (produto[campo] === valor) return
    atualizar.reset()
    setPendente({ produto, campo, valor })
  }

  const confirmar = () => {
    const { produto, campo, valor } = pendente
    atualizar.mutate(
      { id: produto.id, dados: { [campo]: valor } },
      {
        onSuccess: () => {
          ui.showToast(`${campo === 'status' ? 'Status' : 'Prioridade'} de "${produto.titulo}" atualizado`)
          setPendente(null)
        },
      }
    )
  }

  const listaDoCampo = (campo) => (campo === 'status' ? statusProdutoOpcoes : prioridadeOpcoes)

  // Planejado: megafone (prioridade). Real: engrenagem (status). Cada opção leva o ícone na cor do seu valor.
  const iconeDoCampo = real ? 'status' : 'prioridade'
  const opcoesDoSeletor = (real ? statusProdutoOpcoes : prioridadeOpcoes).map((o) => ({
    ...o,
    icone: <IconeColorido name={iconeDoCampo} cor={(real ? corStatusProduto : corPrioridade)[o.valor]} size={26} />,
  }))
  const campoDoSeletor = real ? 'status' : 'prioridade'

  return (
    <div className="mx-auto flex h-full max-w-[1600px] flex-col">
      <h2 className="mb-3.5 text-center font-serif text-[26px] font-semibold">Produtos</h2>
      <div className="mb-4 flex gap-0.5">
        {[
          ['planejado', 'Planejado'],
          ['real', 'Real'],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setAba(key)}
            className={`rounded-t-[9px] border border-b-0 border-[var(--color-border)] px-4 py-2 font-medium ${
              aba === key ? 'bg-white' : 'bg-[var(--color-app-bg)] text-[var(--color-muted-2)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto rounded-b-xl rounded-tr-xl border border-[var(--color-border)] bg-white p-[18px]">
        {consulta.isPending ? (
          <Carregando texto="Carregando produtos…" />
        ) : consulta.isError ? (
          <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />
        ) : produtos.length === 0 ? (
          <p className="text-sm text-[var(--color-muted-4)]">Nenhum produto cadastrado ainda.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
            {visiveis.map((p) => {
              const cor = real ? corStatusProduto[p.status] : corPrioridade[p.prioridade]
              return (
                <div key={p.id} className="flex min-h-[132px] flex-col gap-2.5 rounded-xl border border-[var(--color-border)] bg-white p-4">
                  <div className="flex items-start justify-between gap-2.5">
                    {/* Linha de 26 px e ícone de 20 px com 3 px de margem: o ícone fica centrado na primeira linha do título, mesmo que ele quebre em várias. */}
                    <span className="flex min-w-0 items-start gap-2 text-[19px] font-semibold leading-[26px]">
                      <IconeElemento tipo="produto" size={20} className="mt-[3px]" />
                      <span className="min-w-0 break-words">{p.titulo}</span>
                    </span>
                    <button
                      onClick={() => ui.openForm('produto', p)}
                      title="Editar"
                      aria-label={`Editar ${p.titulo}`}
                      className="ml-auto flex h-[26px] w-[26px] shrink-0 items-center justify-center text-[var(--color-accent)]"
                    >
                      <Icon name="editar" size={16} />
                    </button>
                    <button
                      onClick={() => setSeletor(p)}
                      title={real ? 'Alterar status' : 'Alterar prioridade'}
                      aria-label={`${real ? 'Alterar status' : 'Alterar prioridade'} de ${p.titulo}`}
                      aria-haspopup="dialog"
                      className="flex h-[26px] w-[26px] shrink-0 items-center justify-center"
                    >
                      <IconeColorido name={iconeDoCampo} cor={cor} size={22} />
                    </button>
                  </div>
                  <span className="w-fit rounded-md border border-[var(--color-border)] px-2 py-0.5 font-mono text-[11px]">
                    {p.projeto ?? '—'}
                  </span>
                  {p.meta && <span className="text-xs text-[var(--color-muted-3)]">{p.meta}</span>}
                  <span className="text-xs text-[var(--color-muted-2)]">
                    {real
                      ? `Início: ${formatarData(p.dataInicioReal)} · Entrega: ${formatarData(p.dataEntregaReal)}`
                      : `Prazo: ${formatarData(p.dataEntregaPrevista)}`}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />

      {seletor && (
        <SeletorCentral
          titulo={real ? 'Alterar status' : 'Alterar prioridade'}
          subtitulo={seletor.titulo}
          opcoes={opcoesDoSeletor}
          atual={seletor[campoDoSeletor]}
          desabilitado={atualizar.isPending}
          aoEscolher={(valor) => escolher(seletor, campoDoSeletor, valor)}
          aoCancelar={() => setSeletor(null)}
        />
      )}

      {pendente && (
        <DialogoConfirmacao
          titulo={`Alterar ${pendente.campo === 'status' ? 'o status' : 'a prioridade'}?`}
          mensagem={`"${pendente.produto.titulo}" passará de ${rotuloDe(listaDoCampo(pendente.campo), pendente.produto[pendente.campo])} para ${rotuloDe(listaDoCampo(pendente.campo), pendente.valor)}.`}
          rotuloConfirmar="Confirmar alteração"
          ocupado={atualizar.isPending}
          erro={atualizar.isError ? `Não foi possível atualizar: ${atualizar.error.message}` : ''}
          aoConfirmar={confirmar}
          aoCancelar={() => {
            atualizar.reset()
            setPendente(null)
          }}
        />
      )}
    </div>
  )
}
