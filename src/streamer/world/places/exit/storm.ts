import { atIn, hex, mix3, mul, type Sink, WORLD, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, gold, puff, sides } from '../../../roll/props/kit'
import { bubble as soap, CLOUD, EIGHT, HEARTH, INSIDE, LUMPS, stormEye, stormHeap, stormMask, stormThroat } from '../../cast/figures'
import { STUFF } from '../../types'

// The storm: a heap of violet cotton wool with a face (cast/figures/storm.ts says of what it is, this how it lies there and breathes). It looks along +x, its right is +z, and
// it is 34 m deep, 40 wide and 28 high; its mouth is on the ground.

export interface StormPose {
  /** 0 breathed out, 1 full. */
  full: number
  /** Its left eye and its right one: 0 shut, 1 wide open. */
  open: readonly [left: number, right: number]
  /** Where it looks: to its right, and up; -1 to 1. */
  look: readonly [right: number, up: number]
  /** 0 shut, 1 a cave of 8 x 5 m. */
  mouth: number
  /** -1 cross, 0 calm, 1 surprised. */
  brow: number
  /** The bubble at its nose: its size in metres. */
  bubble: number
  /** It is glad with somebody, and out of practice: 0 to 1, a mouth like a bowl from cheek to cheek, and none too straight. And how hard it laughs: its eyes go shut, its cheeks up. */
  glad?: number
  laughs?: number
}
export const ASLEEP: StormPose = { full: 0, open: [0, 0], look: [0, 0], mouth: 1, brow: 0, bubble: 0 }

const gum = hex(0x8a3560)

/** All of it but its face, for whoever runs into it from behind, and for the eye: it is not hollow for either. Nothing of it reaches into the cave. */
export function stormSolid(s: Sink, f = WORLD): void {
  for (const [x, y, z, rx, ry, rz] of LUMPS) if (x < 8) puff(s, at(f, [x, y, z]), [rx * 0.94, ry * 0.94, rz * 0.94], CLOUD.base, 9)
}
const sized = (g: Frame, x: number, y = x, z = x): Frame => ({ o: g.o, x: mul(g.x, x * EIGHT), y: mul(g.y, y * EIGHT), z: mul(g.z, z * EIGHT) })

/** Its face comes round to its right by so much, and so many metres out: its side is wider than its front, and its cheeks are not to be in it. */
const ROUND = { by: 1.42, out: 5.6 }
/** A cloud wears its face wherever it likes: where it is when it has come round by `u`, 0 to 1, wide awake. */
export function comesRound(f: Frame, pose: StormPose, u: number, glad = 0, laughs = 0): [face: Frame, pose: StormPose] {
  if (!u) return [f, pose]
  const mix = (a: number, b: number): number => a + (b - a) * u
  return [at(at(f, [0, 0, 0], -ROUND.by * u), [ROUND.out * u, 1.5 * u, 0]),
    { ...pose, open: [Math.max(pose.open[0], 1.22 * u), 1.22 * u], look: [mix(pose.look[0], 0.12), mix(pose.look[1], 0.05)], brow: Math.max(pose.brow, u * 0.9), mouth: mix(pose.mouth, 0.42), bubble: pose.bubble * (1 - u), glad, laughs }]
}
/** All of it. `lit`: how bright the lamp in it shines through. `face`: where it wears its face, if not in front. */
export function storm(s: Sink, f = WORLD, pose: StormPose = ASLEEP, tick = 0, inside = false, lit = 0.5, face = f): void {
  const { full } = pose, up = 1 + 0.075 * full, out = 1 + 0.035 * full
  // From within, its walls are all one sees. Its top heaves a little to one side and to the other, as it does on somebody who lies on his belly.
  if (!inside) stormHeap(s, f, [up, out], at(f, [-1 + 0.12 * Math.sin(tick * 0.02), 14 * up + 0.1 * Math.sin(tick * 0.02 + 1), 0.15 * Math.sin(tick * 0.013)], 0, 0.006 * Math.sin(tick * 0.017)), lit)
  stormFace(s, at(face, [0.9 * full, 0.8 * full, 0]), pose, tick, lit)
  // The lamp in there flickers with every breath.
  const glows = 1.25 + 0.2 * full + 0.04 * Math.sin(tick * 0.31) + 0.4 * Math.max(0, lit - 1)
  stormThroat(s, at(f, [0.5 * full, 0, 0]), 1 + 0.04 * full, glows)
  // Its face takes a short throat along, whole between its lips, for it does not lie on the ground there: else one sees the desert through its mouth.
  if (face !== f) {
    const { glad = 0 } = pose, bowl = GRIN.high * (0.12 + 0.88 * glad), shut = 0.3 + 5.4 * pose.mouth
    // Under a grin it hangs from the upper lip, and its upper half is behind that.
    const high = glad ? bowl * 1.86 : shut, mid = glad ? GRIN.top : shut / 2
    const { o, x, y, z } = at(face, [8.2 + 0.9 * full, 0.8 * full + mid, 0], 0, glad && GRIN.leans)
    stormThroat(s, { o, x: mul(x, 0.5), y: mul(y, high / 12), z: mul(z, glad ? 1.06 * (0.5 + 0.5 * glad) : 0.38 + 0.7 * pose.mouth) }, 1, glows)
  }
}

/** So many metres over the ground its upper lip lies when it grins, how deep the bowl under it is, and how crooked: it has not done this for years. */
const GRIN = { top: 6.1, high: 5, leans: 0.07 }
/** Its face alone, 24 m wide and 20 high: cheeks, muzzle, nose, eyes. The mouth's middle is at x 16.4, on the ground. */
export function stormFace(s: Sink, f = WORLD, pose: StormPose = ASLEEP, tick = 0, lit = 0.5): void {
  const { full, open, look, mouth, brow, bubble, glad = 0, laughs = 0 } = pose, wide = 0.35 + 0.65 * mouth, up = 1.5 * glad + 1.1 * laughs
  // What it breathes in goes into its cheeks, and as it goes out its lips flutter.
  const fat = 1 + 0.13 * full, flutter = full < 0.7 && full > 0.05 ? Math.sin(tick * 0.9) : 0
  // At rest its brows hang down outside, as a sleeper's do; surprised they are up, and level.
  const browOf = (k: number) => sized(at(f, [14.4, 17.5 + brow * (brow < 0 ? 1.3 : 0.6), k * 5.2], k * -0.2, k * (0.2 + brow * (brow < 0 ? 0.6 : -0.32))), 1)
  stormMask(s, {
    face: sized(f, 1), cheekR: sized(at(f, [10.6, 5.1 + up, 9.4 + 0.3 * full]), fat), cheekL: sized(at(f, [10.6, 5.1 + up, -9.4 - 0.3 * full]), fat), muzzle: sized(at(f, [13, 7.9 - (1 - mouth) * 2.4 + 1.6 * glad, 0]), 1),
    // The arch of its lips turned over is a grin.
    lip: glad ? sized(at(f, [16.9, GRIN.top, 0], 0, Math.PI + GRIN.leans), 1, (GRIN.high * (0.12 + 0.88 * glad)) / 5.7, 0.6 + 0.56 * glad)
      : sized(at(f, [16.7, 0, 0.04 * flutter]), 1 + 0.03 * flutter, (0.3 + 5.4 * mouth) / 5.7 * (1 - 0.02 * flutter), wide + 0.012 * flutter), nose: sized(at(f, [17.2, 9.3, 0]), 1, 1 + 0.07 * full, 1 + 0.09 * full), browR: browOf(1), browL: browOf(-1),
  }, lit)
  if (bubble > 0.05) soap(s, ((g) => ({ o: g.o, x: mul(g.x, bubble), y: mul(g.y, bubble), z: mul(g.z, bubble) }))(at(f, [19.6 + bubble * 0.82, 8.5 - bubble * 0.35, 1.2 + bubble * 0.3])))
  // Laughing it has them shut, and the bow of the lid stands on its head.
  if (laughs > 0.5) sides.forEach((k) => stormEye(s, at(f, [14.4, 13.8, k * 5.2], k * -0.2, Math.PI), -k, { shut: 1, seed: 5 }))
  else sides.forEach((k, i) => stormEye(s, at(f, [14.4, 13.4, k * 5.2], k * -0.2), k, { shut: Math.max(0, 1 - open[i]!, laughs), wide: Math.max(0, open[i]! - 1), gaze: [-look[0], look[1]], seed: 5 }))
}

/** A bolt from a to b, `fat` metres wide, broken as `seed` says. */
export function bolt(s: Sink, a: V3, b: V3, fat = 0.4, seed = 0): void {
  const n = 6
  let [px, py, pz] = a
  for (let i = 1; i <= n; i++) {
    const u = i / n
    const off = i < n ? (Math.sin(i * 12.9 + seed * 78.2) * 0.5 + Math.cos(i * 4.1 + seed)) * fat * 2.6 : 0
    const p = mix3(a, b, u)
    const [x, y, z] = [p[0] + off, p[1], p[2] + off * 0.6]
    const w = fat * (1 - u * 0.75)
    for (const [dx, dz] of [[w, 0], [0, w]] as const) {
      s.quad([px - dx, py, pz - dz], [px + dx, py, pz + dz], [x + dx * 0.8, y, z + dz * 0.8], [x - dx * 0.8, y, z - dz * 0.8], dx ? [0, 0, 1] : [1, 0, 0], gold, STUFF.flat)
    }
    ;[px, py, pz] = [x, y, z]
  }
}

/** How much room there is at x: to each side, and up. */
export function roomAt(x: number): [wide: number, high: number] {
  let i = 1
  while (i < INSIDE.length - 1 && INSIDE[i]![0] > x) i++
  const [[x0, w0, h0], [x1, w1, h1]] = [INSIDE[i - 1]!, INSIDE[i]!]
  const u = Math.max(0, Math.min(1, (x0 - x) / (x0 - x1)))
  return [w0 + (w1 - w0) * u, h0 + (h1 - h0) * u]
}
const glowAt = ([x, y, z]: V3): number => Math.max(0, 1 - Math.hypot(x - HEARTH[0], y - 2.2, z - HEARTH[2]) / 15)
const warm = (p: V3): RGB => {
  const u = glowAt(p)
  return u < 0.5 ? mix3(CLOUD.deep, gum, u * 2) : mix3(gum, hex(0xff9a5c), u * 2 - 1)
}
/** The walls in there, for whoever runs into them; one sees wool (stormThroat). */
export function gullet(s: Sink, f = WORLD): void {
  const n = 12
  const ring = ([x, wide, high]: readonly [number, number, number]): V3[] => Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * (i / n)
    const fold = i % 2 ? 1 : 0.95
    return [x, high * fold * Math.sin(a) ** 0.75, Math.cos(a) * wide * fold]
  })
  for (let j = 1; j < INSIDE.length; j++) {
    const [a, b] = [ring(INSIDE[j - 1]!), ring(INSIDE[j]!)]
    for (let i = 0; i < n; i++) {
      const m = Math.PI * ((i + 0.5) / n)
      const inward: V3 = [-(f.y[0] * Math.sin(m) + f.z[0] * Math.cos(m)), -(f.y[1] * Math.sin(m) + f.z[1] * Math.cos(m)), -(f.y[2] * Math.sin(m) + f.z[2] * Math.cos(m))]
      s.room(6)
      for (const q of [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!]) s.corner(...atIn(f, q), ...inward, CLOUD.deep, 0)
    }
  }
}
/** Its floor, on which one rolls: its tongue lies on it. */
export function floor(s: Sink, f = WORLD): void {
  for (let j = 1; j < INSIDE.length; j++) {
    const [[x0, w0], [x1, w1]] = [INSIDE[j - 1]!, INSIDE[j]!]
    for (let k = 0; k < 6; k++) {
      const [u, v] = [k / 3 - 1, (k + 1) / 3 - 1]
      // Wider than the walls stand: where it ended with them one saw the desert under their foot.
      const p = (x: number, z: number): V3 => [x, 0.03, z * 1.12]
      s.room(6)
      for (const q of [p(x0, u * w0), p(x0, v * w0), p(x1, v * w1), p(x0, u * w0), p(x1, v * w1), p(x1, u * w1)]) s.corner(...atIn(f, q), ...f.y, mix3(warm(q), hex(0x8a3560), 0.35), STUFF.flat)
    }
  }
}

// ---- how it breathes, the same for its face, for the wind and for whatever lies about

// Its snore is as long: in for 2.2 s, out from 2.6 s on (noise/cast.ts).
const T = { in: 2.2, hold: 0.4, out: 1.5, rest: 2.9 }
export const BREATH = T.in + T.hold + T.out + T.rest
/** `full`: 0 to 1. `flow`: below 0 it draws, above 0 it blows, at most 1. */
export function breathAt(seconds: number): { full: number; flow: number; t: number } {
  const t = ((seconds % BREATH) + BREATH) % BREATH
  const ease = (u: number) => u * u * (3 - 2 * u)
  if (t < T.in) return { t, full: ease(t / T.in), flow: -(Math.sin((t / T.in) * Math.PI) ** 0.7) }
  if (t < T.in + T.hold) return { t, full: 1, flow: 0 }
  const u = (t - T.in - T.hold) / T.out
  if (u < 1) return { t, full: 1 - ease(Math.min(1, u * 1.2)), flow: Math.sin(Math.min(1, u * 1.05) * Math.PI) ** 0.6 }
  return { t, full: 0, flow: 0 }
}
