import { atIn, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import type { Live } from '../../cast/craft/alive'
import { collar, daisy, oxen, straw, type Leg } from '../../cast/figures/ox'
import { daisySide, yawn } from '../../cast/habits'
import { at, sized } from './bake'

// The oxen of Trail West. They stand, walk, sit like a loaf of bread, lie flat with all four legs out, and look at things. On the
// wagon they sit on each other. An ox stands in the origin of his frame and faces +x; sitting, he lies on it.

/** Metres: how high his back is standing and sitting, and how far up the next one sits on him. */
export const OX = { back: 2.62, loaf: 1.62, on: 1.66, long: 4 } as const

export interface OxPose {
  /** Which of the herd (cast/figures/ox.ts, COATS); the first is Greg. */
  coat?: number
  /** 0 on his legs, 1 a loaf with his legs under him. */
  sit?: number
  /** 1: flat on his belly, legs out to all sides. Only a sitting one can. */
  flat?: number
  /** Where his head goes, in radians: to the left, nose up, and over to his right. */
  look?: number
  nod?: number
  tilt?: number
  /** 1: his head is down in the grass, or in the trough. */
  graze?: number
  /** -1 they hang, 0 as always, 1 up. */
  ears?: number
  /** How far his eyes are shut: 0.42 is how Greg looks at the world. */
  lids?: number
  /** Where his eyes go without his head: to his left, and up, -1 to 1. */
  gaze?: readonly [left: number, up: number]
  /** The jaw, 0 to 1 and back. */
  chew?: number
  /** Walking: where in his step he is (radians), and how long it is, 0 to 1. */
  step?: number
  stride?: number
  /** How far his tail swings, in radians. */
  tail?: number
  /** 1 as he is, 2 a ball. */
  fat?: number
  /** What only Greg has. */
  daisy?: boolean
  /** The collar with the bell: it was a scarf until 2026-12-31. */
  scarf?: boolean
  /** What the others chew. */
  straw?: boolean
  /** He sees somebody, blinks and breathes (cast/craft/alive.ts). */
  live?: Live
}

// ---- put together

const HIPS = [[-1.32, 0.6], [0.86, 0.58]] as const
const mix = (a: number, b: number, u: number): number => a + (b - a) * u

/** Where his head is: its middle, facing the way he looks. */
export function headOf(f: Frame, p: OxPose): Frame {
  const sit = p.sit ?? 0
  const low = Math.sin(p.step ?? 0) * 0.05 * (p.stride ?? 0)
  const [graze, nod] = [p.graze ?? 0, (p.nod ?? 0) - (p.graze ?? 0) * 0.95]
  const neck = at(f, [mix(0.92, 1.02, sit) + graze * 0.12, mix(1.95 + low, 1.2, sit) - (p.flat ?? 0) * 0.32 - graze * 0.42, 0], (p.look ?? 0) * 0.55, 0, nod * 0.6)
  return at(neck, [mix(0.86, 0.98, sit), mix(0.2, 0.22, sit), 0], (p.look ?? 0) * 0.45, p.tilt ?? 0, nod * 0.4)
}

/** One of his legs: standing, tucked under him, or out to the side. `front` or behind, `side` 1 to his right. */
function legOf(f: Frame, p: OxPose, front: boolean, side: number): Leg {
  const [sit, flat, fat, stride, step] = [p.sit ?? 0, p.flat ?? 0, p.fat ?? 1, p.stride ?? 0, p.step ?? 0]
  const [x, z] = front ? [0.86, 0.58] : [-1.32, 0.6], wide = side * z * mix(1, 1.4, fat - 1)
  if (flat > 0.5) {
    const [dx, dz] = [front ? 0.88 : -0.88, 0.48 * side], hip: V3 = [x + (front ? -0.35 : 0.35), 0.5, side * 0.7]
    const hoof = at(f, [hip[0] + dx * 1.35, 0.27, hip[2] + dz * 1.35], Math.atan2(-dz, dx), 0, Math.PI / 2 - 0.12)
    return { hip: atIn(f, hip), knee: atIn(f, [hip[0] + dx * 0.7, 0.42, hip[2] + dz * 0.7]), hoof }
  }
  // Two legs swing one way and two the other.
  const phase = step + (front ? Math.PI : 0) + (side > 0 ? Math.PI : 0), a = Math.sin(phase) * 0.6 * stride, lift = Math.max(0, Math.cos(phase)) * 0.24 * stride
  const u = Math.min(1, sit * 1.25), to = (stands: V3, sits: V3): V3 => atIn(f, [mix(stands[0], sits[0], u), mix(stands[1], sits[1], u), mix(stands[2], sits[2], u)])
  const o = to([x + Math.sin(a) * 1.3, lift, wide], front ? [1.55, 0.03, side * 0.5] : [-0.2, 0.03, side * 1.08])
  return {
    hip: to([x, 1.6, wide * 0.9], front ? [0.55, 0.62, side * 0.62] : [-1.2, 0.62, side * 0.66]),
    knee: to([x + Math.sin(a) * 0.55 + lift * (front ? 1.1 : -0.7), 0.8 + lift * 0.5, wide], front ? [1.05, 0.3, side * 0.62] : [-0.85, 0.42, side * 1.12]),
    hoof: { ...at(f, [0, 0, 0], 0, 0, (a * 0.9 - lift * 1.6) * (1 - u)), o },
  }
}

/** An ox, as cast/figures/ox.ts has made him. */
export function ox(s: Sink, f: Frame = WORLD, p: OxPose = {}): void {
  const [sit, flat, fat, stride, step] = [p.sit ?? 0, p.flat ?? 0, p.fat ?? 1, p.stride ?? 0, p.step ?? 0]
  // Sitting he is a loaf: lower, wider, his legs under him.
  const high = mix(1.5, 0.8 - flat * 0.24, sit) + Math.abs(Math.sin(step)) * 0.09 * stride + (fat - 1) * 0.3 * (1 - sit) + (fat - 1) * 0.72 * sit
  const mid = at(f, [-0.2, high, 0], 0, Math.sin(step) * 0.05 * stride)
  const body = sized(mid, [mix(1, 1.02, sit), mix(1, 0.72 - flat * 0.2, sit) * mix(1, 1.05, fat - 1) * (fat > 1 ? mix(1, 1.5, fat - 1) : 1), mix(1, 1.14 + flat * 0.12, sit) * mix(1, 1.6, fat - 1)])
  const rump = at(f, [-1.98, mix(1.95, 1.02 - flat * 0.4, sit), 0], p.tail ?? 0, 0, sit * 0.35)
  // Now and then one of the others yawns.
  const wide = p.live && !p.daisy ? yawn(p.live) : 0, chew = Math.max((p.chew ?? 0) * (1 - wide), wide * 2.6), shut = Math.max(p.lids ?? 0.42, wide)
  const { jaw } = oxen(s, {
    body, head: headOf(f, p), coat: p.coat ?? 0, chew, ears: p.ears ?? 0, live: p.live,
    legs: [legOf(f, p, true, 1), legOf(f, p, true, -1), legOf(f, p, false, 1), legOf(f, p, false, -1)],
    tail: [atIn(rump, [0.1, 0.05, 0]), atIn(rump, [-0.55, -0.25, 0]), atIn(rump, [-0.6 - 0.35 * flat, -1.02 * (1 - sit * 0.3) + 0.45 * flat, 0])],
    mien: { shut, wide: shut < 0.06 ? 0.7 : 0, gaze: p.gaze },
  })
  const graze = p.graze ?? 0
  if (p.scarf) collar(s, at(f, [mix(0.92, 1.12, sit), mix(1.95, 1.12, sit) - graze * 0.42, 0], (p.look ?? 0) * 0.55, 0, -0.27 + ((p.nod ?? 0) - graze) * 0.6), [Math.sin(step * 2) * 0.3 * stride, Math.sin(step) * 0.3 * stride])
  // From one corner of his mouth to the other: that is Greg.
  const side = p.live ? daisySide(p.live) : 1
  if (p.daisy) daisy(s, at(jaw, [0.24 + 0.2 * (1 - side * side), 0.14, 0.4 * side], -0.72 * side, 0, 0.26 - 0.49 * chew))
  else if (p.straw) straw(s, at(jaw, [0.22, 0.14, -0.42], 0.66, 0, 0.2 - 0.49 * chew))
}
