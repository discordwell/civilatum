import { add, along, atIn, hex, mix3, mul, Sink, stamp, tube, unit, WORLD, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, gold, ink, line, pink, puff, sides, white } from '../../../roll/props/kit'
import { STUFF } from '../../types'

// The storm: a heap of violet cloud with a face. On the island it lies on its belly and sleeps; in Last Exit the same face is in the
// wall of cloud. It looks along +x, its right is +z, and it is 34 m deep, 40 wide and 28 high; its mouth is on the ground.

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
}
export const ASLEEP: StormPose = { full: 0, open: [0, 0], look: [0, 0], mouth: 1, brow: 0, bubble: 0 }

export const CLOUD = { deep: hex(0x3f2a68), base: hex(0x5b3a86), light: hex(0x7d58ad), rim: hex(0xa27fcb) }
const lid = hex(0x8f6cc0), blush = hex(0xb7588f), gum = hex(0x8a3560)

type Lump = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number, c: RGB]
const both = ([x, y, z, rx, ry, rz, c]: Lump): Lump[] => [[x, y, z, rx, ry, rz, c], [x, y, -z, rx, ry, rz, c]]
/** From the back to the front. No two sides are quite the same. The first one ends just behind the cave: farther ahead it hung in there. */
export const LUMPS: readonly Lump[] = [
  [-16.2, 8, 0, 5.4, 9, 12, CLOUD.base], ...both([-13.5, 5, 9.6, 5.5, 6, 6, CLOUD.base]), ...both([-5, 6, 15.6, 8, 6.6, 6, CLOUD.base]),
  [-1, 17.4, 0, 12, 8.4, 13, CLOUD.base], [-3, 20, -1, 8.5, 7, 9.5, CLOUD.light], [-1, 17, 8.4, 6.6, 6.4, 6.4, CLOUD.light], [0, 16, -9, 7, 7, 6.6, CLOUD.light],
  [-3, 24, -3, 5, 4.2, 5, CLOUD.rim], [-2, 23, 4, 4, 3.6, 4, CLOUD.rim], [2, 21, 0.5, 5, 4.6, 5.4, CLOUD.light],
  ...both([1.5, 8.6, 15.8, 8, 7.6, 6.2, CLOUD.light]), [7, 3.4, 15.4, 6.6, 4.2, 5.4, CLOUD.base], [7.6, 3, -15.8, 6.4, 3.8, 5, CLOUD.base],
  [8.8, 15.2, 0, 6.6, 7, 9.4, CLOUD.light],
]
/** All of it but its face, for whoever runs into it from behind, and for the eye: it is not hollow for either. Nothing of it reaches into the cave. */
export function stormSolid(s: Sink, f = WORLD): void {
  for (const [x, y, z, rx, ry, rz, c] of LUMPS) if (x < 8) puff(s, at(f, [x, y, z]), [rx * 0.94, ry * 0.94, rz * 0.94], c, 9)
}
const unitPuff = (n: number, c: RGB, stuff = 0): Sink => {
  const s = new Sink()
  puff(s, WORLD, [1, 1, 1], c, n, stuff)
  return s
}
const made = new Map<RGB, Sink>()
const lump = (c: RGB): Sink => {
  let s = made.get(c)
  if (!s) made.set(c, s = unitPuff(14, c))
  return s
}
const put = (s: Sink, f: Frame, [x, y, z]: V3, r: V3, c: RGB, yaw = 0, pitch = 0, roll = 0) => stamp(s, lump(c), at(f, [x, y, z], yaw, pitch, roll), r)

/** All of it but the inside of its mouth. */
export function storm(s: Sink, f = WORLD, pose: StormPose = ASLEEP, tick = 0, inside = false): void {
  const { full } = pose
  const [up, out] = [1 + 0.075 * full, 1 + 0.035 * full]
  // From within, its walls are all one sees.
  if (!inside) LUMPS.forEach(([x, y, z, rx, ry, rz, c], i) => {
    const own = 1 + 0.012 * Math.sin(tick * 0.02 + i * 1.7)
    put(s, f, [x * out, y * up, z * out], [rx * out * own, ry * up * own, rz * out * own], c)
  })
  stormFace(s, at(f, [0.9 * full, 0.8 * full, 0]), pose, tick)
}

/** Its face alone, 24 m wide and 20 high: cheeks, muzzle, nose, eyes. The mouth's middle is at x 16.4, on the ground. */
export function stormFace(s: Sink, f = WORLD, pose: StormPose = ASLEEP, tick = 0): void {
  const { full, open, look, mouth, brow, bubble } = pose
  const wide = 0.35 + 0.65 * mouth
  // What it breathes in goes into its cheeks.
  const fat = 1 + 0.13 * full
  for (const k of sides) {
    put(s, f, [10.6, 5.1, k * (9.4 + 0.3 * full)], [6.2 * fat, 5.4 * fat, 5.3 * fat], CLOUD.light)
    put(s, f, [15.2 * (1 + 0.01 * full), 5.6, k * (9.9 + 0.3 * full)], [1.6 * fat, 1.5 * fat, 2 * fat], blush)
    put(s, f, [13, 7.9 - (1 - mouth) * 2.4, k * 3], [4.5, 3.1, 4], CLOUD.light)
  }
  // Lips: a soft roll round the cave, and one below.
  const lip = Array.from({ length: 13 }, (_, i): V3 => {
    const a = Math.PI * (i / 12)
    return atIn(f, [16.7 + 0.5 * Math.sin(a), Math.max(0.1, (0.3 + 5.4 * mouth) * Math.sin(a) ** 0.8), Math.cos(a) * (4.7 * wide + 0.4)])
  })
  const flutter = full < 0.7 && full > 0.05 ? Math.sin(tick * 0.9) * 0.12 : 0
  tube(s, along(lip, (u) => 0.8 + 0.22 * Math.sin(u * Math.PI) + flutter * Math.sin(u * 9 + tick * 0.6), f.x), { c: blush, segs: 9 })
  put(s, f, [16.9, 0.1, 0], [1.6, 0.55, 4.6 * wide], blush)
  // The nose, with two holes and what hangs at one of them.
  put(s, f, [17.2, 9.3, 0], [2.3, 1.9 + 0.15 * full, 2.7 + 0.25 * full], CLOUD.rim)
  for (const k of sides) puff(s, at(f, [19.1, 8.7, 1 * k], 0.35 * -k), [0.34, 0.5, 0.42 + 0.12 * full], CLOUD.deep, 8)
  if (bubble > 0.05) {
    const b = at(f, [19.6 + bubble * 0.82, 8.5 - bubble * 0.35, 1.2 + bubble * 0.3])
    stamp(s, BUBBLE, b, bubble)
    puff(s, at(b, [0.55 * bubble, 0.5 * bubble, 0.4 * bubble]), [bubble * 0.16, bubble * 0.2, bubble * 0.16], [1, 1, 1], 7, STUFF.flat)
    puff(s, at(b, [0.75 * bubble, 0.16 * bubble, 0.5 * bubble]), [bubble * 0.07, bubble * 0.08, bubble * 0.07], [1, 1, 1], 6, STUFF.flat)
  }
  sides.forEach((k, i) => {
    const g = at(f, [14.4, 13.4, k * 5.2], k * -0.2)
    if (open[i]! > 0.02) return eye(s, g, open[i]!, look, k)
    // Shut it is always the same.
    if (!SHUT[i]!.n) eye(SHUT[i]!, WORLD, 0, look, k)
    stamp(s, SHUT[i]!, g)
  })
  // At rest its brows hang down outside, as a sleeper's do.
  for (const k of sides) put(s, at(f, [14.4, 17.5 + brow * 1.3, k * 5.2], k * -0.2, brow < 0 ? k * (0.2 + brow * 0.6) : k * 0.2), [0, 0, 0], [1.4, 0.8, 3], CLOUD.base)
}
const SHUT = [new Sink(), new Sink()]
const BUBBLE = unitPuff(16, hex(0xcfeaff), STUFF.gloss)

/** The white of its eye: half of its depth, height and width. */
const WHITE: V3 = [2.1, 2.5, 3.1]
/** A round spot that lies on the white wherever it looks, `size` times as far from its middle. In radians: how far round to its right and up, and half its size both ways. */
function spot(s: Sink, f: Frame, size: number, round: number, up: number, wide: number, high: number, c: RGB, stuff: number): void {
  const [n, rings] = [16, 3]
  const p = (i: number, j: number): [V3, V3] => {
    const [t, r] = [(i / n) * Math.PI * 2, j / rings]
    const [a, b] = [round + Math.cos(t) * wide * r, up + Math.sin(t) * high * r]
    const d: V3 = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]
    const [x, y, z] = [d[0] / WHITE[0], d[1] / WHITE[1], d[2] / WHITE[2]]
    return [atIn(f, [d[0] * WHITE[0] * size, d[1] * WHITE[1] * size, d[2] * WHITE[2] * size]), unit(add(add(mul(f.x, x), f.y, y), f.z, z))]
  }
  s.room(n * rings * 6)
  for (let i = 0; i < n; i++) for (let j = 0; j < rings; j++)
    for (const [u, v] of j ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const : [[0, 0], [1, 1], [0, 1]] as const) {
      const [o, m] = p(i + u, j + v)
      s.corner(...o, ...m, c, stuff)
    }
}

function eye(s: Sink, f: Frame, open: number, look: StormPose['look'], k: number): void {
  if (open > 0.02) {
    puff(s, f, WHITE, white, 14, 0, 7)
    const [round, up] = [look[0] * 0.42 - k * 0.13, look[1] * 0.4]
    spot(s, f, 1.03, round, up, 0.42, 0.55, ink, 1)
    spot(s, f, 1.05, round - 0.15, up + 0.22, 0.13, 0.16, [1, 1, 1], STUFF.flat)
  }
  // The lid is a shell a little bigger than the eye that rolls up.
  const g = at(f, [0, 0, 0], 0, 0, open * 1.95)
  half(s, g, [2.32, 2.72, 3.32], lid)
  if (open < 0.6) {
    // Shut, it is one long line that hangs down, with three lashes.
    const lash = Array.from({ length: 11 }, (_, i): V3 => {
      const u = i / 5 - 1
      const [y, z] = [-1.05 + 0.85 * u * u, u * 2.5]
      const x = 2.4 * Math.sqrt(Math.max(0, 1 - (y / 2.75) ** 2 - (z / 3.4) ** 2))
      return atIn(g, [x, y, z])
    })
    tube(s, along(lash, () => 0.2, f.x), { c: ink, segs: 6 })
    for (const u of [0.25, 0.62, 1]) {
      const z = u * 2.5 * k
      const y = -1.05 + 0.85 * u * u
      const x = 2.4 * Math.sqrt(Math.max(0, 1 - (y / 2.75) ** 2 - (z / 3.4) ** 2))
      line(s, g, [x, y, z], [x + 0.42, y - 0.62, z + 0.5 * k * u], 0.13, ink, 5)
    }
  }
}
/** The front and top of a shell: a lid. */
function half(s: Sink, f: Frame, [x, y, z]: V3, c: RGB) {
  const [n, rows] = [14, 7]
  const p = (i: number, j: number): { p: V3; n: V3 } => {
    const a = -Math.PI / 2 + (Math.PI * i) / n
    const b = -Math.PI / 2 + (Math.PI * j) / rows
    const d: V3 = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]
    return { p: atIn(f, [d[0] * x, d[1] * y, d[2] * z]), n: [f.x[0] * d[0] + f.y[0] * d[1] + f.z[0] * d[2], f.x[1] * d[0] + f.y[1] * d[1] + f.z[1] * d[2],
      f.x[2] * d[0] + f.y[2] * d[1] + f.z[2] * d[2]] }
  }
  s.room(n * rows * 6)
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++)
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) {
      const q = p(i + u, j + v)
      s.corner(...q.p, ...q.n, c, 0)
    }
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

/** The inside: from its lips back to where it is warm. Half as wide and as high as this, so many metres ahead of its middle. */
const INSIDE: readonly (readonly [x: number, wide: number, high: number])[] = [
  [17.2, 4.4, 5.2], [13, 4, 4.7], [10, 4.3, 5], [6.5, 6.6, 6.7], [2.5, 8.7, 8], [-2, 9.3, 8.6], [-6, 8.1, 7.6], [-9, 5.2, 5.6], [-10.6, 1.6, 2],
]
/** How much room there is at x: to each side, and up. */
export function roomAt(x: number): [wide: number, high: number] {
  let i = 1
  while (i < INSIDE.length - 1 && INSIDE[i]![0] > x) i++
  const [[x0, w0, h0], [x1, w1, h1]] = [INSIDE[i - 1]!, INSIDE[i]!]
  const u = Math.max(0, Math.min(1, (x0 - x) / (x0 - x1)))
  return [w0 + (w1 - w0) * u, h0 + (h1 - h0) * u]
}
/** Where the lamp stands: the walls are bright round it, as paint. */
export const HEARTH: V3 = [-5.4, 0, 3.6]
const glowAt = ([x, y, z]: V3): number => Math.max(0, 1 - Math.hypot(x - HEARTH[0], y - 2.2, z - HEARTH[2]) / 15)
const warm = (p: V3): RGB => {
  const u = glowAt(p)
  return u < 0.5 ? mix3(CLOUD.deep, gum, u * 2) : mix3(gum, hex(0xff9a5c), u * 2 - 1)
}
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
      for (const q of [a[i]!, a[i + 1]!, b[i + 1]!, a[i]!, b[i + 1]!, b[i]!]) s.corner(...atIn(f, q), ...inward, warm(q), STUFF.flat)
    }
  }
}
/** Its tongue and its floor, on which one rolls. */
export function tongue(s: Sink, f = WORLD): void {
  for (let j = 1; j < INSIDE.length; j++) {
    const [[x0, w0], [x1, w1]] = [INSIDE[j - 1]!, INSIDE[j]!]
    for (let k = 0; k < 6; k++) {
      const [u, v] = [k / 3 - 1, (k + 1) / 3 - 1]
      const p = (x: number, z: number): V3 => [x, 0.03, z]
      s.room(6)
      for (const q of [p(x0, u * w0), p(x0, v * w0), p(x1, v * w1), p(x0, u * w0), p(x1, v * w1), p(x1, u * w1)]) s.corner(...atIn(f, q), ...f.y, mix3(warm(q), hex(0x8a3560), 0.35), STUFF.flat)
    }
  }
  for (let i = 0; i < 6; i++) puff(s, at(f, [16.6 - i * 1.9, -0.02, 0]), [1.5, 0.15, 2.7 - i * 0.24], mix3(pink, gum, i / 7), 12, 0, 5)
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
