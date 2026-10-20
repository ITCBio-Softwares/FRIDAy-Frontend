import { useSearchParams } from 'react-router-dom'
import { rotuloDe, statusUsuarioOpcoes } from '../data/dados'
import { useExportarPlanilha } from '../hooks/useExportarPlanilha'
import { paginar } from '../data/paginacao'
import { useAtualizarParcial, useUsuarios } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import Icon from '../components/Icon'
import { Carregando, ErroCarga } from '../components/Estados'
import Paginacao from '../components/Paginacao'

const linhasExportacao = (usuarios) => [
  ['Nome', 'E-mail', 'Status'],
  ...usuarios.map((u) => [u.nome, u.email, u.status === 'ATIVO' ? 'Ativo' : 'Inativo']),
]

export default function Usuarios() {
  const ui = useUi()
  const consulta = useUsuarios()
  const atualizar = useAtualizarParcial('usuarios')
  // Ordenado por nome (não pela ordem que a API devolve, que muda quando o backend reordena por
  // atualização): sem isso, ativar/inativar um usuário fazia a lista inteira pular de posição.
  const usuarios = [...(consulta.data ?? [])].sort((a, b) => a.nome.localeCompare(b.nome))
  const [params, setParams] = useSearchParams()
  const { pagina, totalPaginas, visiveis } = paginar(usuarios, Number(params.get('pagina')) || 1)
  const definirPagina = (valor) => {
    const proximo = new URLSearchParams(params)
    if (valor > 1) proximo.set('pagina', String(valor))
    else proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  const { exportar, exportando } = useExportarPlanilha({ recurso: 'usuarios', nome: 'usuarios.xlsx', linhas: () => linhasExportacao(usuarios) })

  const alternarStatus = (u) => {
    const estavaAtivo = u.status === 'ATIVO'
    atualizar.mutate(
      { id: u.id, dados: { status: estavaAtivo ? 'INATIVO' : 'ATIVO' } },
      {
        onSuccess: () => ui.showToast(`${u.nome} ${estavaAtivo ? 'inativado' : 'reativado'}`),
        onError: (erro) => ui.showToast(`Não foi possível atualizar ${u.nome}: ${erro.message}`),
      }
    )
  }

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-3.5 flex justify-end gap-2.5">
        <button
          onClick={() => ui.openForm('usuario')}
          title="Novo usuário"
          aria-label="Novo usuário"
          className="flex h-[34px] w-[34px] items-center justify-center rounded-full hover:bg-[var(--color-accent-soft)]"
        >
          <Icon name="adicionar" size={28} />
        </button>
        <button
          onClick={() => exportar()}
          disabled={usuarios.length === 0 || exportando}
          title="Exportar relação de usuários"
          aria-label="Exportar relação de usuários"
          className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-[var(--color-border-soft)] text-[var(--color-muted-1)] hover:bg-[var(--color-app-bg)] disabled:opacity-40"
        >
          <Icon name="download" size={17} />
        </button>
      </div>

      {consulta.isPending && <Carregando texto="Carregando usuários…" />}
      {consulta.isError && <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />}
      {consulta.isSuccess && usuarios.length === 0 && (
        <p className="rounded-xl border border-[var(--color-border)] bg-white px-3.5 py-6 text-sm text-[var(--color-muted-4)]">
          Nenhum usuário cadastrado ainda.
        </p>
      )}

      {usuarios.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-white">
          <table className="w-full table-fixed border-collapse text-left">
            <caption className="sr-only">Usuários cadastrados</caption>
            <colgroup>
              <col className="w-[30%]" />
              <col />
              <col className="w-28" />
              <col className="w-24" />
            </colgroup>
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-app-bg)] font-semibold">
                <th scope="col" className="px-3.5 py-3 font-semibold">Nome</th>
                <th scope="col" className="px-3.5 py-3 font-semibold">E-mail</th>
                <th scope="col" className="px-3.5 py-3 font-semibold">Status</th>
                <th scope="col" className="px-3.5 py-3">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((u, i) => (
                <tr
                  key={u.id}
                  className="border-b border-[var(--color-border-faint)]"
                  style={{ background: i % 2 === 1 ? 'var(--color-app-bg)' : 'var(--color-surface)' }}
                >
                  <th scope="row" className="truncate px-3.5 py-2.5 font-normal">
                    {u.nome}
                  </th>
                  <td className="truncate px-3.5 py-2.5 text-[var(--color-muted-1)]">{u.email}</td>
                  <td className="px-3.5 py-2.5">
                    <span
                      className="inline-block min-w-[66px] rounded-full px-2.5 py-0.5 text-center text-xs font-semibold"
                      style={{
                        background: u.status === 'ATIVO' ? '#e9f3ed' : 'var(--color-app-bg)',
                        color: u.status === 'ATIVO' ? 'var(--color-ok)' : 'var(--color-muted-3)',
                      }}
                    >
                      {rotuloDe(statusUsuarioOpcoes, u.status)}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <div className="flex gap-2.5 text-[var(--color-muted-3)]">
                      <button
                        onClick={() => ui.openForm('usuario', u)}
                        title="Editar"
                        aria-label={`Editar ${u.nome}`}
                        className="flex items-center"
                      >
                        <Icon name="editar" size={18} />
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={u.status === 'ATIVO'}
                        onClick={() => alternarStatus(u)}
                        disabled={atualizar.isPending}
                        title={u.status === 'ATIVO' ? 'Inativar' : 'Ativar'}
                        aria-label={`${u.status === 'ATIVO' ? 'Inativar' : 'Ativar'} ${u.nome}`}
                        className="relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50"
                        style={{ background: u.status === 'ATIVO' ? 'var(--color-ok)' : 'var(--color-border)' }}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute top-0.5 block h-5 w-5 rounded-full bg-white shadow transition-transform"
                          style={{ transform: u.status === 'ATIVO' ? 'translateX(22px)' : 'translateX(2px)' }}
                        />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={definirPagina} />
    </div>
  )
}
