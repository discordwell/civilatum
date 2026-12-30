import { clamp, ease, mix } from '../../roll/math'
import { between, pair, toward, type Pose } from '../../roll/pose'
import { bodyOf as poise } from '../ride/body'
import { edgeOf } from '../ride/wheel'
import type { State, V3, Wheel } from '../types'
import { holds } from './arms'
import { FACES } from './faces'
import { age } from './leaps'

// He keeps it up. There is no switch in it: everything follows from how far he is over, from the key in the same tick, and from how fast it goes; and none of it ever stands
// still. A little: paws at his hips, small quick corrections. More: an arm goes up with it, the other presses down. All but over, and only then: everything thrown out.

/** The eye is behind him, and there his tail is: when he turns round it goes down, or it lies across his face. */
export const LOW = -0.75

/** How far over he is, 1 where it goes over by itself, to the right or to the left: the key counts before the cheese has moved. */
function over(s: State, r: Wheel): number {
  const lean = r.lean / edgeOf(s, r)
  return lean + 0.3 * poise(s).over * (1 - Math.min(1, Math.abs(lean)))
}
/** A hand that is never quite where it should be: quick, and slower. */
const quick = (t: number, i: number): number => 0.6 * Math.sin(t * 23 + i * 2.1) + 0.4 * Math.sin(t * 37 + i)
const slow = (t: number, i: number): number => 0.6 * Math.sin(t * 7.3 + i * 2.6) + 0.4 * Math.sin(t * 11.9 + i * 4)

export function balances(p: Pose, s: State, r: Wheel, eye: number) {
  const t = s.tick / 60, far = over(s, r), k = Math.abs(far), side = Math.sign(far) || 1
  const works = ease((k - 0.05) / 0.3), much = ease((k - 0.3) / 0.45)
  p.side = -r.lean * (0.3 + 0.28 * much) + poise(s).over * 0.34
  p.up -= 0.07 * works
  if (works) {
    // While it still goes he throws his arm after it, and lets it down on the way back.
    const goes = clamp(r.leanV * side * 0.24, -0.4, 0.5) * works, shakes = 0.05 + 0.08 * much
    const high = mix(-0.55, -0.12, works) + 1.0 * much + goes + 0.13 * works * slow(t, 0) + shakes * quick(t, 0)
    const low = mix(-0.55, -0.42, works) + 0.2 * much - goes * 0.5 + 0.13 * works * slow(t, 1) + shakes * quick(t, 1)
    holds(p, works * 0.92, eye, { left: side > 0 ? high : low, right: side > 0 ? low : high, far: mix(0.9, 1.2, much), tilt: r.lean + p.side })
    toward(p, works, { ...FACES.works, gaze: [4, -0.6, side * 1.4], ears: 0.25 + 0.5 * much, splay: 0.3 + 0.5 * much, lift: 0.28 * much, wag: 0.5 })
  }
  // Deep in a bend, and it holds: did you see that?
  const proud = ease((k - 0.42) / 0.14) * (1 - ease((k - 0.86) / 0.08)) * ease(1.3 - Math.abs(r.leanV) * 1.5) * clamp((Math.abs(r.v) - 5) / 2)
  toward(p, proud, { ...FACES.proud, wry: -0.5 * Math.sign(eye), yaw: eye * 0.2, turn: eye * 0.44, you: 1, ears: 0.1, lift: LOW })
  topples(p, r, eye, t)
}

/** All but over. He turns to whoever could help him, arms and one leg thrown out, and screams. */
function topples(p: Pose, r: Wheel, eye: number, t: number) {
  const u = ease(r.danger * 7)
  if (!u) return
  const side = Math.sign(r.lean) || 1, rock = Math.sin(t * 17), mill = Math.sin(t * 22), late = ease((r.danger - 0.55) * 3)
  const free = side > 0 ? 0 : 1
  toward(p, u, {
    ...FACES.scream, yaw: eye * 0.56, turn: eye * 0.42, roll: 0.06, nod: 0, cock: 0.1 * side + 0.05 * rock,
    side: -r.lean * 0.8 + 0.08 * rock, fore: 0, up: 0.72, ears: 1, splay: 1, shell: 0.09 + 0.05 * rock, slip: 0.1,
    // Down there it goes; and then at you.
    gaze: [1.5, -2, side * 3], you: ease(Math.sin(t * 5.2) * 2 + 0.9 + late),
    // Seen from behind his tail hangs down: up it would stand right before his face.
    curl: 0.14, lift: mix(0.45, -0.95, clamp((Math.abs(eye) - 1) / 0.6)) + clamp(r.leanV * side * 0.12, -0.15, 0.27), wag: 0.75 - 0.6 * late, feet: pair(0.02, 0.086, 0.21), toes: [0, 0],
  })
  const swing = 0.5 * mill * (1 - 0.6 * late), high = 0.7 + swing, low = 0.02 - swing
  holds(p, u, eye, { left: side > 0 ? high : low, right: side > 0 ? low : high, far: 1.26, back: 0, tilt: r.lean + p.side })
  const kick: V3 = [-0.3, 0.42 + 0.1 * rock, -side * 0.8]
  p.feet[free] = p.feet[free].map((v, i) => mix(v, kick[i]!, u)) as unknown as V3
  p.toes[free] = mix(p.toes[free], -0.69, u)
}

/** Saved. For a moment nothing moves; then he breathes out, to you, each time a little differently; unless he is at it again already. */
export function saved(p: Pose, s: State, r: Wheel, eye: number) {
  const since = age(s, 'save') / 60
  if (since > 1.15 || r.danger) return
  const free = 1 - ease((Math.abs(over(s, r)) - 0.45) / 0.25), near = Math.sign(-eye) || 1
  toward(p, free * (1 - ease((since - 0.1) / 0.06)), { ...FACES.alarm, ears: 1, you: 1 })
  const u = free * between(since, 0.1, 1.12, 0.14)
  if (!u) return
  const out = ease((since - 0.26) / 0.5)
  toward(p, u, { ...FACES.phew, cheeks: 1.2 * (1 - out), shut: 0.35 + 0.5 * Math.sin(Math.PI * out), smile: mix(-0.5, 0.1, out), pucker: 1 - 0.75 * ease((since - 0.8) / 0.25),
    yaw: eye * 0.26, turn: eye * 0.42, nod: 0.12 - 0.16 * out, cock: 0.12 * near, ears: -0.3, droop: 0.4 * out, you: 1, lift: LOW })
  p.up += (0.07 - 0.15 * out) * u
  const far = near > 0 ? 0 : 1, way = Math.round((s.tick - since * 60) / 7) % 3
  const paws = pair(0.12, -0.3 - 0.05 * out, 0.66)
  // The far paw on his heart, or up at the helmet that has slipped; or both just hang.
  if (way === 1) paws[far] = [0.46, 0.06 + 0.04 * Math.sin(since * 26), -near * 0.1]
  if (way === 2) {
    paws[far] = [0.12, 1.02, -near * 0.78]
    p.shell += 0.1 * u * Math.sin(Math.PI * out)
  }
  toward(p, u, { hands: paws, splay: 0 })
}
