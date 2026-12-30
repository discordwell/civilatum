import { kraft } from '../../things/packing'
import { add, atIn, cross, dirIn, hex, len, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { write, type Hand } from '../../signs/hand'
import { STUFF } from '../../types'

// What everything here is made of: sheets of cardboard cut out with a knife, and a marker pen.

/** Browns of one kind: draw/surface.ts makes corrugated board of them and keeps how light they are. */
export const KRAFT = kraft, DARK = hex(0x917f61), PALE = hex(0xdecba6), TAPE = hex(0xeed9ad)
/** One sheet is lighter than the next. */
export const board = (seed: number): RGB => mul(KRAFT, 0.93 + ((seed * 0.618) % 1) * 0.14)
export const PEN = hex(0x2b2230), PAPER = hex(0xfbf4e2), GREEN = hex(0x1dc471), SEA = hex(0x3f86dc), SUN = hex(0xffc42e), HOLE = hex(0x231d2b)

/** A corner of a sheet: to the right as one looks at its front, and up from its foot. */
export type Point = readonly [x: number, y: number]
/** Cut out along these corners, anticlockwise as one looks at the front. A straight line may be a torn one: `cut` adds its little steps. */
export type Outline = readonly Point[]

/** Triangles of an outline without holes: ears are cut off until nothing is left. */
function ears(ps: Outline): [number, number, number][] {
  const left = ps.map((_, i) => i)
  const turn = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const out: [number, number, number][] = []
  for (let guard = 0; left.length > 3 && guard < 4000; guard++) {
    const i = guard % left.length
    const [a, b, c] = [left[(i + left.length - 1) % left.length]!, left[i]!, left[(i + 1) % left.length]!]
    if (turn(ps[a]!, ps[b]!, ps[c]!) <= 1e-9) continue
    if (left.some((k) => k !== a && k !== b && k !== c && turn(ps[a]!, ps[b]!, ps[k]!) >= 0 && turn(ps[b]!, ps[c]!, ps[k]!) >= 0 && turn(ps[c]!, ps[a]!, ps[k]!) >= 0)) continue
    out.push([a, b, c])
    left.splice(i, 1)
  }
  if (left.length === 3) out.push(left as [number, number, number])
  return out
}
const cuts = new WeakMap<Outline, [number, number, number][]>()

/**
 * A sheet that stands in `f`: its foot in the middle at the origin, its front looks along x, y is up. `side` paints the cut edge,
 * pale as torn cardboard is.
 */
export function sheet(s: Sink, f: Frame, shape: Outline, thick: number, c: RGB = KRAFT, back: RGB = DARK, stuff: number = STUFF.card): void {
  let tris = cuts.get(shape)
  if (!tris) cuts.set(shape, (tris = ears(shape)))
  const h = thick / 2
  const at = ([x, y]: Point, d: number): V3 => atIn(f, [d, y, -x])
  const away = mul(f.x, -1)
  s.room(tris.length * 6 + shape.length * 6)
  const put = (p: V3, n: V3, tint: RGB) => s.corner(p[0], p[1], p[2], n[0], n[1], n[2], tint, stuff)
  for (const t of tris) {
    for (const i of t) put(at(shape[i]!, h), f.x, c)
    for (const i of [t[0], t[2], t[1]]) put(at(shape[i]!, -h), away, back)
  }
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length]!
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const n = dirIn(f, [0, -(q[0] - p[0]) / l, -(q[1] - p[1]) / l])
    s.quad(at(p, h), at(p, -h), at(q, -h), at(q, h), n, PALE, STUFF.paper)
  })
}

/** The front of a sheet to write on: x to the right as one reads, z out of it. `x` and `y`: a point on it. */
export const front = (f: Frame, x: number, y: number, thick: number): Frame =>
  ({ o: atIn(f, [thick / 2, y, -x]), x: mul(f.z, -1), y: f.y, z: f.x })
export const behind = (f: Frame, x: number, y: number, thick: number): Frame =>
  ({ o: atIn(f, [-thick / 2, y, -x]), x: f.z, y: f.y, z: mul(f.x, -1) })
/** Flat on the ground, to be read by whoever drives along `f.x`. */
export const down = (f: Frame, y = 0): Frame => ({ o: atIn(f, [0, y, 0]), x: f.z, y: f.x, z: f.y })

export const pen = (s: Sink, f: Frame, text: string, hand: Hand) => write(s, f, text, { colour: PEN, stuff: STUFF.flat, ...hand })

/** A line of the pen on a surface, through points given in it (x right, y up). */
export function stroke(s: Sink, f: Frame, points: readonly Point[], half: number, c: RGB = PEN, lift = 0.012): void {
  for (let i = 1; i < points.length; i++) {
    const [[a, b], [p, q]] = [points[i - 1]!, points[i]!]
    const k = half / (Math.hypot(p - a, q - b) || 1)
    const [u, v] = [(p - a) * k, (q - b) * k]
    const at = (x: number, y: number) => atIn(f, [x, y, lift])
    s.quad(at(a - u + v, b - v - u), at(p + u + v, q + v - u), at(p + u - v, q + v + u), at(a - u - v, b - v + u), f.z, c, STUFF.flat)
  }
}
/** A strip of tape stuck on a surface. */
export function tape(s: Sink, f: Frame, x: number, y: number, long: number, wide: number, turn = 0, c: RGB = TAPE): void {
  const [cs, sn] = [Math.cos(turn), Math.sin(turn)]
  const at = (u: number, v: number) => atIn(f, [x + u * cs - v * sn, y + u * sn + v * cs, 0.01])
  const [l, w] = [long / 2, wide / 2]
  s.quad(at(-l, -w), at(l, -w), at(l, w), at(-l, w), f.z, c, STUFF.paper)
}
/** A string from a to b, as thin as one can still see. */
export function string(s: Sink, a: V3, b: V3, r = 0.05, c: RGB = PAPER): void {
  const way = unit(sub(b, a))
  const x = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), z = cross(way, x)
  if (!len(way)) return
  const ring = [0, 1, 2].map((i) => add(mul(x, Math.cos(i * 2.0944) * r), z, Math.sin(i * 2.0944) * r))
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 3]!
    s.quad(add(a, p), add(a, q), add(b, q), add(b, p), unit(add(p, q)), c, STUFF.flat)
  })
}

export const rect = (w: number, h: number, y = 0): Outline => [[-w / 2, y], [w / 2, y], [w / 2, y + h], [-w / 2, y + h]]
/** Cut in a hurry: no corner quite where it should be, and here and there one more. */
export function hasty(shape: Outline, seed: number, by = 0.12, step = 5): Outline {
  let n = seed * 37.7
  const dice = () => {
    const x = Math.sin(++n * 127.1 + 311.7) * 43758.5453
    return (x - Math.floor(x) - 0.5) * 2
  }
  return shape.flatMap((p, i) => {
    const q = shape[(i + 1) % shape.length]!
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    const foot = p[1] === 0 && q[1] === 0
    const many = foot ? 0 : Math.floor(l / step)
    const first: Point = [p[0] + dice() * by, p[1] === 0 ? 0 : p[1] + dice() * by]
    return [first, ...Array.from({ length: many }, (_, k): Point => {
      const u = (k + 1) / (many + 1)
      return [p[0] + (q[0] - p[0]) * u + dice() * by, p[1] + (q[1] - p[1]) * u + dice() * by]
    })]
  })
}
