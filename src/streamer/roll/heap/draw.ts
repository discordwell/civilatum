import { box, dice, hex, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { floor, ground, slope, width } from '../course'
import { place, point, stand } from '../model'
import { above } from '../shape'
import { PALE, STUFF, type Course, type Live, type Look, type SectionId, type State, type Thing, type ThingKind } from '../types'

// What every section's file is made of, and the tools they share.

/** A thing of the course drawn at its place: `f` stands on the way under its middle, turned and tilted with it. */
export interface Draw {
  /** It never moves: drawn once, with a state that has not begun. */
  still?: boolean
  draw(m: Sink, f: Frame, t: Thing, l: Live, s: State, look: Look): void
  /** What lies thin over the finished picture, in front of everything and without the ink line: rain. */
  over?(m: Sink, f: Frame, t: Thing, l: Live, s: State): void
}
export interface Part {
  id: SectionId
  /** The way itself from a to b, about a metre: the i-th piece. */
  way(m: Sink, c: Course, a: number, b: number, i: number): void
  /** What fills the Heap between this turn and the one above, at a whole x. */
  flank(m: Sink, c: Course, x: number): void
  /** What stands about in this section; once. */
  set?(m: Sink, c: Course): void
  things: Partial<Record<ThingKind, Draw>>
}

/** A piece of the way across from l to r, `up` over it and this thick, tilted with the boards. */
export function slab(m: Sink, c: Course, a: number, b: number, l: number, r: number, up: number, thick: number, color: number,
  side = color, stuff: number = STUFF.matt) {
  const P = (x: number, z: number, y = 0) => point(c, x, ground(c, x, z) + up - y, z)
  const A = P(a, l), B = P(a, r), C = P(b, r), D = P(b, l)
  const f = place(c, (a + b) / 2, 0, 0, slope(c, (a + b) / 2))
  const inv = (p: V3): V3 => [-p[0], -p[1], -p[2]]
  const s = hex(side)
  m.quad(A, B, C, D, f.y, hex(color), stuff)
  if (thick <= 0) return
  const E = P(a, l, thick), F = P(a, r, thick), G = P(b, r, thick), H = P(b, l, thick)
  m.quad(E, F, G, H, inv(f.y), s, stuff)
  m.quad(A, E, F, B, inv(f.x), s, stuff)
  m.quad(C, D, H, G, f.x, s, stuff)
  m.quad(B, C, G, F, f.z, s, stuff)
  m.quad(A, D, H, E, inv(f.z), s, stuff)
}

/** The plain way: boards on a darker bed, an edge on both sides, and yellow before a lip. */
export function plainWay(top: [number, number], bed: number, edge: number, posts = 0x303858) {
  return (m: Sink, c: Course, a: number, b: number, i: number) => {
    const w = width(c, (a + b) / 2)
    slab(m, c, a, b - 0.012, -w, w, 0, 0.2, top[i % 2], top[1])
    slab(m, c, a, b, -w + 0.05, w - 0.05, -0.2, 0.62, bed)
    const kerb = c.sections.find((s) => a >= s.from && b <= s.to)?.kerb
    for (const k of [-1, 1]) {
      const [l, r] = k < 0 ? [-w, -w + 0.3] : [w - 0.3, w]
      slab(m, c, a, b, l, r, kerb ? 0.34 : 0.03, kerb ? 0.36 : 0.05, i % 2 ? edge : 0xfff2cb, i % 2 ? edge : 0xfff2cb)
    }
    if (c.gaps.some((g) => Math.abs(g.from - b) < 0.01) || floor(c, b) - floor(c, b + 0.02) > 0.4) for (let j = 0; j < 8; j++)
      slab(m, c, b - 0.6, b, -w + (j * w) / 4, -w + ((j + 1) * w) / 4, 0.045, 0.05, j % 2 ? 0x303858 : 0xffbf29)
    if (i % 4 === 0) for (const k of [-1, 1]) {
      const h = 2.3
      box(m, stand(c, a + 0.2, -0.8 - h / 2, k * (w - 0.45)), [0.12, h / 2, 0.12], hex(posts))
    }
  }
}

/** The plain filling: blocks of the section's paints from this way's edge up to the way above, and a wall behind them. */
export function plainFlank(paints: number[]) {
  return (m: Sink, c: Course, x: number) => {
    const up = above(c.shape, x)
    const on = c.shape.tower < Infinity && up < c.shape.tower + 14
    const [w, r] = [width(c, x), c.shape.rad(x)]
    if (x > c.shape.tower) return
    const top = on ? floor(c, Math.min(up, c.long)) - 1.6 : floor(c, x) + 2.2
    const inner = on ? c.shape.rad(up) + width(c, up) - r - 1.2 : -Math.min(5, r - 2)
    const outer = -w - 0.9
    const rows = Math.ceil((top - floor(c, x) + 1) / 1.25)
    for (let j = 0; j < rows; j++) {
      const u = (j + 0.4) / rows
      const n = Math.round(x * 13) + j * 131
      const y = -0.8 + (top - floor(c, x) + 0.8) * u
      if (y > top - floor(c, x)) continue
      const f = stand(c, x + (dice(n) - 0.5) * 0.5, y, outer + (inner - outer) * u - 0.5, (dice(n + 1) - 0.5) * 0.5)
      const [a, b] = [0.7 + dice(n + 3) * 0.35, 0.55 + dice(n + 4) * 0.2]
      box(m, f, [a, b, 0.9], hex(paints[Math.floor(dice(n + 2) * paints.length)]), PALE)
    }
    // Behind them, so that nobody sees through the Heap.
    const deep = Math.max(1.5, r + Math.min(inner, outer) - 1.4)
    const [p, q] = [c.shape.bearing(x), c.shape.bearing(x + 1.02)]
    const [lo, hi] = [floor(c, x) - 1.6, top + 0.6]
    const P = (a: number, y: number): V3 => [Math.sin(a) * deep, y, Math.cos(a) * deep]
    m.quad(P(p, lo), P(q, lo), P(q, hi), P(p, hi), [Math.sin(p), 0, Math.cos(p)], hex(0x59627a), PALE)
  }
}

/** The boards' tilt and the climb at a thing's place, for what lies on the way. */
export const lying = (c: Course, x: number, h = 0, z = 0) => place(c, x, h, z, slope(c, x))
