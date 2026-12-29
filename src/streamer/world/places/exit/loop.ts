import type { V3, World } from '../../types'
import { by } from './ground'

// The way of the family's wagon, round and round past the filling station; and whether there is room beside it.

/** Where the wagon goes: along the main road past the canopy, left, past the storm and the house, and back. */
const [a, b, c, d, e, g, h] = [by(33, 4.1), by(40, 2.7), by(49, 2.5), by(58, 2.5), by(72, 2.4), by(86, 2.2), by(97, 1.6)]
export const LINE: readonly (readonly [number, number])[] = [a, b, c, d, e, g, h, [-223.5, -169.5], [-226.6, -161], [-228.4, -149], [-229, -137], [-226.5, -126], [-219.5, -118],
  [-209, -114.4], [-197, -113.6], [-186, -117.4], [-177, -121.6], [-169, -124.6], [-162.8, -126.8], [-160.4, -131.2]]

export interface Track { x: Float32Array; z: Float32Array; y: Float32Array; yaw: Float32Array; pitch: Float32Array; bend: Float32Array; n: number; step: number; long: number }
const tracks = new WeakMap<World, Track>()
/** The loop in even steps of half a metre. */
export function trackOf(w: World): Track {
  const old = tracks.get(w)
  if (old) return old
  const m = LINE.length
  const fine: [number, number][] = []
  for (let i = 0; i < m; i++) {
    const [p, q, r, s] = [-1, 0, 1, 2].map((k) => LINE[(i + k + m) % m]!) as [typeof LINE[0], typeof LINE[0], typeof LINE[0], typeof LINE[0]]
    for (let k = 0; k < 40; k++) {
      const t = k / 40
      const at = (j: 0 | 1) => 0.5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t * t * t)
      fine.push([at(0), at(1)])
    }
  }
  fine.push(fine[0]!)
  const far = [0]
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1]! + Math.hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![1] - fine[i - 1]![1]))
  const long = far.at(-1)!
  const n = Math.round(long / 0.5)
  const step = long / n
  const f = (): Float32Array => new Float32Array(n)
  const t: Track = { x: f(), z: f(), y: f(), yaw: f(), pitch: f(), bend: f(), n, step, long }
  for (let i = 0, j = 0; i < n; i++) {
    while (far[j + 1]! < i * step) j++
    const u = (i * step - far[j]!) / (far[j + 1]! - far[j]! || 1)
    t.x[i] = fine[j]![0] + (fine[j + 1]![0] - fine[j]![0]) * u
    t.z[i] = fine[j]![1] + (fine[j + 1]![1] - fine[j]![1]) * u
  }
  const get = (arr: Float32Array, i: number) => arr[((i % n) + n) % n]!
  const raw = f()
  for (let i = 0; i < n; i++) raw[i] = w.solid.under(t.x[i]!, 14, t.z[i]!)?.y ?? 12
  for (let i = 0; i < n; i++) {
    // It is as long as it is: it points from where its back wheels are to where its front wheels are.
    const [bx, bz, fx, fz] = [get(t.x, i - 5), get(t.z, i - 5), get(t.x, i + 5), get(t.z, i + 5)]
    t.yaw[i] = Math.atan2(bz - fz, fx - bx)
    let y = 0
    for (let k = -6; k <= 6; k++) y += get(raw, i + k)
    t.y[i] = y / 13
  }
  for (let i = 0; i < n; i++) {
    t.pitch[i] = Math.atan2(get(t.y, i + 5) - get(t.y, i - 5), 5)
    const turn = get(t.yaw, i + 4) - get(t.yaw, i - 4)
    t.bend[i] = Math.atan2(Math.sin(turn), Math.cos(turn)) / (8 * step)
  }
  tracks.set(w, t)
  return t
}

/** Half as wide as the wagon and a bit, and so far ahead one looks before one drives round somebody. */
const HALF = 1.7, LOOKS = 24
/** Whether it can drive so far to the left of its line (below 0: to the right) from here on: level ground, and nothing in the way of it or its tower. */
export function roomy(w: World, t: Track, along: number, off: number): boolean {
  for (let d = 5; d <= LOOKS; d += 2) {
    const i = Math.floor((along + d) / t.step) % t.n
    const [c, n] = [Math.cos(t.yaw[i]!), Math.sin(t.yaw[i]!)]
    for (const k of [-HALF, HALF]) {
      const [x, z] = [t.x[i]! - n * (off + k), t.z[i]! - c * (off + k)]
      const g = w.solid.under(x, t.y[i]! + 12, z)
      if (!g || Math.abs(g.y - t.y[i]!) > 0.8) return false
    }
    const o: V3 = [t.x[i]! - n * off, t.y[i]! + 3.4, t.z[i]! - c * off]
    if (w.solid.touch(o, 2.3).length) return false
  }
  return true
}

/** Where somebody is on this line: so many metres further along than `along`, below 0 behind it, and so far to the left of it. */
export function onLoop(t: Track, along: number, x: number, z: number): { ahead: number; left: number } {
  let [best, ahead, left] = [Infinity, 0, 0]
  const from = Math.floor(along / t.step)
  for (let k = Math.floor(-14 / t.step); k * t.step < 26; k++) {
    const i = (((from + k) % t.n) + t.n) % t.n
    const [dx, dz] = [x - t.x[i]!, z - t.z[i]!]
    const far = dx * dx + dz * dz
    if (far >= best) continue
    best = far
    ahead = (from + k) * t.step - along
    left = -(dx * Math.sin(t.yaw[i]!) + dz * Math.cos(t.yaw[i]!))
  }
  return { ahead, left }
}
