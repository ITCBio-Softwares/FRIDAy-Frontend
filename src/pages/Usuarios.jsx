import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { servicos } from '../api/servicos'
import { rotuloDe, statusUsuarioOpcoes } from '../data/dados'
import { gerarCsv, salvarArquivo } from '../data/csv'
import { paginar } from '../data/paginacao'
import { useAtualizarParcial, useUsuarios } from '../hooks/useDados'
import { useUi } from '../context/useUi'
import Icon from '../components/Icon'
import { Carregando, ErroCarga } from '../components/Estados'
import DialogoConfirmacao from '../components/DialogoConfirmacao'
import SeletorCentral from '../components/SeletorCentral'
import Paginacao from '../components/Paginacao'

// Reserva para quando o backend ainda não tem o endpoint: gera o CSV a partir da lista já carregada.
function csvLocal(usuarios) {
  const linhas = [['Nome', 'E-mail', 'Status'], ...usuarios.map((u) => [u.nome, u.email, u.status === 'ATIVO' ? 'Ativo' : 'Inativo'])]
  return gerarCsv(linhas)
}

export default function Usuarios() {
  const ui = useUi()
  const consulta = useUsuarios()
  const atualizar = useAtualizarParcial('usuarios')
  const usuarios = consulta.data ?? []
  const [exportando, setExportando] = useState(false)
  const [seletor, setSeletor] = useState(null) // usuário cujo status está sendo escolhido (center peek)
  const [pendente, setPendente] = useState(null) // usuário cuja troca de status aguarda confirmação
  const [params, setParams] = useSearchParams()
  const { pagina, totalPaginas, visiveis } = paginar(usuarios, Number(params.get('pagina')) || 1)
  const definirPagina = (valor) => {
    const proximo = new URLSearchParams(params)
    if (valor > 1) proximo.set('pagina', String(valor))
    else proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  // Pede o arquivo ao backend. Se o endpoint ainda não existir (404/405/501), gera o CSV local.
  const exportar = async () => {
    setExportando(true)
    try {
      const { blob, nome } = await servicos.usuarios.exportar()
      salvarArquivo(blob, nome)
    } catch (erro) {
      if ([404, 405, 501].includes(erro.status)) {
        salvarArquivo(csvLocal(usuarios), 'usuarios.csv')
      } else {
        ui.showToast(`Não foi possível exportar: ${erro.message}`)
      }
    } finally {
      setExportando(false)
    }
  }

  // Escolher o status no seletor não grava: só abre a confirmação. Inativar/reativar acontece depois dela.
  const escolherStatus = (u, valor) => {
    setSeletor(null)
    if (valor === u.status) return
    atualizar.reset()
    setPendente(u)
  }

  const opcoesDeStatus = statusUsuarioOpcoes.map((o) => ({
    ...o,
    icone: <Icon name={o.valor === 'ATIVO' ? 'usuario-ativo' : 'usuario-inativo'} size={32} />,
  }))

  const confirmarTroca = () => {
    const u = pendente
    const estavaAtivo = u.status === 'ATIVO'
    atualizar.mutate(
      { id: u.id, dados: { status: estavaAtivo ? 'INATIVO' : 'ATIVO' } },
      {
        onSuccess: () => {
          ui.showToast(`${u.nome} ${estavaAtivo ? 'inativado' : 'reativado'}`)
          setPendente(null)
        },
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
          onClick={exportar}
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
                  style={{ background: i % 2 === 1 ? 'var(--color-app-bg)' : '#fff' }}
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
                      {/* O ícone mostra a situação atual: interruptor verde = ativo, vermelho = inativo. Clicar abre o seletor de status. */}
                      <button
                        onClick={() => setSeletor(u)}
                        disabled={atualizar.isPending}
                        title="Alterar status"
                        aria-label={`Alterar status de ${u.nome}`}
                        aria-haspopup="dialog"
                        className="flex items-center disabled:opacity-50"
                      >
                        <Icon name={u.status === 'ATIVO' ? 'usuario-ativo' : 'usuario-inativo'} size={28} />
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

      {seletor && (
        <SeletorCentral
          titulo="Alterar status"
          subtitulo={`${seletor.nome} (${seletor.email})`}
          opcoes={opcoesDeStatus}
          atual={seletor.status}
          aoEscolher={(valor) => escolherStatus(seletor, valor)}
          aoCancelar={() => setSeletor(null)}
        />
      )}

      {pendente && (
        <DialogoConfirmacao
          titulo={pendente.status === 'ATIVO' ? 'Inativar usuário?' : 'Reativar usuário?'}
          mensagem={
            pendente.status === 'ATIVO'
              ? `${pendente.nome} (${pendente.email}) perderá o acesso ao sistema. Os registros feitos por essa conta são mantidos.`
              : `${pendente.nome} (${pendente.email}) voltará a ter acesso ao sistema.`
          }
          rotuloConfirmar={pendente.status === 'ATIVO' ? 'Inativar' : 'Reativar'}
          perigo={pendente.status === 'ATIVO'}
          ocupado={atualizar.isPending}
          erro={atualizar.isError ? `Não foi possível atualizar: ${atualizar.error.message}` : ''}
          aoConfirmar={confirmarTroca}
          aoCancelar={() => {
            atualizar.reset()
            setPendente(null)
          }}
        />
      )}
    </div>
  )
}
