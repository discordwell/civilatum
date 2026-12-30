import type { Frame, RGB, Sink } from '../../deadwatch/ending/mesh'

// Flat shapes cut out of something: a torn sheet, an arrow, a letter with a hole in it.

export type P2 = readonly [x: number, y: number]
const area = (p: readonly P2[]) => p.reduce((sum, [x, y], i) => {
  const [u, v] = p[(i + 1) % p.length]
  return sum + x * v - u * y
}, 0) / 2
const turn = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
/** The same points, going round to the left; or to the right. */
export const wound = (p: readonly P2[], left = true): P2[] => (area(p) > 0 === left ? [...p] : [...p].reverse())

/** Whether p lies on the inner side of the corner a, b, c of a line that goes round to the left. */
const inside = (a: P2, b: P2, c: P2, p: P2) => (turn(a, b, c) > 0 ? turn(a, b, p) > 0 && turn(b, c, p) > 0 : turn(a, b, p) > 0 || turn(b, c, p) > 0)

/** Its holes joined to its edge by a cut each, so that one line goes round all of it. */
function joined(edge: readonly P2[], holes: readonly (readonly P2[])[]): P2[] {
  let line = wound(edge)
  const rest = holes.map((h) => wound(h, false)).sort((a, b) => Math.max(...b.map((p) => p[0])) - Math.max(...a.map((p) => p[0])))
  for (const h of rest) {
    let best = Infinity, from = 0, to = 0
    h.forEach((p, i) => line.forEach((q, j) => {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1])
      if (d >= best || !inside(line[(j + line.length - 1) % line.length], q, line[(j + 1) % line.length], p)) return
      const free = [line, h, ...rest].every((ring) => ring.every((a, k) => {
        const b = ring[(k + 1) % ring.length]
        if (a === p || b === p || a === q || b === q) return true
        return turn(p, q, a) * turn(p, q, b) >= 0 || turn(a, b, p) * turn(a, b, q) >= 0
      }))
      if (free) [best, from, to] = [d, i, j]
    }))
    line = [...line.slice(0, to + 1), ...h.slice(from), ...h.slice(0, from + 1), ...line.slice(to)]
  }
  return line
}

/** Cut into triangles, each three points after another. */
export function triangles(edge: readonly P2[], holes: readonly (readonly P2[])[] = []): P2[] {
  const p = joined(edge, holes)
  const left = p.map((_, i) => i)
  const out: P2[] = []
  let idle = 0
  for (let i = 0; left.length > 3 && idle <= left.length; ) {
    const n = left.length
    i %= n
    const [a, b, c] = [p[left[(i + n - 1) % n]], p[left[i]], p[left[(i + 1) % n]]]
    const ear = turn(a, b, c) > 1e-12 && !left.some((k) => {
      const q = p[k]
      if ((q[0] === a[0] && q[1] === a[1]) || (q[0] === b[0] && q[1] === b[1]) || (q[0] === c[0] && q[1] === c[1])) return false
      return turn(a, b, q) >= 0 && turn(b, c, q) >= 0 && turn(c, a, q) >= 0
    })
    if (ear || idle === n || Math.abs(turn(a, b, c)) <= 1e-12) {
      if (ear || idle === n) out.push(a, b, c)
      left.splice(i, 1)
      idle = 0
    } else {
      i++
      idle++
    }
  }
  if (left.length === 3) out.push(...left.map((k) => p[k]))
  return out
}

export interface Slab {
  /** How far back it goes from the frame's face. */
  thick: number
  /** Its paint; or what it is at each height. */
  front: RGB | ((y: number) => RGB)
  back?: RGB
  side?: RGB
  stuff?: number
  rim?: number
  holes?: readonly (readonly P2[])[]
  /** Its edge is taken off so far at the front. */
  bevel?: number
  /** The two halves meet in a fine raised joint. */
  mould?: RGB
}
/** Cut out and as thick as it is: its front lies in the frame, x to the right, y up, z to whoever looks at it. */
export function slab(s: Sink, f: Frame, edge: readonly P2[], look: Slab) {
  const { thick, front, stuff = 0, rim = stuff, holes = [], bevel = 0 } = look
  const back = look.back ?? (typeof front === 'function' ? front(0) : front), side = look.side ?? back
  const put = ([x, y]: P2, z: number, nx: number, ny: number, nz: number, c: RGB, what: number) => s.corner(
    f.o[0] + f.x[0] * x + f.y[0] * y + f.z[0] * z, f.o[1] + f.x[1] * x + f.y[1] * y + f.z[1] * z, f.o[2] + f.x[2] * x + f.y[2] * y + f.z[2] * z,
    f.x[0] * nx + f.y[0] * ny + f.z[0] * nz, f.x[1] * nx + f.y[1] * ny + f.z[1] * nz, f.x[2] * nx + f.y[2] * ny + f.z[2] * nz, c, what)
  const face = triangles(edge, holes)
  const paint = (y: number) => (typeof front === 'function' ? front(y) : front)
  s.room(face.length * 2 + (edge.length + holes.reduce((n, h) => n + h.length, 0)) * (look.mould ? 36 : 12))
  // With a bevel the face is a little smaller than what one cuts out: its points move in along the edge's own slant.
  const rings = [wound(edge), ...holes.map((h) => wound(h, false))]
  const inner = new Map<string, P2>()
  const key = ([x, y]: P2) => `${x} ${y}`
  if (bevel) for (const r of rings) r.forEach((p, i) => {
    const [a, b] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]]
    const [ux, uy] = [p[0] - a[0], p[1] - a[1]], [vx, vy] = [b[0] - p[0], b[1] - p[1]]
    const [ul, vl] = [Math.hypot(ux, uy) || 1, Math.hypot(vx, vy) || 1]
    const [nx, ny] = [-uy / ul - vy / vl, ux / ul + vx / vl]
    const l = Math.max(0.6, Math.hypot(nx, ny))
    inner.set(key(p), [p[0] + (nx / l) * bevel, p[1] + (ny / l) * bevel])
  })
  const at = (p: P2) => inner.get(key(p)) ?? p
  for (const p of face) put(at(p), 0, 0, 0, 1, paint(p[1]), stuff)
  for (let i = 0; i < face.length; i += 3) for (const p of [face[i], face[i + 2], face[i + 1]])
    put(look.mould ? at(p) : p, -thick, 0, 0, -1, back, stuff)
  for (const r of rings) r.forEach((p, i) => {
    const q = r[(i + 1) % r.length]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const [nx, ny] = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]
    if (look.mould) {
      const mid = -thick / 2
      const band = (z: number, depth: number, c: RGB, offset = 0, to = 0) => {
        for (const [u, t, d] of [[p, z, offset], [q, z, offset], [q, depth, to],
          [p, z, offset], [q, depth, to], [p, depth, to]] as const) {
          // Extend the front bevel's bisector. Both sides of a corner share the raised tip.
          const inner = at(u), k = d / (bevel || 1)
          put([u[0] + k * (u[0] - inner[0]), u[1] + k * (u[1] - inner[1])], t, nx, ny, 0, c, rim)
        }
      }
      band(-thick + bevel, mid - 0.021, side)
      band(mid - 0.021, mid, look.mould, 0, 0.012)
      band(mid, mid + 0.021, back, 0.012, 0)
      band(mid + 0.021, -bevel, side)
      for (const sign of [-1, 1]) {
        const z = sign === 1 ? 0 : -thick
        for (const [v, inner] of [[p, false], [q, false], [q, true], [p, false], [q, true], [p, true]] as const) {
          const k = inner ? 0.12 : 0.98
          put(inner ? at(v) : v, inner ? z : z - bevel * sign, nx * k, ny * k, sign * (inner ? 0.98 : 0.12),
            sign === 1 ? paint(v[1]) : side, stuff)
        }
      }
      return
    }
    for (const [v, z] of [[p, -thick], [q, -thick], [q, -bevel], [p, -thick], [q, -bevel], [p, -bevel]] as const) put(v, z, nx, ny, 0, side, rim)
    if (bevel) for (const [v, z] of [[p, -bevel], [q, -bevel], [at(q), 0], [p, -bevel], [at(q), 0], [at(p), 0]] as const) put(v, z, nx * 0.7, ny * 0.7, 0.7, paint(v[1]), stuff)
  })
}

/** With its corners taken off round, each in `n` steps. */
export function rounded(p: readonly P2[], r: number, n = 3): P2[] {
  const toward = (a: P2, b: P2): P2 => {
    const k = Math.min(0.5, r / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1))
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  }
  return p.flatMap((c, i) => {
    const [a, b] = [toward(c, p[(i + p.length - 1) % p.length]), toward(c, p[(i + 1) % p.length])]
    return Array.from({ length: n + 1 }, (_, k): P2 => {
      const u = k / n, v = 1 - u
      return [v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1]]
    })
  })
}
export const rect = (w: number, h: number, y = 0): P2[] => [[-w / 2, y - h / 2], [w / 2, y - h / 2], [w / 2, y + h / 2], [-w / 2, y + h / 2]]
export const disc = (r: number, n = 20, x = 0, y = 0): P2[] => Array.from({ length: n }, (_, i): P2 => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)])
