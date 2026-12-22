// Where Deadwatch is played: a shut tram depot at night. One hall round a stranded tram, a workshop to the east, a
// corridor to the south, and holes in the outer wall the dead climb in through. It is drawn here once, as text, and
// everything else reads it: the boxes that stop walking and shots, the grid the dead find their way by, and the walls
// both looks draw. Pure data.
//
// Metres. x grows east, z grows south, y grows up. Yaw 0 looks north (toward -z) and grows turning right.

/** What a box of the place is, for how it is drawn. */
export type SolidKind = 'wall' | 'tram' | 'pillar' | 'crate' | 'bench' | 'sill' | 'lintel'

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

/** A hole in the outer wall: the dead come from `out`, over the sill at (x, z), to `in`. */
export interface Opening {
  id: number
  x: number
  z: number
  /** Unit vector into the building. */
  dx: number
  dz: number
  out: { x: number; z: number }
  in: { x: number; z: number }
}

export const CEILING = 4
export const SILL = 0.8
export const LINTEL = 2.5

/**
 * One character a square metre, north at the top: # wall, T tram, P pillar, c crate, C stacked crates, b workbench,
 * O a hole in the wall, @ where the player starts, anything else floor.
 */
const PLAN = [
  '#####O#########O############',
  '#..................#.......#',
  '#................@.#.......O',
  '#..cC..............#..bb...#',
  '#..cc......P.......#..bb...#',
  'O..................+.......#',
  '#.....TTTTTTTTT....+.......#',
  '#.....TTTTTTTTT....#.......#',
  '#.....TTTTTTTTT....#.....cc#',
  '#..................#.....cC#',
  '#..P..........P....#.......#',
  '#..................+.......#',
  '#...............cc.+.......O',
  '#..cc...........cc.#.......#',
  '####++##########++####++####',
  '#..........................#',
  '#......................c...O',
  'O......Cc.......bbb........#',
  '#..........................#',
  '###########O################',
] as const

export const COLS = PLAN[0].length
export const ROWS = PLAN.length

const TALL: Partial<Record<string, { kind: SolidKind; h: number }>> = {
  '#': { kind: 'wall', h: CEILING },
  T: { kind: 'tram', h: 3 },
  P: { kind: 'pillar', h: CEILING },
  c: { kind: 'crate', h: 1.1 },
  C: { kind: 'crate', h: 2.1 },
  b: { kind: 'bench', h: 0.95 },
}

const at = (c: number, r: number): string => PLAN[r]?.[c] ?? '#'

/** Boxes from the plan: runs of one character east, then south, so a wall is one box and not thirty. */
function boxes(): Solid[] {
  const done = new Set<number>()
  const out: Solid[] = []
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const ch = at(c, r)
      const def = TALL[ch]
      if (!def || done.has(r * COLS + c)) continue
      const free = (cc: number, rr: number): boolean => rr < ROWS && cc < COLS && at(cc, rr) === ch && !done.has(rr * COLS + cc)
      let w = 1
      while (free(c + w, r)) w++
      let d = 1
      while (Array.from({ length: w }, (_, i) => c + i).every((cc) => free(cc, r + d))) d++
      for (let rr = r; rr < r + d; rr++) for (let cc = c; cc < c + w; cc++) done.add(rr * COLS + cc)
      out.push({ kind: def.kind, x0: c, y0: 0, z0: r, x1: c + w, y1: def.h, z1: r + d })
    }
  return out
}

function openings(): Opening[] {
  const out: Opening[] = []
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (at(c, r) !== 'O') continue
      const dx = c === 0 ? 1 : c === COLS - 1 ? -1 : 0
      const dz = r === 0 ? 1 : r === ROWS - 1 ? -1 : 0
      const x = c + 0.5
      const z = r + 0.5
      out.push({ id: out.length, x, z, dx, dz, out: { x: x - 1.4 * dx, z: z - 1.4 * dz }, in: { x: x + 1.1 * dx, z: z + 1.1 * dz } })
    }
  return out
}

export const OPENINGS: readonly Opening[] = openings()

export const SOLIDS: readonly Solid[] = [
  ...boxes(),
  ...OPENINGS.flatMap((o): Solid[] => {
    const box = { x0: o.x - 0.5, z0: o.z - 0.5, x1: o.x + 0.5, z1: o.z + 0.5 }
    return [
      { kind: 'sill', ...box, y0: 0, y1: SILL },
      { kind: 'lintel', ...box, y0: LINTEL, y1: CEILING },
    ]
  }),
]

/**
 * Where the player starts: beside the tram, looking down the lit aisle at a hole the first of them come in by, with
 * nothing in the way of the W key.
 */
export const START: { x: number; z: number; yaw: number } = (() => {
  const r = PLAN.findIndex((row) => row.includes('@'))
  return { x: PLAN[r]!.indexOf('@') + 0.5, z: r + 0.5, yaw: -1.7 }
})()

export const cellOf = (x: number, z: number): number =>
  Math.max(0, Math.min(ROWS - 1, Math.floor(z))) * COLS + Math.max(0, Math.min(COLS - 1, Math.floor(x)))

/** Whether each square can be walked. */
export const WALKABLE: readonly boolean[] = Array.from({ length: COLS * ROWS }, (_, i) => {
  const ch = at(i % COLS, Math.floor(i / COLS))
  return !TALL[ch] && ch !== 'O'
})

/** The boxes that could stop a body of up to 0.6 m radius in each square: collision looks no further. */
const NEAR: readonly (readonly Solid[])[] = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = i % COLS
  const r = Math.floor(i / COLS)
  return SOLIDS.filter((b) => b.y0 < 1 && b.x0 < c + 1.6 && b.x1 > c - 0.6 && b.z0 < r + 1.6 && b.z1 > r - 0.6)
})

/** Moves a standing body of radius `r` out of the walls: it slides along what it walks into. */
export function pushOut(p: { x: number; z: number }, r: number): void {
  for (let pass = 0; pass < 2; pass++)
    for (const b of NEAR[cellOf(p.x, p.z)]!) {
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
export function castRay(o: Point3, d: Point3, far = 60): RayHit | null {
  let best = far
  let hit: RayHit | null = null
  for (const b of SOLIDS) {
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
  const floor = d.y < -1e-9 ? -o.y / d.y : d.y > 1e-9 ? (CEILING - o.y) / d.y : Infinity
  if (floor < best) hit = { t: floor, solid: null, nx: 0, ny: d.y < 0 ? 1 : -1, nz: 0 }
  return hit
}

/** Whether nothing of the place stands between two points. */
export function inTheClear(a: Point3, b: Point3): boolean {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const dz = b.z - a.z
  const len = Math.hypot(dx, dy, dz)
  if (len < 1e-6) return true
  const hit = castRay(a, { x: dx / len, y: dy / len, z: dz / len }, len)
  return hit === null || hit.t >= len - 1e-3
}

/** Whether a body 0.35 m either side of its middle can walk straight from one point to the other. */
export function straightWalk(x0: number, z0: number, x1: number, z1: number): boolean {
  const len = Math.hypot(x1 - x0, z1 - z0)
  if (len < 1e-6) return true
  const ox = (-(z1 - z0) / len) * 0.35
  const oz = ((x1 - x0) / len) * 0.35
  const n = Math.ceil(len / 0.3)
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const z = z0 + ((z1 - z0) * i) / n
    if (!WALKABLE[cellOf(x + ox, z + oz)] || !WALKABLE[cellOf(x - ox, z - oz)]) return false
  }
  return true
}

const STEPS: readonly (readonly [number, number, number])[] = [
  [1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10],
  [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14],
]
export const NO_WAY = 1e6

/** How far each square is from `goal` on foot, in tenths of a metre; NO_WAY where there is no way. */
export function distances(goal: number): number[] {
  const dist = new Array<number>(COLS * ROWS).fill(NO_WAY)
  if (!WALKABLE[goal]) return dist
  dist[goal] = 0
  // Costs are small whole numbers, so buckets by distance sort the frontier.
  const buckets: number[][] = [[goal]]
  for (let d = 0; d < buckets.length; d++)
    for (const cell of buckets[d] ?? []) {
      if (dist[cell] !== d) continue
      const c = cell % COLS
      const r = (cell - c) / COLS
      for (const [dc, dr, cost] of STEPS) {
        const next = (r + dr) * COLS + c + dc
        if (!WALKABLE[next]) continue
        // No cutting a corner: both squares beside a diagonal step must be free.
        if (dc !== 0 && dr !== 0 && !(WALKABLE[r * COLS + c + dc] && WALKABLE[(r + dr) * COLS + c])) continue
        const nd = d + cost
        if (nd >= dist[next]!) continue
        dist[next] = nd
        ;(buckets[nd] ??= []).push(next)
      }
    }
  return dist
}

/**
 * From (x, z), the point to walk to next on the way to where `dist` was measured from: the furthest one a straight walk
 * reaches.
 */
export function wayOn(dist: readonly number[], x: number, z: number): { x: number; z: number } {
  let cell = cellOf(x, z)
  let to = { x, z }
  for (let i = 0; i < 6; i++) {
    const c = cell % COLS
    const r = (cell - c) / COLS
    let next = cell
    for (const [dc, dr] of STEPS) {
      const n = (r + dr) * COLS + c + dc
      if (!WALKABLE[n] || (dc !== 0 && dr !== 0 && !(WALKABLE[r * COLS + c + dc] && WALKABLE[(r + dr) * COLS + c]))) continue
      if (dist[n]! < dist[next]!) next = n
    }
    if (next === cell) break
    const p = { x: (next % COLS) + 0.5, z: Math.floor(next / COLS) + 0.5 }
    if (i > 0 && !straightWalk(x, z, p.x, p.z)) break
    to = p
    cell = next
  }
  return to
}
