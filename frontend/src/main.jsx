import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// After an update, the page files this tab knows about are gone: load the new
// version. Only once a minute, in case the file is missing for another reason.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('polaris-reloaded'))
  if (Date.now() - last < 60_000) return
  sessionStorage.setItem('polaris-reloaded', String(Date.now()))
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
