import { add, cross, dirIn, hex, mix3, mul, Sink, tube, unit, type Ring } from '../../../deadwatch/ending/mesh'
import { onLine, type Line } from '../../ride/rails'
import { STUFF, type Frame, type State, type V3 } from '../../types'
import { print, TALL } from './print'

// The receipt of the whole game: a till roll as high as a house, and the 209 metres of paper it leaves on the mountain.

/** Half its width, and how thick the bare tube is. */
export const HALF = 3, TUBE = 0.6
const FULL = 3
/** Metres between two printed lines, the first of them, and the bars at the end. */
const EVERY = 14, FIRST = 19, BARS = 16

const white = hex(0xf6f3e8), shade = hex(0xd9d6ea), ink = hex(0x3c3a5c), tubeBrown = hex(0xc98a4b), red = hex(0xf0607a)

/** How thick the roll still is when so much of the paper has run off it. */
export const thick = (l: Line, along: number): number => Math.sqrt(TUBE ** 2 + (FULL ** 2 - TUBE ** 2) * Math.max(0, 1 - along / l.long))

/** The paper's line: it leans into its bends. */
export function banked(points: readonly V3[]): readonly V3[] {
  return points.map((_, i) => {
    const [a, b, c] = [points[Math.max(0, i - 1)]!, points[i]!, points[Math.min(points.length - 1, i + 1)]!]
    const [u, v] = [unit([b[0] - a[0], 0, b[2] - a[2]]), unit([c[0] - b[0], 0, c[2] - b[2]])]
    if (i === 0 || i === points.length - 1) return [0, 1, 0]
    // To the right of the way it goes, and how sharply it bends there.
    const bend = (u[0] * v[2] - u[2] * v[0]) * 0.55
    return unit([-u[2] * bend, 1, u[0] * bend])
  })
}

/** The paper's own frame there: x to the right, y up, z back. */
export function sheet(l: Line, d: number): Frame {
  const { at, go, up } = onLine(l, d)
  const right = unit(cross(go, up))
  return { o: at, x: right, y: cross(right, go), z: mul(go, -1) }
}

/** The same between two points of the paper as it is drawn, which goes straight from one to the next: what is printed lies on that. */
function printed(l: Line, d: number): Frame {
  const i = Math.floor(d / STEP) * STEP
  const [a, b] = [sheet(l, i), sheet(l, Math.min(l.long, i + STEP))]
  const u = (d - i) / STEP
  const mid = sheet(l, i + STEP / 2)
  return { o: mix3(a.o, b.o, u), x: unit(mix3(a.x, b.x, u)), y: mid.y, z: mid.z }
}

/** What it says when nobody has told it. */
export function words(s: State): readonly string[] {
  if (s.receipt) return s.receipt
  const sec = Math.floor(s.tick / 60)
  return ['CHEESE', '1.0', 'FALL', '27 M', 'HATS', String(s.found.length), 'TIME', `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 'TOTAL', '1 MOUSE', 'NO REFUND']
}

/** Its upper side lies a finger over its lower one, and its edges curl. */
const ACROSS = [[-1, 0.42], [-0.8, 0.1], [0, 0], [0.8, 0.1], [1, 0.42]] as const
const STEP = 1

/** The whole of it, laid down; and how many of its numbers are there after each piece, so that one can draw what has run off. */
export function paper(l: Line, text: readonly string[]): { mesh: Sink; upTo(along: number): number } {
  const mesh = new Sink()
  const ends: number[] = []
  const n = Math.ceil(l.long / STEP)
  const edge = (d: number, x: number, up: number): V3 => {
    const f = sheet(l, d)
    return add(add(f.o, f.x, x * HALF), f.y, up)
  }
  const lines = text.map((t, i) => ({ t, at: FIRST + i * EVERY })).filter(({ at }) => at + TALL < l.long - BARS - 2)
  for (let i = 0; i < n; i++) {
    const [a, b] = [i * STEP, Math.min(l.long, (i + 1) * STEP)]
    const f = sheet(l, (a + b) / 2)
    for (let k = 1; k < ACROSS.length; k++) {
      const [[x0, u0], [x1, u1]] = [ACROSS[k - 1]!, ACROSS[k]!]
      const lean = unit([-(u1 - u0), (x1 - x0) * HALF, 0])
      const up = dirIn(f, lean)
      // The coloured edge of the last metres: the roll is nearly empty.
      const c = (k === 1 || k === 4) && a > l.long - 62 ? red : white
      mesh.quad(edge(a, x0, u0), edge(a, x1, u1), edge(b, x1, u1), edge(b, x0, u0), up, c, STUFF.paper)
      mesh.quad(edge(a, x0, u0 - 0.07), edge(b, x0, u0 - 0.07),
        edge(b, x1, u1 - 0.07), edge(a, x1, u1 - 0.07), mul(up, -1), shade, STUFF.paper)
    }
    for (const { t, at } of lines) if (at + TALL > a && at + TALL <= b) print(mesh, t, HALF * 1.6, (d) => printed(l, at + d), ink)
    bars(mesh, l, a, b)
    ends.push(mesh.n)
  }
  return { mesh, upTo: (along) => (along >= l.long - 0.5 ? mesh.n : ends[Math.floor(along / STEP) - 1] ?? 0) }
}

/** The barcode, bar after bar: those that begin on this piece. */
function bars(s: Sink, l: Line, from: number, to: number): void {
  let d = l.long - BARS
  for (let i = 0; d < Math.min(to, l.long - 1.5); i++) {
    const wide = [0.16, 0.34, 0.16, 0.6, 0.24][(i * 7) % 5]!
    if (d >= from) {
      const [a, b] = [printed(l, d), printed(l, d + wide)]
      const p = (f: Frame, x: number): V3 => add(add(f.o, f.x, x), f.y, 0.05 + 0.042 * Math.abs(x))
      for (const [x0, x1] of [[-2.2, 0], [0, 2.2]] as const) s.quad(p(a, x0), p(a, x1), p(b, x1), p(b, x0), a.y, ink, 3)
    }
    d += wide + [0.2, 0.34, 0.2, 0.26][i % 4]!
  }
}

/** The roll itself, its axis across the paper; `turn`: how far it has rolled. */
export function till(s: Sink, f: Frame, r: number, turn: number): void {
  const [c, d] = [Math.cos(turn), Math.sin(turn)]
  // Turned about its axis, which is the frame's x.
  const y: V3 = add(mul(f.y, c), f.z, -d), z: V3 = add(mul(f.z, c), f.y, d)
  const ring = (x: number, k: number): Ring => ({ o: add(f.o, f.x, x), x: y, z, rx: k, rz: k })
  if (r > TUBE + 0.05) tube(s, [ring(-HALF, r), ring(HALF, r)], { c: white, segs: 28, stuff: STUFF.paper })
  // Its layers, on both ends: rings of a darker paper; and the end of it that hangs off.
  for (const side of [-1, 1]) for (let k = TUBE + 0.35; k < r - 0.1; k += 0.42) {
    const n = 24
    for (let i = 0; i < n; i++) {
      const p = (a: number, q: number): V3 => add(add(add(f.o, f.x, side * (HALF + 0.015)), y, Math.cos(a) * q), z, Math.sin(a) * q)
      const [a0, a1] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]
      s.quad(p(a0, k), p(a1, k), p(a1, k + 0.07), p(a0, k + 0.07), mul(f.x, side), shade, STUFF.paper)
    }
  }
  tube(s, [ring(-HALF - 0.12, TUBE), ring(HALF + 0.12, TUBE)],
    { c: tubeBrown, segs: 14, stuff: STUFF.liner, caps: false })
  tube(s, [ring(-HALF - 0.1, TUBE * 0.74), ring(HALF + 0.1, TUBE * 0.74)], { c: ink, segs: 14, stuff: STUFF.liner })
}
