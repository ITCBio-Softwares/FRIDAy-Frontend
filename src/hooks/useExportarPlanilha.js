import { useState } from 'react'
import { gerarPlanilha, salvarArquivo } from '../data/planilha'
import { useUi } from '../context/useUi'

// Botão de exportar planilha (XLSX) de uma tela. A planilha é gerada no navegador a partir de `linhas()`: a lista
// já filtrada e ordenada que a tela mostra (o Backend não tem uma rota por recurso para isso). Falha vira toast.
export function useExportarPlanilha({ nome, linhas }) {
  const ui = useUi()
  const [exportando, setExportando] = useState(false)

  const exportar = async () => {
    setExportando(true)
    try {
      salvarArquivo(await gerarPlanilha(linhas()), nome)
    } catch (erro) {
      ui.showToast(`Não foi possível exportar: ${erro.message}`)
    } finally {
      setExportando(false)
    }
  }

  return { exportar, exportando }
}
