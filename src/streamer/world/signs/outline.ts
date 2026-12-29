import { LETTERS } from '../../roll/letters'
import { disc, type P2 } from './cut'
import { MARKS, taken } from './glyphs'

// The fat letters of the logo as lines round them, a letter 1 high: what stands about as tall as a house is cut from these.

export interface Shape { edge: P2[]; holes: P2[][] }
export interface Outline { wide: number; shapes: Shape[] }

/** The points of a path of M, L, H, V, Q, C and Z, its bends in a few steps. */
function rings(d: string): P2[][] {
  const out: P2[][] = []
  let [x, y] = [0, 0]
  for (const [, op, rest] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    const ring = out[out.length - 1]
    const to = (u: number, v: number) => {
      if (Math.hypot(u - x, v - y) > 0.8) ring.push([u, v])
      ;[x, y] = [u, v]
    }
    if (op === 'M') {
      out.push([[n[0], n[1]]])
      ;[x, y] = n
      for (let i = 2; i < n.length; i += 2) out[out.length - 1].push([n[i], n[i + 1]])
    } else if (op === 'L') for (let i = 0; i < n.length; i += 2) to(n[i], n[i + 1])
    else if (op === 'H') n.forEach((v) => to(v, y))
    else if (op === 'V') n.forEach((v) => to(x, v))
    else if (op === 'Q') for (let i = 0; i < n.length; i += 4) {
      const [a, b] = [x, y], [c, e, u, v] = n.slice(i, i + 4)
      const steps = Math.hypot(u - a, v - b) > 24 ? 5 : 3
      for (let k = 1; k <= steps; k++) {
        const t = k / steps, s = 1 - t
        to(s * s * a + 2 * s * t * c + t * t * u, s * s * b + 2 * s * t * e + t * t * v)
      }
    } else if (op === 'C') for (let i = 0; i < n.length; i += 6) {
      const [a, b] = [x, y], [c, e, g, h, u, v] = n.slice(i, i + 6)
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, s = 1 - t
        to(s ** 3 * a + 3 * s * s * t * c + 3 * s * t * t * g + t ** 3 * u, s ** 3 * b + 3 * s * s * t * e + 3 * s * t * t * h + t ** 3 * v)
      }
    }
  }
  // Closed twice is once too often.
  return out.map((r) => (Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 0.8 ? r.slice(0, -1) : r))
}
export function within([x, y]: P2, ring: readonly P2[]): boolean {
  let odd = false
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length]
    if (b > y !== d > y && x < a + ((y - b) / (d - b)) * (c - a)) odd = !odd
  })
  return odd
}
/** Metres from a point to the nearest edge of a shape. */
export function edgeOf([x, y]: P2, { edge, holes }: Shape): number {
  let best = Infinity
  for (const ring of [edge, ...holes]) ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length]
    const [u, v] = [c - a, d - b]
    const t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)))
    best = Math.min(best, Math.hypot(x - a - u * t, y - b - v * t))
  })
  return best
}

const SQUASHED = 0.78
/** What stands over a letter that has made room for it, or hangs under it, cut as fat as the rest. */
const OVER: Record<string, readonly P2[][]> = {
  dots: [-0.17, 0.17].map((x) => disc(0.08, 8, x, 0.91)),
  acute: [[[-0.1, 0.83], [0.02, 0.83], [0.17, 0.99], [-0.01, 1]]], grave: [[[-0.02, 0.83], [0.1, 0.83], [0.01, 1], [-0.17, 0.99]]],
  roof: [[[-0.2, 0.83], [-0.07, 0.83], [0, 0.9], [0.07, 0.83], [0.2, 0.83], [0.06, 1], [-0.06, 1]]], caron: [[[-0.06, 0.83], [0.06, 0.83], [0.2, 1], [0.07, 1], [0, 0.93], [-0.07, 1], [-0.2, 1]]],
  wave: [[[-0.21, 0.83], [-0.07, 0.89], [0.06, 0.84], [0.21, 0.92], [0.2, 1.01], [0.07, 0.95], [-0.06, 1], [-0.22, 0.93]]],
  ring: [disc(0.1, 10, 0, 0.91)], tail: [[[-0.05, 0.19], [0.1, 0.19], [0.04, 0.01], [-0.13, 0.03]]],
}
/** Ä is a lower A with two dots over it. */
function marked(char: string): Outline | null {
  const t = taken(char.toUpperCase())
  if (!t || !LETTERS[t.base]) return null
  const base = outline(t.base), name = MARKS[t.mark][0], foot = name === 'tail' ? 1 - SQUASHED : 0
  const low = (r: readonly P2[]) => r.map(([x, y]): P2 => [x, foot + y * SQUASHED])
  return { wide: Math.max(base.wide, 0.46), shapes: [...base.shapes.map(({ edge, holes }) => ({ edge: low(edge), holes: holes.map(low) })), ...OVER[name].map((edge) => ({ edge: [...edge], holes: [] }))] }
}

const made = new Map<string, Outline>()
/** One nobody has cut yet is a question mark. Small letters are capitals here. `d`: another drawing of it, of any size. */
export function outline(char: string, d?: string): Outline {
  const key = d ?? char
  let o = made.get(key)
  if (!o && !d && !LETTERS[char.toUpperCase()] && (o = marked(char) ?? undefined)) made.set(key, o)
  if (!o) {
    const l = LETTERS[char.toUpperCase()] ?? LETTERS['?']
    const raw = rings(d ?? l.d), ys = raw.flat().map((p) => p[1])
    const [top, high] = d ? [Math.min(...ys), Math.max(...ys) - Math.min(...ys)] : [0, 131]
    const all = raw.map((r) => r.map(([x, y]): P2 => [x / high, 1 - (y - top) / high]))
    const edges = all.filter((r) => !all.some((q) => q !== r && within(r[0], q)))
    const left = Math.min(...edges.flat().map((p) => p[0])), right = Math.max(...edges.flat().map((p) => p[0])), mid = (left + right) / 2
    const shift = (r: P2[]) => r.map(([x, y]): P2 => [x - mid, y])
    made.set(key, o = { wide: right - left, shapes: edges.map((e) => ({ edge: shift(e), holes: all.filter((r) => r !== e && !edges.includes(r) && within(r[0], e)).map(shift) })) })
  }
  return o
}
