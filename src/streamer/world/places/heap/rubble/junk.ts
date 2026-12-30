import { add, atIn, box, cross, dice, hex, mul, sub, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { at, block, Distant, lathe, puff, tau, tri } from '../../../../roll/props/kit'
import { kraft } from '../../../things/packing'
import { STUFF, type Prop } from '../../../types'

// What a mountain of deleted games is made of besides the games: what lay on his desk and under it, at its true size (a metre is six centimetres). Each lies on y = 0, its broad
// side up, and is a box or two from far away.

type Draw = (s: Sink) => void
/** `r`: how much room it takes. */
export interface Junk { prop: Prop; r: number }
const junk = (id: string, r: number, draw: Draw, seen = 420): Junk => ({ prop: { id: `heap.junk.${id}`, draw, seen }, r })
const far = (s: Sink): boolean => s instanceof Distant

const ink = hex(0x2b2636), white = hex(0xd8d3c6), grey = hex(0x8d8a93), black = hex(0x24222d), red = hex(0xc8323a), yellow = hex(0xe0a92c), blue = hex(0x2f66b8), green = hex(0x2f9a68),
  silver = hex(0xaab4c4), wood = hex(0xb98652), tan = hex(0xc9a878), pink = hex(0xe08a9c), sand = hex(0xdcc290)

/** From far away: its upper side, and that is all of it. */
const top = (s: Sink, w: number, y: number, d: number, c: RGB, stuff: number): void => s.quad([-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d], [0, 1, 0], c, stuff)
/** Boards hinged one to the next, each so wide and bent up by so much against the one before: a carton somebody has trodden flat. `on` paints each, x along it and z across. */
function folded(s: Sink, parts: readonly (readonly [wide: number, bend: number])[], deep: number, thick: number, c: RGB, stuff: number, on?: (f: Frame, i: number, wide: number) => void): void {
  let edge: V3 = [-parts.reduce((n, [w]) => n + w, 0) / 2, thick, 0], a = 0
  if (far(s)) return top(s, -edge[0] * 0.92, thick * 2 + 0.12, deep, c, stuff)
  parts.forEach(([wide, bend], i) => {
    a += bend
    const f = turned(edge, 0, 0, a), mid: Frame = { ...f, o: atIn(f, [wide / 2, 0, 0]) }
    box(s, mid, [wide / 2, thick, deep], mul(c, 1 - (i % 2) * 0.07), stuff)
    if (!far(s)) on?.({ ...mid, o: atIn(mid, [0, thick + 0.012, 0]) }, i, wide)
    edge = atIn(f, [wide, 0, 0])
  })
}
/** Paint on a board: a rectangle, its middle at x and z. */
const mark = (s: Sink, f: Frame, x: number, z: number, w: number, d: number, c: RGB, stuff: number = STUFF.card): void => {
  const p = (u: number, v: number): V3 => atIn(f, [x + u * w, 0, z + v * d])
  s.quad(p(-1, 1), p(1, 1), p(1, -1), p(-1, -1), f.y, c, stuff)
}
const disc = (s: Sink, f: Frame, x: number, z: number, r: number, c: RGB, n = 12, stuff: number = STUFF.card): void => {
  const p = (i: number): V3 => atIn(f, [x + r * Math.cos((i * tau) / n), 0, z - r * Math.sin((i * tau) / n)])
  for (let i = 2; i < n; i++) tri(s, p(0), p(i - 1), p(i), f.y, c, stuff)
}

// ---- what each game has left lying about, in the order of the layers

const carton = (n: number): Junk => junk(`flat.${n}`, 3.4, (s) => folded(s, n ? [[2.1, 0], [2.5, 0.16], [1.6, -0.24]] : [[2.9, 0], [2.9, -0.13]], n ? 1.9 : 2.3, 0.07, n ? tan : kraft, STUFF.card, (f, i, w) => {
  if (i === 0) mark(s, f, 0, 0, w / 2, 0.26, hex(0x8a5f3c), STUFF.tape)
  if (i === 1) for (const x of [-0.5, 0.3]) {
    mark(s, f, x, -0.35, 0.09, 0.42, ink)
    tri(s, atIn(f, [x - 0.27, 0, -0.75]), atIn(f, [x + 0.27, 0, -0.75]), atIn(f, [x, 0, -1.2]), f.y, ink, STUFF.card)
  }
}))
/** A piece of a toy's green plate. */
const base = (c: RGB, id: string): Junk => junk(`base.${id}`, 3, (s) => far(s) ? top(s, 2.5, 0.24, 2, c, STUFF.gloss) : box(s, turned([0, 0.12, 0], 0), [2.5, 0.12, 2], c, STUFF.studs))
const crate = junk('crate', 2.9, (s) => {
  if (far(s)) return top(s, 2.4, 0.36, 1.7, wood, STUFF.wood)
  for (let i = 0; i < 5; i++) box(s, turned([0.12 * (dice(i * 7) - 0.5), 0.27, -1.44 + i * 0.72], (dice(i) - 0.5) * 0.05), [2.2 + 0.35 * dice(i + 3), 0.09, 0.32], mul(wood, 0.86 + 0.24 * dice(i * 3)), STUFF.wood)
  for (const x of [-1.7, 1.6]) box(s, turned([x, 0.09, 0], 0.03), [0.24, 0.09, 1.75], mul(wood, 0.75), STUFF.wood)
})
const awning = junk('awning', 3, (s) => folded(s, [[2.3, 0], [2.3, 0.2]], 1.7, 0.06, hex(0xc9bca2), STUFF.cloth, (f, _, w) => { for (const z of [-1.2, 0, 1.2]) mark(s, f, 0, z, w / 2, 0.3, hex(0x9c4a38), STUFF.cloth) }))
const barrier = junk('barrier', 3.2, (s) => {
  if (far(s)) return top(s, 2.9, 0.32, 0.95, hex(0xd08a84), STUFF.gloss)
  block(s, turned([0, 0.16, 0], 0), [2.9, 0.16, 0.95], white, 0.05, STUFF.gloss)
  for (let i = 0; i < 4; i++) mark(s, turned([-2.1 + i * 1.4, 0.335, 0], 0), 0, 0, 0.36, 0.95, red, STUFF.gloss)
})
const tarmac = (c: RGB, line: RGB, id: string): Junk => junk(`tarmac.${id}`, 3.4, (s) => {
  if (far(s)) return top(s, 2.6, 0.5, 1.9, c, STUFF.road)
  // Broken out of a road: its edge is where it gave way.
  const n = 9, rim = Array.from({ length: n }, (_, i): V3 => { const a = (i * tau) / n, r = 0.8 + 0.4 * dice(i * 11 + 3); return [2.9 * r * Math.cos(a), 0, -2.1 * r * Math.sin(a)] })
  for (let i = 0; i < n; i++) {
    const [p, q] = [rim[i]!, rim[(i + 1) % n]!], up: V3 = [0, 0.5, 0]
    tri(s, [0, 0.5, 0], add(p, up), add(q, up), [0, 1, 0], c, STUFF.road)
    s.quad(p, q, add(q, up), add(p, up), unit([p[0] + q[0], 0, p[2] + q[2]]), mul(c, 0.6), STUFF.stone)
  }
  mark(s, turned([0, 0.515, 0], 0), 0, 0.1, 1.5, 0.16, line, STUFF.road)
})
const towel = (a: RGB, b: RGB, id: string): Junk => junk(`towel.${id}`, 3.1, (s) => {
  const [nx, nz] = far(s) ? [2, 1] : [6, 3]
  const p = (i: number, j: number): V3 => { const [x, z] = [(i / nx) * 2 - 1, (j / nz) * 2 - 1]; return [x * 2.7, 0.18 + 0.16 * Math.sin(x * 5 + z * 2) + 0.1 * Math.sin(z * 4 - x), z * 1.7 + 0.2 * Math.sin(x * 3)] }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [q, t, u, v] = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)]
    s.quad(q, t, u, v, unit(cross(sub(t, q), sub(v, q))), (far(s) ? i : i >> 1) % 2 ? a : b, STUFF.cloth)
  }
})
const mat = junk('mat', 3.2, (s) => {
  if (far(s)) return top(s, 2.55, 0.5, 1.7, blue, STUFF.gloss)
  block(s, turned([-1.3, 0.24, 0], 0, 0, 0.05), [1.3, 0.22, 1.7], blue, 0.12, STUFF.gloss)
  block(s, turned([1.28, 0.42, 0], 0, 0, 0.22), [1.3, 0.22, 1.7], mul(blue, 0.9), 0.12, STUFF.gloss)
})
const ply = junk('ply', 3.2, (s) => folded(s, [[3, 0], [2.2, -0.17]], 1.6, 0.09, hex(0xc79a62), STUFF.wood, (f, i) => {
  if (i) return
  mark(s, f, 0.1, 0, 1, 1.2, hex(0xd9d2c4), STUFF.paper)
  disc(s, { ...f, o: atIn(f, [0, 0.01, 0]) }, 0.1, 0.25, 0.7, red, 12, STUFF.paper)
  mark(s, { ...f, o: atIn(f, [0, 0.01, 0]) }, 0.1, -0.85, 0.8, 0.16, ink, STUFF.paper)
}))
const map = junk('map', 3, (s) => folded(s, [[1.1, 0.25], [1.1, -0.5], [1.1, 0.5], [1.1, -0.5]], 1.5, 0.02, hex(0xcfd6c2), STUFF.paper, (f, i, w) => {
  mark(s, f, 0, -0.5 + 0.35 * i, w / 2, 0.08, red, STUFF.paper)
  mark(s, f, 0.1, 0.8 - 0.3 * i, 0.4, 0.34, i % 2 ? hex(0x8fb7c9) : hex(0xa8c08a), STUFF.paper)
}))
export const LEFT = {
  plate: [carton(0), carton(1), base(green, 'g'), base(red, 'r'), base(grey, 'w')],
  trail: [crate, crate, awning, carton(1)],
  rally: [barrier, tarmac(hex(0x55525f), white, 'white'), tarmac(hex(0x4a4754), yellow, 'old'), carton(0)],
  coast: [towel(pink, white, 'pink'), towel(sand, hex(0x4fa3a6), 'sea'), towel(red, white, 'red'), crate],
  flips: [mat, ply, mat, barrier],
  exit: [tarmac(hex(0x5a4f63), yellow, 'yellow'), map, awning, carton(1)],
} as const satisfies Record<string, readonly Junk[]>

// ---- and what was thrown after them, at any time

/** A bin bag. Slack, knotted, and as high as three of him. */
const bag = (seed: number, c: RGB): Junk => junk(`bag.${seed}`, 4, (s) => {
  const [n, m] = far(s) ? [6, 3] : [14, 8]
  const p = (i: number, j: number): V3 => {
    const a = ((i % n) / n) * tau, v = j / m
    // A sack: broad where it sits, and drawn in at its neck, with folds that run up to that.
    const r = 3.5 * Math.sin(Math.min(1, v * 1.35 + 0.2) * Math.PI * 0.5) * (v < 0.5 ? 1 : 1 - ((v - 0.5) / 0.5) ** 1.7 * 0.93)
    const slack = 1 + 0.1 * Math.sin(a * 2 + seed) + 0.07 * Math.sin(a * 5 + v * 7 + seed * 2) + 0.05 * Math.sin(a * 9 - v * 4) * v
    return [Math.cos(a) * r * slack * 1.12, 3.5 * v ** 1.15 + 0.2 * Math.sin(a * 3 + v * 5 + seed), -Math.sin(a) * r * slack]
  }
  const lies = (i: number, j: number): V3 => unit(cross(sub(p(i + 1 + n, j), p(i - 1 + n, j)), sub(p(i, Math.min(m, j + 1)), p(i, Math.max(0, j - 1)))))
  s.room(n * m * 6)
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) for (const [u, v] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]] as const) s.corner(...p(u, v), ...lies(u, v), c, STUFF.glass)
  if (!far(s)) for (const k of [-1, 1]) puff(s, at(WORLD, [k * 0.34, 3.75, 0], 0.4, 0, k * 0.6), [0.24, 0.55, 0.13], c, 6, STUFF.glass)
})
const page = (seed: number): Junk => junk(`page.${seed}`, 2.4, (s) => {
  const [nx, nz] = far(s) ? [1, 1] : [4, 3]
  const p = (i: number, j: number): V3 => [(i / nx) * 4 - 2, 0.05 + (far(s) ? 0 : 0.42 * dice(seed * 31 + i * 7 + j) * (i % nx && j % nz ? 0.45 : 1)), (j / nz) * 3 - 1.5]
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [a, b, c, d] = [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)]
    const c1 = seed === 2 ? hex(0x9fb0bd) : seed === 1 ? hex(0xb59f74) : hex(0xb3a892)
    tri(s, a, b, c, unit(cross(sub(b, a), sub(c, a))), c1, STUFF.liner)
    tri(s, a, c, d, unit(cross(sub(c, a), sub(d, a))), mul(c1, 0.95), STUFF.liner)
  }
})
/** The same, trodden flat: it lies where he rolls. */
const trodden = (seed: number, c: RGB, w: number, d: number, stuff: number): Junk => junk(`trodden.${seed}`, 2.6, (s) => {
  const f = turned([0, 0.06, 0], 0)
  mark(s, f, 0, 0, w, d, c, stuff)
  if (far(s)) return
  const g = { ...f, o: atIn(f, [0, 0.008, 0]) }
  if (stuff === STUFF.card) {
    mark(s, g, 0, 0, 0.03, d, mul(c, 0.62), stuff)
    mark(s, g, w * 0.55, 0, 0.03, d, mul(c, 0.7), stuff)
    mark(s, g, -w * 0.5, d * 0.1, w * 0.36, 0.16, hex(0x8a5f3c), STUFF.tape)
  } else for (let i = 0; i < 7; i++) mark(s, g, -w * 0.12 * (i % 3), -d * 0.75 + (i * d) / 4.4, w * (0.8 - 0.12 * (i % 3)), 0.035, hex(0x7f93ab), STUFF.paper)
})
export const TRODDEN: readonly Junk[] = [trodden(0, hex(0xb59a76), 2.5, 1.7, STUFF.card), trodden(1, hex(0xcac5b8), 1.75, 2.45, STUFF.paper), trodden(2, hex(0xa48663), 2.2, 2.1, STUFF.card), trodden(3, hex(0xbfc6cc), 2.4, 1.7, STUFF.paper),
  trodden(4, hex(0xc2ab82), 1.6, 2.3, STUFF.card)]
const cereal = (c: RGB, d: RGB, id: string): Junk => junk(`cereal.${id}`, 2.9, (s) => folded(s, [[0.6, 0.5], [2.7, -0.5], [0.6, 0.35], [1.4, -0.2]], 1.75, 0.045, c, STUFF.card, (f, i) => {
  if (i !== 1) return
  disc(s, f, 0.1, 0.45, 0.95, d, 14)
  mark(s, f, 0, -1.15, 1.1, 0.3, white)
}))
const pizza = junk('pizza', 3.3, (s) => {
  if (far(s)) return top(s, 2.9, 0.4, 2.6, hex(0xc4b08c), STUFF.card)
  const lid = turned([-2.55, 0.32, 0], 0, 0, 0.42)
  box(s, turned([0, 0.18, 0], 0), [2.6, 0.18, 2.6], hex(0xc4b08c), STUFF.card)
  box(s, { ...lid, o: atIn(lid, [-2.55, 0.05, 0]) }, [2.55, 0.06, 2.6], hex(0xcfc3aa), STUFF.card)
  const f = turned([0.5, 0.375, 0.2], 0.5)
  tri(s, atIn(f, [-1.7, 0, 0]), atIn(f, [1.2, 0, 1]), atIn(f, [1.2, 0, -1]), [0, 1, 0], hex(0xe2ab46), STUFF.cheese)
  for (const [x, z] of [[-0.3, 0.1], [0.65, -0.45], [0.7, 0.42]] as const) disc(s, { ...f, o: atIn(f, [0, 0.03, 0]) }, x, z, 0.27, hex(0xa8392f), 9, STUFF.gloss)
  puff(s, at(f, [1.32, 0.1, 0], 0, Math.PI / 2), [0.24, 1.1, 0.24], hex(0xb67f3e), 7, STUFF.cheese)
})
const keyboard = (c: RGB, cap: RGB, id: string): Junk => junk(`keys.${id}`, 3.9, (s) => {
  if (far(s)) return top(s, 3.7, 0.42, 1.25, cap, STUFF.gloss)
  block(s, turned([0, 0.17, 0], 0, 0.03), [3.7, 0.17, 1.25], c, 0.07, STUFF.gloss)
  for (let j = 0; j < 5; j++) for (let x = -3.45, i = 0; x < 3.3; i++) {
    const w = j === 0 && i === 3 ? 2.5 : 0.38 + (i ? 0 : 0.07 * j), o: V3 = [x + w / 2, 0.42 + 0.03 * j, 0.92 - j * 0.46]
    x += w + 0.08
    // Some have gone.
    if (dice(i * 13 + j * 5 + id.length) < 0.12) continue
    const k = 0.05, p = (u: number, v: number, y: number): V3 => [o[0] + u * (w / 2 - (y > 0 ? k : 0)), o[1] + y - 0.06, o[2] + v * (0.19 - (y > 0 ? k : 0))]
    const t = dice(i * 3 + j) < 0.04 ? red : cap
    s.quad(p(-1, 1, 0.07), p(1, 1, 0.07), p(1, -1, 0.07), p(-1, -1, 0.07), [0, 1, 0], t, STUFF.gloss)
    s.quad(p(-1, 1, -0.07), p(1, 1, -0.07), p(1, 1, 0.07), p(-1, 1, 0.07), [0, 0.3, 0.95], mul(t, 0.8), STUFF.gloss)
  }
})
const hue = (u: number): RGB => [0, 1, 2].map((k) => 0.66 + 0.26 * Math.cos((u - k / 3) * tau)) as unknown as RGB
const compact = junk('disc', 1.1, (s) => {
  if (far(s)) return top(s, 0.8, 0.05, 0.8, hue(0.6), STUFF.gloss)
  const n = 24
  for (let i = 0; i < n; i++) {
    const p = (k: number, r: number): V3 => [Math.cos((k * tau) / n) * r, 0.05, -Math.sin((k * tau) / n) * r]
    s.quad(p(i, 0.95), p(i + 1, 0.95), p(i + 1, 0.24), p(i, 0.24), [0, 1, 0], hue((i * 3) / n), STUFF.gloss)
  }
}, 200)
const floppy = (c: RGB, id: string): Junk => junk(`floppy.${id}`, 1.1, (s) => {
  if (far(s)) return top(s, 0.76, 0.1, 0.78, c, STUFF.gloss)
  box(s, turned([0, 0.05, 0], 0), [0.76, 0.05, 0.78], c, STUFF.gloss)
  box(s, turned([0.08, 0.055, -0.52], 0), [0.4, 0.058, 0.25], silver, STUFF.metal)
  box(s, turned([0.22, 0.06, -0.52], 0), [0.09, 0.056, 0.17], ink)
  mark(s, turned([0, 0.106, 0.3], 0), 0, 0, 0.58, 0.42, white, STUFF.paper)
  for (const z of [0.1, 0.28]) mark(s, turned([0, 0.112, z + 0.1], 0), 0, 0, 0.46, 0.012, blue, STUFF.paper)
}, 160)
const graphics = junk('graphics', 2.5, (s) => {
  block(s, turned([0, 0.28, 0], 0), [2.2, 0.26, 0.86], black, 0.08, STUFF.gloss)
  if (far(s)) return
  for (const x of [-1.05, 0.95]) {
    lathe(s, turned([x, 0.53, 0], 0), [[0, 0.72, grey], [0.05, 0.72, hex(0x15141b)], [0.05, 0.64]], hex(0x15141b), 14, STUFF.gloss, 'top')
    for (let i = 0; i < 7; i++) { const a = (i * tau) / 7, p = (t: number, r: number, y: number): V3 => [x + Math.cos(a + t) * r, 0.59 + y, -Math.sin(a + t) * r]; s.quad(p(0, 0.14, 0), p(0.2, 0.6, 0), p(0.75, 0.6, 0.06), p(0.8, 0.14, 0.05), [0, 1, 0], hex(0x3a3746), STUFF.gloss) }
  }
  box(s, turned([-2.26, 0.3, 0.1], 0), [0.05, 0.3, 1], silver, STUFF.metal)
  box(s, turned([0.2, 0.05, 0.94], 0), [1.2, 0.03, 0.1], yellow, STUFF.metal)
}, 260)
const phone = junk('phone', 1.4, (s) => {
  if (far(s)) return top(s, 1.22, 0.18, 0.6, black, STUFF.gloss)
  block(s, turned([0, 0.09, 0], 0), [1.22, 0.09, 0.6], black, 0.05, STUFF.gloss)
  mark(s, turned([0, 0.187, 0], 0), 0, 0, 1.08, 0.53, hex(0x1c2438), STUFF.glass)
  // It fell once too often.
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, f = turned([0.55, 0.192, -0.2], a); mark(s, f, 0.3 + 0.1 * (i % 3), 0, 0.3 + 0.1 * (i % 3), 0.008, silver, STUFF.flat) }
}, 180)
const cup = (seed: number): Junk => junk(`cup.${seed}`, 1.5, (s) => {
  const f = turned([0, 0.62, 0], 0, 0, Math.PI / 2 - 0.12)
  if (far(s)) return lathe(s, { ...f, o: atIn(f, [0, -0.95, 0]) }, [[0, 0.48], [2, 0.74]], hex(0xb9ac9b), 8, STUFF.paper)
  lathe(s, { ...f, o: atIn(f, [0, -0.95, 0]) }, [[0, 0.48], [0.5, 0.54, seed ? red : hex(0x6a4a35)], [1.25, 0.63], [1.8, 0.7], [1.84, 0.74, hex(0x3b2e33)], [2, 0.72, hex(0x3b2e33)]], seed ? hex(0xcfc8ba) : hex(0xd6cbb4), 12, STUFF.paper)
}, 200)
const bottle = junk('bottle', 2.2, (s) => {
  const f = turned([0, 0.62, 0], 0, 0, Math.PI / 2), c = hex(0x7fb8a8)
  if (far(s)) return lathe(s, { ...f, o: atIn(f, [0, -1.9, 0]) }, [[0, 0.6], [2.2, 0.6], [3.9, 0.22]], c, 8, STUFF.gloss)
  lathe(s, { ...f, o: atIn(f, [0, -1.9, 0]) }, [[0, 0.5], [0.15, 0.62], [0.9, 0.6], [1, 0.5], [1.1, 0.6, red], [2, 0.6], [2.1, 0.62], [2.9, 0.4], [3.4, 0.21], [3.6, 0.21, blue], [3.9, 0.24, blue], [3.95, 0.22, blue]], c, 12, STUFF.gloss)
}, 240)
const pad = junk('pad', 1.6, (s) => {
  const c = hex(0x6b6873)
  if (far(s)) return box(s, turned([0, 0.36, 0], 0), [1.25, 0.26, 0.55], c, STUFF.gloss)
  block(s, turned([0, 0.36, -0.1], 0), [0.85, 0.24, 0.5], c, 0.16, STUFF.gloss)
  for (const k of [-1, 1]) {
    puff(s, at(WORLD, [k * 0.98, 0.33, 0.14], k * 0.45), [0.42, 0.29, 0.75], c, 10, STUFF.gloss)
    lathe(s, turned([k * 0.38, 0.58, 0.2], 0, 0.1 * k), [[0, 0.1], [0.12, 0.1], [0.15, 0.19], [0.2, 0.18]], black, 9, STUFF.rubber)
  }
  for (const [i, col] of [red, green, blue, yellow].entries()) lathe(s, turned([1 + 0.2 * Math.cos((i * tau) / 4), 0.58, -0.1 + 0.2 * Math.sin((i * tau) / 4)], 0), [[0, 0.09], [0.07, 0.08]], col, 7, STUFF.gloss)
  box(s, turned([-0.98, 0.62, -0.08], 0), [0.24, 0.05, 0.08], black, STUFF.gloss)
  box(s, turned([-0.98, 0.62, -0.08], 0), [0.08, 0.05, 0.24], black, STUFF.gloss)
}, 200)
const book = (c: RGB, id: string): Junk => junk(`book.${id}`, 2.1, (s) => {
  if (far(s)) return box(s, turned([0, 0.33, 0], 0), [1.7, 0.33, 1.25], c, STUFF.card)
  for (const y of [0.05, 0.62]) box(s, turned([0, y, 0], 0), [1.7, 0.05, 1.25], c, STUFF.card)
  box(s, turned([-1.67, 0.33, 0], 0), [0.05, 0.3, 1.25], c, STUFF.card)
  box(s, turned([0.02, 0.33, 0], 0), [1.6, 0.25, 1.15], hex(0xd8cdb2), STUFF.paper)
  if (!far(s)) mark(s, turned([0.1, 0.682, 0], 0), 0, -0.4, 1, 0.22, hex(0xe6d9b0))
}, 240)
const eggs = junk('eggs', 2.6, (s) => {
  const c = hex(0x9a9690)
  if (far(s)) return top(s, 2.4, 0.5, 0.95, c, STUFF.paper)
  box(s, turned([0, 0.18, 0], 0), [2.4, 0.18, 0.95], c, STUFF.paper)
  for (let i = 0; i < 6; i++) for (const z of [-0.44, 0.44]) puff(s, turned([-1.95 + i * 0.78, 0.36, z], 0), [0.34, 0.34, 0.38], mul(c, 0.94 + 0.1 * dice(i * 3 + z)), 6, STUFF.paper, 4)
}, 240)
const tube = junk('tube', 2.9, (s) => far(s) ? box(s, turned([0, 0.4, 0], 0), [2.6, 0.36, 0.36], hex(0xa98a62), STUFF.card) : lathe(s, { ...turned([0, 0.42, 0], 0, 0, Math.PI / 2), o: [2.6, 0.42, 0] }, [[0, 0.42], [5.2, 0.42], [5.2, 0.35, hex(0x7a5f45)], [0, 0.35, hex(0x5a4536)]], hex(0xa98a62), 10, STUFF.card, 'loop'), 260)
const foam = junk('foam', 2.3, (s) => {
  if (far(s)) return top(s, 1.9, 0.7, 0.6, hex(0xd4d6da), STUFF.matt)
  block(s, turned([0, 0.32, 0], 0), [1.9, 0.32, 0.6], hex(0xd4d6da), 0.06, STUFF.matt)
  block(s, turned([-1.3, 0.98, 0], 0), [0.6, 0.42, 0.6], hex(0xcccfd4), 0.06, STUFF.matt)
}, 260)

const purple = hex(0x74549c)
/** What makes the mountain dark, and what covers it: large, and to be seen from everywhere. */
export const BAGS: readonly Junk[] = [bag(1, hex(0x1d1b26)), bag(2, hex(0x23202c)), bag(3, hex(0x2a3142))]
export const PRESSED: readonly Junk[] = [carton(0), page(1), carton(1), crate, page(0), awning, map, carton(0), page(2)]
export const COVERS: readonly Junk[] = [page(0), cereal(hex(0xb8483a), yellow, 'red'), page(1), carton(0), cereal(hex(0x3f78a8), white, 'blue'), page(2), pizza, cereal(hex(0xd0a53c), red, 'gold')]
/** What one knows, and looks at from the road. */
export const KNOWN: readonly Junk[] = [keyboard(hex(0xb7ad9c), hex(0xcfc6b4), 'old'), compact, floppy(hex(0x2f3a56), 'blue'), graphics, phone, cup(0), bottle, pad, book(hex(0x8c3440), 'red'), eggs, tube, foam, cup(1),
  compact, floppy(hex(0x9a3038), 'red'), book(hex(0x2f6a5c), 'green'), keyboard(hex(0x2c2a35), hex(0x4a4757), 'black'), floppy(purple, 'purple')]
