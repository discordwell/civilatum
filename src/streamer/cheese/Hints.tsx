import type { FC } from 'react'
import { Cap, Eek, useHands, type KeyName } from '../world/hands'
import { firstOf } from '../world/isle/first/state'
import { meOf } from '../world/places/runner/rival/state'
import type { State } from '../world/types'
import { climbOf, here } from './big'
import { clip } from './clip'
import type { Rules } from './game'
import type { Asks } from './hands'

/** Ticks: how long one only looks at him; after which he may lean, and jump, if one has not found it by oneself; and how long that stands there. */
const LOOKS = 75, LEANS = 200, JUMPS = 660, STAYS = 480

/** What to show now, until it has been done once. Nothing else is explained. */
export function asks(r: Rules, s: State): Asks | null {
  const m = r.film, friend = meOf(s)?.other
  // Side by side at the top of the road: whoever has played before is told too, for there nothing moves until he does.
  if (friend?.does === 'meets') return r.pause || s.tick - friend.since < LOOKS / 2 ? null : 'go'
  // In the climb something else has him in its hands.
  if (!m || r.pause || s.inside || s.held || climbOf(s)) return null
  if (!m.woke) return s.tick > LOOKS ? 'go' : null
  const since = s.tick - m.woke
  if (!m.went) return 'go'
  // And while he nearly falls no key does what it says (world/isle/first/near.ts).
  if (s.fall || firstOf(s)?.near) return null
  // On the road the first bend comes sooner.
  const leans = m.sent ? LEANS / 2 : LEANS
  if (!m.leaned && since > leans && since < leans + STAYS) return 'lean'
  return !m.jumped && since > JUMPS && since < JUMPS + STAYS ? 'jump' : null
}
const KEYS: Record<Asks, readonly KeyName[]> = { go: ['W'], lean: ['A', 'D'], jump: ['Space'] }

/** For keys and a pad, at the foot of the picture. Fingers have no such picture: their own stick shows it (hands.ts `ask`). */
export const Hints: FC<{ r: Rules; s: State }> = ({ r, s }) => {
  const hands = useHands(), what = asks(r, s)
  return what && hands !== 'fingers' ? <div className="cheese-hint" data-does={what}>{KEYS[what].map((k) => <Cap key={k} k={k} />)}</div> : null
}

/** What there is to press: the pause; and with fingers the squeak, for they have no key for it. */
export const Buttons: FC<{ r: Rules; press(key: string): void; squeak(): void; film(): void }> = ({ r, press, squeak, film }) => {
  const hands = useHands()
  const clips = clip()
  if (r.pause) return null
  return <div className="cheese-buttons">
    {here(r) && <button type="button" aria-label="Pause" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); press('p') }}><svg viewBox="0 0 24 24" aria-hidden><path d="M8 5v14M16 5v14" /></svg></button>}
    {clips && <button type="button" aria-label="Clip that" data-lit={clips.waiting() || undefined} tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); film() }}><svg viewBox="0 0 24 24" aria-hidden><path d="M3.5 10h17v9.5h-17zM3.5 10l1.4-5 14.6-1.6.6 3.2zM9 9l1.6-5M15 8.4L16.6 3.5" /></svg></button>}
    {clips && <clips.Ribbon press={film} />}
    {hands === 'fingers' && <button type="button" className="cheese-squeak" data-press aria-label="Squeak" tabIndex={-1} onPointerDown={squeak}><Eek /></button>}
  </div>
}
