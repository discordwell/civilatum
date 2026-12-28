// Whether the mouse stays on. The top of the wheel pulls it back, softly; the wheel running off, the thunk and the keys push it
// about; and past the edge it slides, slowly enough to be saved.
import { placeAt, slopeAt } from './course'
import { note } from './state'
import { LEAN, TICK, WHEEL } from './tuning'
import type { RollState } from './types'

/** `push` is the key along the path, `gained` the speed that somebody gave or took. */
export function balance(s: RollState, push: number, gained: number): void {
  if (s.breaks.includes('walks')) {
    s.lean = s.leanV = 0
    return
  }
  const L = LEAN
  const low = s.held !== null
  const hold =
    L.hold * (low ? L.crouch : 1) * (push === 0 ? L.rest : 1) * (s.helped > 0 ? 1.4 : 1) * (s.ground ? 1 : 0.35)
  const r = s.lean / (push === 0 ? L.restEdge : L.edge)
  const fast = Math.abs(s.u)
  let v = s.leanV
  let pull: number
  let calm: number
  if (s.ground && placeAt(s.s).bend) {
    // A lean towards the viewer cannot be read, so a turn is where it catches its breath.
    pull = -L.hold * L.bend * s.lean
    calm = L.bendCalm
  } else if (Math.abs(r) > 1) {
    const out = Math.sign(r)
    const key = push * out
    const easy = low || s.helped > 0 ? 0.7 : 1
    // In the air it hangs on where it is: what becomes of it is decided when it lands.
    pull =
      out *
      (L.slip * easy - (key > 0 ? L.slipKey * key : s.helped > 0 ? 0 : L.slipWrong * key)) *
      (s.ground ? 1 : L.hang)
    calm = L.slipCalm
  } else {
    pull = -hold * s.lean * (1 - r * r) - push * L.key * (s.ground ? 1 : 0.6)
    calm = L.calm * (low ? 1.4 : 1)
    if (s.ground && s.scramble === 0) {
      if (push * s.u > 0)
        pull -=
          Math.sign(s.u) *
          L.over *
          Math.max(0, fast - WHEEL.legs + WHEEL.climb * Math.max(0, Math.sin(slopeAt(s.s)) * Math.sign(s.u)))
    }
  }
  // Hauling itself up over an edge is help, and help does not shake anybody.
  if (s.ground && s.scramble === 0) v -= gained * L.jolt * (Math.abs(r) > 1 ? 0.4 : 1)
  v += (pull - calm * v) * TICK
  s.leanV = v
  s.lean += v * TICK
  const far = Math.abs(s.lean)
  if (far > L.edge && s.worst <= L.edge) note(s, 'wobble', 1, s.lean)
  s.worst = Math.max(s.worst, far)
  if (far < L.saved && Math.abs(v) < 1.6) {
    if (s.worst > L.save) {
      s.saves++
      note(s, 'save', s.worst > 1.05 ? 4 : s.worst > 0.85 ? 3 : 2, s.worst)
    }
    s.worst = far
  }
}
