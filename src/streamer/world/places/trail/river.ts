import { along, atIn, ball, box, dice, hex, rod, tube, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { Distant, gold, honey, ink, lathe, line, oak, puff, sides, tri, white } from '../../../roll/props/kit'
import { barrel, coveredWagon, wagonWheel } from '../../../roll/props/trail'
import { STUFF } from '../../types'
import { at, part, put, tinted } from './bake'
import { canvas, faceOf, river, wheat } from './town'
import { words } from './words'

// What stands in the river, over it and beside it, and what is sold in the sheds. Each in the origin of its frame, facing +x.

// ---- the wagon

export const WAGON = { long: 4.4, wide: 2.1, bed: 2.66, roof: 5.05, dip: 1.35 } as const
const STEPS = 20
/** How high its canvas is in the middle when it sags this much. */
export const roofOf = (sag: number): number => WAGON.roof - WAGON.dip * Math.round(Math.min(1, Math.max(0, sag)) * STEPS) / STEPS

/** The canvas as it is drawn (`coveredWagon`), from its middle out: how high it is `x` metres along it and `z` beside its middle. */
export function canvasAt(sag: number, x: number, z: number): number {
  const u = x / 4.39, dip = Math.exp(-u * u * 6) * Math.round(Math.min(1, Math.max(0, sag)) * STEPS) / STEPS, hoop = 1 - 0.05 * Math.abs(Math.sin(u * 2 * Math.PI))
  const y = Math.sqrt(Math.max(0, 1 - (z / ((2.01 + 0.18 * dip) * hoop)) ** 2))
  return 2.66 + 2.39 * y * hoop - 1.35 * dip * y * y
}
/** `sag` 0 to 1: how far somebody's weight presses the canvas down. `turn`: how far its wheels have turned, in radians. */
export function wagon(s: Sink, f: Frame = WORLD, sag = 0, simple = false, turn = 0): void {
  if (simple) return put(s, part('wagon far', plainWagon), f)
  const n = Math.round(Math.min(1, Math.max(0, sag)) * STEPS)
  put(s, part(`wagon ${n}`, (k) => coveredWagon(k, WORLD, n / STEPS, 0, -1)), f)
  const wheel = part('wagon wheel', (k) => wagonWheel(k, at(WORLD, [0, -1.2, 0])))
  for (const x of [-2.88, 2.88]) for (const z of sides) put(s, wheel, at(f, [x, 1.2, z * 2.12], 0, 0, -turn))
}
function plainWagon(s: Sink): void {
  box(s, at(WORLD, [0, 1.9, 0]), [4.3, 0.76, 1.9], oak, STUFF.wood)
  for (const x of [-2.88, 2.88]) for (const z of sides) rod(s, [x, 1.2, z * 2], [x, 1.2, z * 2.2], 1.2, honey, STUFF.wood, 8)
  const cloth = hex(0xe4d9b7)
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i / 6 - 0.5) * Math.PI, ((i + 1) / 6 - 0.5) * Math.PI]
    const P = (x: number, t: number): V3 => [x, 2.66 + 2.39 * Math.cos(t), 2.05 * Math.sin(t)]
    const m = (a + b) / 2
    s.quad(P(-4.4, a), P(4.4, a), P(4.4, b), P(-4.4, b), [0, Math.cos(m), Math.sin(m)], cloth, 0)
    for (const x of [-4.4, 4.4]) s.quad(P(x, a), P(x, b), [x, 2.66, 0], [x, 2.66, 0], [Math.sign(x), 0, 0], i === 2 || i === 3 ? ink : cloth, 0)
  }
}
export function wagonSolid(s: Sink, f: Frame): void {
  box(s, at(f, [0, 1.9, 0]), [4.35, 0.8, 1.95], white)
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i / 6 - 0.5) * Math.PI, ((i + 1) / 6 - 0.5) * Math.PI]
    const P = (x: number, t: number): V3 => at(f, [x, 2.66 + 2.39 * Math.cos(t), 2.05 * Math.sin(t)]).o
    const m = (a + b) / 2
    const n = at(f, [0, Math.cos(m), Math.sin(m)])
    s.quad(P(-4.4, a), P(4.4, a), P(4.4, b), P(-4.4, b), [n.o[0] - f.o[0], n.o[1] - f.o[1], n.o[2] - f.o[2]], white, 0)
  }
}

// ---- over the river

/** How far a post beside its end stands from it: so much before it, and so much farther out. The rope between the two leads one onto it. */
export const ARMS = { back: 4, out: 2.2 } as const
/** The rope that holds him: so far beside the edge of the planks, and so high over its ends. */
export const ROPE = { aside: 0.12, high: 1.5 } as const

/** Planks on two ropes, along x, `long` metres, its ends in the origin and at x = long; its middle hangs `sag` lower. 2 m wide. */
export function footbridge(s: Sink, f: Frame, long: number, sag = 0.6, wide = 1): void {
  const y = (x: number): number => -sag * 4 * (x / long) * (1 - x / long)
  const n = Math.round(long / 0.62)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (long / n)
    const m = -sag * 4 * (1 - (2 * x) / long) / long
    box(s, at(f, [x, y(x) - 0.06, 0], ((i * 7) % 5 - 2) * 0.02, 0, Math.atan(m)), [long / n / 2 - 0.035, 0.07, wide + ((i * 3) % 4) * 0.04], tinted(hex(0xe59a4c), [1, 0.9, 1.08, 0.96][i % 4]!), STUFF.wood)
  }
  const rope = hex(0xd9b36a)
  const points = 14
  for (const side of sides) {
    const run = (up: number, slack: number): V3[] => Array.from({ length: points + 1 }, (_, i) => {
      const x = (i / points) * long
      return at(f, [x, y(x) * slack + up, side * (wide + ROPE.aside)]).o
    })
    tube(s, along(run(ROPE.high, 1.25), () => 0.07, f.y), { c: rope, segs: 5 })
    tube(s, along(run(-0.12, 1), () => 0.08, f.y), { c: rope, segs: 5 })
    for (let i = 1; i < points; i++) {
      const x = (i / points) * long
      line(s, f, [x, y(x) - 0.1, side * (wide + ROPE.aside)], [x, y(x) * 1.25 + ROPE.high, side * (wide + ROPE.aside)], 0.035, rope, 4)
    }
    for (const x of [0, long]) {
      const way = x ? 1 : -1
      const near = [x + way * 0.2, side * (wide + 0.2)] as const, out = [x + way * ARMS.back, side * (wide + ARMS.out)] as const
      for (const [px, pz] of [near, out]) lathe(s, at(f, [px, -1.6, pz]), [[0, 0.24], [3.5, 0.2], [3.75, 0.05]], oak, 7)
      for (const [up, slack] of [[ROPE.high + 0.25, 0.3], [0.95, 0.18]] as const) {
        const hangs = [0, 0.25, 0.5, 0.75, 1].map((u) => at(f, [near[0] + (out[0] - near[0]) * u, up - slack * 4 * u * (1 - u), near[1] + (out[1] - near[1]) * u]).o)
        tube(s, along(hangs, () => 0.06, f.y), { c: rope, segs: 5 })
      }
    }
  }
}
export function footbridgeSolid(s: Sink, f: Frame, long: number, sag = 0.6, wide = 1): void {
  const y = (x: number): number => -sag * 4 * (x / long) * (1 - x / long)
  const n = 12
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * long, ((i + 1) / n) * long]
    const g = at(f, [(a + b) / 2, (y(a) + y(b)) / 2 - 0.13, 0], 0, 0, Math.atan2(y(b) - y(a), b - a))
    box(s, g, [Math.hypot(b - a, y(b) - y(a)) / 2 + 0.01, 0.13, wide + 0.05], white)
  }
}

/** Three boards side by side with two cleats under them, along x, its top in the origin's height. */
export function gangway(s: Sink, f: Frame, long: number, wide = 2): void {
  for (let i = 0; i < 3; i++)
    box(s, at(f, [long / 2 + (i - 1) * 0.12, -0.08, (i - 1) * (wide / 3)]), [long / 2, 0.08, wide / 6 - 0.02], tinted(honey, [1, 0.88, 1.06][i]!), STUFF.wood)
  for (let x = 1; x < long; x += 2.2) box(s, at(f, [x, -0.2, 0]), [0.12, 0.06, wide / 2 - 0.1], oak)
  for (const x of [0.3, long - 0.3]) for (const z of [-1, 0, 1]) lathe(s, at(f, [x, 0, z * wide / 3]), [[0, 0.06], [0.025, 0.06]], ink, 5, 0, 'top')
}
/** What one stands on: between two boards nobody falls through. */
export const gangwaySolid = (s: Sink, f: Frame, long: number, wide = 2): void => box(s, at(f, [long / 2, -0.08, 0]), [long / 2 + 0.12, 0.08, wide / 2], white)

// ---- on the prairie

/** 2.2 m tall. It is the best thing an ox can think of. */
export function daisy(s: Sink, f: Frame = WORLD): void {
  const stem: V3[] = [[0, -0.1, 0], [0.05, 0.8, 0.02], [-0.02, 1.5, 0], [0.12, 1.98, 0]].map(([x, y, z]) => at(f, [x!, y!, z!]).o)
  const leaf = hex(0x2f9e62)
  tube(s, along(stem, () => 0.065, f.x), { c: leaf, segs: 5 })
  puff(s, at(f, [0.26, 0.55, 0.1], 0.4, 0, 0.5), [0.34, 0.05, 0.13], leaf, 6)
  puff(s, at(f, [-0.24, 0.85, -0.05], 2.6, 0, 0.6), [0.3, 0.05, 0.12], leaf, 6)
  const head = at(f, [0.16, 2, 0], 0, 0, 0.55)
  for (let i = 0; i < 5; i++) puff(s, at(head, [0, 0, 0], 0, (i * Math.PI) / 5), [0.05, 0.66, 0.16], white, 6)
  puff(s, at(head, [0.05, 0, 0]), [0.13, 0.21, 0.21], gold, 8)
}
/** From far away: a star on a stick. */
export function plainDaisy(s: Sink, f: Frame = WORLD): void {
  rod(s, at(f, [0, 0, 0]).o, at(f, [0.1, 1.98, 0]).o, 0.07, hex(0x2f9e62), 0, 3)
  const head = at(f, [0.16, 2, 0], 0, 0, 0.55)
  const P = (i: number, r: number, x: number): V3 => at(head, [x, Math.cos((i * Math.PI) / 8) * r, Math.sin((i * Math.PI) / 8) * r]).o
  for (const [way, n] of [[1, head.x], [-1, at(head, [0, 0, 0], Math.PI).x]] as const) for (let i = 0; i < 16; i += 2) {
    s.quad(P(i - 1, 0.24, way * 0.03), P(i, 0.68, way * 0.03), P(i + 1, 0.24, way * 0.03), P(0, 0, way * 0.05), n, white, 0)
  }
  puff(s, at(head, [0.05, 0, 0]), [0.13, 0.21, 0.21], gold, 6)
}

/** A board on a stick or on two. `wide` and `high` are half of it; `foot` its lower edge. */
export function board(s: Sink, f: Frame, text: string, o: { wide: number; high: number; foot?: number; letters: number; c?: RGB; ink?: RGB; lines?: number; second?: string; bitten?: boolean }): void {
  const foot = o.foot ?? 1.2
  const c = o.c ?? wheat
  const two = o.wide > 1.3
  for (const z of two ? [-o.wide + 0.4, o.wide - 0.4] : [0]) box(s, at(f, [-0.12, (foot + o.high * 2) / 2 - 0.2, z]), [0.1, (foot + o.high * 2) / 2, 0.11], oak, STUFF.wood)
  const mid = foot + o.high
  const n = Math.max(1, Math.round(o.high / 0.36))
  for (let i = 0; i < n; i++) {
    // Somebody was hungry.
    const cut = o.bitten && i === n - 1 ? 0.5 : 0
    box(s, at(f, [0.02 * (i % 2), foot + (i + 0.5) * (o.high * 2 / n), cut], 0, ((i * 5) % 3 - 1) * 0.012), [0.07, o.high / n - 0.012, o.wide + (i % 2) * 0.05 - cut], tinted(c, i % 2 ? 0.94 : 1), STUFF.wood)
  }
  const small = o.second ? 0.26 * o.high : 0
  words(s, faceOf(f, [0.11, mid + small, 0]), text, { high: o.letters, colour: o.ink ?? ink, wide: o.wide * 1.8, lines: o.lines ?? 1 })
  if (o.second) words(s, faceOf(f, [0.11, mid - o.high * 0.52, 0]), o.second, { high: o.letters * 0.55, colour: o.ink ?? ink, wide: o.wide * 1.7, lines: 1 })
}

/** The end of the trail: a sign on the grey plate. */
export const theWest = (s: Sink, f: Frame = WORLD): void =>
  board(s, f, 'THE WEST', { wide: 3.1, high: 1.35, foot: 1.7, letters: 1.15, c: canvas, second: 'nothing here yet' })

export const TROUGH = { long: 20, wide: 0.9, high: 1.05 } as const
/** Along z, its middle in the origin. The water is a hand below its edge. */
export function trough(s: Sink, f: Frame = WORLD, long: number = TROUGH.long): void {
  const { wide, high } = TROUGH
  for (const x of sides) for (let i = 0; i < 2; i++) box(s, at(f, [x * wide, 0.3 + i * 0.5, 0], 0, 0, x * -0.12), [0.09, 0.24, long / 2], tinted(oak, i ? 1.12 : 1), STUFF.wood)
  for (const z of sides) box(s, at(f, [0, high / 2, z * long / 2]), [wide, high / 2, 0.1], oak, STUFF.wood)
  for (let z = -long / 2 + 1.2; z < long / 2; z += 3.5) for (const x of sides) box(s, at(f, [x * (wide + 0.14), 0.5, z]), [0.08, 0.62, 0.14], tinted(honey, 0.9), STUFF.wood)
  box(s, at(f, [0, 0.42, 0]), [wide - 0.08, 0.4, long / 2 - 0.1], river, STUFF.water)
}

/** 10 m wide, 3 m high, soft. */
export function haystack(s: Sink, f: Frame = WORLD): void {
  const hay = hex(0xd7ac47)
  ball(s, at(f, [0, -0.6, 0]), [5, 3.6, 4.6], hay, STUFF.grass, 14, 0, 0.56)
  if (s instanceof Distant) return
  for (let i = 0; i < 360; i++) {
    const [a, u] = [i * 2.4, 0.07 + dice(i) * 0.93]
    const [y, r] = [Math.cos(u * 1.4), Math.sin(u * 1.4)]
    const g = at(f, [Math.cos(a) * r * 5, -0.6 + y * 3.6, Math.sin(a) * r * 4.6], -a, 0, 0.9 - u)
    for (let j = 0; j < 3; j++) {
      const twist = (dice(79 * i + j) - 0.5) * 0.75
      const stalk = at(g, [0, 0, j * 0.055], twist, 0, -0.8 + twist * 0.5)
      const tip = 0.43 + 0.48 * dice(3 * i + j)
      const c = tinted(hay, 0.72 + 0.55 * dice(i + j * 112))
      tri(s, atIn(stalk, [-0.3, 0, -0.03]), atIn(stalk, [-0.3, 0, 0.03]), atIn(stalk, [tip, 0.08, 0]),
        stalk.y, c, STUFF.cloth)
    }
  }
}

export function haySolid(s: Sink, f: Frame): void {
  const hay = hex(0xf2b942)
  ball(s, at(f, [0, -0.6, 0]), [5, 3.6, 4.6], hay, STUFF.grass, 14, 0, 0.56)
  for (let i = 0; i < 34; i++) {
    const [a, u] = [i * 2.4, 0.15 + ((i * 7) % 34) / 34 * 0.8]
    const [y, r] = [Math.cos(u * 1.4), Math.sin(u * 1.4)]
    const g = at(f, [Math.cos(a) * r * 5, -0.6 + y * 3.6, Math.sin(a) * r * 4.6], -a, 0, 0.9 - u)
    box(s, g, [0.7, 0.045, 0.09], hay)
  }
}

// ---- what falls out of the roof of a shed

export function piano(s: Sink, f: Frame = WORLD): void {
  const wood = hex(0x8a3f2c)
  box(s, at(f, [-0.42, 1.25, 0]), [0.42, 1.25, 1.55], wood, STUFF.gloss)
  box(s, at(f, [0.28, 0.95, 0]), [0.42, 0.13, 1.5], tinted(wood, 1.15), STUFF.gloss)
  box(s, at(f, [0.3, 1.11, 0]), [0.32, 0.04, 1.4], white)
  for (let i = 0; i < 18; i++) if (![2, 6, 9, 13, 16].includes(i)) box(s, at(f, [0.16, 1.17, -1.33 + i * 0.1565]), [0.18, 0.05, 0.045], ink)
  for (let i = 1; i < 18; i++) box(s, at(f, [0.3, 1.152, -1.4 + i * 0.1556]), [0.32, 0.002, 0.008], ink)
  for (const z of sides) {
    box(s, at(f, [0.5, 0.45, z * 1.36]), [0.09, 0.45, 0.09], wood)
    box(s, at(f, [0.01, 1.95, z * 0.75]), [0.03, 0.42, 0.55], tinted(wood, 0.8))
    lathe(s, at(f, [0.2, 1.75, z * 1.35]), [[0, 0.09], [0.05, 0.09], [0.06, 0.05], [0.36, 0.05]], gold, 6, 1)
  }
  box(s, at(f, [-0.38, 2.54, 0]), [0.52, 0.05, 1.65], tinted(wood, 1.2), STUFF.gloss)
  box(s, at(f, [0.06, 1.78, 0], 0, 0, -0.2), [0.02, 0.3, 0.4], white)
}
export function bathtub(s: Sink, f: Frame = WORLD): void {
  const tin = hex(0xf6fbff)
  tube(s, [[0.25, 0.55, 0.9], [0.45, 0.8, 1.35], [1.05, 0.95, 1.6], [1.12, 1.04, 1.7]].map(([y, z, x]) => ({ o: at(f, [0, y!, 0]).o, x: f.x, z: f.z, rx: x!, rz: z! })), { c: tin, segs: 16, stuff: STUFF.gloss, caps: false })
  tube(s, [[1.12, 0.92, 1.56], [0.5, 0.72, 1.25], [0.45, 0.02, 0.02]].map(([y, z, x]) => ({ o: at(f, [0, y!, 0]).o, x: f.x, z: f.z, rx: x!, rz: z! })), { c: hex(0xbfe6ee), segs: 16, caps: false })
  for (const x of [-0.8, 0.8]) for (const z of [-0.45, 0.45]) puff(s, at(f, [x, 0.14, z]), [0.18, 0.16, 0.14], gold, 6, 1)
  line(s, f, [1.45, 1.1, 0], [1.45, 1.55, 0], 0.07, gold)
  line(s, f, [1.45, 1.55, 0], [1.1, 1.5, 0], 0.07, gold)
}
export { barrel }
