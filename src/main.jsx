import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { lerSessao } from './api/sessao'
import { lerTema } from './data/preferencias'

// Quem já tem sessão guardada (F5) começa no último tema dele, sem lampejo do claro; sem sessão (tela de login) é sempre o claro.
document.documentElement.dataset.tema = lerSessao() ? lerTema() : 'claro'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
