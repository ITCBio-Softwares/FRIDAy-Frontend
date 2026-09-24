import { useEffect, useRef } from 'react'
import Gantt from 'frappe-gantt'
import 'frappe-gantt/dist/frappe-gantt.css'

export default function GanttChart({ tasks, viewMode = 'Month' }) {
  const containerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || tasks.length === 0) return
    containerRef.current.innerHTML = ''
    new Gantt(containerRef.current, tasks, { view_mode: viewMode })
  }, [tasks, viewMode])

  return <div ref={containerRef} />
}
