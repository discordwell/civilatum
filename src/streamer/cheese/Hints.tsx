import type { FC } from 'react'
import { Cap, useHands, type KeyName } from '../world/hands'
import { climbOf } from '../world/places/heap/gate'
import type { Shot, State } from '../world/types'
import type { Rules } from './game'

/** Ticks: how long one only looks at him; after which he may lean, and jump, if one has not found it by oneself; and how long that stands there. */
const LOOKS = 75, LEANS = 200, JUMPS = 660, STAYS = 480

/** The key to show now, until it has been used once. Nothing else is explained. */
function asks(r: Rules, s: State): KeyName[] {
  const m = r.film
  if (!m || r.pause || s.inside || s.held || climbOf(s)) return []
  if (!m.woke) return s.tick > LOOKS ? ['W'] : []
  const since = s.tick - m.woke
  if (!m.went) return ['W']
  if (s.fall) return []
  if (!m.leaned && since > LEANS && since < LEANS + STAYS) return ['A', 'D']
  return !m.jumped && since > JUMPS && since < JUMPS + STAYS ? ['Space'] : []
}

/** Where the hands are that it is for: fingers have it under them, and for the others it stands under him. */
export const Hints: FC<{ r: Rules; s: State; shot: Shot }> = ({ r, s }) => {
  const hands = useHands()
  const keys = asks(r, s)
  return keys.length ? <div className="cheese-hint" data-hands={hands} data-does={keys[0] === 'Space' ? 'jump' : 'steer'}>{keys.map((k) => <Cap key={k} k={k} />)}</div> : null
}

/** What there is to press: the pause; and with fingers the squeak, for they have no key for it. */
export const Buttons: FC<{ r: Rules; press(key: string): void; squeak(): void }> = ({ r, press, squeak }) => {
  const hands = useHands()
  if (r.pause) return null
  return <div className="cheese-buttons">
    <button type="button" aria-label="Pause" tabIndex={-1} onClick={(e) => { e.currentTarget.blur(); press('p') }}><svg viewBox="0 0 24 24" aria-hidden><path d="M8 5v14M16 5v14" /></svg></button>
    {hands === 'fingers' && <button type="button" className="cheese-squeak" aria-label="Squeak" tabIndex={-1} onPointerDown={squeak}><svg viewBox="0 0 24 24" aria-hidden><path d="M4 9.5v5h4l5 4.5V5L8 9.5zM16.5 9q2 3 0 6M19.5 6.5q3.8 5.5 0 11" /></svg></button>}
  </div>
}
