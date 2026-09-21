const paths = {
  dashboard:
    '<path d="M7.5 4H4.5v16h3"/><path d="M16.5 4h3v16h-3"/><rect x="8.6" y="13" width="2.2" height="5.4" rx="1"/><rect x="13.2" y="9.4" width="2.2" height="9" rx="1"/>',
  usuarios:
    '<circle cx="9.5" cy="7" r="3.3"/><path d="M3.5 19c0-3.3 2.7-5.6 6-5.6h1.6"/><circle cx="16.8" cy="14.6" r="2.9"/><path d="m19 16.8 2.2 2.2"/>',
  financiadores:
    '<path d="M12 3v18"/><path d="M16.2 7.1c0-1.7-1.9-2.8-4.2-2.8S7.8 5.4 7.8 7.1s1.5 2.5 4.2 2.9 4.4 1.1 4.4 3-2 3-4.4 3-4.4-1.1-4.4-3"/>',
  projetos:
    '<path d="M4 5.5h10.5v13H4z"/><path d="M7.3 9v3"/><path d="M11.2 9v3"/><path d="M16.5 18.5h2.6a2.4 2.4 0 0 0 .3-4.8 3.2 3.2 0 0 0-6.2-.6"/>',
  produtos:
    '<path d="M3.2 15.4 6 12.6V8.2l2.8-2.8"/><path d="M20.8 8.6 18 11.4v4.4l-2.8 2.8"/><path d="M9.6 6.2h3.6a2 2 0 0 1 0 4h-2.4a2 2 0 0 0 0 4h2.6a2 2 0 0 1 0 4H9.8"/>',
  cronograma:
    '<path d="M3.6 12a8.4 8.4 0 1 0 2.6-6"/><path d="M3.4 3.6v3.8h3.8"/><path d="M15.2 15.2 12 12.6V8.4"/>',
  novo: '<circle cx="12" cy="12" r="8.4"/><path d="M12 8.2v7.6"/><path d="M8.2 12h7.6"/>',
  alertas:
    '<path d="M12 3.4v1.4"/><path d="M6 17.4v-6a6 6 0 0 1 12 0v6"/><path d="M4.4 17.4h15.2"/><path d="M10 20.2h4"/>',
  sino: '<path d="M12 3.4v1.4"/><path d="M6 17V10.6a6 6 0 0 1 12 0V17l1.4 1.6H4.6L6 17z"/><path d="M10.2 18.6a1.9 1.9 0 0 0 3.6 0"/>',
  home: '<path d="M3.8 10.6 12 4l8.2 6.6"/><path d="M6 9.8v9.6h12V9.8"/>',
  usuario: '<circle cx="12" cy="7.6" r="3.6"/><path d="M4.8 19.4a7.2 7.2 0 0 1 14.4 0z"/>',
  filtro: '<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>',
  download:
    '<path d="M7.4 18.4h9.2a3.6 3.6 0 0 0 .6-7.15 5.2 5.2 0 0 0-9.9-1.9 3.9 3.9 0 0 0 .1 9.05Z"/><path d="M12 9.9v5.3"/><path d="m9.7 12.9 2.3 2.3 2.3-2.3"/>',
  abrir: '<path d="M7.6 16.4 16.4 7.6"/><path d="M9.4 7.6h7v7"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
}

export default function Icon({ name, size = 18, className = '' }) {
  const d = paths[name]
  if (!d) return null
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      dangerouslySetInnerHTML={{ __html: d }}
    />
  )
}
