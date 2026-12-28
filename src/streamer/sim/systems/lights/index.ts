// The lights behind the game: green, be thrilled; red, be furious. A game's big moment turns them on (light), the face is
// judged while they last, and chat says what it thinks of it.
import { lightLines } from '../../../content/lights'
import type { GameState, System } from '../../types'
import { emit } from '../../util'
import { bump } from '../audience'
import { echo } from '../chat'
import type { Expr } from '../senses/types'
import type { Cue, Feeling, Light } from './types'

export const LIGHTS = {
  sec: 15, // (user, 2026-12-22) "will stay on for like 15 seconds"
  firstSec: 2, // "after the first you're penalized or rewarded": time to see it and pull the face
  rightPerSec: 2, // interest, while the face is the one asked for
  nonePerSec: 0.8, // lost, while it is neither
  wrongPerSec: 2.5, // lost, while it is the opposite one
  nailed: 0.6, // the right face for this share of it nails it
}

const FACE: Record<Feeling, Expr> = { happy: 'happy', angry: 'frustrated' }
const OPPOSITE: Record<Feeling, Expr> = { happy: 'frustrated', angry: 'happy' }

/** Turn the lights on for a big moment. A newer one takes over from the one that is on. */
export function light(s: GameState, feeling: Feeling, cue: Cue): void {
  if (s.clock.phase !== 'live') return
  if (s.lights.on) off(s)
  const at = s.clock.sec
  s.lights.on = { feeling, cue, at, until: cue === 'lesson' ? null : at + LIGHTS.sec, face: 'none', rightSec: 0, judgedSec: 0 }
  if (cue !== 'lesson') s.lights.today.cues++
  emit(s, { type: 'lights/on', feeling, cue })
}

/** The lesson is learned, or the moment is over. */
export function off(s: GameState): void {
  const l = s.lights.on
  if (!l) return
  s.lights.on = null
  const nailed = l.judgedSec > 0 && l.rightSec / l.judgedSec >= LIGHTS.nailed
  if (nailed && l.cue !== 'lesson') s.lights.today.nailed++
  emit(s, { type: 'lights/off', feeling: l.feeling, cue: l.cue, nailed })
}

/** What the face under the light gives or takes now, points of interest a second. */
export function lightRate(s: GameState): number {
  const l = s.lights.on
  if (!l || l.cue === 'lesson' || s.clock.sec - l.at < LIGHTS.firstSec) return 0
  return l.face === 'right' ? LIGHTS.rightPerSec : l.face === 'wrong' ? -LIGHTS.wrongPerSec : -LIGHTS.nonePerSec
}

function judge(s: GameState, l: Light, dt: number): void {
  const expr = s.senses.expr
  const face = expr === FACE[l.feeling] ? 'right' : expr === OPPOSITE[l.feeling] ? 'wrong' : 'none'
  const early = s.clock.sec - l.at < LIGHTS.firstSec
  if (face !== l.face) {
    l.face = face
    emit(s, { type: 'lights/face', feeling: l.feeling, cue: l.cue, face })
    if (l.cue !== 'lesson' && face !== 'none') echo(s, lightLines(l, face), 3)
  }
  if (early || l.cue === 'lesson') return
  l.judgedSec += dt
  if (face === 'right') l.rightSec += dt
  bump(s, dt * lightRate(s))
  // Nobody home after a few seconds: chat says so, once.
  if (face === 'none' && l.rightSec === 0 && l.judgedSec >= 3 && l.judgedSec - dt < 3) echo(s, lightLines(l, 'none'), 3)
}

export const lightsSystem: System = {
  id: 'lights',
  init(s) {
    s.lights = { on: null, today: { cues: 0, nailed: 0 } }
  },
  onGoLive(s) {
    s.lights = { on: null, today: { cues: 0, nailed: 0 } }
  },
  tick(s, dt) {
    const l = s.lights.on
    if (!l) return
    judge(s, l, dt)
    if (l.until !== null && s.clock.sec >= l.until) off(s)
  },
  onDayEnd(s) {
    s.lights.on = null
  },
}
