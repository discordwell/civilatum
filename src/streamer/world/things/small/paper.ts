import { add, clamp, cross, hex, mix3, Sink, smooth, sub, turned, unit, WORLD, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { any, blot, drawnAlong, joined, lamina, moved, net, paint, placed, printed, ring, smoothLine, TAU, tone, turnedOut, worn, type Form, type P2, type Page } from './form'
import { laid, small } from './made'

// Paper from his desk: four notes to himself, and what one of them was about.

/** A sheet as it lies: a point of it for x and y as one reads, both from its middle. */
type Lie = (x: number, y: number) => V3
const pageOf = (lie: Lie): Page => (x, y) => {
  const o = lie(x, y), across = unit(sub(lie(x + 0.004, y), lie(x - 0.004, y))), out = unit(cross(across, sub(lie(x, y + 0.004), lie(x, y - 0.004))))
  return { o, x: across, y: cross(out, across), z: out }
}
/** Thin as it is, it has two sides and an edge. */
function leaf(wide: number, high: number, n: number, m: number, lie: Lie, thick = 0.008): Form {
  const page = pageOf(lie), at = (u: number, v: number): V3 => lie((u - 0.5) * wide, (v - 0.5) * high)
  const below = (u: number, v: number): V3 => add(at(u, v), page((u - 0.5) * wide * 0.99, (v - 0.5) * high * 0.99).z, -thick)
  const round = (t: number): readonly [number, number] => (t < 0.25 ? [t * 4, 0] : t < 0.5 ? [1, t * 4 - 1] : t < 0.75 ? [3 - t * 4, 1] : [0, 4 - t * 4])
  const k = Math.max(n, m) * 4
  return joined(net(n, m, at), turnedOut(net(n, m, below)), net(k, 1, (u, v) => (v ? at : below)(...round(u % 1)), { round: true }))
}

const SIDE = 1.25
interface Note { colour: number; text: string; high: number; lie: Lie; ink?: number; seed: number; soft?: number; up?: number }
const note = (s: Sink, far: boolean, { colour, text, high, lie, ink = 0x2c2a35, seed, soft = 60, up = -0.04 }: Note): void => {
  const c = hex(colour), n = far ? 5 : 14
  const face = worn(c, { under: tone(c, 1.1), rubbed: 0.5, dirt: tone(c, 0.45), dirty: 0.7, blots: 0.06, size: 0.5, seed, dust: 0.05 })
  // The gum runs along its upper edge, and everything sticks to it.
  const top = pageOf(lie), gum = (p: V3): number => {
    const q = top(0, SIDE / 2 - 0.14), d = sub(p, q.o)
    return smooth((d[0] * q.y[0] + d[1] * q.y[1] + d[2] * q.y[2]) / 0.03)
  }
  paint(s, leaf(SIDE, SIDE, n, n, lie), (p, q, deep) => mix3(face(p, q, deep), tone(c, 0.62), gum(p) * (0.35 + 0.5 * blot(p, 0.07, seed))), { stuff: STUFF.paper, soft })
  printed(s, (x, y) => pageOf(lie)(x, y + up), text, { high, wide: 1.08, lines: 2, fat: 0.62, wobble: 0.9, seed, lift: far ? 0.022 : 0.006, colour: hex(ink), fine: far ? 0.7 : 0.2, far: far && text.length > 5 ? 1 : 0 })
  if (far) return
  for (let i = 0; i < 9; i++) {
    const r = (k: number) => any(i + seed * 9, k), q = top((r(1) - 0.5) * 1.12, SIDE / 2 - 0.02 - 0.1 * r(2)), long = 0.01 + 0.05 * r(3) ** 2, a = r(5) * TAU, way = (k: number): V3 => add(add(q.o, q.x, Math.cos(a + k) * long * k), q.y, Math.sin(a + k) * long * k)
    paint(s, drawnAlong([add(way(0), q.z, 0.006), add(way(0.6), q.z, 0.013), add(way(1.2), q.z, 0.006)], ring(0.003 + 0.007 * r(4), 4)), i % 3 ? hex(0x8a6f4d) : hex(0x5f5a5c), { soft: 50 })
  }
}
/** Rolled up from `from` on, with that radius, towards the reader's foot. */
const curl = (y: number, from: number, r: number): readonly [far: number, up: number] => {
  const t = Math.max(0, from - y) / r
  return t ? [from - Math.sin(t) * r, r * (1 - Math.cos(t))] : [y, 0]
}
export const noteFix = small('noteFix', [1.27, 0.36, 1.27], (s, far) => note(s, far, { colour: 0xe3bf3f, text: 'fix later', high: 0.29, seed: 3, lie: (x, y) => {
  const k = Math.max(0, x * 0.75 - y * 0.66 - 0.36)
  return [x - k * k * 0.5, 0.012 + 0.014 * (1 + Math.sin(x * 3 + y * 2)) + k * k * 1.15, -y - k * k * 0.4]
} }), { floor: 'paper' })
export const noteClaude = small('noteClaude', [1.26, 0.16, 1.23], (s, far) => note(s, far, { colour: 0xd98a94, text: 'ask claude', high: 0.27, seed: 8, lie: (x, y) => [x * 0.995, 0.01 + 0.13 * Math.max(0, 1 - (y / 0.62) ** 2) * (0.75 + 0.25 * Math.sin(x * 2 + 1)), -y * 0.975] }), { floor: 'paper' })
export const noteEggs = small('noteEggs', [1.26, 0.17, 1.26], (s, far) => {
  const part = new Sink()
  note(part, far, { colour: 0x9dbb74, text: 'eggs', high: 0.42, seed: 5, soft: 14, lie: (x, y) => {
  // Crumpled once, and flattened with the hand: a few long creases that cross, up and down.
  let up = 0
  for (const [a, d, k] of [[0.3, 0.1, 0.12], [1.1, -0.22, -0.1], [2.2, 0.16, 0.13], [2.75, -0.12, -0.09], [1.65, 0.3, 0.1], [0.75, -0.4, 0.12]] as const) up += k * Math.abs(x * Math.cos(a) + y * Math.sin(a) - d)
  return [x * 0.99, 0.012 + clamp(0.045 + up * 0.55 + 0.045 * (blot([x, y, 0], 0.16, 2) - 0.5), 0, 0.2), -y * 0.99]
  } })
  laid(s, part, WORLD)
}, { floor: 'paper' })
export const noteWhy = small('noteWhy', [1.26, 0.36, 1.1], (s, far) => note(s, far, { colour: 0xe0b93a, text: 'why', high: 0.36, up: 0.16, seed: 11, lie: (x, y) => {
  const [d, up] = curl(y, -0.16 + x * 0.1, 0.3)
  return [x, 0.012 + up + 0.008 * Math.sin(x * 5), -d]
} }), { floor: 'paper' })

/** A price on a string. */
function tag(s: Sink, far: boolean): void {
  const line: P2[] = [[-0.35, 0.09], [-0.27, 0.165], [0.34, 0.17], [0.35, 0.16], [0.35, -0.16], [0.34, -0.17], [-0.27, -0.165], [-0.35, -0.09]]
  const lie = ([x, y, z]: V3): V3 => {
    const k = Math.max(0, x * 0.7 + z * 0.72 - 0.265), fold = 0.05 * Math.max(0, 1 - Math.abs(x - 0.06 + z * 0.3) / 0.35)
    return [x - k * k * 0.8, y + 0.014 + fold * 0.8 + k * k * (far ? 1.5 : 5.5) + 0.004 * Math.sin(z * 14), z - k * k * 1.2]
  }
  const card = worn(hex(0xcfb68a), { under: hex(0xe6d6b4), rubbed: 0.9, dirt: hex(0x7a5c3a), dirty: 1, blots: 0.1, size: 0.2, dust: 0.07 })
  paint(s, moved(lamina(line, { thick: 0.016, soft: far ? 0 : 0.004, steps: 1, holes: far ? [] : [ring(0.032, 10).map(([x, y]) => [x - 0.27, y] as const)], fine: far ? 0.4 : 0.14 }), lie), card, { stuff: STUFF.card, soft: 24 })
  const up = (x: number, z: number): V3 => lie([x, 0.008, z]), page = pageOf((x, y) => up(x, -y))
  // A ring of red paper, so that it does not tear out. One day it will.
  paint(s, moved(net(far ? 6 : 14, 1, (u, v) => {
    const r = v ? 0.034 : 0.07
    return up(-0.27 + Math.sin(u * TAU) * r, Math.cos(u * TAU) * r)
  }, { round: true }), ([x, y, z]) => [x, y + (far ? 0.008 : 0.004), z]), worn(hex(0xa8382f), { blots: 0.2, size: 0.05 }), { stuff: STUFF.paper })
  printed(s, (x, y) => page(x + 0.075, y), '0.99', { high: 0.225, wide: 0.53, crowd: true, fat: 0.62, wobble: 0.6, seed: 6, lift: far ? 0.014 : 0.005, colour: hex(0x2c2a35), fine: far ? 0 : 0.14 })
  const string = worn(hex(0xc3b08a), { under: hex(0xe0d2b0), dirt: hex(0x6f5940), blots: 0.2, size: 0.03, dust: 0.05 })
  const loop = smoothLine([[-0.27, 0.006, 0.01], [-0.31, 0.045, 0.005], [-0.38, 0.045, 0], [-0.52, 0.014, 0.08], [-0.7, 0.013, 0.1], [-0.8, 0.013, -0.05], [-0.69, 0.013, -0.2], [-0.53, 0.02, -0.12], [-0.4, 0.057, -0.012], [-0.31, 0.05, -0.012], [-0.27, 0.006, -0.012]], far ? 9 : 28)
  paint(s, drawnAlong(loop, ring(0.0125, far ? 3 : 4), { twist: far ? undefined : (u) => u * 40 }), string, { stuff: STUFF.cloth, soft: 60 })
  if (far) return
  const knot = net(8, 4, (u, v) => [Math.sin(v * Math.PI) * Math.sin(u * TAU) * 0.028, 0.028 + Math.cos(v * Math.PI) * 0.024 + 0.004 * Math.sin(u * TAU * 3), Math.sin(v * Math.PI) * Math.cos(u * TAU) * 0.024], { round: true })
  paint(s, placed(turnedOut(knot), turned([-0.765, 0, 0.05], 0.6)), string, { stuff: STUFF.cloth, soft: 80 })
  for (const [x, z] of [[-0.9, 0.15], [-0.93, 0.03]] as const) {
    paint(s, drawnAlong(smoothLine([[-0.765, 0.03, 0.05], [(x - 0.765) / 2, 0.03, (z + 0.05) / 2 + 0.02], [x, 0.012, z]], 4), ring(0.0115, 4)), string, { stuff: STUFF.cloth, soft: 60 })
    for (const k of [-1, 1]) paint(s, drawnAlong([[x + 0.005, 0.012, z], [x - 0.03, 0.014 + 0.004 * k, z + k * 0.012], [x - 0.052, 0.005, z + k * 0.028]], ring(0.0035, 3)), string, { stuff: STUFF.cloth })
  }
}
export const priceTag = small('priceTag', [1.34, 0.12, 0.4], tag, { floor: 'paper' })
