// "Mostrar inativos" das listas (financiadores, contas, projetos): excluir, para a pessoa, é "Inativar" (o registro some
// das listas, mas não é apagado), e aqui ela os vê de novo e abre o formulário para reativá-los. O estado fica na URL
// (`?inativos=1`), como a busca.
export function FiltroInativos({ marcado, aoMudar }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-1">
      <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} className="h-4 w-4 accent-accent" />
      Mostrar inativos
    </label>
  )
}
