import { Component } from 'react'

// Evita a tela em branco quando um componente lança erro durante a renderização.
export default class ErrorBoundary extends Component {
  state = { erro: null }

  static getDerivedStateFromError(erro) {
    return { erro }
  }

  componentDidCatch(erro, info) {
    console.error('Erro de renderização:', erro, info.componentStack)
  }

  render() {
    if (!this.state.erro) return this.props.children
    return (
      <div role="alert" className="flex h-screen flex-col items-center justify-center gap-3 bg-[var(--color-app-bg)] p-6 text-center">
        <h1 className="font-serif text-2xl font-semibold">Algo deu errado</h1>
        <p className="text-[var(--color-muted-2)]">Ocorreu um erro inesperado ao exibir esta tela.</p>
        <button
          type="button"
          onClick={() => window.location.assign('/dashboard')}
          className="rounded-lg bg-[var(--color-accent)] px-5 py-2 font-medium text-white hover:bg-[var(--color-accent-hover)]"
        >
          Recarregar
        </button>
      </div>
    )
  }
}
