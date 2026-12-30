// The keys, shown until each has done something in the climb once on this page, and Space again before a gap he has fallen
// into: many only tap it. The roll page and the Roblox window both show them.
import { courseOf, nextGap } from './course'
import { has } from './state'
import type { Input, State } from './types'
import { Cap, useHands, type KeyName } from '../world/hands'
import './hints.css'

/** The next gap is one he has fallen into. */
const fellThere = (s: State) => {
  const gap = nextGap(courseOf(s), s.x)
  return gap !== undefined && s.misses[courseOf(s).gaps.indexOf(gap)] > 0
}

/** He has run into the same thing twice and has not come down from a jump since. */
const bumps = ({ moments }: State): boolean => {
  let n = 0
  for (let i = moments.length - 1; i >= 0; i--) {
    const { kind } = moments[i]!
    if (kind === 'land' || kind === 'fall') return false
    if (kind === 'bonk' && ++n === 2) return true
  }
  return false
}

interface Hint {
  keys: KeyName[]
  codes: string[]
  say: string
  /** The hands do it now. */
  does(i: Input): boolean
  /** There is nothing for the key to do in this run. */
  idle?(s: State): boolean
  /** It shows although it has been used. */
  again?(s: State): boolean
  /** Nothing else helps him now: it stands there alone, and large. */
  only?(s: State): boolean
}
const HINTS: readonly Hint[] = [
  { keys: ['W'], codes: ['KeyW', 'ArrowUp'], say: 'roll', does: (i) => (i.drive ?? 0) > 0, idle: (s) => s.feel.rolls },
  { keys: ['A', 'D'], codes: ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'], say: 'keep your balance', does: (i) => !!i.lean, idle: (s) => has(s, 'mouseWalks') },
  { keys: ['Space'], codes: ['Space'], say: 'hold, let go to jump', does: (i) => !!i.jump, again: (s) => fellThere(s) || bumps(s), only: bumps },
  { keys: ['S'], codes: ['KeyS', 'ArrowDown'], say: 'brake', does: (i) => (i.drive ?? 0) < 0 },
]
/** Every key of the climb. */
export const PLAYS: ReadonlySet<string> = new Set(HINTS.flatMap((h) => h.codes))
const used = new Set<Hint>()

/** A tick of the player's hands, whichever key was down first: one held on from the title counts, one that only woke him not. */
export function tried(s: State, i: Input) {
  if (!s.menu) for (const h of HINTS) if (h.does(i)) used.add(h)
}

/** What is still to be shown. */
export function hintsFor(s: State) {
  const now = HINTS.filter((h) => h.only?.(s))
  if (now.length) return now
  const rest = HINTS.filter((h) => !h.idle?.(s) && (h.again?.(s) || !used.has(h)))
  // At the top there is nothing left to press, and when only the brake is left, nobody needs it any more.
  return s.goal || rest.every((h) => h.say === 'brake') ? [] : rest
}

/** He tips: the key that saves him, until he has saved himself a few times. A newcomer pressed the other one on the last metres (2026-12-29). */
const SAVED = 4
const saving = (s: State): KeyName | null => (!s.peril || s.fall || s.goal || s.saves >= SAVED || has(s, 'controlsFlip') || has(s, 'mouseWalks') ? null : s.lean > 0 ? 'A' : 'D')

export function KeyHints({ s, on = true, className = '' }: { s: State; on?: boolean; className?: string }) {
  const save = on ? saving(s) : null
  return <>
    <Rest s={s} on={on} className={className} />
    {save && <Save k={save} />}
  </>
}
function Save({ k }: { k: KeyName }) {
  return useHands() === 'keys' ? <b key={k} className="roll-save" data-cover>{k}</b> : <Cap key={k} k={k} className="roll-save" data-cover />
}
function Rest({ s, on, className }: { s: State; on: boolean; className: string }) {
  const rest = on ? hintsFor(s) : []
  if (!rest.length) return null
  // While he falls no key does anything, and he may sit down where they stand: they keep the place and are not seen.
  return <ul className={`roll-keys ${className}${s.fall ? ' off' : ''}`}>
    {rest.map((h) => <li key={h.say} data-cover data-now={h.only?.(s) || undefined}>{h.keys.map((k) => <Cap key={k} k={k} />)} {h.say}</li>)}
  </ul>
}
