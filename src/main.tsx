import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'pwa-basis/basis.css'
import './index.css'
import { startMeten } from 'pwa-basis'
import { IS_TEST, KEY_PREFIX } from './storageKey'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

startMeten({ app: 'timer', naam: 'Timer', test: IS_TEST, voorvoegsel: KEY_PREFIX })
