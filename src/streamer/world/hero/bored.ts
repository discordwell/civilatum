import { clamp, ease } from '../../roll/math'
import { between, pair, toward, type Pose } from '../../roll/pose'
import type { V3 } from '../types'
import { FACES } from './faces'

const TAU = 2 * Math.PI
/** Paws that have to be somewhere: how much, and where, seen from the place he stands on. */
export interface Planted { u: number; paws: [V3, V3] }

/** Nobody steers. Seconds he has stood there: he looks about, at you, knocks on the cheese and listens, yawns, waits; and begins again. */
export function bored(p: Pose, still: number, eye: number): Planted | null {
  const a = still < 1.6 ? 0 : 1.6 + ((still - 1.6) % 12.6), near = Math.sign(-eye) || 1, breath = Math.sin(still * 2.6)
  p.cock = -0.05 * Math.sin(still * 2.3 + 0.6)
  p.up += 0.016 * breath
  toward(p, 1, { hands: pair(0.26, -0.1 + 0.02 * breath, 0.62), gaze: [5, 0.8, 0] })
  // To the one side, to the other, ears first.
  toward(p, between(a, 1.6, 3.1, 0.3), { turn: eye * 0.24, nod: 0.2, ears: 0.6, gaze: [3, 2.4, near * -2] })
  toward(p, between(a, 2.8, 4.4, 0.32), { turn: eye * 0.42, nod: 0.2, ears: 0.6, gaze: [1, 2, near * 5], brow: 0.2, arch: 0.4 })
  // At you.
  toward(p, between(a, 4.3, 6.6, 0.32), { ...FACES.calm, smile: 0.35, arch: 0.35 * between(a, 5.2, 5.8, 0.15), yaw: eye * 0.4, turn: eye * 0.52, nod: 0.1, cock: 0.16 * near, ears: 0.15 + 0.4 * between(a, 5.2, 5.8, 0.12), you: 1 })
  const knock = between(a, 6.9, 9.7, 0.34)
  let planted: Planted | null = null
  if (knock) {
    // His fist comes down on the rind beside his feet, three times and once more; between that he holds his ear to it.
    const beat = [7.5, 7.75, 8, 9.1].reduce((h, at) => Math.max(h, 1 - Math.abs(a - at) / 0.115), 0), fist: V3 = [-0.36, 0.01 + 0.3 * (1 - ease(beat)), near * 0.46]
    const other: V3 = [0.46, -0.03, near * 0.06], hears = between(a, 8.15, 9, 0.16)
    toward(p, knock, { ...FACES.calm, smile: -0.4, pucker: 0.3, arch: 0.3 * hears, yaw: eye * 0.44, hips: eye * 0.24, roll: -0.36, coil: 0.3, fore: -0.06, up: 0.5, turn: eye * (0.16 + 0.1 * hears), nod: -0.16 * (1 - hears) - 0.05 * beat, cock: 0.32 * near * hears,
      ears: 0.2 + 0.7 * hears, gaze: [-0.3, 0, near * 0.6], you: hears, splay: -1 })
    planted = { u: knock, paws: near > 0 ? [other, fist] : [fist, other] }
  }
  // Two thirds of a second, and all of it moves.
  const y = clamp((a - 10.2) / 0.74), yawn = Math.sin(Math.PI * y) ** 0.7
  if (y > 0 && y < 1) toward(p, yawn, { mouth: 1, shut: 1, low: 0.35, arch: 0.8, brow: 0.4, smile: -0.2, yaw: eye * 0.3, turn: eye * 0.36, nod: 0.42 * Math.sin(Math.PI * y), cock: 0.3 * Math.sin(TAU * y) * near, roll: 0.14 * yawn,
    ears: -0.8, up: p.up + 0.06, hands: pair(-0.1, 0.1 + 0.5 * yawn, 1.0), splay: 1, curl: 0.4 })
  // Well?
  toward(p, between(a, 11.2, 13.8, 0.3), { ...FACES.proud, shut: 0.28, wry: 0.6 * near, yaw: eye * 0.3, turn: eye * 0.5, nod: 0.02, cock: -0.14 * near, hands: pair(0.02, -0.28, 0.5), you: 1 })
  return planted
}
