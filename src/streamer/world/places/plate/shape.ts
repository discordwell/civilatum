import { add, atIn, dice, mix3, mul, unit, type Frame, type RGB, type Sink, type V3 }
  from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'

// Things cut out of a sheet: letters, a house front, a shark, a pointer. An outline is points across and up, seen from the front.
// In its frame such a thing faces +x like everything on the island, so `across` runs along -z.

export type P2 = readonly [across: number, up: number]

const area = (p: readonly P2[]): number => p.reduce((a, [x, y], i) => {
  const [u, v] = p[(i + 1) % p.length]
  return a + x * v - u * y
}, 0) / 2
/** The same outline, running round to the left (or to the right). */
const wound = (p: readonly P2[], left = true): P2[] => (area(p) > 0 === left ? [...p] : [...p].reverse())
const turn = (a: P2, b: P2, c: P2): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const within = (p: P2, a: P2, b: P2, c: P2): boolean => turn(a, b, p) > 1e-9 && turn(b, c, p) > 1e-9 && turn(c, a, p) > 1e-9

/** Joins every hole to the outline by a cut, from its rightmost point, so that one line runs round all of it. */
function joined(outline: readonly P2[], holes: readonly (readonly P2[])[]): P2[] {
  let ring = wound(outline)
  const right = (h: readonly P2[]): number => h.reduce((k, p, i) => (p[0] > h[k][0] ? i : k), 0)
  const rest = holes.map((q) => wound(q, false)).sort((a, b) => b[right(b)][0] - a[right(a)][0])
  for (const [k, h] of rest.entries()) {
    const from = right(h)
    const m = h[from]
    // The nearest point of the ring one can see from there, past the holes that are still to come.
    const clear = (p: P2): boolean => [ring, ...rest.slice(k)].every((line) => line.every((a, i) => {
      const b = line[(i + 1) % line.length]
      if (a === p || b === p || a === m || b === m) return true
      return turn(m, p, a) * turn(m, p, b) > 0 || turn(a, b, m) * turn(a, b, p) > 0
    }))
    const order = ring.map((p, i) => ({ i, d: Math.hypot(p[0] - m[0], p[1] - m[1]) })).sort((a, b) => a.d - b.d)
    // A corner where a cut begins is there twice: only one of them looks this way.
    const looks = (i: number): boolean => {
      const [a, b, c] = [ring[(i + ring.length - 1) % ring.length], ring[i], ring[(i + 1) % ring.length]]
      const [u, v] = [turn(a, b, m) > 0, turn(b, c, m) > 0]
      return turn(a, b, c) > 0 ? u && v : u || v
    }
    const { i } = order.find(({ i }) => looks(i) && clear(ring[i])) ?? order[0]
    ring = [...ring.slice(0, i + 1), ...h.slice(from), ...h.slice(0, from + 1), ...ring.slice(i)]
  }
  return ring
}

const cut = new WeakMap<readonly P2[], P2[]>()
/** An outline with holes in it as triangles, three points each. */
export function fill(outline: readonly P2[], holes: readonly (readonly P2[])[] = []): P2[] {
  const known = cut.get(outline)
  if (known) return known
  const ring = joined(outline, holes)
  const left = ring.map((_, i) => i)
  const out: P2[] = []
  let idle = 0
  for (let k = 0; left.length > 3 && idle <= left.length; k++) {
    const n = left.length
    const at = k % n
    const [a, b, c] = [ring[left[(at + n - 1) % n]], ring[left[at]], ring[left[(at + 1) % n]]]
    if (turn(a, b, c) <= 1e-9 && idle < n || left.some((i) => within(ring[i], a, b, c))) {
      idle++
      continue
    }
    if (turn(a, b, c) > 1e-9) out.push(a, b, c)
    left.splice(at, 1)
    idle = 0
    k--
  }
  if (left.length === 3) out.push(...left.map((i) => ring[i]))
  cut.set(outline, out)
  return out
}

/** Every point moved `by` metres inwards. */
export function inset(p: readonly P2[], by: number): P2[] {
  const ring = wound(p)
  const n = ring.length
  return ring.map((b, i) => {
    const [a, c] = [ring[(i + n - 1) % n], ring[(i + 1) % n]]
    const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]]
    const [l, m] = [Math.hypot(ux, uy) || 1, Math.hypot(vx, vy) || 1]
    const [nx, ny] = [-uy / l - vy / m, ux / l + vx / m]
    const k = by / Math.max(0.7, (nx * nx + ny * ny) / 2)
    return [b[0] + nx * k, b[1] + ny * k] as const
  })
}

type Tint = RGB | ((across: number, up: number) => RGB)
const tintAt = (c: Tint, x: number, y: number): RGB => (typeof c === 'function' ? c(x, y) : c)

export interface Cut {
  thick: number
  front: Tint
  back?: Tint
  edge: Tint
  holes?: readonly (readonly P2[])[]
  /** The front's edge is taken off by so much. */
  bevel?: number
  lip?: Tint
  /** Rounded lip and parting line on moulded lettering. */
  mould?: boolean
  /** Its back is another sheet, of this stuff, and as round at its edge as the front (moulded lettering). */
  rear?: { c: RGB; stuff: number }
  /** What the faces and the edges are made of. */
  stuff?: number
  side?: number
}

/** The outline as a slab, its middle in the plane of the frame. */
export function cutout(s: Sink, f: Frame, outline: readonly P2[], o: Cut): void {
  const { holes = [], bevel = 0, stuff = STUFF.matt, side = STUFF.matt } = o
  const h = o.thick / 2
  const p = (q: P2, x: number): V3 => atIn(f, [x, q[1], -q[0]])
  const rings = [wound(outline), ...holes.map((q) => wound(q, false))]
  const inner = bevel ? rings.map((r, i) => (i ? inset([...r], -bevel).reverse() : inset(r, bevel))) : rings
  // A hole's ring runs the other way; inset() winds to the left, so its line is turned back.
  const faces = bevel ? fill(inner[0], inner.slice(1)) : fill(outline, holes)
  const flat = (tris: readonly P2[], x: number, n: V3, c: Tint): void => {
    s.room(tris.length)
    for (const q of tris) s.corner(...p(q, x), ...n, tintAt(c, q[0], q[1]), stuff)
  }
  flat(faces, h, f.x, o.front)
  if (o.rear && bevel) { s.room(faces.length); for (const q of faces) s.corner(...p(q, -h), ...mul(f.x, -1), o.rear.c, o.rear.stuff) }
  else if (o.back !== undefined || !bevel) flat(fill(outline, holes), -h, mul(f.x, -1), o.back ?? o.front)
  else flat(fill(outline, holes), -h, mul(f.x, -1), o.edge)
  for (const [k, ring] of rings.entries()) for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const l = Math.hypot(dx, dy)
    if (l < 1e-6) continue
    // To the right of the way round is out.
    const out: V3 = atIn({ ...f, o: [0, 0, 0] }, [0, -dx / l, -dy / l])
    const edge = tintAt(o.edge, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    const [c, d] = [inner[k][i], inner[k][(i + 1) % ring.length]]
    const lip = tintAt(o.lip ?? o.edge, a[0], a[1])
    if (!o.mould || !bevel) {
      s.quad(p(a, -h), p(b, -h), p(b, h - bevel), p(a, h - bevel), out, edge, side)
      if (bevel) s.quad(p(a, h - bevel), p(b, h - bevel), p(d, h), p(c, h), mix3(out, f.x, 0.5), lip, side)
      continue
    }
    // Follow the bisectors of the corners, so adjacent strips meet even at a tight turn.
    const near = h - bevel
    const row = (x: number, t: number) => [mix3(p(a, x), p(c, x), t), mix3(p(b, x), p(d, x), t)]
    const [u, v] = row(0, -0.082)
    s.quad(p(a, o.rear ? -near : -h), p(b, o.rear ? -near : -h), p(b, -0.025), p(a, -0.025), out, edge, side)
    s.quad(p(a, -0.025), p(b, -0.025), v, u, unit(add(out, f.x, -0.41)), mul(edge, 0.73), side)
    s.quad(u, v, p(b, 0.016), p(a, 0.016), unit(add(out, f.x, 0.58)), mix3(edge, lip, 0.33), side)
    s.quad(p(a, 0.016), p(b, 0.016), p(b, near), p(a, near), out, edge, side)
    const front = row(h, 1), middle = row(near + bevel * Math.SQRT1_2, 1 - Math.SQRT1_2)
    const start = row(near, 0)
    const inset = row(near, 1)
    const across = start.map((v, j) => unit(add(v, inset[j], -1)))
    const round = (lo: V3[], hi: V3[], ns: V3[], ms: V3[], colour: RGB) => {
      s.room(6)
      for (const j of [0, 1, 3, 0, 3, 2]) {
        const t = j % 2
        s.corner(...(j < 2 ? lo : hi)[t], ...(j < 2 ? ns : ms)[t], colour, side)
      }
    }
    const normal = across.map(n => unit(add(n, f.x)))
    round(start, middle, across, normal, mix3(lip, edge, 0.34))
    round(middle, front, normal, [f.x, f.x], lip)
    if (o.rear) {
      const behind = mul(f.x, -1), [low, half, high] = [row(-near, 0), row(-near - bevel * Math.SQRT1_2, 1 - Math.SQRT1_2), row(-h, 1)], bent = across.map((n) => unit(add(n, behind)))
      round(half, low, bent, across, mul(edge, 0.94))
      round(high, half, [behind, behind], bent, edge)
    }
    // Pinholes exposed by the cutter. A dark hollow with a lit lower rim.
    if (k && l > 0.035 && dice(i + 4 * k) > 0.24) {
      const r = Math.min(l * 0.28, 0.01 + 0.025 * dice(i + 7))
      const x = 0.08 + (near - 0.14) * dice(i * 37 + k)
      const centre = add(mix3(p(a, x), p(b, x), 0.5), out, 0.004)
      const dot = (j: number) => {
        const t = j * Math.PI / 3
        return add(add(centre, f.x, r * Math.cos(t)), add(p(b, x), p(a, x), -1), r * Math.sin(t) / l)
      }
      s.room(18)
      for (let j = 0; j < 6; j++) {
        const col = j < 2 ? mix3(edge, lip, 0.52) : mul(edge, 0.56)
        for (const point of [dot(j), dot(j + 1), centre]) s.corner(...point, ...out, col, side)
      }
    }
  }
}

/** The points of a drawn line (the path of an SVG: M L H V Q C Z), one list for each closed piece. y runs up; `k` metres a unit. */
export function traced(path: string, k: number, fine = 3, cubic = fine * 2): P2[][] {
  const out: P2[][] = []
  let [x, y] = [0, 0]
  let line: P2[] = []
  const words = path.match(/[A-Z]|-?\d*\.?\d+/g) ?? []
  const put = (u: number, v: number): void => {
    const last = line.at(-1)
    if (!last || Math.hypot(last[0] - u, last[1] - v) > 0.6) line.push([u, v])
    ;[x, y] = [u, v]
  }
  for (let i = 0, verb = 'M'; i < words.length;) {
    if (/[A-Z]/.test(words[i])) verb = words[i++]
    if (verb === 'Z') {
      if (line.length > 2) out.push(line)
      line = []
      continue
    }
    const take = (): number => Number(words[i++])
    if (verb === 'H') put(take(), y)
    else if (verb === 'V') put(x, take())
    else if (verb === 'M' || verb === 'L') put(take(), take())
    else {
      const q = Array.from({ length: verb === 'Q' ? 2 : 3 }, () => [take(), take()] as const)
      const p = [[x, y] as const, ...q]
      const n = verb === 'Q' ? fine : cubic
      for (let j = 1; j <= n; j++) {
        let row = p as (readonly [number, number])[]
        while (row.length > 1) row = row.slice(1).map((b, m) => [row[m][0] + (b[0] - row[m][0]) * (j / n), row[m][1] + (b[1] - row[m][1]) * (j / n)] as const)
        put(...row[0])
      }
    }
  }
  if (line.length > 2) out.push(line)
  return out.map((r) => {
    const ring = Math.hypot(r[0][0] - r.at(-1)![0], r[0][1] - r.at(-1)![1]) < 0.6 ? r.slice(0, -1) : r
    return ring.map(([u, v]) => [u * k, -v * k] as const)
  })
}

export const round = (x: number, y: number, r: number, n = 10, from = 0): P2[] =>
  Array.from({ length: n }, (_, i) => [x + r * Math.cos(from + (i / n) * 2 * Math.PI), y + r * Math.sin(from + (i / n) * 2 * Math.PI)] as const)
