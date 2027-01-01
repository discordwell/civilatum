import type { Land, Paint, Road, V3 } from '../types'
import { floorNo } from '../solid'
import { clamp, mix, rise } from './noise'

// Roads: a line of points becomes a smooth line with a height, and the land is dug to it.

const STEP = 2
/** How far beyond its edge a road changes the land, at most. */
const BANK = 18
/** Two roads this much higher or lower do not meet: one passes over the other. */
const CLEAR = 3
/** So near to a road that joins, the edge of those it joins is kept. */
const SEAM = 6

/** A road as it lies: points 2 m apart. `over` is 1 where it is a bridge, 2 where it is gone; `half` its half width and `bank` its lean (tan) at each. */
export interface Line { road: Road; at: V3[]; over: Uint8Array; half: Float32Array; bank: Float32Array }

/** A soft curve through the points, one every `STEP` metres: x, z, the height asked for or NaN, half its width, its lean. */
function curve(road: Road): number[][] {
  const p = road.points.map((q, i) => [q[0], q.length === 3 ? q[2] : q[1], q.length === 3 ? q[1] : NaN,
    (road.wides?.[i] ?? road.wide) / 2, Math.tan(((road.banks?.[i] ?? 0) * Math.PI) / 180)])
  const n = p.length
  const get = (i: number) => (road.loop ? p[((i % n) + n) % n] : p[clamp(i, 0, n - 1)])
  const fine: number[][] = []
  for (let i = 0; i < (road.loop ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const parts = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5))
    for (let k = 0; k < parts; k++) {
      const t = k / parts
      fine.push([0, 1, 2, 3, 4].map((j) => {
        const soft = 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
          + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
        return j > 2 || soft !== soft ? mix(b[j], c[j], t) : soft
      }))
    }
  }
  fine.push(road.loop ? fine[0] : p[n - 1])
  // The same line in even steps.
  let long = 0
  const far = fine.map((q, i) => (long += i ? Math.hypot(q[0] - fine[i - 1][0], q[1] - fine[i - 1][1]) : 0))
  const count = Math.max(2, Math.round(long / STEP))
  const out: number[][] = []
  let i = 0
  for (let k = 0; k <= count; k++) {
    const want = (k / count) * long
    while (i < fine.length - 2 && far[i + 1] < want) i++
    const u = clamp((want - far[i]) / (far[i + 1] - far[i] || 1))
    out.push(fine[i].map((v, j) => mix(v, fine[i + 1][j], u)))
  }
  return out
}

/** The pieces of the roads that lie already, by squares of 16 m, to find the one next to a point. */
export class Laid {
  readonly lines: Line[] = []
  private readonly near = new Map<number, [Line, number][]>()
  private key = (x: number, z: number): number => Math.floor(x / 16) * 4096 + Math.floor(z / 16)

  add(line: Line): void {
    this.lines.push(line)
    for (let k = 1; k < line.at.length; k++) {
      const [a, b] = [line.at[k - 1], line.at[k]]
      const [x, z, r] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2, line.half[k] + 3]
      const seen = new Set([this.key(x - r, z - r), this.key(x + r, z - r), this.key(x - r, z + r), this.key(x + r, z + r)])
      for (const q of seen) {
        const list = this.near.get(q)
        if (list) list.push([line, k])
        else this.near.set(q, [[line, k]])
      }
    }
  }

  /** The height of the earliest road that has this point on it, or within a metre of its edge; null for none. */
  at(x: number, z: number): number | null {
    let best: { line: Line; d: number; y: number } | null = null
    for (const [line, k] of this.near.get(this.key(x, z)) ?? []) {
      const [a, b] = [line.at[k - 1], line.at[k]]
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
      const u = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))
      const d = Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z)
      if (d > line.half[k] + 1) continue
      if (!best || (best.line === line && d < best.d)) best = { line, d, y: mix(a[1], b[1], u) }
    }
    return best && best.y
  }
}

/** Finds the height of a road: near the land's, smooth, never too steep, and at an earlier road that road's own. Where the land is
 * lower than `wet` it goes over it as a bridge. */
export function lay(road: Road, laid: Laid, ground: (x: number, z: number) => number, wet: (x: number, z: number) => number): Line {
  const flat = curve(road)
  const n = flat.length
  const want = new Float64Array(n)
  const free = new Uint8Array(n).fill(1)
  const over = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const [x, z, asked] = flat[i]
    const own = asked === asked
    const g = ground(x, z)
    want[i] = own ? asked : g
    if (own) free[i] = 0
    if (road.gone?.(x, z)) {
      over[i] = 2
      continue
    }
    const water = wet(x, z)
    if (road.bridge !== false && g < water && (!own || asked > water)) {
      over[i] = 1
      if (!own) want[i] = water + 0.8
    }
    const y = laid.at(x, z)
    if (y === null) continue
    if (own && Math.abs(asked - y) >= CLEAR) {
      over[i] = asked > y ? 1 : 0
      continue
    }
    want[i] = y
    free[i] = 0
    over[i] = 0
  }
  const y = Float64Array.from(want)
  const last = n - 1
  const before = (i: number) => (i ? i - 1 : road.loop ? last - 1 : 1)
  const after = (i: number) => (i < last ? i + 1 : road.loop ? 1 : last - 1)
  if (free.includes(1)) {
    for (let turn = 0; turn < 260; turn++) for (let i = 0; i < n; i++)
      if (free[i]) y[i] = mix((y[before(i)] + y[after(i)]) / 2, want[i], over[i] ? 0.002 : 0.012)
    const steep = Math.tan(((road.steep ?? 12) * Math.PI) / 180) * STEP
    for (let turn = 0, calm = false; turn < 400 && !calm; turn++) {
      calm = true
      for (let i = 1; i < n; i++) {
        const more = y[i] - y[i - 1]
        const much = Math.abs(more) - steep
        if (much < 1e-3 || (!free[i] && !free[i - 1])) continue
        calm = false
        const back = Math.sign(more) * much
        if (free[i] && free[i - 1]) {
          y[i] -= back * 0.5
          y[i - 1] += back * 0.5
        } else if (free[i]) y[i] -= back
        else y[i - 1] += back
      }
      if (road.loop) y[0] = y[last] = (y[0] + y[last]) / 2
    }
  }
  return { road, over, half: Float32Array.from(flat, (q) => q[3]), bank: Float32Array.from(flat, (q) => q[4]), at: flat.map(([x, z], i): V3 => [x, y[i], z]) }
}

/** Where the next piece of a road is gone it ends straight across: that point, on from `k` (-1: back, 1: on) and not far; or -1. */
function torn(line: Line, k: number, way: -1 | 1): number {
  for (let i = k; Math.abs(i - k) < 9 && i >= 0 && i < line.at.length; i += way) if (line.over[i + way] === 2) return i
  return -1
}
function beyond(line: Line, end: number, way: -1 | 1, x: number, z: number): boolean {
  if (end < 0) return false
  const [p, q] = [line.at[end], line.at[end - way]]
  return (x - p[0]) * (p[0] - q[0]) + (z - p[2]) * (p[2] - q[2]) > 0
}

/** Digs the roads into the land, all at once so that they flow into each other, and paints them. `dry` is how high each point lies
 * over the river there: a road must not fill it up. */
export function* dig(land: Land, road: Float32Array, seam: Float32Array, lines: readonly Line[], dry: Float32Array): Generator<void, void, void> {
  const { side, cell, half } = land
  const all = side * side
  const [most, sum, high] = [new Float32Array(all), new Float32Array(all), new Float32Array(all)]
  const [edge, level] = [new Float32Array(all).fill(Infinity), new Float32Array(all)]
  const owner = new Int16Array(all).fill(-1)
  const [dist, lift, wide, lean] = [new Float32Array(all).fill(Infinity), new Float32Array(all), new Float32Array(all), new Float32Array(all)]
  /** One piece of a line, from point k - 1 to k. By itself: a loop within a generator is never made fast. */
  const piece = (line: Line, k: number, seen: number[]): void => {
    if (line.over[k] || line.over[k - 1]) return
    const [a, b] = [line.at[k - 1], line.at[k]]
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
    const long = dx * dx + dz * dz || 1
    const reach = Math.max(line.half[k], line.half[k - 1]) + BANK
    const [start, end] = [torn(line, k - 1, -1), torn(line, k, 1)]
    const from = (p: number, q: number) => Math.max(0, Math.ceil((Math.min(p, q) - reach + half) / cell))
    const to = (p: number, q: number) => Math.min(side - 1, Math.floor((Math.max(p, q) + reach + half) / cell))
    const [i0, i1, j1] = [from(a[0], b[0]), to(a[0], b[0]), to(a[2], b[2])]
    for (let j = from(a[2], b[2]); j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const [x, z] = [i * cell - half - a[0], j * cell - half - a[2]]
      const along = (x * dx + z * dz) / long
      const u = clamp(along)
      const at = j * side + i
      // No nearer than to the whole line: most points of the box are out already, and need no more.
      const near = (dx * u - x) ** 2 + (dz * u - z) ** 2
      if (near > reach * reach * 1.000001 || near > dist[at] * dist[at] * 1.000001) continue
      // Past where it is torn off only its last piece counts, as steep as it was.
      const past = beyond(line, start, -1, x + a[0], z + a[2]) || beyond(line, end, 1, x + a[0], z + a[2])
      if (past && start !== k - 1 && end !== k) continue
      // From the torn edge, on its whole width.
      const d = past ? line.half[k] + Math.hypot((along - u) * Math.sqrt(long), Math.max(0, Math.abs(x * dz - z * dx) / Math.sqrt(long) - line.half[k]))
        : Math.sqrt((dx * u - x) ** 2 + (dz * u - z) ** 2)
      if (d >= dist[at] || d > reach) continue
      if (dist[at] === Infinity) seen.push(at)
      dist[at] = d
      lift[at] = mix(a[1], b[1], past ? along : u)
      wide[at] = mix(line.half[k - 1], line.half[k], u)
      lean[at] = mix(line.bank[k - 1], line.bank[k], u) * Math.sign(x * dz - z * dx) * Math.min(d, wide[at])
    }
  }
  for (const [who, line] of lines.entries()) {
    const seen: number[] = []
    for (let k = 1; k < line.at.length; k++) {
      if (k % 20 === 0) yield
      piece(line, k, seen)
    }
    const dish = line.road.dish ?? 0.12
    for (const at of seen) {
      const out = dist[at] - wide[at]
      const y = lift[at] + lean[at] - (out < 0 ? dish * (1 - (dist[at] / wide[at]) ** 2) : 0)
      // A bank as wide as it must be to be no steeper than one can look at.
      const k = (1 - rise(0.6, clamp(Math.abs(y - land.y[at]) * 2.2, 4, BANK), out)) * rise(0.1, 2, dry[at])
      if (k > 0) {
        // On a road the road itself is right: another one near by, higher or lower, has only the bank. A ditch gives way to a road.
        const w = k ** 5 * (1 + (dish > 0.5 ? 4 : 90) * (1 - rise(-0.4, 1.4, out)))
        most[at] = Math.max(most[at], k)
        sum[at] += w
        high[at] += w * y
      }
      // Two edges flow into one where roads meet.
      const was = edge[at]
      // Where a later road joins it, an earlier one keeps its own floor. Deep in the earlier ones an older seam stays.
      if (out < was && was >= 0) owner[at] = who
      if (out < SEAM && was < SEAM && was > -SEAM) seam[at] = was
      const h = Math.abs(level[at] - lift[at]) < 1.5 && was < Infinity ? Math.max(0, 5 - Math.abs(was - out)) / 5 : 0
      edge[at] = Math.min(was, out) - h * h * 1.25
      if (out < was) level[at] = lift[at]
      dist[at] = Infinity
    }
    yield
  }
  for (let at = 0; at < all; at++) if (sum[at] > 0) land.y[at] = mix(land.y[at], high[at] / sum[at], most[at])
  yield
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const at = j * side + i
      road[at] = Math.min(24, edge[at])
      if (edge[at] >= 0) continue
      const [x, z] = [i * cell - half, j * cell - half]
      const y = land.y[at]
      // Where one road breaks off over another there is a wall between them, and nobody drives on that.
      if (Math.max(Math.abs(land.y[at + 1] - y), Math.abs(land.y[at - 1] - y), Math.abs(land.y[at + side] - y), Math.abs(land.y[at - side] - y)) > cell * 0.9) {
        road[at] = 0.6
        paintAt(land, at, { floor: 'stone' })
        continue
      }
      const { paint: how = ROAD, kept } = lines[owner[at]].road
      if (kept) (land.kept ??= new Uint8Array(all))[at] = 1
      paintAt(land, at, typeof how === 'function' ? how(x, z) : how)
    }
    if (j % 12 === 0) yield
  }
}

const ROAD: Paint = { floor: 'road' }

/** What a floor looks like where nobody says otherwise. */
const TINTS: Record<Paint['floor'], V3> = {
  plate: [0.72, 0.76, 0.83], grass: [0.49, 0.81, 0.35], dirt: [0.86, 0.66, 0.42], sand: [0.97, 0.87, 0.64], mud: [0.55, 0.4, 0.3],
  road: [0.29, 0.32, 0.41], stone: [0.66, 0.64, 0.7], wood: [0.87, 0.62, 0.36], metal: [0.62, 0.7, 0.79], card: [0.83, 0.65, 0.43],
  paper: [0.97, 0.95, 0.89], cloth: [0.85, 0.42, 0.43], rubber: [0.23, 0.24, 0.33], ice: [0.78, 0.93, 0.99], glass: [0.7, 0.9, 0.92],
  wet: [0.84, 0.72, 0.52], cloud: [1, 1, 1], snow: [0.83, 0.85, 0.87],
}
export function paintAt(land: Land, at: number, p: Paint): void {
  land.floor[at] = floorNo(p.floor)
  const c = p.tint ?? TINTS[p.floor], k = at * 3
  land.tint[k] = c[0]
  land.tint[k + 1] = c[1]
  land.tint[k + 2] = c[2]
}

/** A line through corners, each rounded with its own radius, as points about 4 m apart; closed. `s` is how far along each lies. */
export function rounded(corners: readonly (readonly [x: number, z: number, r: number])[], step = 4): { x: number; z: number; s: number }[] {
  const n = corners.length
  const out: { x: number; z: number; s: number }[] = []
  let s = 0
  const put = (x: number, z: number): void => {
    const last = out[out.length - 1]
    if (last) s += Math.hypot(x - last.x, z - last.z)
    out.push({ x, z, s })
  }
  const ends = corners.map(([x, z, r], i) => {
    const [a, b] = [corners[(i + n - 1) % n], corners[(i + 1) % n]]
    const [p, q] = [[a[0] - x, a[1] - z], [b[0] - x, b[1] - z]].map(([u, v]) => [u / Math.hypot(u, v), v / Math.hypot(u, v)])
    const angle = Math.acos(clamp(p[0] * q[0] + p[1] * q[1], -1, 1))
    const cut = r / Math.tan(angle / 2)
    const mid = [p[0] + q[0], p[1] + q[1]]
    const far = r / Math.sin(angle / 2) / Math.hypot(mid[0], mid[1])
    return { in: [x + p[0] * cut, z + p[1] * cut], out: [x + q[0] * cut, z + q[1] * cut], hub: [x + mid[0] * far, z + mid[1] * far], r }
  })
  for (const [i, e] of ends.entries()) {
    const [from, to] = [e.in, e.out].map(([x, z]) => Math.atan2(z - e.hub[1], x - e.hub[0]))
    const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from))
    const parts = Math.max(2, Math.ceil((Math.abs(turn) * e.r) / step))
    for (let k = 0; k <= parts; k++) put(e.hub[0] + Math.cos(from + (turn * k) / parts) * e.r, e.hub[1] + Math.sin(from + (turn * k) / parts) * e.r)
    const next = ends[(i + 1) % n].in
    const long = Math.hypot(next[0] - e.out[0], next[1] - e.out[1])
    const bits = Math.ceil(long / step)
    for (let k = 1; k < bits; k++) put(mix(e.out[0], next[0], k / bits), mix(e.out[1], next[1], k / bits))
  }
  return out
}
