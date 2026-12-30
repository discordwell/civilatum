import { ease } from '../../roll/math'
import { between, pair, toward, type Pose } from '../../roll/pose'
import type { V3 } from '../types'
import { chance, FACES } from './faces'

const TAU = 2 * Math.PI
/** Paws that have to be somewhere: how much, and where, seen from the place he stands on. */
export interface Planted { u: number; paws: [V3, V3] }

/** Rolling along, and nothing happens: every few seconds he finds some small thing to do, for himself, and never the same twice running. `turns`: how far the cheese has rolled round. */
export function hums(p: Pose, t: number, eye: number, turns: number, much: number) {
  const n = Math.floor(t / 3.7), a = t - n * 3.7, u = much * between(a, 0.25, 3.3, 0.35), beat = Math.sin(turns * 2)
  if (u <= 0) return
  const which = (n + Math.floor(chance(Math.floor(n / 3)) * 4)) % 4
  // The tune the cheese plays (noise/): he whistles it.
  if (which === 0) toward(p, u, { ...FACES.whistles, nod: p.nod + 0.07 * beat, cock: p.cock + 0.09 * Math.sin(turns), ears: 0.2 + 0.2 * beat, up: p.up + 0.03 * beat })
  // Clouds.
  else if (which === 1) toward(p, u, { ...FACES.glad, mouth: 0.14, nod: 0.24, turn: eye * 0.42, gaze: [3, 5, 0], ears: 0.35 })
  // It is going well, isn't it? With his whole face, for a moment.
  else if (which === 2) toward(p, u * between(a, 0.5, 2.4, 0.3), { ...FACES.glad, turn: eye * 0.5, nod: 0.06, cock: 0.14 * Math.sign(eye), you: 1, ears: 0.4 })
  // Something smells.
  else toward(p, u, { ...FACES.calm, arch: 0.5, pucker: 0.3 + 0.25 * Math.sin(t * 19), nod: 0.14 + 0.03 * Math.sin(t * 19), turn: eye * 0.32, ears: 0.5, gaze: [4, 1.6, 0] })
}

/** Back on it after a fall, `t` ticks ago, with nothing to do yet: he shakes it off, sets the helmet straight, sees that you have seen it; and yawns, forty ticks, as if nothing had been. */
export function recovers(p: Pose, t: number, eye: number, stands: number) {
  if (t > 190) return
  const near = Math.sign(-eye) || 1, shakes = between(t, 2, 26, 5)
  toward(p, shakes, { ...FACES.ouch, grit: 0, dizzy: 0.5 * (1 - t / 26), turn: eye * 0.4 + 0.5 * Math.sin(t * 0.95), cock: 0.28 * Math.sin(t * 0.95 + 0.8), nod: -0.05, ears: -0.2, shell: 0.05 })
  const looks = between(t, 28, 92, 8), paws = pair(0.1, -0.24, 0.6)
  paws[near > 0 ? 0 : 1] = [0.14, 1.0, -near * 0.8]
  toward(p, looks, { ...FACES.sheepish, wry: 0.6 * near, yaw: eye * 0.24, turn: eye * 0.46, nod: 0.04, cock: -0.16 * near, ears: -0.25, you: 1 })
  toward(p, stands * between(t, 34, 70, 7), { hands: paws, slip: 0.12 * Math.sin(t * 0.5), shell: 0.05 })
  yawns(p, (t - 100) / 40, eye, stands)
}

/** `y`, 0 to 1, through a yawn: none of it stands still. */
function yawns(p: Pose, y: number, eye: number, much = 1) {
  if (y <= 0 || y >= 1) return
  const near = Math.sign(-eye) || 1, u = Math.sin(Math.PI * y) ** 0.7
  toward(p, u * much, { mouth: 1, shut: 1, low: 0.35, arch: 0.8, brow: 0.4, smile: -0.2, yaw: eye * 0.3, turn: eye * 0.4, nod: 0.42 * Math.sin(Math.PI * y), cock: 0.3 * Math.sin(TAU * y) * near, roll: 0.14 * u,
    ears: -0.8, droop: 0.4 * u, up: p.up + 0.06, hands: pair(-0.1, 0.1 + 0.5 * u, 1.0), splay: 1, curl: 0.4 })
}

/** Nobody steers. Seconds he has stood there: he looks about, at you, knocks on the cheese and listens, or whistles to it, yawns, waits; and begins again, not quite the same. */
export function bored(p: Pose, still: number, eye: number): Planted | null {
  const round = Math.floor(Math.max(0, still - 1.6) / 12.6), a = still < 1.6 ? 0 : 1.6 + ((still - 1.6) % 12.6), near = Math.sign(-eye) || 1, breath = Math.sin(still * 2.6)
  p.cock = -0.05 * Math.sin(still * 2.3 + 0.6)
  p.up += 0.016 * breath
  toward(p, 1, { hands: pair(0.26, -0.1 + 0.02 * breath, 0.62), gaze: [5, 0.8, 0] })
  // To the one side, to the other, ears first.
  toward(p, between(a, 1.6, 3.1, 0.3), { turn: eye * 0.24, nod: 0.2, ears: 0.6, gaze: [3, 2.4, near * -2] })
  toward(p, between(a, 2.8, 4.4, 0.32), { turn: eye * 0.42, nod: 0.2, ears: 0.6, gaze: [1, 2, near * 5], brow: 0.2, arch: 0.4 })
  // At you.
  toward(p, between(a, 4.3, 6.6, 0.32), { ...FACES.calm, smile: 0.35, arch: 0.35 * between(a, 5.2, 5.8, 0.15), yaw: eye * 0.4, turn: eye * 0.52, nod: 0.1, cock: 0.16 * near, ears: 0.15 + 0.4 * between(a, 5.2, 5.8, 0.12), you: 1 })
  // Every other time.
  const knock = round % 2 ? 0 : between(a, 6.9, 9.7, 0.34)
  if (round % 2) toward(p, between(a, 6.9, 9.9, 0.3), { ...FACES.whistles, yaw: eye * 0.2, turn: eye * (0.4 + 0.06 * Math.sin(a * 2.1)), nod: 0.12 + 0.07 * Math.sin(a * 8.4), cock: 0.1 * Math.sin(a * 4.2), up: p.up + 0.03 * Math.sin(a * 8.4), gaze: [3, 4, near * 2], ears: 0.3, hands: pair(-0.22, -0.3, 0.42) })
  let planted: Planted | null = null
  if (knock) {
    // His fist comes down on the rind beside his feet, three times and once more; between that he holds his ear to it.
    const beat = [7.5, 7.75, 8, 9.1].reduce((h, at) => Math.max(h, 1 - Math.abs(a - at) / 0.115), 0), fist: V3 = [0.02, 0.06 + 0.36 * (1 - ease(beat)), near * 0.6]
    const other: V3 = [0.5, -0.04, -near * 0.12], hears = between(a, 8.15, 9, 0.16)
    toward(p, knock, { ...FACES.calm, smile: -0.4, pucker: 0.3, arch: 0.3 * hears, yaw: eye * 0.44, hips: eye * 0.24, roll: -0.3, coil: 0.08, fore: -0.1, up: 0.62, turn: eye * (0.18 + 0.1 * hears), nod: -0.1 * (1 - hears) - 0.06 * beat, cock: 0.32 * near * hears,
      ears: 0.2 + 0.7 * hears, gaze: [0.1, 0, near * 0.7], you: hears, splay: -1 })
    planted = { u: knock, paws: near > 0 ? [other, fist] : [fist, other] }
  }
  yawns(p, (a - 10.2 - 0.5 * (round % 3)) / 0.72, eye)
  // Well?
  toward(p, between(a, 11.2, 13.8, 0.3), { ...FACES.proud, shut: 0.28, wry: 0.6 * near, yaw: eye * 0.3, turn: eye * 0.5, nod: 0.02, cock: -0.14 * near, hands: pair(0.02, -0.28, 0.5), you: 1 })
  return planted
}
