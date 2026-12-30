import { atIn, box, cross, hex, sub, unit, WORLD, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, blue, face, gold, ink, lathe, line, oak, orange, pink, puff, red, sides, tau, tri, violet, wheat, white } from '../../../roll/props/kit'
import { STUFF } from '../../types'
import { LAMP } from './luggage'

// What stands beside the road: the gantry with the title on it, the barrier at the end, a caravan, what a street has before
// its houses, and what grows and lies in the desert.

const steel = hex(0x7d8bab), roadGreen = hex(0x1f8a63), cactusGreen = hex(0x3d9a6b), rust = hex(0xd9603c), cream = hex(0xfff0d2)
const beige = hex(0xffe2ae)

/** Across a road that runs along x: a green sign, 11 x 3.4 m, on two legs, read by whoever comes from -x. As it is, a wagon with its tower goes through
 * below it; `y` is its middle, `aside` how far to the right that is, `high` and `wide` half its size. */
export const GANTRY = { y: 9.7, aside: 0, high: 1.7, wide: 5.5, out: -0.34, legs: 6.6 }
export function gantry(s: Sink, f = WORLD, how: Partial<typeof GANTRY> = {}) {
  const { y, aside, high, wide, legs } = { ...GANTRY, ...how }
  const top = y + 2.3
  for (const z of sides) {
    for (const x of sides) line(s, f, [0.45 * x, 0, legs * z], [0.35 * x, top, legs * z], 0.13, steel, 7, STUFF.metal)
    for (let i = 0; 2.35 + i * 1.55 < top; i++) line(s, f, [0.43 * sides[i % 2]!, 0.8 + i * 1.55, legs * z], [-0.4 * sides[i % 2]!, 2.35 + i * 1.55, legs * z], 0.055, steel, 4, STUFF.metal)
    block(s, at(f, [0, 0.25, legs * z]), [0.9, 0.25, 0.55], hex(0xb9a3c9), 0.06, STUFF.stone)
  }
  const [low, high2] = [y - 1.3, y + 1.4]
  for (const u of [low, high2]) for (const x of sides) line(s, f, [0.3 * x, u, -legs], [0.3 * x, u, legs], 0.09, steel, 6, STUFF.metal)
  for (let i = 0; i < 12; i++) line(s, f, [0.3, i % 2 ? low : high2, -legs + i * 1.1], [0.3, i % 2 ? high2 : low, -legs + (i + 1) * 1.1], 0.045, steel, 4, STUFF.metal)
  block(s, at(f, [-0.22, y, aside]), [0.1, high, wide], white, 0.08, STUFF.metal)
  block(s, at(f, [-0.26, y, aside]), [0.085, high - 0.12, wide - 0.12], roadGreen, 0.06, STUFF.flat)
  for (const k of [-1, 0, 1]) {
    const z = aside + k * wide * 0.62
    // Over the sign: below it the eye goes through behind him, and they hung right before it.
    line(s, f, [-0.3, y + high - 0.1, z], [-1.3, y + high + 0.4, z], 0.05, ink, 5, STUFF.metal)
    puff(s, at(f, [-1.35, y + high + 0.33, z]), [0.2, 0.12, 0.34], LAMP, 7, STUFF.glow)
  }
}
export function gantrySolid(s: Sink, f = WORLD) {
  for (const z of sides) box(s, at(f, [0, 6, GANTRY.legs * z]), [0.55, 6, 0.4], steel)
}

/** Across the last metre of a road along x, 10 m wide: one half still stands. */
export function barrier(s: Sink, f = WORLD) {
  for (const z of [-3.9, -1.5, 1.2, 3.8]) for (const x of sides) line(s, f, [0.4 * x, 0, z], [0, 1.25, z], 0.07, steel, 5, STUFF.metal)
  for (const [z, long, tilt] of [[-2.7, 1.75, 0], [2.5, 1.75, 0.13]] as const) {
    const bar = at(f, [-0.1, 1.05, z], 0, tilt)
    block(s, bar, [0.06, 0.24, long], white, 0.03, STUFF.metal)
    for (let i = 0; i < 5; i++) {
      const c = -long + 0.35 + i * 0.7
      const p = (y: number, w: number) => atIn(bar, [-0.066, y, c + w])
      face(s, p(-0.24, -0.25), p(-0.24, 0), p(0.24, 0.25), p(0.24, 0), red, STUFF.gloss)
    }
    for (const e of sides) puff(s, at(bar, [0, 0.4, e * (long - 0.3)]), [0.13, 0.17, 0.13], orange, 8, STUFF.glow)
  }
}

/** 5 x 2.4 x 3 m, its door on +z. */
export function caravan(s: Sink, f = WORLD) {
  for (const z of sides) lathe(s, at(f, [0.2, 0.42, 1.05 * z], 0, z * tau / 4), [[-0.12, 0.42], [0.14, 0.42, white], [0.14, 0.2]], ink, 12, STUFF.rubber)
  block(s, at(f, [0, 1.62, 0]), [2.5, 1.2, 1.2], cream, 0.45, STUFF.gloss)
  block(s, at(f, [0, 1.12, 0]), [2.53, 0.24, 1.23], hex(0xe0b04a), 0.2, STUFF.gloss)
  for (const z of sides) for (const x of z > 0 ? [-1.35] : [-1.3, 1.1]) {
    box(s, at(f, [x, 1.95, 1.205 * z]), [0.62, 0.4, 0.02], hex(0x6d4fa0), STUFF.metal)
    box(s, at(f, [x, 1.95, 1.215 * z]), [0.54, 0.32, 0.02], LAMP, STUFF.glow)
    for (const e of sides) tri(s, atIn(f, [x + 0.54 * e, 2.27, 1.24 * z]), atIn(f, [x, 2.27, 1.24 * z]), atIn(f, [x + 0.54 * e, 1.7, 1.24 * z]), z > 0 ? f.z : [-f.z[0], -f.z[1], -f.z[2]], pink, STUFF.cloth)
  }
  box(s, at(f, [0.9, 1.45, 1.21]), [0.46, 0.95, 0.025], hex(0xe0b04a), STUFF.metal)
  puff(s, at(f, [0.62, 1.4, 1.25]), [0.05, 0.05, 0.04], ink, 6, STUFF.metal)
  block(s, at(f, [0.9, 0.2, 1.55]), [0.5, 0.07, 0.25], oak, 0.02, STUFF.wood)
  line(s, f, [2.4, 0.62, 0.5], [3.4, 0.5, 0], 0.06, steel, 5, STUFF.metal)
  line(s, f, [2.4, 0.62, -0.5], [3.4, 0.5, 0], 0.06, steel, 5, STUFF.metal)
  line(s, f, [3.3, 0.5, 0], [3.3, 0, 0], 0.05, steel, 5, STUFF.metal)
  // The awning, held up by two poles that do not agree.
  for (let i = 0; i < 6; i++) {
    const [x0, x1] = [-0.4 + i * 0.5, 0.1 + i * 0.5]
    const p = (x: number, u: number): V3 => atIn(f, [x, 2.62 - u * 0.5 - (x + 0.4) * 0.04, 1.15 + u * 2])
    for (const k of sides) {
      const by = (q: V3): V3 => [q[0] + f.y[0] * k * 0.012, q[1] + f.y[1] * k * 0.012, q[2] + f.y[2] * k * 0.012]
      s.quad(by(p(x0, 0)), by(p(x1, 0)), by(p(x1, 1)), by(p(x0, 1)), [f.y[0] * k, f.y[1] * k, f.y[2] * k], i % 2 ? white : orange, STUFF.cloth)
    }
  }
  line(s, f, [-0.4, 0, 3.15], [-0.4, 2.12, 3.15], 0.05, wheat, 5, STUFF.metal)
  line(s, f, [2.75, 0, 3.1], [2.6, 2, 3.15], 0.05, wheat, 5, STUFF.metal)
}
export const caravanSolid = (s: Sink, f = WORLD): void => box(s, at(f, [0, 1.45, 0]), [2.5, 1.4, 1.2], cream)

export function table(s: Sink, f = WORLD) {
  lathe(s, f, [[0, 0.3], [0.05, 0.3]], ink, 8, STUFF.metal)
  line(s, f, [0, 0, 0], [0, 0.95, 0], 0.05, steel, 5, STUFF.metal)
  lathe(s, f, [[0.95, 0.72], [1.01, 0.72]], white, 14, STUFF.metal)
  // A pot that is never empty and a cup that is never full.
  puff(s, at(f, [0.18, 1.2, 0.1]), [0.22, 0.19, 0.22], blue, 9, 1)
  line(s, f, [0.34, 1.18, 0.1], [0.52, 1.32, 0.1], 0.04, blue, 5, STUFF.gloss)
  lathe(s, at(f, [-0.3, 1.01, -0.16]), [[0, 0.07], [0.15, 0.12], [0.15, 0.09]], white, 8, 1, 'none')
}

// ---- before the houses

export function letterbox(s: Sink, f = WORLD, tint: RGB = red) {
  line(s, f, [0, 0, 0], [0, 1.15, 0], 0.07, oak, 6, STUFF.wood)
  block(s, at(f, [0, 1.38, 0]), [0.42, 0.22, 0.22], tint, 0.1, 1)
  box(s, at(f, [0.43, 1.4, 0]), [0.01, 0.03, 0.14], ink, STUFF.metal)
  box(s, at(f, [0.05, 1.68, 0.235], 0, 0, 0.1), [0.03, 0.2, 0.012], gold, STUFF.metal)
}
export function dustbin(s: Sink, f = WORLD) {
  lathe(s, f, [[0, 0.42], [1.05, 0.5], [1.1, 0.54], [1.16, 0.54], [1.3, 0.2]], steel, 12, STUFF.metal, 'top')
  for (const y of [0.35, 0.7]) lathe(s, at(f, [0, y, 0]), [[0, 0.475], [0.05, 0.48]], ink, 12, STUFF.metal, 'none')
  box(s, at(f, [0, 1.36, 0]), [0.18, 0.04, 0.04], ink, STUFF.metal)
}

/** For the left of the road: white wood, a tower, a bell that swings by `ring` radians. 9 x 6 m, 13 high; its door at +x. */
export function church(s: Sink, f = WORLD, ring = 0) {
  block(s, at(f, [-0.6, 2.2, 0]), [3.9, 2.2, 2.9], white, 0.05)
  gable(s, at(f, [-0.6, 4.4, 0]), 4.2, 3.4, 2.6, violet, white)
  block(s, at(f, [3.1, 4, 0]), [1.3, 4, 1.3], white, 0.05)
  for (const z of sides) for (const x of sides) box(s, at(f, [3.1 + 1.1 * x, 8.9, 1.1 * z]), [0.16, 0.95, 0.16], white)
  spire(s, at(f, [3.1, 9.8, 0]), 1.55, 3.2, violet)
  lathe(s, at(f, [3.1, 9.7, 0], 0, 0, ring), [[0, 0.1], [-0.2, 0.32], [-0.75, 0.42], [-0.95, 0.6]], gold, 12, 1, 'none')
  box(s, at(f, [4.42, 1.3, 0]), [0.04, 1.3, 0.75], oak)
  lathe(s, at(f, [4.42, 4.6, 0], 0, 0, -tau / 4), [[0, 0.7], [0.05, 0.7]], LAMP, 14, STUFF.glow, 'top')
  for (const z of sides) for (const x of [-3, -0.8, 1.2]) box(s, at(f, [x, 2.3, 2.92 * z]), [0.38, 1.05, 0.03], LAMP, STUFF.glow)
}
/** A roof with two gables: half its length along x, half its width along z, its height. */
export function gable(s: Sink, f: typeof WORLD, long: number, wide: number, high: number, tint: RGB, wall: RGB) {
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  for (const z of sides) {
    const n = unit(cross(sub(p(0, high, 0), p(0, 0, z * wide)), z > 0 ? [-f.x[0], -f.x[1], -f.x[2]] : f.x))
    const up = n[0] * f.y[0] + n[1] * f.y[1] + n[2] * f.y[2] < 0 ? [-n[0], -n[1], -n[2]] as V3 : n
    s.quad(p(-long, 0, z * wide), p(long, 0, z * wide), p(long, high, 0), p(-long, high, 0), up, tint, 0)
    // Its edge, so that it is as thick as a roof.
    s.quad(p(-long, -0.24, z * wide), p(long, -0.24, z * wide), p(long, 0, z * wide), p(-long, 0, z * wide), z > 0 ? f.z : [-f.z[0], -f.z[1], -f.z[2]], tint, 0)
  }
  for (const x of sides) {
    const n: V3 = x > 0 ? f.x : [-f.x[0], -f.x[1], -f.x[2]]
    tri(s, p((long - 0.35) * x, -0.1, -wide + 0.4), p((long - 0.35) * x, -0.1, wide - 0.4), p((long - 0.35) * x, high - 0.3, 0), n, wall)
    for (const z of sides) s.quad(p(long * x, 0, z * wide), p(long * x, -0.24, z * wide), p(long * x, high - 0.3, 0), p(long * x, high, 0), n, tint, 0)
  }
  s.quad(p(-long, -0.24, -wide), p(long, -0.24, -wide), p(long, -0.24, wide), p(-long, -0.24, wide), [-f.y[0], -f.y[1], -f.y[2]], tint, 0)
}
function spire(s: Sink, f: typeof WORLD, r: number, high: number, tint: RGB) {
  const top = atIn(f, [0, high, 0])
  for (let i = 0; i < 4; i++) {
    const [a, b] = [(tau * i) / 4 + tau / 8, (tau * (i + 1)) / 4 + tau / 8]
    const [p, q] = [a, b].map((t) => atIn(f, [Math.cos(t) * r * 1.41, 0, Math.sin(t) * r * 1.41])) as [V3, V3]
    const m = (a + b) / 2
    tri(s, p, q, top, unit([f.x[0] * Math.cos(m) + f.z[0] * Math.sin(m) + f.y[0] * 0.5, f.x[1] * Math.cos(m) + f.z[1] * Math.sin(m) + f.y[1] * 0.5,
      f.x[2] * Math.cos(m) + f.z[2] * Math.sin(m) + f.y[2] * 0.5]), tint)
  }
  box(s, f, [r, 0.05, r], tint)
  line(s, f, [0, high - 0.2, 0], [0, high + 0.9, 0], 0.05, gold, 5)
}

// ---- the desert

export function cactus(s: Sink, f = WORLD, model = 0, far = false) {
  const arm = (a: V3, b: V3, c: V3, r: number) => {
    if (far) {
      line(s, f, a, b, r, cactusGreen, 4)
      return line(s, f, b, c, r, cactusGreen, 4)
    }
    line(s, f, a, b, r, cactusGreen, 8)
    puff(s, at(f, b), [r, r, r], cactusGreen, 8)
    line(s, f, b, c, r, cactusGreen, 8)
    puff(s, at(f, c), [r, r * 1.2, r], cactusGreen, 8)
  }
  const high = [4.4, 3.1, 1.5][model]!
  const r = [0.5, 0.42, 0.62][model]!
  lathe(s, f, [[-0.3, r * 0.9], [0, r * 0.95], [high * 0.5, r * 1.05], [high * 0.9, r * 0.95], [high + r * 0.5, r * 0.5]], cactusGreen, far ? 5 : 10, 0, 'top')
  if (!far) puff(s, at(f, [0, high * 0.96, 0]), [r * 0.94, r * 0.7, r * 0.94], cactusGreen, 10)
  // Ribs: a lighter stripe, so that it is no green post.
  if (!far) for (let i = 0; i < 5; i++) {
    const g = at(f, [0, 0, 0], (tau * i) / 5 + 0.3)
    box(s, at(g, [r * 1.01, high * 0.48, 0]), [0.03, high * 0.42, 0.05], hex(0x62bd84))
  }
  if (model === 0) {
    arm([0, 1.7, 0], [0, 1.9, 1.15], [0, 3.2, 1.2], 0.3)
    arm([0, 2.3, 0], [0.1, 2.4, -1], [0.1, 3.5, -1.05], 0.26)
  }
  if (model === 1) arm([0, 1.3, 0], [0, 1.35, -0.95], [0, 2.2, -1], 0.24)
  if (far) return
  for (const [x, z] of model === 2 ? [[0.2, 0.1], [-0.2, 0.25], [0, -0.25]] : [[0.1, 0]]) {
    puff(s, at(f, [x!, high + r * 0.6, z!]), [0.17, 0.13, 0.17], pink, 7)
    puff(s, at(f, [x!, high + r * 0.6 + 0.1, z!]), [0.08, 0.06, 0.08], gold, 6)
  }
}
export const cactusSolid = (s: Sink, f = WORLD, model = 0): void => line(s, f, [0, -0.3, 0], [0, [4.4, 3.1, 1.6][model]!, 0], [0.5, 0.42, 0.6][model]!, cactusGreen, 6)

/** A flat-topped rock in its layers, about 3 m wide and 2.4 high. */
export function rock(s: Sink, f = WORLD, model = 0) {
  const layers: readonly (readonly [number, number, RGB])[] = [[-0.6, 1.7, rust], [0.5, 1.62, rust], [0.62, 1.42, hex(0xf08a55)], [1.3, 1.36, hex(0xf08a55)],
    [1.4, 1.5, rust], [1.95, 1.4, hex(0xffb074)], [2.1, 1.15, hex(0xffb074)]]
  const n = 9
  const ring = ([y, r]: readonly [number, number, RGB]) => Array.from({ length: n }, (_, k): V3 => {
    const a = (tau * k) / n
    const w = r * (1 + 0.16 * Math.sin(k * 2.7 + model * 1.9) + 0.1 * Math.sin(k * 4.1 + model))
    return atIn(f, [Math.cos(a) * w * (model % 2 ? 1.35 : 1), y, Math.sin(a) * w])
  })
  for (let i = 0; i < layers.length - 1; i++) {
    const [a, b] = [ring(layers[i]!), ring(layers[i + 1]!)]
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n
      const nrm = unit(cross(sub(b[k]!, a[k]!), sub(a[q]!, a[k]!)))
      s.quad(a[k]!, a[q]!, b[q]!, b[k]!, nrm, layers[i]![2], 0)
    }
  }
  const top = ring(layers.at(-1)!)
  const mid = atIn(f, [0, 2.14, 0])
  for (let k = 0; k < n; k++) tri(s, mid, top[k]!, top[(k + 1) % n]!, f.y, hex(0xffb074))
}
export const rockSolid = (s: Sink, f = WORLD): void => lathe(s, f, [[-0.6, 1.7], [0.55, 1.65], [0.62, 1.42], [1.95, 1.42], [2.1, 1.2]], rust, 8, 0, 'top')

/** A dry bush that rolls: a ball of it, its middle at the origin. */
export function tumbleweed(s: Sink, f = WORLD) {
  const twig = [hex(0xb9783f), hex(0xd99a55), hex(0x935a36)]
  for (let i = 0; i < 16; i++) {
    const g = at(f, [0, 0, 0], i * 2.4, i * 1.7, i * 0.9)
    const pts = Array.from({ length: 6 }, (_, k): V3 => {
      const a = (k / 5) * 3.6
      return [Math.cos(a) * 0.62, Math.sin(a) * 0.6, Math.sin(k * 2 + i) * 0.16]
    })
    for (let k = 1; k < pts.length; k++) line(s, g, pts[k - 1]!, pts[k]!, 0.03, twig[i % 3]!, 3)
  }
}

/** The bones of something that did not wait. */
export function skull(s: Sink, f = WORLD) {
  puff(s, at(f, [0, 0.42, 0]), [0.36, 0.34, 0.4], beige, 9)
  block(s, at(f, [0.42, 0.24, 0], 0, 0, -0.25), [0.34, 0.16, 0.2], beige, 0.08)
  for (const z of sides) {
    puff(s, at(f, [0.24, 0.5, 0.21 * z]), [0.12, 0.13, 0.1], ink, 7)
    puff(s, at(f, [0.72, 0.18, 0.08 * z]), [0.05, 0.05, 0.03], ink, 5)
    line(s, f, [-0.05, 0.62, 0.3 * z], [0, 0.85, 0.85 * z], 0.08, beige, 6)
    line(s, f, [0, 0.85, 0.85 * z], [0.1, 1.3, 1 * z], 0.05, beige, 6)
  }
}

