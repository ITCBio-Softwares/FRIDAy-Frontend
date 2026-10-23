import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { paginar } from '../data/paginacao'
import { useAtividades, useUsuarios } from '../hooks/useDados'
import { Carregando, ErroCarga } from '../components/Estados'
import Paginacao from '../components/Paginacao'

const acoes = [
  { valor: 'ENTROU', rotulo: 'Acesso', cor: 'var(--color-muted-3)', fundo: 'var(--color-app-bg)' },
  { valor: 'CRIOU', rotulo: 'Criação', cor: 'var(--color-ok)', fundo: 'var(--color-ok-soft)' },
  { valor: 'EDITOU', rotulo: 'Edição', cor: 'var(--color-accent-blue)', fundo: 'var(--color-accent-blue-soft)' },
  { valor: 'INATIVOU', rotulo: 'Inativação', cor: 'var(--color-accent-amber)', fundo: 'var(--color-accent-amber-soft)' },
  { valor: 'EXCLUIU', rotulo: 'Exclusão', cor: 'var(--color-accent-rose)', fundo: 'var(--color-accent-rose-soft)' },
  { valor: 'EXPORTOU', rotulo: 'Exportação', cor: 'var(--color-accent-violet)', fundo: 'var(--color-accent-violet-soft)' },
]
const acaoDe = (valor) =>
  acoes.find((a) => a.valor === valor) ?? { rotulo: valor, cor: 'var(--color-muted-3)', fundo: 'var(--color-app-bg)' }

const modulos = {
  sistema: 'Sistema',
  usuarios: 'Usuários',
  financiadores: 'Financiadores',
  projetos: 'Projetos',
  rubricas: 'Rubricas',
  deducoes: 'Deduções',
  etapasFinanceiro: 'Etapas financeiras',
  metas: 'Metas',
  etapas: 'Etapas',
  produtos: 'Produtos',
}

const formatarDataHora = (iso) => {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`
}

const classeSelect = 'h-[34px] rounded-[9px] border border-border-soft bg-white px-2.5 text-sm'

export default function Historico() {
  const consulta = useAtividades()
  const usuariosQ = useUsuarios()
  const [params, setParams] = useSearchParams()
  const usuarioFiltro = params.get('usuario') ?? ''
  const acaoFiltro = params.get('acao') ?? ''
  const de = params.get('de') ?? ''
  const ate = params.get('ate') ?? ''

  const nomes = useMemo(() => new Map((usuariosQ.data ?? []).map((u) => [u.id, u.nome])), [usuariosQ.data])
  const atividades = (consulta.data ?? []).filter(
    (a) =>
      (!usuarioFiltro || a.usuarioId === usuarioFiltro) &&
      (!acaoFiltro || a.acao === acaoFiltro) &&
      (!de || a.ocorridoEm.slice(0, 10) >= de) &&
      (!ate || a.ocorridoEm.slice(0, 10) <= ate)
  )
  const { pagina, totalPaginas, visiveis } = paginar(atividades, Number(params.get('pagina')) || 1)

  const mudar = (chave, valor) => {
    const proximo = new URLSearchParams(params)
    if (valor) proximo.set(chave, valor)
    else proximo.delete(chave)
    if (chave !== 'pagina') proximo.delete('pagina')
    setParams(proximo, { replace: true })
  }

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="mb-3.5 flex flex-wrap items-center justify-end gap-2.5">
        <label className="flex items-center gap-1.5 text-sm text-muted-2">
          De
          <input type="date" value={de} max={ate || undefined} onChange={(e) => mudar('de', e.target.value)} className={classeSelect} />
        </label>
        <label className="flex items-center gap-1.5 text-sm text-muted-2">
          Até
          <input type="date" value={ate} min={de || undefined} onChange={(e) => mudar('ate', e.target.value)} className={classeSelect} />
        </label>
        <select
          aria-label="Filtrar por usuário"
          value={usuarioFiltro}
          onChange={(e) => mudar('usuario', e.target.value)}
          className={classeSelect}
        >
          <option value="">Todos os usuários</option>
          {[...(usuariosQ.data ?? [])]
            .sort((a, b) => a.nome.localeCompare(b.nome))
            .map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
        </select>
        <select aria-label="Filtrar por ação" value={acaoFiltro} onChange={(e) => mudar('acao', e.target.value)} className={classeSelect}>
          <option value="">Todas as ações</option>
          {acoes.map((a) => (
            <option key={a.valor} value={a.valor}>
              {a.rotulo}
            </option>
          ))}
        </select>
      </div>

      {consulta.isPending && <Carregando texto="Carregando histórico…" />}
      {consulta.isError && <ErroCarga erro={consulta.error} aoTentarNovamente={consulta.refetch} />}
      {consulta.isSuccess && atividades.length === 0 && (
        <p className="rounded-xl border border-border bg-white px-3.5 py-6 text-sm text-muted-4">Nenhuma atividade encontrada.</p>
      )}

      {atividades.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-border bg-white">
          <table className="w-full table-fixed border-collapse text-left">
            <caption className="sr-only">Histórico de atividades dos usuários</caption>
            <colgroup>
              <col className="w-40" />
              <col className="w-[22%]" />
              <col className="w-32" />
              <col className="w-48" />
              <col />
            </colgroup>
            <thead>
              <tr className="border-b border-border bg-app-bg font-semibold">
                <th scope="col" className="px-3.5 py-3 font-semibold">
                  Data e hora
                </th>
                <th scope="col" className="px-3.5 py-3 font-semibold">
                  Usuário
                </th>
                <th scope="col" className="px-3.5 py-3 font-semibold">
                  Ação
                </th>
                <th scope="col" className="px-3.5 py-3 font-semibold">
                  Módulo
                </th>
                <th scope="col" className="px-3.5 py-3 font-semibold">
                  Descrição
                </th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((a, i) => {
                const acao = acaoDe(a.acao)
                return (
                  <tr
                    key={a.id}
                    className="border-b border-border-faint"
                    style={{ background: i % 2 === 1 ? 'var(--color-app-bg)' : '#fff' }}
                  >
                    <td className="px-3.5 py-2.5 text-muted-1">{formatarDataHora(a.ocorridoEm)}</td>
                    <th scope="row" className="truncate px-3.5 py-2.5 font-normal">
                      {nomes.get(a.usuarioId) ?? 'Usuário removido'}
                    </th>
                    <td className="px-3.5 py-2.5">
                      <span
                        className="inline-block min-w-[66px] rounded-full px-2.5 py-0.5 text-center text-xs font-semibold"
                        style={{ background: acao.fundo, color: acao.cor }}
                      >
                        {acao.rotulo}
                      </span>
                    </td>
                    <td className="truncate px-3.5 py-2.5 text-muted-1">{modulos[a.entidade] ?? a.entidade}</td>
                    <td className="px-3.5 py-2.5">{a.descricao}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Paginacao pagina={pagina} totalPaginas={totalPaginas} aoMudar={(p) => mudar('pagina', p > 1 ? String(p) : '')} />
    </div>
  )
}
