import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Apply the saved color theme before the first paint (Alaska by default).
try {
  const saved = JSON.parse(localStorage.getItem('atmos_theme') ?? '"alaska"')
  document.documentElement.dataset.theme = saved === 'hawaii' ? 'hawaii' : 'alaska'
} catch {
  document.documentElement.dataset.theme = 'alaska'
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
