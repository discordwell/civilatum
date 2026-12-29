import { along, atIn, box, hex, mix3, Sink, stamp, tube, WORLD, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, gold, ink, line, pink, puff, sides, tri, white } from '../../../roll/props/kit'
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
/** From the back to the front. No two sides are quite the same. */
const LUMPS: readonly Lump[] = [
  [-10, 8, 0, 8.5, 9, 12, CLOUD.base], ...both([-11, 5, 9, 6, 6, 6.5, CLOUD.base]), ...both([-5, 6, 15, 8, 6.6, 6, CLOUD.base]),
  [-1, 11.5, 0, 12, 12, 14, CLOUD.base], [-3, 19, -1, 8.5, 7.5, 9.5, CLOUD.light], [-1, 17, 8.4, 6.6, 6.4, 6.4, CLOUD.light], [0, 16, -9, 7, 7, 6.6, CLOUD.light],
  [-3, 23.6, -3, 5, 4.4, 5, CLOUD.rim], [-2, 22.6, 4, 4, 3.6, 4, CLOUD.rim], [2, 20.6, 0.5, 5, 4.6, 5.4, CLOUD.light],
  ...both([2, 8.4, 14.2, 8, 7.6, 6.6, CLOUD.light]), [6, 3.4, 14.6, 6.6, 4.2, 5.4, CLOUD.base], [6.6, 3, -15, 6.4, 3.8, 5, CLOUD.base],
  [8.6, 14.6, 0, 6.6, 7, 9.4, CLOUD.light],
]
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
export function storm(s: Sink, f = WORLD, pose: StormPose = ASLEEP, tick = 0): void {
  const { full } = pose
  const [up, out] = [1 + 0.075 * full, 1 + 0.035 * full]
  LUMPS.forEach(([x, y, z, rx, ry, rz, c], i) => {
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
  sides.forEach((k, i) => eye(s, at(f, [14.4, 13.4, k * 5.2], k * -0.2), open[i]!, look, k))
  for (const k of sides) put(s, at(f, [14.6, 17 + brow * 1.3, k * 5.4], k * -0.2, brow < 0 ? k * brow * 0.32 : 0), [0, 0, 0], [1.5, 0.95, 3.3], CLOUD.base)
}
const BUBBLE = unitPuff(16, hex(0xcfeaff), STUFF.gloss)

function eye(s: Sink, f: Frame, open: number, look: StormPose['look'], k: number): void {
  if (open > 0.02) {
    puff(s, f, [2.1, 2.5, 3.1], white, 14, 0, 7)
    const seen = at(f, [0, 0, 0], -look[0] * 0.42, 0, look[1] * 0.4)
    puff(s, at(seen, [1.65, 0, -k * 0.4]), [0.62, 1.35, 1.3], ink, 12, 1, 5)
    puff(s, at(seen, [2.2, 0.55, -k * 0.4 - 0.45]), [0.2, 0.38, 0.38], [1, 1, 1], 7, STUFF.flat)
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

/** The inside of its mouth: a cave 8 m wide, 5 high and 20 deep behind x = 17, with what it is made of; `s` gets its walls. */
export function gullet(s: Sink, f = WORLD, long = 20): void {
  const n = 12
  const ring = (x: number, k: number): V3[] => Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * (i / n)
    return atIn(f, [x, 5.1 * k * Math.sin(a) ** 0.75, Math.cos(a) * 4.5 * k])
  })
  const steps = 8
  for (let j = 0; j < steps; j++) {
    const [x0, x1] = [17 - (long * j) / steps, 17 - (long * (j + 1)) / steps]
    const [k0, k1] = [j, j + 1].map((q) => 1 + 0.55 * Math.sin((q / steps) * Math.PI) + (q % 2 ? 0.08 : 0)) as [number, number]
    const [a, b] = [ring(x0, k0), ring(x1, k1)]
    const c = mix3(gum, CLOUD.deep, 0.25 + 0.6 * (j / steps))
    for (let i = 0; i < n; i++) {
      const m = Math.PI * ((i + 0.5) / n)
      const inward: V3 = [-(f.y[0] * Math.sin(m) + f.z[0] * Math.cos(m)), -(f.y[1] * Math.sin(m) + f.z[1] * Math.cos(m)), -(f.y[2] * Math.sin(m) + f.z[2] * Math.cos(m))]
      s.quad(a[i]!, a[i + 1]!, b[i + 1]!, b[i]!, inward, c, 0)
    }
  }
  const back = ring(17 - long, 1)
  for (let i = 1; i < n; i++) tri(s, back[0]!, back[i]!, back[i + 1]!, f.x, CLOUD.deep)
}
/** Its tongue and its floor, on which one rolls. */
export function tongue(s: Sink, f = WORLD, long = 20): void {
  box(s, at(f, [17 - long / 2, -0.12, 0]), [long / 2, 0.14, 6.6], gum)
  for (let i = 0; i < 6; i++) puff(s, at(f, [16 - i * 1.7, -0.02, 0]), [1.5, 0.14 + 0.02 * i, 2.6 - i * 0.2], pink, 12, 0, 5)
}
