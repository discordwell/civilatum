// The big letters, as slabs that stand in the scene: cut from flat shapes, each a few convex pieces.
import { STUFF, add, atIn, ball, hex, mul, shade, unit, within } from './mesh'
import type { Frame, RGB, Sink, V3 } from './mesh'

type P = readonly [number, number]
interface Glyph {
  w: number
  pieces: readonly (readonly P[])[]
  /** Down the middle of each stroke, for the bulbs. */
  strokes: readonly (readonly P[])[]
}
const T = 0.27
const flip = (w: number, p: readonly P[]): P[] => p.map(([x, y]) => [w - x, y] as const).reverse()
const down = (p: readonly P[]): P[] => p.map(([x, y]) => [x, 1 - y] as const).reverse()
const rect = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const C = 0.17

const cap = (w: number): P[] => [[0, 1 - C], [C, 1], [w - C, 1], [w, 1 - C], [w - T, 1 - T], [T, 1 - T]]
const sideOf = (): P[] => [[0, C], [0, 1 - C], [T, 1 - T], [T, T]]

const O: Glyph = {
  w: 0.88,
  pieces: [cap(0.88), down(cap(0.88)), sideOf(), flip(0.88, sideOf())],
  strokes: [[[0.135, 0.2], [0.135, 0.8], [0.22, 0.865], [0.66, 0.865], [0.745, 0.8], [0.745, 0.2], [0.66, 0.135],
    [0.22, 0.135], [0.135, 0.2]]],
}
/** The upper half of a 3, and its lower half is the same. */
const THREE: readonly P[][] = [
  [[0, 0.75], [0.82, 0.75], [0.82, 1 - C], [0.82 - C, 1], [0, 1]],
  [[0.82 - T, 0.5], [0.75, 0.5], [0.82, 0.6], [0.82, 0.75], [0.82 - T, 0.75]],
  [[0.27, 0.5], [0.82 - T, 0.5], [0.82 - T, 0.62], [0.27, 0.62]],
]
const GLYPHS: Record<string, Glyph> = {
  '3': { w: 0.82, pieces: [...THREE, ...THREE.map(down)], strokes: [] },
  O,
  Y: {
    w: 0.94,
    pieces: [[[0, 1], [0.32, 1], [0.605, 0.46], [0.335, 0.46]], flip(0.94,
      [[0, 1], [0.32, 1], [0.605, 0.46], [0.335, 0.46]]), rect(0.335, 0, 0.605, 0.5)],
    strokes: [[[0.17, 0.93], [0.47, 0.44], [0.77, 0.93]], [[0.47, 0.3], [0.47, 0.08]]],
  },
  U: {
    w: 0.86,
    pieces: [[[0, C], [0, 1], [T, 1], [T, T]], flip(0.86, [[0, C], [0, 1], [T, 1], [T, T]]), down(cap(0.86))],
    strokes: [[[0.135, 0.93], [0.135, 0.2], [0.22, 0.135], [0.64, 0.135], [0.725, 0.2], [0.725, 0.93]]],
  },
  W: {
    w: 1.26,
    pieces: [[[0, 1], [0.27, 1], [0.5, 0], [0.2, 0]], [[0.24, 0], [0.5, 0], [0.74, 0.8], [0.52, 0.8]],
      flip(1.26, [[0, 1], [0.27, 1], [0.5, 0], [0.2, 0]]), flip(1.26, [[0.24, 0], [0.5, 0], [0.74, 0.8], [0.52, 0.8]])],
    strokes: [[[0.14, 0.93], [0.36, 0.08], [0.63, 0.72], [0.9, 0.08], [1.12, 0.93]]],
  },
  I: { w: 0.29, pieces: [rect(0, 0, 0.29, 1)], strokes: [[[0.145, 0.93], [0.145, 0.07]]] },
  N: {
    w: 0.92,
    pieces: [rect(0, 0, T, 1), rect(0.92 - T, 0, 0.92, 1), [[0, 1], [0.31, 1], [0.92, 0], [0.61, 0]]],
    strokes: [[[0.135, 0.07], [0.135, 0.93]], [[0.27, 0.78], [0.65, 0.22]], [[0.785, 0.07], [0.785, 0.93]]],
  },
  L: { w: 0.7, pieces: [rect(0, 0, T, 1), rect(T, 0, 0.7, T)], strokes: [[[0.135, 0.93], [0.135, 0.135],
    [0.6, 0.135]]] },
  S: {
    w: 0.82,
    pieces: [
      [[0, 1 - C], [C, 1], [0.82, 1], [0.82, 0.75], [0, 0.75]],
      [[0, 0.75], [T, 0.75], [T, 0.62], [0, 0.5]],
      [[0, 0.5], [T * 0.6, 0.38], [0.82, 0.38], [0.82, 0.5], [0.82 - T * 0.6, 0.62], [0, 0.62]],
      [[0.82 - T, 0.25], [0.82, 0.25], [0.82, 0.5], [0.82 - T, 0.38]],
      [[0, 0], [0.82 - C, 0], [0.82, C], [0.82, 0.25], [0, 0.25]],
    ],
    strokes: [[[0.7, 0.875], [0.22, 0.875], [0.135, 0.8], [0.135, 0.62], [0.22, 0.5], [0.6, 0.5], [0.685, 0.4],
      [0.685, 0.2], [0.6, 0.125], [0.12, 0.125]]],
  },
  E: { w: 0.76, pieces: [rect(0, 0, T, 1), rect(T, 0.75, 0.76, 1), rect(T, 0.385, 0.68, 0.625),
    rect(T, 0, 0.76, 0.25)], strokes: [[[0.65, 0.875], [0.135, 0.875], [0.135, 0.125], [0.65, 0.125]],
    [[0.28, 0.505], [0.58, 0.505]]] },
  '7': { w: 0.8, pieces: [rect(0, 0.74, 0.8, 1), [[0.5, 0.75], [0.8, 0.75], [0.46, 0], [0.16, 0]]], strokes: [] },
}
GLYPHS['0'] = O
// For the names of the stops alone, which are small and have no bulbs.
Object.assign(GLYPHS, {
  F: { w: 0.74, pieces: [rect(0, 0, T, 1), rect(T, 0.75, 0.74, 1), rect(T, 0.36, 0.66, 0.6)], strokes: [] },
  C: { w: 0.84, pieces: [cap(0.84), down(cap(0.84)), sideOf(), rect(0.84 - T, 0.64, 0.84, 1 - T), rect(0.84 - T, T, 0.84, 0.36)], strokes: [] },
  A: { w: 0.88, pieces: [cap(0.88), rect(0, 0, T, 1 - T), rect(0.88 - T, 0, 0.88, 1 - T), rect(T, 0.26, 0.88 - T, 0.48)], strokes: [] },
  B: { w: 0.86, pieces: [...THREE, ...THREE.map(down)].map((p) => p.map(([x, y]) => [x + 0.04, y] as const)).concat([rect(0, 0, T, 1)]), strokes: [] },
  T: { w: 0.8, pieces: [rect(0, 1 - T, 0.8, 1), rect(0.4 - T / 2, 0, 0.4 + T / 2, 1 - T)], strokes: [] },
  H: { w: 0.88, pieces: [rect(0, 0, T, 1), rect(0.88 - T, 0, 0.88, 1), rect(T, 0.38, 0.88 - T, 0.62)], strokes: [] },
} satisfies Record<string, Glyph>)

export const GAP = 0.12
export const widthOf = (word: string): number => [...word].reduce((w, c) => w + (GLYPHS[c]?.w ?? 0.4) + GAP, -GAP)

export interface Slab {
  front: RGB
  side: RGB
  /** A dark plate behind, this much bigger all round; 0 for none. */
  edge?: number
  edgeTint?: RGB
  depth?: number
  bulbs?: boolean
  stuff?: number
}

/** One letter, its middle at the frame's place, `k` tall. */
export function letter(s: Sink, c: string, f: Frame, k: number, look: Slab): void {
  const g = GLYPHS[c]
  if (!g) return
  const d = (look.depth ?? 0.24) / 2
  const at = (x: number, y: number, z: number): V3 => atIn(f, [(x - g.w / 2) * k, (y - 0.5) * k, z * k])
  const stuff = look.stuff ?? STUFF.letter
  const plate = (grow: number, z0: number, z1: number, face: RGB, side: RGB): void => {
    for (const p0 of g.pieces) {
      const mx = p0.reduce((a, p) => a + p[0], 0) / p0.length
      const my = p0.reduce((a, p) => a + p[1], 0) / p0.length
      // Each edge moved out by the same amount.
      const p = grow === 0 ? p0 : p0.map(([x, y]): P => [x + Math.sign(x - mx) * grow, y + Math.sign(y - my) * grow])
      s.room((p.length - 2) * 3 + p.length * 6)
      for (let i = 1; i < p.length - 1; i++)
        for (const q of [p[0]!, p[i]!, p[i + 1]!]) {
          const o = at(q[0], q[1], z1)
          s.corner(o[0], o[1], o[2], f.z[0], f.z[1], f.z[2], face, stuff)
        }
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length]!
        let n = unit([b[1] - a[1], a[0] - b[0], 0])
        if (n[0] * (a[0] - mx) + n[1] * (a[1] - my) < 0) n = mul(n, -1)
        s.quad(at(a[0], a[1], z1), at(b[0], b[1], z1), at(b[0], b[1], z0), at(a[0], a[1], z0),
          unit(add(mul(f.x, n[0]), f.y, n[1])), side, stuff)
      })
    }
  }
  plate(0, -d, d, look.front, look.side)
  if (look.edge) plate(look.edge, -d * 1.5, -d * 0.5, look.edgeTint ?? hex(0x140a12),
    shade(look.edgeTint ?? hex(0x140a12), 0.7))
  if (!look.bulbs) return
  for (const line of g.strokes)
    for (let i = 0; i < line.length - 1; i++) {
      const [a, b] = [line[i]!, line[i + 1]!]
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.125))
      for (let j = i === 0 ? 0 : 1; j <= n; j++) {
        const u = j / n
        ball(s, within({ ...f, o: at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, d) },
          { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }), [0.034 * k, 0.034 * k, 0.026 * k],
          hex(0xfff3c4), STUFF.bulb, 7)
      }
    }
}

/** A word in a row, its middle at the frame's place; `each` moves a letter on its own. */
export function word(s: Sink, text: string, f: Frame, k: number, look: Slab,
  each?: (i: number) => { move: Frame; k: number } | null): void {
  let x = -widthOf(text) / 2
  ;[...text].forEach((c, i) => {
    const w = GLYPHS[c]?.w ?? 0.4
    const e = each ? each(i) : { move: { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as Frame, k: 1 }
    if (e && GLYPHS[c]) letter(s, c, within({ ...f, o: atIn(f, [(x + w / 2) * k, 0, 0]) },
      { ...e.move, o: mul(e.move.o, k) }), k * e.k, look)
    x += w + GAP
  })
}
