// Civilatum's page (index.html) starts here. Streamer Mode's page is streamer.html, which starts src/streamer/main.tsx.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { carryOldKeys } from './ui/screens/renamed'
import { installKeys } from './ui/shell/keys'
import { startTicker } from './ui/store'

carryOldKeys()
startTicker()
installKeys()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
