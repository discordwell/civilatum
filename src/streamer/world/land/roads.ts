import type { Land, Paint, Road, V3 } from '../types'
import { floorNo } from '../solid'
import { clamp, mix, rise } from './noise'

// Roads: a line of points becomes a smooth line with a height, and the land is dug to it.

const STEP = 2
/** How far beyond its edge a road changes the land, at most. */
const BANK = 22
/** Land lower than this over the water is still under water for a road: it goes over it as a bridge. */
const DRY = 0.7

/** A road as it lies: points 2 m apart. `over` is 1 where it is a bridge. */
export interface Line { road: Road; at: V3[]; over: Uint8Array; half: number; bank: Float64Array | null }

/** A soft curve through the points, each `STEP` metres one more; the third number is the height asked for, or NaN. */
function curve(points: Road['points'], loop: boolean): number[][] {
  const p = points.map((q) => (q.length === 3 ? [q[0], q[2], q[1]] : [q[0], q[1], NaN]))
  const n = p.length
  const get = (i: number) => (loop ? p[((i % n) + n) % n] : p[clamp(i, 0, n - 1)])
  const fine: number[][] = []
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const parts = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.5))
    for (let k = 0; k < parts; k++) {
      const t = k / parts
      const at = (j: number) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
        + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
      fine.push([at(0), at(1), mix(b[2], c[2], t)])
    }
  }
  fine.push(loop ? fine[0] : p[n - 1])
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
    out.push([0, 1, 2].map((j) => mix(fine[i][j], fine[i + 1][j], u)))
  }
  return out
}

/** Where a road is next to a point: how far from its middle, and its height there. */
export function nearest(line: Line, x: number, z: number): { d: number; y: number; k: number } {
  let best = { d: Infinity, y: 0, k: 0 }
  for (let k = 1; k < line.at.length; k++) {
    const [a, b] = [line.at[k - 1], line.at[k]]
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
    const u = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))
    const d = Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z)
    if (d < best.d) best = { d, y: mix(a[1], b[1], u), k: k - 1 + u }
  }
  return best
}

/** Finds the height of a road: near the land's, smooth, never too steep, and at an earlier road that road's own. */
export function lay(road: Road, earlier: readonly Line[], ground: (x: number, z: number) => number, wet: (x: number, z: number) => number): Line {
  const flat = curve(road.points, !!road.loop)
  const n = flat.length
  const half = road.wide / 2
  const want = new Float64Array(n)
  const free = new Uint8Array(n).fill(1)
  const over = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const [x, z, asked] = flat[i]
    const g = ground(x, z)
    want[i] = asked === asked ? asked : g
    // With a height of its own it keeps it, whatever it crosses.
    if (asked === asked) {
      free[i] = 0
      continue
    }
    if (g < wet(x, z) + DRY && road.bridge !== false) {
      over[i] = 1
      want[i] = wet(x, z) + 2.2
    }
    for (const line of earlier) {
      const q = nearest(line, x, z)
      if (q.d > line.half + 1) continue
      want[i] = q.y
      free[i] = 0
      over[i] = 0
    }
  }
  const y = Float64Array.from(want)
  const last = n - 1
  const before = (i: number) => (i ? i - 1 : road.loop ? last - 1 : 1)
  const after = (i: number) => (i < last ? i + 1 : road.loop ? 1 : last - 1)
  for (let turn = 0; turn < 260; turn++) for (let i = 0; i < n; i++)
    if (free[i]) y[i] = mix((y[before(i)] + y[after(i)]) / 2, want[i], over[i] ? 0.002 : 0.012)
  const steep = Math.tan(((road.steep ?? 12) * Math.PI) / 180) * STEP
  for (let turn = 0; turn < 400; turn++) {
    let calm = true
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
    if (calm) break
  }
  return { road, half, over, at: flat.map(([x, z], i): V3 => [x, y[i], z]), bank: road.bank ? Float64Array.from(flat, ([x, z]) => road.bank!(x, z)) : null }
}

/** Digs the roads into the land, all at once so that they flow into each other, and paints them. */
export function* dig(land: Land, road: Float32Array, lines: readonly Line[]): Generator<void, void, void> {
  const { side, cell, half } = land
  const all = side * side
  const [most, sum, high] = [new Float32Array(all), new Float32Array(all), new Float32Array(all)]
  const near = new Float32Array(all).fill(Infinity)
  const owner = new Int16Array(all).fill(-1)
  const [dist, lift] = [new Float32Array(all).fill(Infinity), new Float32Array(all)]
  for (const [who, line] of lines.entries()) {
    const wide = line.road.reach ?? BANK
    const reach = line.half + wide
    const seen: number[] = []
    for (let k = 1; k < line.at.length; k++) {
      if (line.over[k] || line.over[k - 1]) continue
      const [a, b] = [line.at[k - 1], line.at[k]]
      const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
      const long = dx * dx + dz * dz || 1
      const from = (p: number, q: number) => Math.max(0, Math.ceil((Math.min(p, q) - reach + half) / cell))
      const to = (p: number, q: number) => Math.min(side - 1, Math.floor((Math.max(p, q) + reach + half) / cell))
      const [i0, i1, j1] = [from(a[0], b[0]), to(a[0], b[0]), to(a[2], b[2])]
      for (let j = from(a[2], b[2]); j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const [x, z] = [i * cell - half - a[0], j * cell - half - a[2]]
        const u = clamp((x * dx + z * dz) / long)
        const d = Math.sqrt((dx * u - x) ** 2 + (dz * u - z) ** 2)
        const at = j * side + i
        if (d >= dist[at] || d > reach) continue
        if (dist[at] === Infinity) seen.push(at)
        dist[at] = d
        const lean = line.bank ? clamp((z * dx - x * dz) / Math.sqrt(long), -line.half - 1, line.half + 1) : 0
        lift[at] = mix(a[1], b[1], u) + (line.bank ? lean * mix(line.bank[k - 1], line.bank[k], u) : 0)
      }
    }
    const dish = line.road.dish ?? 0.12
    for (const at of seen) {
      const out = dist[at] - line.half
      const y = lift[at] - (out < 0 ? dish * (1 - (dist[at] / line.half) ** 2) : 0)
      // A bank as wide as it must be to be no steeper than one can look at.
      const k = 1 - rise(0.6, clamp(Math.abs(y - land.y[at]) * 2.4, Math.min(5, wide), wide), out)
      if (k > 0) {
        const w = k ** 5
        most[at] = Math.max(most[at], k)
        sum[at] += w
        high[at] += w * y
      }
      // Two edges flow into one where roads meet.
      const [a, b] = [near[at], out]
      const h = Math.max(0, 5 - Math.abs(a - b)) / 5
      if (b < a) owner[at] = who
      near[at] = (a === Infinity ? b : Math.min(a, b) - h * h * 1.25)
      dist[at] = Infinity
    }
    yield
  }
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const at = j * side + i
      road[at] = Math.min(24, near[at])
      if (sum[at] > 0) land.y[at] = mix(land.y[at], high[at] / sum[at], most[at])
      if (near[at] >= 0) continue
      const [x, z] = [i * cell - half, j * cell - half]
      const how = lines[owner[at]].road.paint ?? ROAD
      paintAt(land, at, typeof how === 'function' ? how(x, z) : how)
    }
    if (j % 48 === 0) yield
  }
}

const ROAD: Paint = { floor: 'road' }

/** What a floor looks like where nobody says otherwise. */
const TINTS: Record<string, V3> = {
  plate: [0.7, 0.74, 0.8], grass: [0.49, 0.76, 0.4], dirt: [0.86, 0.66, 0.42], sand: [0.97, 0.87, 0.64], mud: [0.55, 0.4, 0.3],
  road: [0.42, 0.42, 0.52], stone: [0.66, 0.64, 0.7], wood: [0.87, 0.62, 0.36], metal: [0.62, 0.7, 0.79], card: [0.83, 0.65, 0.43],
  paper: [0.97, 0.95, 0.89], cloth: [0.85, 0.42, 0.43], rubber: [0.23, 0.24, 0.33], ice: [0.78, 0.93, 0.99], glass: [0.7, 0.9, 0.92],
}
export function paintAt(land: Land, at: number, p: Paint): void {
  land.floor[at] = floorNo(p.floor)
  land.tint.set(p.tint ?? TINTS[p.floor], at * 3)
}
