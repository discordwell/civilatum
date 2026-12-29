// The keys, shown until each has been used once on this page, and Space again before a gap he has fallen into: many only tap it.
// The roll page and the Roblox window both show them.
import { useEffect, useState } from 'react'
import { courseOf, nextGap } from './course'
import { has } from './state'
import type { State } from './types'
import './hints.css'

/** The next gap is one he has fallen into. */
const fellThere = (s: State) => {
  const gap = nextGap(courseOf(s), s.x)
  return gap !== undefined && s.misses[courseOf(s).gaps.indexOf(gap)] > 0
}

/** `idle`: there is nothing for the key to do in this run. `again`: it shows although it has been used. */
const HINTS: { keys: string[]; codes: string[]; say: string; idle?: (s: State) => boolean; again?: (s: State) => boolean }[] = [
  { keys: ['W'], codes: ['KeyW', 'ArrowUp'], say: 'roll', idle: (s) => s.feel.rolls },
  { keys: ['A', 'D'], codes: ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'], say: 'keep your balance', idle: (s) => has(s, 'mouseWalks') },
  { keys: ['Space'], codes: ['Space'], say: 'hold, let go to jump', again: fellThere },
  { keys: ['S'], codes: ['KeyS', 'ArrowDown'], say: 'brake' },
]
/** Every key of the climb. */
export const PLAYS: ReadonlySet<string> = new Set(HINTS.flatMap((h) => h.codes))
const used = new Set<string>()

export function KeyHints({ s, on = true, className = '' }: { s: State; on?: boolean; className?: string }) {
  const [, setUsed] = useState(0)
  useEffect(() => {
    if (!on) return
    const down = (e: KeyboardEvent) => {
      if (!PLAYS.has(e.code) || used.has(e.code) || e.metaKey || e.ctrlKey || e.target instanceof HTMLInputElement) return
      used.add(e.code)
      setUsed(used.size)
    }
    window.addEventListener('keydown', down, true)
    return () => window.removeEventListener('keydown', down, true)
  }, [on])
  const rest = HINTS.filter((h) => !h.idle?.(s) && (h.again?.(s) || !h.codes.some((c) => used.has(c))))
  // In a fall and at the top there is nothing to press, and when only the brake is left, nobody needs it any more.
  if (!on || s.fall || s.goal || rest.every((h) => h.say === 'brake')) return null
  return <ul className={`roll-keys ${className}`}>
    {rest.map((h) => <li key={h.say} data-lies>{h.keys.map((k) => <kbd key={k}>{k}</kbd>)} {h.say}</li>)}
  </ul>
}
