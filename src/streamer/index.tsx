// Streamer Mode's entry. main.tsx loads this file only when Streamer Mode is the game chosen.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

export function boot(root: HTMLElement): void {
  document.title = 'Streamer Mode'
  createRoot(root).render(
    <StrictMode>
      <p style={{ color: '#f3eefc', font: '600 18px system-ui', padding: 24 }}>Streamer Mode is being built.</p>
    </StrictMode>,
  )
}
