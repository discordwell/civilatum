// Keys for the calm screens (summary, endings). The live stream's router ignores every key outside the
// stream, so each screen listens for its own while it is mounted. A screen that opens mid-mash takes no key until
// `minMs` after it opened and no key has gone down for `quietMs`, so the mash that ended the day cannot skip past it.
// (Civilatum has the same rule in ui/screens/hooks.ts; that folder is Civilatum's, so this keeps its own.)
import { useEffect, useRef, useState } from 'react'

export interface KeyGate {
  minMs: number
  quietMs: number
}

export const GATES = {
  summary: { minMs: 1500, quietMs: 800 },
  /** The page where everybody plays his game: a look at it, whatever he hammered during the show. */
  playing: { minMs: 2500, quietMs: 700 },
  ending: { minMs: 3000, quietMs: 1200 },
} satisfies Record<string, KeyGate>

// The last keydown anywhere, the stream's included. Capture phase, so it sees keys whatever handles them.
let lastKeyAt = -Infinity
let watching = false
function watchKeys(): void {
  if (watching || typeof window === 'undefined') return
  watching = true
  window.addEventListener('keydown', () => void (lastKeyAt = performance.now()), true)
}

/** Listen for keys behind the gate while mounted. Return true when the key was used. Returns whether keys act yet. */
export function useScreenKeys(handler: (e: KeyboardEvent) => boolean | void, gate: KeyGate): boolean {
  const ref = useRef(handler)
  ref.current = handler
  const [ready, setReady] = useState(false)
  const { minMs, quietMs } = gate
  useEffect(() => {
    watchKeys()
    const opened = performance.now()
    let last = lastKeyAt
    let armed = false
    let timer = 0
    const readyAt = (): number => Math.max(opened + minMs, last + quietMs)
    const wake = (): void => {
      window.clearTimeout(timer)
      const wait = readyAt() - performance.now()
      if (wait <= 0) {
        armed = true
        setReady(true)
      } else timer = window.setTimeout(wake, wait)
    }
    const onKey = (e: KeyboardEvent): void => {
      const now = performance.now()
      if (!armed && now < readyAt()) {
        last = now
        if (e.key === 'Enter' || e.key === ' ') e.preventDefault()
        return wake()
      }
      armed = true
      setReady(true)
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (ref.current(e)) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    wake()
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
    }
  }, [minMs, quietMs])
  return ready
}
