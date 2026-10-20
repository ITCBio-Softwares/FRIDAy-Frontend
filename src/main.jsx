import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { lerTema } from './data/preferencias'

// Aplica o tema salvo antes do primeiro desenho, para a tela não piscar no claro.
document.documentElement.dataset.tema = lerTema()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
