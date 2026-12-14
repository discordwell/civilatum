import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { carryOldKeys } from './ui/screens/renamed'
import { installKeys } from './ui/shell/keys'
import { startTicker } from './ui/store'

/** Start Civilatum in the page. main.tsx loads this file only when Civilatum is the game chosen. */
export function boot(root: HTMLElement): void {
  document.title = 'Civilatum'
  carryOldKeys()
  startTicker()
  installKeys()
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
