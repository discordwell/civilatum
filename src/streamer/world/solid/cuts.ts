import type { Body, Contact, Cut, Ground, Piece, Solid, V3 } from '../types'

// The still world with holes in it. What the arrow has cut out (State.cuts) is not there for anybody: not under his wheel, not for a duck, a cone or the eye. And what it
// carries is there where it is now, to stand on. Whoever asks need not know: the engine says once a tick what the state has (`heed`).

/** An upright box, and the way there and back. */
export interface Box { at: V3; half: V3; c: number; s: number; thing?: boolean }
interface Moved extends Box { by: V3; k: number; n: number }

const boxOf = ({ at, half, yaw, thing }: Cut): Box => ({ at, half, c: Math.cos(yaw), s: Math.sin(yaw), thing })
const along = (b: Box, x: number, z: number): number => (x - b.at[0]) * b.c - (z - b.at[2]) * b.s
const across = (b: Box, x: number, z: number): number => (x - b.at[0]) * b.s + (z - b.at[2]) * b.c
export const over = (b: Box, x: number, z: number): boolean => Math.abs(along(b, x, z)) < b.half[0] && Math.abs(across(b, x, z)) < b.half[2]
/** Whether a point is in a box. */
export const inCut = (b: Box, p: V3): boolean => Math.abs(p[1] - b.at[1]) < b.half[1] && over(b, p[0], p[2])
export const holds = (c: Cut, p: V3): boolean => inCut(boxOf(c), p)

/** Turned to the left by (k, n), the cosine and sine. */
const turn = (v: V3, k: number, n: number): V3 => [v[0] * k + v[2] * n, v[1], v[2] * k - v[0] * n]
const back = (m: Moved, p: V3): V3 => {
  const d = turn([p[0] - m.by[0] - m.at[0], p[1] - m.by[1] - m.at[1], p[2] - m.by[2] - m.at[2]], m.k, -m.n)
  return [d[0] + m.at[0], d[1] + m.at[1], d[2] + m.at[2]]
}
const there = (m: Moved, p: V3): V3 => {
  const d = turn([p[0] - m.at[0], p[1] - m.at[1], p[2] - m.at[2]], m.k, m.n)
  return [d[0] + m.at[0] + m.by[0], d[1] + m.at[1] + m.by[1], d[2] + m.at[2] + m.by[2]]
}
/** Where a point of the box is that has been carried off, and which way something lies there. */
const movedOf = (c: Cut): Moved => ({ ...boxOf(c), by: c.moved!.by, k: Math.cos(c.moved!.turn), n: Math.sin(c.moved!.turn) })
export const carried = (c: Cut, p: V3): V3 => (c.moved ? there(movedOf(c), p) : p)
export const fetched = (c: Cut, p: V3): V3 => (c.moved ? back(movedOf(c), p) : p)

/** A body where it is now: null if it has been cut out, and moved if it is in a piece that is carried. */
export function bodyNow(cuts: readonly Cut[], b: Body): Body | null {
  const c = cuts.find((k) => k.gone && holds(k, b.f.o))
  if (!c) return b
  if (!c.moved) return null
  const m = movedOf(c), { o, x, y, z } = b.f, to = (v: V3): V3 => turn(v, m.k, m.n)
  return { ...b, f: { o: there(m, o), x: to(x), y: to(y), z: to(z) } }
}

/** From where to where along a -> b it goes through the box, as parts of the way; null if it does not. */
function through(b: Box, p: V3, q: V3): [number, number] | null {
  let [t0, t1] = [0, 1]
  const from = [along(b, p[0], p[2]), p[1] - b.at[1], across(b, p[0], p[2])], to = [along(b, q[0], q[2]), q[1] - b.at[1], across(b, q[0], q[2])]
  for (let i = 0; i < 3; i++) {
    const [u, d, h] = [from[i]!, to[i]! - from[i]!, b.half[i]!]
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(u) > h) return null
      continue
    }
    const [m, n] = [(-h - u) / d, (h - u) / d]
    t0 = Math.max(t0, Math.min(m, n))
    t1 = Math.min(t1, Math.max(m, n))
  }
  return t0 < t1 ? [t0, t1] : null
}
const lerp = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]

export function withCuts(base: Omit<Solid, 'heed'>, land: (x: number, z: number) => number): Solid {
  let out: Box[] = []
  let moved: Moved[] = []
  const none = (): boolean => !out.length
  /** Whether that point has gone with it: of a thing that was taken only what is above the ground. */
  const lost = (b: Box, p: V3): boolean => inCut(b, p) && (!b.thing || p[1] > land(p[0], p[2]) + 0.03)

  function under(x: number, from: number, z: number): Ground | null {
    if (none()) return base.under(x, from, z)
    const holes = out.filter((b) => over(b, x, z))
    let best = base.under(x, from, z)
    // Down through each hole to what is below it.
    for (let i = 0; best && i < 6; i++) {
      const y = best.y, b = holes.find((b) => lost(b, [x, y, z]))
      if (!b) break
      best = base.under(x, b.thing ? land(x, z) + 1e-3 : b.at[1] - b.half[1] - 1e-3, z)
    }
    for (const m of moved) {
      const [qx, qy, qz] = back(m, [x, from, z])
      if (!over(m, qx, qz)) continue
      const g = base.under(qx, Math.min(qy, m.at[1] + m.half[1]), qz)
      if (!g || g.y < m.at[1] - m.half[1]) continue
      const y = g.y + m.by[1]
      if (!best || y > best.y) best = { y, n: turn(g.n, m.k, m.n), floor: g.floor }
    }
    return best
  }

  function touch(at: V3, r: number): readonly Contact[] {
    const all = base.touch(at, r)
    if (none()) return all
    const left = all.filter((c) => !out.some((b) => lost(b, c.at)))
    for (const m of moved) for (const c of base.touch(back(m, at), r)) {
      if (!inCut(m, c.at)) continue
      const w = c.wall && turn([c.wall.n[0], 0, c.wall.n[1]], m.k, m.n)
      left.push({ ...c, at: there(m, c.at), n: turn(c.n, m.k, m.n), ...(w && { wall: { ...c.wall!, n: [w[0], w[2]], low: c.wall!.low + m.by[1], high: c.wall!.high + m.by[1] } }) })
    }
    return left.sort((a, b) => b.deep - a.deep)
  }

  function ray(a: V3, b: V3, into?: boolean, eye?: boolean): Contact | null {
    if (none()) return base.ray(a, b, into, eye)
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1
    let best: Contact | null = null
    for (let from = a, i = 0; i < 8; i++) {
      const c = base.ray(from, b, into, eye)
      const hole = c && out.find((h) => lost(h, c.at))
      if (!hole) {
        best = c
        break
      }
      // It goes on where the hole ends.
      const u = hole.thing ? Math.hypot(c.at[0] - a[0], c.at[1] - a[1], c.at[2] - a[2]) / long : through(hole, a, b)?.[1] ?? 1
      const on = u + 0.01 / long
      if (on >= 1) break
      from = lerp(a, b, on)
    }
    for (const m of moved) {
      const [p, q] = [back(m, a), back(m, b)]
      const part = through(m, p, q)
      if (!part) continue
      const c = base.ray(lerp(p, q, part[0]), lerp(p, q, part[1]), into, eye)
      if (!c) continue
      const at = there(m, c.at), far = (v: V3): number => Math.hypot(v[0] - a[0], v[1] - a[1], v[2] - a[2])
      if (!best || far(at) < far(best.at)) best = { ...c, at, n: turn(c.n, m.k, m.n) }
    }
    return best
  }

  function cut(p: V3, fx: number, fz: number, reach: number, high: number): readonly Piece[] {
    const all = base.cut(p, fx, fz, reach, high)
    if (none()) return all
    let left = [...all]
    for (const b of out) {
      const u = through(b, [p[0] - fx * reach, b.at[1], p[2] - fz * reach], [p[0] + fx * reach, b.at[1], p[2] + fz * reach])
      if (!u) continue
      const [d0, d1] = [(u[0] * 2 - 1) * reach, (u[1] * 2 - 1) * reach]
      left = left.flatMap((q) => {
        if (q.d1 <= d0 || q.d0 >= d1 || Math.abs((q.y0 + q.y1) / 2 - b.at[1]) > b.half[1]) return [q]
        const m = (q.d0 + q.d1) / 2
        if (b.thing && !lost(b, [p[0] + fx * m, (q.y0 + q.y1) / 2, p[2] + fz * m])) return [q]
        return [piece(q, q.d0, d0), piece(q, d1, q.d1)].filter((r) => r.d1 - r.d0 > 1e-4)
      })
    }
    for (const m of moved) {
      const q = back(m, p), [gx, , gz] = turn([fx, 0, fz], m.k, -m.n)
      const u = through(m, [q[0] - gx * reach, m.at[1], q[2] - gz * reach], [q[0] + gx * reach, m.at[1], q[2] + gz * reach])
      if (!u) continue
      const [d0, d1] = [(u[0] * 2 - 1) * reach, (u[1] * 2 - 1) * reach]
      for (const c of base.cut(q, gx, gz, reach, high - m.by[1])) {
        if (Math.abs((c.y0 + c.y1) / 2 - m.at[1]) > m.half[1]) continue
        const r = piece(c, Math.max(c.d0, d0), Math.min(c.d1, d1))
        if (r.d1 - r.d0 > 1e-4) left.push({ ...r, y0: r.y0 + m.by[1], y1: r.y1 + m.by[1] })
      }
    }
    return left
  }

  return {
    under, touch, ray, cut,
    heed(cuts) {
      if (!cuts?.length) {
        if (out.length) [out, moved] = [[], []]
        return
      }
      const gone = cuts.filter((c) => c.gone)
      out = gone.map(boxOf)
      moved = gone.filter((c) => c.moved).map(movedOf)
    },
  }
}
/** The part of a piece from d0 to d1. */
function piece(q: Piece, d0: number, d1: number): Piece {
  const m = (q.y1 - q.y0) / (q.d1 - q.d0)
  return { ...q, d0, y0: q.y0 + m * (d0 - q.d0), d1, y1: q.y0 + m * (d1 - q.d0) }
}
