// The keys in the picture of the climb, where he is and when he needs them (tells.ts): the one that saves him stands on the side to which he has to lean, and Space under him goes down when his
// finger should. No word beside them: until 2026-12-31 there was a list of four in a corner, and a big D under him, and nobody knew which way that was. The roll page and the island show them.
import { onPicture } from './camera'
import { courseOf, floor } from './course'
import { clamp } from './math'
import { point } from './model'
import type { Tells } from './tells'
import type { Shot, State } from './types'
import { Cap, type KeyName } from '../world/hands'
import './hints.css'

/** Every key of the climb. */
export const PLAYS: ReadonlySet<string> = new Set(['KeyW', 'ArrowUp', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyS', 'ArrowDown'])

/** Metres from him along the way, and over his feet, at which the key that saves him stands: beside his face, for that is where one looks. */
const BESIDE = 2.35, HIGH = 2.5
/** And Space, so far under where he touches the way; and ticks for which it stands there, up, where he has let go of it. */
const UNDER = 1.5, STAYS = 34

export function KeyHints({ s, shot, tells }: { s: State; shot: Shot; tells: Tells }) {
  const { lean, much, down, space, bar } = tells, sprung = bar?.sprung ?? null, up = !space && sprung !== null && sprung < STAYS ? bar : null
  if (!lean && !space && !up) return null
  const c = courseOf(s)
  const at = (x: number, y: number, from = s.x, high = s.height) => {
    const { left, top } = onPicture(shot, point(c, from + x, high + y, s.z))
    return { left: `${(clamp(left, 0.06, 0.94) * 100).toFixed(2)}%`, top: `${(clamp(top, 0.08, 0.9) * 100).toFixed(2)}%` }
  }
  const key: KeyName = lean < 0 ? 'A' : 'D'
  return <div className="roll-keys">
    {lean !== 0 && <span key={key} className="roll-save" data-cover data-way={lean} data-now={down || undefined} style={{ ...at(lean * BESIDE, HIGH), scale: (0.55 + 0.45 * much).toFixed(3) }}><Cap k={key} /></span>}
    {space && <span className="roll-space" data-cover data-does={space} data-now={s.charge > 0 || undefined} style={at(0, -UNDER)}><Cap k="Space" /></span>}
    {up && <span className="roll-space" data-cover data-does="up" style={{ ...at(0, -UNDER, Math.min(s.x, up.to), floor(c, up.to)), opacity: clamp((STAYS - sprung!) / 10) }}><Cap k="Space" /></span>}
  </div>
}
