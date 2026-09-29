import { useEffect, useRef } from 'react'
import Gantt from 'frappe-gantt'
import 'frappe-gantt/dist/frappe-gantt.css'

export default function GanttChart({ tasks, viewMode = 'Month' }) {
  const containerRef = useRef(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    container.innerHTML = ''
    if (tasks.length > 0) new Gantt(container, tasks, { view_mode: viewMode })
    // frappe-gantt não tem destroy(): limpar o DOM evita gráfico antigo sobrando
    return () => {
      container.innerHTML = ''
    }
  }, [tasks, viewMode])

  return <div ref={containerRef} />
}
