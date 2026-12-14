// Streamer Mode's entry. main.tsx loads this file only when Streamer Mode is the game chosen.
// `?game=streamer&only=<part>` draws one part alone, for building and checking it: any `part.tsx` under this folder is
// a part, named by its folder path with `/` written as `-` (src/streamer/gacha/part.tsx is `only=gacha`).
import { StrictMode } from 'react'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { partName } from './partName'

const PARTS = import.meta.glob<{ default: ComponentType }>('./**/part.tsx')


function Notice({ children }: { children: string }) {
  return <p style={{ color: '#e9eff0', font: '600 18px system-ui', padding: 24 }}>{children}</p>
}

export async function boot(root: HTMLElement): Promise<void> {
  document.title = 'Streamer Mode'
  const only = new URLSearchParams(location.search).get('only')
  const render = (el: JSX.Element) => createRoot(root).render(<StrictMode>{el}</StrictMode>)
  if (only !== null) {
    const path = Object.keys(PARTS).find((p) => partName(p) === only)
    if (!path) return render(<Notice>{`No part named "${only}". Parts: ${Object.keys(PARTS).map(partName).join(', ') || 'none yet'}.`}</Notice>)
    const Part = (await PARTS[path]()).default
    return render(<Part />)
  }
  render(<Notice>Streamer Mode is being built.</Notice>)
}
