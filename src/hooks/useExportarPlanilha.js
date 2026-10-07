import { useState } from 'react'
import { servicos } from '../api/servicos'
import { gerarPlanilha, salvarArquivo } from '../data/planilha'
import { useUi } from '../context/useUi'

// Status em que o backend "não tem" a rota de exportação (404/405/501, ou 422 quando `/exportar` cai em
// `/{id}`): aí vale a reserva local.
const SEM_ENDPOINT = [404, 405, 422, 501]

// Botão de exportar planilha (XLSX) de uma tela. Pede o arquivo ao backend (`servicos[recurso].exportar(consulta)`,
// com a query string dos filtros da tela) e, se o endpoint não existir, gera a planilha local com `linhas()`: a
// lista já filtrada e ordenada que a tela mostra. Qualquer outro erro vira toast.
export function useExportarPlanilha({ recurso, nome, linhas }) {
  const ui = useUi()
  const [exportando, setExportando] = useState(false)

  // `params` (opcional): os filtros da tela na URL; a página não entra, o arquivo traz a lista inteira.
  const exportar = async (params) => {
    const filtros = new URLSearchParams(params)
    filtros.delete('pagina')
    const consulta = filtros.toString()
    setExportando(true)
    try {
      const arquivo = await servicos[recurso].exportar(consulta)
      salvarArquivo(arquivo.blob, arquivo.nome)
    } catch (erro) {
      if (SEM_ENDPOINT.includes(erro.status)) salvarArquivo(await gerarPlanilha(linhas()), nome)
      else ui.showToast(`Não foi possível exportar: ${erro.message}`)
    } finally {
      setExportando(false)
    }
  }

  return { exportar, exportando }
}
