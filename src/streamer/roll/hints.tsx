// The keys, shown until each has been used once on this page. The roll page and the Roblox window both show them.
import { useEffect, useState } from 'react'
import './hints.css'

const HINTS = [
  { keys: ['W'], codes: ['KeyW', 'ArrowUp'], say: 'roll' },
  { keys: ['A', 'D'], codes: ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'], say: 'keep your balance' },
  { keys: ['Space'], codes: ['Space'], say: 'hold, let go to jump' },
  { keys: ['S'], codes: ['KeyS', 'ArrowDown'], say: 'brake' },
]
/** Every key of the climb. */
export const PLAYS: ReadonlySet<string> = new Set(HINTS.flatMap((h) => h.codes))
const used = new Set<string>()

/** Those still to be used; when only the brake is left, nobody needs it any more. */
function left() {
  const rest = HINTS.filter((h) => !h.codes.some((c) => used.has(c)))
  return rest.length > 1 ? rest : rest.filter((h) => h.say !== 'brake')
}

export function KeyHints({ on = true, className = '' }: { on?: boolean; className?: string }) {
  const [rest, setRest] = useState(left)
  useEffect(() => {
    if (!on) return
    const down = (e: KeyboardEvent) => {
      if (!PLAYS.has(e.code) || used.has(e.code) || e.metaKey || e.ctrlKey || e.target instanceof HTMLInputElement) return
      used.add(e.code)
      setRest(left())
    }
    window.addEventListener('keydown', down, true)
    return () => window.removeEventListener('keydown', down, true)
  }, [on])
  if (!on || rest.length === 0) return null
  return <ul className={`roll-keys ${className}`}>
    {rest.map((h) => <li key={h.say}>{h.keys.map((k) => <kbd key={k}>{k}</kbd>)} {h.say}</li>)}
  </ul>
}
