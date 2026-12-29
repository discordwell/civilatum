// The lights behind the game: green, be thrilled; red, be furious. A game's big moment turns them on (light), the face is
// judged while they last, and chat says what it thinks of it.
import { HELD, lightLines } from '../../../content/lights'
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
  nonePerSec: 0.8, // lost, while it is neither, but for
  free: ['closed'] as readonly Cue[], // these: he has just won, and by himself
  wrongPerSec: 2.5, // lost, while it is the opposite one
  nailed: 0.6, // the right face for this share of it nails it
}

const FACE: Record<Feeling, Expr> = { happy: 'happy', angry: 'frustrated' }
const OPPOSITE: Record<Feeling, Expr> = { happy: 'frustrated', angry: 'happy' }

/**
 * How many have a word about the face he makes. In the lesson it is all there is on the stream and what he pulled it for,
 * and they have it once: before a camera a face comes and goes.
 */
const wordsFor = (l: Light, face: Light['face']): number =>
  l.cue !== 'lesson' ? 3 : l.rightSec > 0 ? 0 : face === 'right' ? 5 : 3

/** How much of the face he has to hold he has held, 0 to 1. Then it is nailed, and he may let go. */
export const heldFace = (l: Light): number => Math.min(1, l.rightSec / (LIGHTS.nailed * (LIGHTS.sec - LIGHTS.firstSec)))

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
  const nailed = heldFace(l) >= 1 || (l.judgedSec > 0 && l.rightSec / l.judgedSec >= LIGHTS.nailed)
  if (nailed && l.cue !== 'lesson') s.lights.today.nailed++
  emit(s, { type: 'lights/off', feeling: l.feeling, cue: l.cue, nailed })
}

function judge(s: GameState, l: Light, dt: number): void {
  const expr = s.senses.expr
  const face = expr === FACE[l.feeling] ? 'right' : expr === OPPOSITE[l.feeling] ? 'wrong' : 'none'
  const early = s.clock.sec - l.at < LIGHTS.firstSec
  if (face !== l.face) {
    const was = l.face
    l.face = face
    emit(s, { type: 'lights/face', feeling: l.feeling, cue: l.cue, face })
    if (face !== 'none') {
      // What somebody was about to say of the face before is no longer true.
      const { echoes } = s.chat
      s.chat.echoes = echoes.filter((e) => !lightLines(l, was).includes(e.text))
      echo(s, lightLines(l, face), wordsFor(l, face))
    }
  }
  const nailed = heldFace(l) >= 1
  if (face === 'right') l.rightSec += dt
  if (l.cue === 'lesson') return
  if (!nailed && heldFace(l) >= 1) echo(s, HELD[l.feeling], 3)
  if (early) return
  l.judgedSec += dt
  const none = nailed || LIGHTS.free.includes(l.cue) ? 0 : LIGHTS.nonePerSec
  bump(s, dt * (face === 'right' ? LIGHTS.rightPerSec : face === 'wrong' ? -LIGHTS.wrongPerSec : -none))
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
