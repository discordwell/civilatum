import type { FC } from 'react'
import { Cap, useHands, type KeyName } from '../world/hands'
import { climbOf } from '../world/places/heap/gate'
import { meOf } from '../world/places/runner/rival/state'
import type { Shot, State } from '../world/types'
import { clip } from './clip'
import type { Rules } from './game'

/** Ticks: how long one only looks at him; after which he may lean, and jump, if one has not found it by oneself; and how long that stands there. */
const LOOKS = 75, LEANS = 200, JUMPS = 660, STAYS = 480

/** The key to show now, until it has been used once. Nothing else is explained. */
function asks(r: Rules, s: State): KeyName[] {
  const m = r.film, friend = meOf(s)?.other
  // Side by side at the top of the road: whoever has played before is told too, for there nothing moves until he does.
  if (friend?.does === 'meets') return r.pause || s.tick - friend.since < LOOKS / 2 ? [] : ['W']
  if (!m || r.pause || s.inside || s.held || climbOf(s)) return []
  if (!m.woke) return s.tick > LOOKS ? ['W'] : []
  const since = s.tick - m.woke
  if (!m.went) return ['W']
  if (s.fall) return []
  // On the road the first bend comes sooner.
  const leans = m.sent ? LEANS / 2 : LEANS
  if (!m.leaned && since > leans && since < leans + STAYS) return ['A', 'D']
  return !m.jumped && since > JUMPS && since < JUMPS + STAYS ? ['Space'] : []
}

/** Where the hands are that it is for: fingers have it under them, and for the others it stands under him. */
export const Hints: FC<{ r: Rules; s: State; shot: Shot }> = ({ r, s }) => {
  const hands = useHands()
  const keys = asks(r, s)
  return keys.length ? <div className="cheese-hint" data-hands={hands} data-does={keys[0] === 'Space' ? 'jump' : 'steer'}>{keys.map((k) => <Cap key={k} k={k} />)}</div> : null
}

/** What there is to press: the pause; and with fingers the squeak, for they have no key for it. */
export const Buttons: FC<{ r: Rules; press(key: string): void; squeak(): void; film(): void }> = ({ r, press, squeak, film }) => {
  const hands = useHands()
  const clips = clip()
  if (r.pause) return null
  return <div className="cheese-buttons">
    <button type="button" aria-label="Pause" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); press('p') }}><svg viewBox="0 0 24 24" aria-hidden><path d="M8 5v14M16 5v14" /></svg></button>
    {clips && <button type="button" aria-label="Clip that" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); film() }}><svg viewBox="0 0 24 24" aria-hidden><path d="M3.5 10h17v9.5h-17zM3.5 10l1.4-5 14.6-1.6.6 3.2zM9 9l1.6-5M15 8.4L16.6 3.5" /></svg></button>}
    {clips && <clips.Ribbon press={film} />}
    {hands === 'fingers' && <button type="button" className="cheese-squeak" aria-label="Squeak" tabIndex={-1} onPointerDown={squeak}><svg viewBox="0 0 24 24" aria-hidden><path d="M4 9.5v5h4l5 4.5V5L8 9.5zM16.5 9q2 3 0 6M19.5 6.5q3.8 5.5 0 11" /></svg></button>}
  </div>
}
