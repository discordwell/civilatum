import { FLOATS, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { ALP } from './stuff'

// Whatever has grown and is looked at from as near as a mouse is: a surface (ALP.grown) each point of which knows where on its leaf it lies, and what kind of leaf that is. So the painter (draw/alp/grown.ts) can draw its veins where they run, press its skin up
// between them, set dew on it and send the sun through it; and it nods in the wind, and when he passes.
//
//   sheet(s, (u, v) => [x, y, z], { kind: 'lettuce', net: [10, 8], c: GREEN, sway: 0.3 })      u from -1 to 1 across, v from 0 at its foot to 1 at its tip
//
// Only in a `Prop` or in what stands still (`site.draw`), never in what an actor draws by hand: whatever of it moves is handed over as copies (`Actor.copies`).

/** What there is of it, and how large one of it is, in metres across and along: by that its hairs, pores and drops have their true size. */
export const KINDS = {
  lettuce: [2.6, 2.6], cabbage: [4.6, 4.6], pumpkin: [5, 5], bean: [1.5, 1.9], jagged: [1.2, 1.4], broad: [2.8, 3.6], feather: [0.3, 0.5], blade: [0.24, 4],
  petal: [0.8, 2.4], blossom: [0.4, 0.4], trumpet: [2, 2.6],
  stalk: [1, 6], berry: [1.8, 0.7], gourd: [16, 9], root: [2.2, 1.2], heart: [3, 1.6], pod: [0.5, 3], drop: [1, 1], husk: [1, 1], earth: [8, 8], felt: [8, 8], sacking: [4, 4], plume: [0.8, 3], tin: [9, 7], vane: [0.6, 1.3], bur: [6, 6],
} as const satisfies Readonly<Record<string, readonly [number, number]>>
export type Kind = keyof typeof KINDS
const NUMBER = Object.fromEntries(Object.keys(KINDS).map((k, i) => [k, i])) as Readonly<Record<Kind, number>>

/** Steps of u and v, and of how much it sways, which is a metre at the most. */
const FINE = 4095, SWAYS = 63
const part = (c: number): number => (c <= 0 ? 0 : c >= 0.999 ? 0.999 : c)
/** One corner. All that it knows beside its colour stands before the points of the three numbers of that. */
export function corner(s: Sink, p: V3, n: V3, c: RGB, kind: Kind, u: number, v: number, sway = 0): void {
  const step = (x: number, most: number): number => Math.round(Math.min(1, Math.max(0, x)) * most)
  s.corner(p[0], p[1], p[2], n[0], n[1], n[2], [step(u / 2 + 0.5, FINE) + part(c[0]), step(v, FINE) + part(c[1]), NUMBER[kind] * (SWAYS + 1) + step(sway, SWAYS) + part(c[2])], ALP.grown)
}
/** What the painter packs of a corner (draw/gpu.ts): its colour, and four whole numbers: u and v to 32760, its kind, how much it sways. */
export function readCorner(d: Float32Array, at: number, colour: number[], lies: number[]): void {
  const [r, g, b] = [d[at + 6]!, d[at + 7]!, d[at + 8]!], [u, v, w] = [Math.floor(r), Math.floor(g), Math.floor(b)], kind = Math.floor(w / (SWAYS + 1))
  colour[0] = r - u
  colour[1] = g - v
  colour[2] = b - w
  lies[0] = u * 8
  lies[1] = v * 8
  lies[2] = kind
  lies[3] = w - kind * (SWAYS + 1)
}
export const isGrown = (d: Float32Array, at: number): boolean => d[at + FLOATS - 1] === ALP.grown

export type Skin = (u: number, v: number) => V3
export interface How {
  kind: Kind
  /** Pieces across and along. */
  net: readonly [across: number, along: number]
  c: RGB | ((u: number, v: number) => RGB)
  /** Metres it goes to and fro in the wind, there. */
  sway?: number | ((u: number, v: number) => number)
  /** It closes round: its last column is its first one. */
  round?: boolean
  /** Which u and v the painter is told, where they are not the sheet's own. */
  as?: (u: number, v: number) => readonly [u: number, v: number]
  /** It looks to the other side. Nobody sees that, for a leaf has two; but whatever is solid is so only from the side it looks to. As it is, that is up where v goes away from one and u to the left. */
  flip?: boolean
}
/** A skin over two numbers. Which way it faces is taken from its net, so that every wave of it takes the light. */
export function sheet(s: Sink, f: Skin, { kind, net: [m, n], c, sway = 0, round = false, as, flip = false }: How): void {
  const w = m + 1, p: V3[] = [], nn: V3[] = [], cc: RGB[] = [], ss: number[] = [], uv: (readonly [number, number])[] = []
  for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) {
    const [u, v] = [(i / m) * 2 - 1, j / n]
    p.push(f(u, v))
    cc.push(typeof c === 'function' ? c(u, v) : c)
    ss.push(typeof sway === 'function' ? sway(u, v) : sway)
    uv.push(as ? as(u, v) : [u, v])
  }
  for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) {
    const at = (a: number, b: number): V3 => p[Math.min(n, Math.max(0, b)) * w + (round ? ((a % m) + m) % m : Math.min(m, Math.max(0, a)))]!
    // Where a whole row is one point it looks the way the next one does.
    let k = j
    if (Math.hypot(at(0, j)[0] - at(m >> 1, j)[0], at(0, j)[1] - at(m >> 1, j)[1], at(0, j)[2] - at(m >> 1, j)[2]) < 1e-5) k = j ? j - 1 : j + 1
    const [a, b, d, e] = [at(i + 1, k), at(i - 1, k), at(i, k + 1), at(i, k - 1)]
    const [ux, uy, uz, vx, vy, vz] = [a[0] - b[0], a[1] - b[1], a[2] - b[2], d[0] - e[0], d[1] - e[1], d[2] - e[2]]
    const [x, y, z] = [vy * uz - vz * uy, vz * ux - vx * uz, vx * uy - vy * ux], l = (Math.hypot(x, y, z) || 1) * (flip ? -1 : 1)
    nn.push([x / l, y / l, z / l])
  }
  s.room(m * n * 6)
  const put = (k: number): void => corner(s, p[k]!, nn[k]!, cc[k]!, kind, uv[k]![0], uv[k]![1], ss[k])
  const same = (a: number, b: number): boolean => Math.hypot(p[a]![0] - p[b]![0], p[a]![1] - p[b]![1], p[a]![2] - p[b]![2]) < 1e-5
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
    const a = j * w + i, b = a + 1, e = a + w, d = e + 1
    if (!same(a, b)) { put(a); put(b); put(d) }
    if (!same(d, e)) { put(a); put(d); put(e) }
  }
}
