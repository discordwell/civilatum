import { clamp, hash, hills, mix, rise } from '../../../land/noise'
import type { Land } from '../../../types'
import { inLog, LOG, LOGWAY, ROOFS, TRUNKS } from './plan'

// The floor of the wood: a carpet of needles, and moss that has grown over whatever lay there, in cushions. It lies on the land like a cloth, finer than that (a corner every half a metre): what one rolls on is the land, so he sinks into it as deep as it is.

/** Squares of the cloth: so many metres on a side, and from one corner to the next. */
export const CLOTH = 16, STEP = 0.5
const N = CLOTH / STEP
/** Numbers of a corner: where it is; how the cloth slopes there in x and z; how much moss there is, how much of a path it is, and how high it lies over the land: so far it can be pressed down; and how many needles have been swept together there (`heap`). */
export const CORNER = 9

/** How much of the wood's floor there is at a point: it ends in bays. */
export function carpet(x: number, z: number): number {
  let out = 1
  for (const [a, b, r] of ROOFS) out *= 1 - rise(-9, 5, r - Math.hypot(x - a, z - b))
  return clamp(1 - out + (hills(x / 9, z / 9, 41) * 0.3 + hills(x / 3.1, z / 3.1, 42) * 0.16) * 4 * out * (1 - out))
}
/** How near the next trunk is, 1 at its foot. */
const foot = (x: number, z: number): number => {
  let k = 0
  for (const t of TRUNKS) { const d = Math.abs(x - t.x) + Math.abs(z - t.z); if (d < t.r * 6) k = Math.max(k, 1 - rise(t.r * 1.2, t.r * 3.6, Math.hypot(x - t.x, z - t.z))) }
  return k
}
/** Where needles stay lying that rain and feet have moved, 0 to 1: against a trunk and its roots, along the fallen one, and a little along both sides of a path. */
export function heap(x: number, z: number, path: number): number {
  const [ahead, aside] = inLog(x, z), log = ahead > -2 && ahead < LOGWAY.l + 2 ? 1 - rise(LOG.out - 0.6, LOG.out + 3, aside) : 0
  return Math.max(foot(x, z), log, 0.55 * rise(-1.5, 0, path) * (1 - rise(0.8, 2.8, path)))
}
/** 0 needles to 1 moss. `path`: metres beside the nearest path. */
export function moss(x: number, z: number, path: number): number {
  const a = hills(x / 17, z / 17, 43) * 0.62 + hills(x / 6.3, z / 6.3, 44) * 0.38
  return clamp(rise(-0.3, 0.32, a + 0.55 * foot(x, z)) * rise(0.4, 3.2, path + hills(x / 2.4, z / 2.4, 45) * 1.1))
}
/** A cushion here, a cushion there, each round on top: how high they lie over the land. */
export function cushions(x: number, z: number, much: number): number {
  if (much <= 0.02) return 0
  let high = 0
  for (const [wide, tall, seed] of [[3.4, 0.95, 46], [1.7, 0.5, 47]] as const) {
    const [i, j] = [Math.floor(x / wide), Math.floor(z / wide)]
    for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
      const r = wide * mix(0.42, 0.92, hash(a, b, seed)), d2 = ((x - (a + hash(a, b, seed + 9)) * wide) ** 2 + (z - (b + hash(a, b, seed + 10)) * wide) ** 2) / (r * r)
      if (d2 < 1) high = Math.max(high, tall * mix(0.45, 1, hash(a, b, seed + 11)) * Math.sqrt(1 - d2) * (0.55 + 0.45 * (1 - d2)))
    }
  }
  return high * much
}
/** How high the floor lies over the land. */
export function lies(x: number, z: number, path: number, much = moss(x, z, path)): number {
  // In the fallen trunk there is none: before its mouths it runs out in single needles, here sooner and there later, and nowhere along a line. (Cut off where the trunk ends, it was a dead straight edge on the way: somebody who had never seen it, 2027-01-02.)
  const [ahead, aside] = inLog(x, z), before = Math.max(-ahead, ahead - LOGWAY.l)
  let log = 1
  if (aside < LOG.out + 1 && before < 4) {
    const out = clamp(before / 2.2), ragged = out * (0.8 * hills(x / 2.3, z / 2.3, 49) + 0.5 * hills(x / 0.8, z / 0.8, 50))
    log = Math.max(rise(mix(LOG.out - 1.6, 0.2, out), mix(LOG.out, 3.6, out), aside + ragged), rise(0.3, 3.2, before + ragged))
  }
  return (0.05 + 0.05 * (1 + hills(x / 1.3, z / 1.3, 48)) * rise(-1, 2, path) + cushions(x, z, much)) * log - 0.12 * (1 - log)
}

export interface Cloth { x: number; z: number; low: number; high: number; data: Float32Array }
export interface Floor { cloths: readonly Cloth[]; /** The corners of each square as triangles: all of them, and every fourth. */ fine: Uint16Array; coarse: Uint16Array; at(x: number, z: number): { y: number; moss: number; path: number; carpet: number } }

const order = (every: number): Uint16Array => {
  const out: number[] = [], wide = N + 1
  for (let j = 0; j < N; j += every) for (let i = 0; i < N; i += every) {
    const a = j * wide + i, b = a + every, c = b + every * wide, d = a + every * wide
    out.push(a, c, b, a, d, c)
  }
  return Uint16Array.from(out)
}
/** The land and the paths between its points. */
export function ground(land: Land): { y(x: number, z: number): number; path(x: number, z: number): number } {
  const { side, cell, half } = land
  const read = (from: Float32Array, x: number, z: number): number => {
    const u = clamp((x + half) / cell, 0, side - 1.001), v = clamp((z + half) / cell, 0, side - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * side + i
    return (from[k]! * (1 - a) + from[k + 1]! * a) * (1 - b) + (from[k + side]! * (1 - a) + from[k + side + 1]! * a) * b
  }
  /** As it is drawn, and as he rolls on it: each square is cut from its corner to the opposite one. */
  const y = (x: number, z: number): number => {
    const u = clamp((x + half) / cell, 0, side - 1.001), v = clamp((z + half) / cell, 0, side - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * side + i
    const [p, q, r, s] = [land.y[k]!, land.y[k + 1]!, land.y[k + side]!, land.y[k + side + 1]!]
    return a > b ? p + (q - p) * a + (s - q) * b : p + (s - r) * a + (r - p) * b
  }
  return { y, path: (x, z) => (land.road ? read(land.road, x, z) : 24) }
}
export function* floor(land: Land): Generator<void, Floor> {
  const { y, path } = ground(land), cloths: Cloth[] = [], wide = N + 3, h = new Float32Array(wide * wide)
  const at = (x: number, z: number): { y: number; moss: number; path: number; carpet: number } => {
    const c = carpet(x, z), p = path(x, z), m = moss(x, z, p)
    return { y: y(x, z) + (c > 0.01 ? mix(-0.14, lies(x, z, p, m), rise(0.1, 0.5, c)) : -0.14), moss: m, path: p, carpet: c }
  }
  for (let cz = -20; cz <= -8; cz++) for (let cx = -20; cx <= -7; cx++) {
    const [x0, z0] = [cx * CLOTH, cz * CLOTH]
    if (![0, 0.5, 1].some((u) => [0, 0.5, 1].some((v) => carpet(x0 + u * CLOTH, z0 + v * CLOTH) > 0.02))) continue
    const data = new Float32Array((N + 1) * (N + 1) * CORNER), more: [number, number, number, number][] = []
    for (let j = 0; j < wide; j++) for (let i = 0; i < wide; i++) {
      const [px, pz] = [x0 + (i - 1) * STEP, z0 + (j - 1) * STEP], q = at(px, pz)
      h[j * wide + i] = q.y
      more.push([q.moss, clamp(1 - q.path / 2), q.y - y(px, pz), heap(px, pz, q.path)])
    }
    let [low, high] = [Infinity, -Infinity]
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = (j + 1) * wide + i + 1, o = (j * (N + 1) + i) * CORNER, v = h[k]!
      low = Math.min(low, v)
      high = Math.max(high, v)
      data.set([x0 + i * STEP, v, z0 + j * STEP, (h[k + 1]! - h[k - 1]!) / (2 * STEP), (h[k + wide]! - h[k - wide]!) / (2 * STEP), ...more[k]!], o)
    }
    cloths.push({ x: x0, z: z0, low, high, data })
    yield
  }
  return { cloths, fine: order(1), coarse: order(4), at }
}
