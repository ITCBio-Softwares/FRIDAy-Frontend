import { useEffect, useState } from 'react'
import {
  corPrioridade,
  corStatusProduto,
  formatarData,
  iconeStatusProduto,
  prioridadeOpcoes,
  rotuloDe,
  statusProdutoOpcoes,
} from '../data/dados'
import { useAtualizarParcial, useProdutos } from '../hooks/useDados'
import { useUi } from '../context/UiContext'
import { Carregando, ErroCarga } from '../components/Estados'
import DialogoConfirmacao from '../components/DialogoConfirmacao'
import IconeElemento from '../components/IconeElemento'

export default function Produtos() {
  const [aba, setAba] = useState('planejado')
  const [menuAberto, setMenuAberto] = useState(null)
  const [pendente, setPendente] = useState(null) // { produto, campo, valor } aguardando confirmação
  const ui = useUi()
  const consulta = useProdutos()
  const atualizar = useAtualizarParcial('produtos')
  const produtos = consulta.data ?? []
  const real = aba === 'real'

  // Fecha o menu de um card com Esc ou clicando fora da grade.
  useEffect(() => {
    if (menuAberto === null) return
    const aoClicar = (e) => !e.target.closest('[data-menu-produto]') && setMenuAberto(null)
    const aoTeclar = (e) => e.key === 'Escape' && setMenuAberto(null)
    document.addEventListener('mousedown', aoClicar)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('mousedown', aoClicar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [menuAberto])

  // Escolher uma opção no menu não grava: abre a confirmação (a troca de status/prioridade só vale ao confirmar).
  const escolher = (produto, campo, valor) => {
    setMenuAberto(null)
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

  const opcoesDoMenu = real
    ? statusProdutoOpcoes.map((o) => ({ ...o, cor: corStatusProduto[o.valor] }))
    : prioridadeOpcoes.map((o) => ({ ...o, cor: corPrioridade[o.valor] }))
  const campoDoMenu = real ? 'status' : 'prioridade'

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
            onClick={() => {
              setAba(key)
              setMenuAberto(null)
            }}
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
            {produtos.map((p) => {
              const cor = real ? corStatusProduto[p.status] : corPrioridade[p.prioridade]
              const aberto = menuAberto === p.id
              return (
                <div key={p.id} data-menu-produto className="relative flex min-h-[132px] flex-col gap-2.5 rounded-xl border border-[var(--color-border)] bg-white p-4">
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
                      ✎
                    </button>
                    <button
                      onClick={() => setMenuAberto(aberto ? null : p.id)}
                      title={real ? 'Alterar status' : 'Alterar prioridade'}
                      aria-label={`${real ? 'Alterar status' : 'Alterar prioridade'} de ${p.titulo}`}
                      aria-haspopup="true"
                      aria-expanded={aberto}
                      className="flex h-[26px] w-[26px] shrink-0 items-center justify-center"
                      style={{ color: cor }}
                    >
                      {real ? (
                        <span className="flex h-[17px] w-[17px] items-center justify-center rounded border-[1.8px] text-[11px] font-bold" style={{ borderColor: cor }}>
                          {iconeStatusProduto[p.status] ?? '□'}
                        </span>
                      ) : (
                        <span className="block h-3.5 w-3.5 rounded-full" style={{ background: cor }} />
                      )}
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

                  {aberto && (
                    <div className="absolute right-3 top-[34px] z-10 w-48 overflow-hidden rounded-[10px] border border-[var(--color-border)] bg-white shadow-lg">
                      <div className="border-b border-[var(--color-border-soft)] bg-[var(--color-app-bg)] px-3 py-2 text-xs text-[var(--color-muted-3)]">
                        {real ? 'Status' : 'Prioridade'}
                      </div>
                      {opcoesDoMenu.map((opt) => (
                        <button
                          key={opt.valor}
                          onClick={() => escolher(p, campoDoMenu, opt.valor)}
                          disabled={atualizar.isPending}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[var(--color-app-bg)] disabled:opacity-60"
                        >
                          <span className="h-2 w-2 rounded-full" style={{ background: opt.cor }} />
                          {opt.rotulo}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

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
