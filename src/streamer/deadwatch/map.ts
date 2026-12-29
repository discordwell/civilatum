// The places Deadwatch is played in, as data: the boxes that stop walking and shots, the grid the dead find their way by,
// the holes they climb through, the seats they wait in. Each is drawn once, as text (depot.ts, office.ts), and everything
// else reads it here: the match, the scripted hands and the looks. Pure data.
//
// Metres. x grows east, z grows south, y grows up. Yaw 0 looks north (toward -z) and grows turning right.

/** What a box of the place is, for how it is drawn. */
export type SolidKind = 'wall' | 'tram' | 'pillar' | 'crate' | 'bench' | 'sill' | 'lintel' | 'counter' | 'shutter' | 'door' | 'desk' | 'cabinet' | 'pool' | 'chair'

/** A box nothing walks or shoots through, from (x0, y0, z0) to (x1, y1, z1). */
export interface Solid {
  kind: SolidKind
  x0: number
  y0: number
  z0: number
  x1: number
  y1: number
  z1: number
}

/** A hole in a wall: the dead come from `out`, over the sill at (x, z), to `in`. */
export interface Opening {
  id: number
  x: number
  z: number
  /** Metres up to climb: 0 for a door. */
  sill: number
  /** Unit vector into the building. */
  dx: number
  dz: number
  out: { x: number; z: number }
  in: { x: number; z: number }
}

export const CEILING = 4
export const SILL = 0.8
export const LINTEL = 2.5

/** Where one of the dead sits and waits, and the way he looks from there. */
export interface Seat {
  id: number
  x: number
  z: number
  yaw: number
}

/** `lunch`: the office once its lunch break is over and every window is open. */
export type GroundId = 'depot' | 'office' | 'lunch' | 'baths'

export interface Ground {
  id: GroundId
  cols: number
  rows: number
  ceiling: number
  solids: readonly Solid[]
  /** Where the dead come in. */
  openings: readonly Opening[]
  /** Holes inside the place, which they climb through either way; numbered on from the openings. */
  hatches: readonly Opening[]
  seats: readonly Seat[]
  /** Where the player starts, with nothing in the way of the W key. */
  start: { x: number; z: number; yaw: number }
  /** Whether the dead can walk each square; and with a key to every door. */
  walkable: readonly boolean[]
  open: readonly boolean[]
  /** The boxes that could stop a body of up to 0.6 m radius in each square: collision looks no further. */
  near: readonly (readonly Solid[])[]
}

type Tall = Partial<Record<string, { kind: SolidKind; h: number; inset?: { n?: number; s?: number; w?: number; e?: number } }>>

/**
 * One character a square metre, north at the top. A character of `tall` is a box of that height, runs of one character are
 * one box; O is a hole in the outer wall and stands on a sill, @ is where the player starts, + a doorway, anything else floor.
 */
export function layOut(def: {
  id: GroundId
  plan: readonly string[]
  tall: Tall
  ceiling: number
  sill: number
  lintel: number
  yaw: number
  /** Metres south of the middle of his square the player starts. */
  back?: number
  /** Characters a body can stand on and the dead never do. */
  shut?: string
  hatches?: (at: (c: number, r: number) => string) => Omit<Opening, 'id'>[]
  seats?: readonly Seat[]
  more?: readonly Solid[]
}): Ground {
  const { plan, tall, ceiling, sill, lintel } = def
  const cols = plan[0]!.length
  const rows = plan.length
  const at = (c: number, r: number): string => plan[r]?.[c] ?? '#'

  /** Boxes from the plan: runs of one character east, then south, so a wall is one box and not thirty. */
  const boxes = (): Solid[] => {
    const done = new Set<number>()
    const out: Solid[] = []
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const ch = at(c, r)
        const box = tall[ch]
        if (!box || done.has(r * cols + c)) continue
        const free = (cc: number, rr: number): boolean => rr < rows && cc < cols && at(cc, rr) === ch && !done.has(rr * cols + cc)
        let w = 1
        while (free(c + w, r)) w++
        let d = 1
        while (Array.from({ length: w }, (_, i) => c + i).every((cc) => free(cc, r + d))) d++
        for (let rr = r; rr < r + d; rr++) for (let cc = c; cc < c + w; cc++) done.add(rr * cols + cc)
        const { n = 0, s = 0, w: west = 0, e = 0 } = box.inset ?? {}
        out.push({ kind: box.kind, x0: c + west, y0: 0, z0: r + n, x1: c + w - e, y1: box.h, z1: r + d - s })
      }
    return out
  }

  const openings: Opening[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (at(c, r) !== 'O') continue
      const dx = c === 0 ? 1 : c === cols - 1 ? -1 : 0
      const dz = r === 0 ? 1 : r === rows - 1 ? -1 : 0
      const x = c + 0.5
      const z = r + 0.5
      openings.push({ id: openings.length, x, z, sill, dx, dz, out: { x: x - 1.4 * dx, z: z - 1.4 * dz }, in: { x: x + 1.1 * dx, z: z + 1.1 * dz } })
    }
  const solids: Solid[] = [
    ...boxes(),
    ...openings.flatMap((o): Solid[] => {
      const box = { x0: o.x - 0.5, z0: o.z - 0.5, x1: o.x + 0.5, z1: o.z + 0.5 }
      return [
        { kind: 'sill', ...box, y0: 0, y1: sill },
        { kind: 'lintel', ...box, y0: lintel, y1: ceiling },
      ]
    }),
    ...(def.more ?? []),
  ]
  const cells = Array.from({ length: cols * rows }, (_, i) => ({ c: i % cols, r: Math.floor(i / cols) }))
  const open = cells.map(({ c, r }) => !tall[at(c, r)] && at(c, r) !== 'O')
  const r0 = plan.findIndex((row) => row.includes('@'))
  return {
    ...{ id: def.id, cols, rows, ceiling, solids, openings, open },
    hatches: (def.hatches?.(at) ?? []).map((o, i) => ({ id: openings.length + i, ...o })),
    seats: def.seats ?? [],
    start: { x: plan[r0]!.indexOf('@') + 0.5, z: r0 + 0.5 + (def.back ?? 0), yaw: def.yaw },
    walkable: cells.map(({ c, r }, i) => open[i]! && !def.shut?.includes(at(c, r))),
    near: cells.map(({ c, r }) => solids.filter((b) => b.y0 < 1 && b.x0 < c + 1.6 && b.x1 > c - 0.6 && b.z0 < r + 1.6 && b.z1 > r - 0.6)),
  }
}

export const cellOf = (m: Ground, x: number, z: number): number =>
  Math.max(0, Math.min(m.rows - 1, Math.floor(z))) * m.cols + Math.max(0, Math.min(m.cols - 1, Math.floor(x)))

/**
 * The square one gets to a body by: the one it stands in, or, where that is a doorway the dead do not use or filled in part by a
 * box, the nearest beside it.
 */
export function squareOf(m: Ground, x: number, z: number): number {
  const at = cellOf(m, x, z)
  if (m.walkable[at]) return at
  const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => ({ x: x + 0.6 * dx!, z: z + 0.6 * dz! }))
  const free = beside.map((p) => cellOf(m, p.x, p.z)).filter((c) => m.walkable[c])
  const off = (c: number): number => Math.hypot((c % m.cols) + 0.5 - x, Math.floor(c / m.cols) + 0.5 - z)
  return free.sort((a, b) => off(a) - off(b))[0] ?? at
}

/** Moves a standing body of radius `r` out of the walls: it slides along what it walks into. */
export function pushOut(m: Ground, p: { x: number; z: number }, r: number): void {
  for (let pass = 0; pass < 2; pass++)
    for (const b of m.near[cellOf(m, p.x, p.z)]!) {
      const nx = Math.max(b.x0, Math.min(b.x1, p.x))
      const nz = Math.max(b.z0, Math.min(b.z1, p.z))
      const dx = p.x - nx
      const dz = p.z - nz
      const d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      if (d2 > 1e-12) {
        const d = Math.sqrt(d2)
        p.x = nx + (dx / d) * r
        p.z = nz + (dz / d) * r
        continue
      }
      // Its middle is inside the box: out by the nearest side.
      const w = p.x - b.x0
      const e = b.x1 - p.x
      const n = p.z - b.z0
      const s = b.z1 - p.z
      const m = Math.min(w, e, n, s)
      if (m === w) p.x = b.x0 - r
      else if (m === e) p.x = b.x1 + r
      else if (m === n) p.z = b.z0 - r
      else p.z = b.z1 + r
    }
}

export interface Point3 {
  x: number
  y: number
  z: number
}

export interface RayHit {
  /** Metres along the ray. */
  t: number
  /** The box hit; null for the floor or the ceiling. */
  solid: Solid | null
  /** The face's outward normal. */
  nx: number
  ny: number
  nz: number
}

/** The first thing of the place a ray from `o` along the unit vector `d` meets within `far` metres. */
export function castRay(m: Ground, o: Point3, d: Point3, far = 60): RayHit | null {
  let best = far
  let hit: RayHit | null = null
  for (const b of m.solids) {
    let t0 = 0
    let t1 = best
    let axis = 0
    if (Math.abs(d.x) < 1e-9) {
      if (o.x < b.x0 || o.x > b.x1) continue
    } else {
      const inv = 1 / d.x
      const a = (b.x0 - o.x) * inv
      const c = (b.x1 - o.x) * inv
      const lo = a < c ? a : c
      const hi = a < c ? c : a
      if (lo > t0) (t0 = lo), (axis = 1)
      if (hi < t1) t1 = hi
      if (t0 > t1) continue
    }
    if (Math.abs(d.z) < 1e-9) {
      if (o.z < b.z0 || o.z > b.z1) continue
    } else {
      const inv = 1 / d.z
      const a = (b.z0 - o.z) * inv
      const c = (b.z1 - o.z) * inv
      const lo = a < c ? a : c
      const hi = a < c ? c : a
      if (lo > t0) (t0 = lo), (axis = 3)
      if (hi < t1) t1 = hi
      if (t0 > t1) continue
    }
    if (Math.abs(d.y) < 1e-9) {
      if (o.y < b.y0 || o.y > b.y1) continue
    } else {
      const inv = 1 / d.y
      const a = (b.y0 - o.y) * inv
      const c = (b.y1 - o.y) * inv
      const lo = a < c ? a : c
      const hi = a < c ? c : a
      if (lo > t0) (t0 = lo), (axis = 2)
      if (hi < t1) t1 = hi
      if (t0 > t1) continue
    }
    if (axis === 0 || t0 >= best) continue
    best = t0
    hit = {
      t: t0,
      solid: b,
      nx: axis === 1 ? -Math.sign(d.x) : 0,
      ny: axis === 2 ? -Math.sign(d.y) : 0,
      nz: axis === 3 ? -Math.sign(d.z) : 0,
    }
  }
  const floor = d.y < -1e-9 ? -o.y / d.y : d.y > 1e-9 ? (m.ceiling - o.y) / d.y : Infinity
  if (floor < best) hit = { t: floor, solid: null, nx: 0, ny: d.y < 0 ? 1 : -1, nz: 0 }
  return hit
}

/** Whether nothing of the place stands between two points. */
export function inTheClear(m: Ground, a: Point3, b: Point3): boolean {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dz = b.z - a.z
  const len = Math.hypot(dx, dy, dz)
  if (len < 1e-6) return true
  const hit = castRay(m, a, { x: dx / len, y: dy / len, z: dz / len }, len)
  return hit === null || hit.t >= len - 1e-3
}

/** Whether a body 0.35 m either side of its middle can walk straight from one point to the other. */
export function straightWalk(m: Ground, x0: number, z0: number, x1: number, z1: number): boolean {
  const len = Math.hypot(x1 - x0, z1 - z0)
  if (len < 1e-6) return true
  const ox = (-(z1 - z0) / len) * 0.35
  const oz = ((x1 - x0) / len) * 0.35
  const n = Math.ceil(len / 0.3)
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const z = z0 + ((z1 - z0) * i) / n
    if (!m.walkable[cellOf(m, x + ox, z + oz)] || !m.walkable[cellOf(m, x - ox, z - oz)]) return false
  }
  return true
}

const STEPS: readonly (readonly [number, number, number])[] = [
  [1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10],
  [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14],
]
export const NO_WAY = 1e6

/** Climbing through a hatch is as long a way as walking so many tenths of a metre. */
const HATCH_COST = 40

/**
 * How far each square is from `goal` on foot, in tenths of a metre, hatches climbed; NO_WAY where there is no way. Over the
 * squares the dead can walk, or `free`. The goal may be one they cannot: whoever stands in it is still reached beside it.
 */
export function distances(m: Ground, goal: number, free: readonly boolean[] = m.walkable): number[] {
  const { cols } = m
  const dist = new Array<number>(cols * m.rows).fill(NO_WAY)
  if (!m.open[goal]) return dist
  const links = new Map<number, number>()
  for (const h of m.hatches) {
    const [a, b] = [cellOf(m, h.out.x, h.out.z), cellOf(m, h.in.x, h.in.z)]
    links.set(a, b).set(b, a)
  }
  dist[goal] = 0
  // Costs are small whole numbers, so buckets by distance sort the frontier.
  const buckets: number[][] = [[goal]]
  const reach = (next: number, d: number): void => {
    if (d >= dist[next]!) return
    dist[next] = d
    ;(buckets[d] ??= []).push(next)
  }
  for (let d = 0; d < buckets.length; d++)
    for (const cell of buckets[d] ?? []) {
      if (dist[cell] !== d) continue
      const c = cell % cols
      const r = (cell - c) / cols
      for (const [dc, dr, cost] of STEPS) {
        const next = (r + dr) * cols + c + dc
        if (!free[next]) continue
        // No cutting a corner: both squares beside a diagonal step must be free.
        if (dc !== 0 && dr !== 0 && !(free[r * cols + c + dc] && free[(r + dr) * cols + c])) continue
        reach(next, d + cost)
      }
      const through = links.get(cell)
      if (through !== undefined) reach(through, d + HATCH_COST)
    }
  return dist
}

/** The hatch the way goes through from (x, z), `only` this one if there is one, and whether it is climbed outwards; null where one walks on. */
export function hatchOn(m: Ground, dist: readonly number[], x: number, z: number, only: Opening | null = null): { hatch: Opening; outward: boolean } | null {
  for (const hatch of only ? [only] : m.hatches)
    for (const outward of [false, true]) {
      const [from, to] = outward ? [hatch.in, hatch.out] : [hatch.out, hatch.in]
      if (Math.hypot(x - from.x, z - from.z) < 0.55 && dist[cellOf(m, to.x, to.z)]! < dist[cellOf(m, from.x, from.z)]!) return { hatch, outward }
    }
  return null
}

/**
 * From (x, z), the point to walk to next on the way to where `dist` was measured from: the furthest one a straight walk
 * reaches.
 */
export function wayOn(m: Ground, dist: readonly number[], x: number, z: number, free: readonly boolean[] = m.walkable): { x: number; z: number } {
  const { cols } = m
  let cell = cellOf(m, x, z)
  let to = { x, z }
  for (let i = 0; i < 6; i++) {
    const c = cell % cols
    const r = (cell - c) / cols
    let next = cell
    for (const [dc, dr] of STEPS) {
      const n = (r + dr) * cols + c + dc
      if (!free[n] || (dc !== 0 && dr !== 0 && !(free[r * cols + c + dc] && free[(r + dr) * cols + c]))) continue
      if (dist[n]! < dist[next]!) next = n
    }
    if (next === cell) break
    const p = { x: (next % cols) + 0.5, z: Math.floor(next / cols) + 0.5 }
    if (i > 0 && !straightWalk(m, x, z, p.x, p.z)) break
    to = p
    cell = next
  }
  return to
}
