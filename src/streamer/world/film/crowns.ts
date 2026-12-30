import { FLOATS, Sink, stamp } from '../../deadwatch/ending/mesh'
import { lens } from '../land/lens'
import { eachLoose } from '../ride/loose'
import type { Eye, Prop, State, V3, World } from '../types'

// What one can walk through and not see through: the crown of a tree, a sail, a bunch of flags. Nothing solid knows of them.

export interface Crown { o: V3; r: number }
/** Half the size from which on it hides him. */
const BIG = 1.1
const all = new WeakMap<World, readonly Crown[]>()

function crownsOf(w: World): readonly Crown[] {
  let list = all.get(w)
  if (list) return list
  const out: Crown[] = []
  const sink = new Sink()
  for (const { prop, at, n } of w.copies) {
    if (prop.solid === true) continue
    sink.clear()
    ;(prop.far ?? prop.draw)(sink)
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < sink.n; i += FLOATS) for (let k = 0; k < 3; k++) (low[k] = Math.min(low[k]!, sink.data[i + k]!)), (high[k] = Math.max(high[k]!, sink.data[i + k]!))
    const half = [0, 1, 2].map((k) => (high[k]! - low[k]!) / 2)
    const wide = Math.min(half[0]!, half[2]!)
    if (!(wide > BIG) || half[1]! < BIG) continue
    // Of something tall it is the top that is wide.
    const y = half[1]! > wide ? high[1]! - wide : low[1]! + half[1]!
    const [cx, cz] = [low[0]! + half[0]!, low[2]! + half[2]!]
    for (let i = 0; i < n; i++) {
      // Twelve numbers of a frame, and three of its tint.
      const f = at.subarray(i * 15, i * 15 + 12)
      const size = Math.hypot(f[3]!, f[4]!, f[5]!)
      out.push({ o: [0, 1, 2].map((k) => f[k]! + f[3 + k]! * cx + f[6 + k]! * y + f[9 + k]! * cz) as unknown as V3, r: wide * size * 0.85 })
    }
  }
  all.set(w, (list = out))
  return list
}
export const crownsNear = (w: World, p: V3, far: number): Crown[] => crownsOf(w).filter(({ o }) => Math.hypot(o[0] - p[0], o[2] - p[2]) < far)

/** Whether one of them lies on the way from a to b, and b itself is not in it. */
export function through(list: readonly Crown[], a: V3, b: V3): boolean {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...d) || 1
  for (const { o, r } of list) {
    if (Math.hypot(o[0] - b[0], o[1] - b[1], o[2] - b[2]) < r + 1) continue
    const u = Math.max(0, Math.min(1, ((o[0] - a[0]) * d[0] + (o[1] - a[1]) * d[1] + (o[2] - a[2]) * d[2]) / long ** 2))
    if (Math.hypot(a[0] + d[0] * u - o[0], a[1] + d[1] * u - o[1], a[2] + d[2] * u - o[2]) < r) return true
  }
  return false
}

const parts = new Map<string, Sink>()
function partOf(prop: Pick<Prop, 'id' | 'draw' | 'far'>): Sink {
  let p = parts.get(prop.id)
  if (!p) parts.set(prop.id, (p = new Sink())), (prop.far ?? prop.draw)(p)
  return p
}
/** Metres from him within which a thing of which there are very many counts. */
const NEAR = 32
/** All that moves or stands about by itself, as triangles: a giant flamingo is no wall, and one does not see him behind it. */
export function cast(w: World, s: State, eye: Eye, sink = new Sink()): Sink {
  sink.clear()
  const shot = lens(eye, 1920, 1080)
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me === undefined || Math.hypot(a.at[0] - s.ride.at[0], a.at[2] - s.ride.at[2]) > (a.seen ?? a.wakes ?? 120)) continue
    a.draw(me, sink, s, shot)
    for (const { prop, at, n } of a.copies?.(me) ?? []) for (let i = 0; i < n * 12; i += 12) {
      if (Math.hypot(at[i]! - s.ride.at[0], at[i + 1]! - s.ride.at[1], at[i + 2]! - s.ride.at[2]) > NEAR) continue
      const v = (k: number): V3 => [at[i + k]!, at[i + k + 1]!, at[i + k + 2]!]
      stamp(sink, partOf(prop), { o: v(0), x: v(3), y: v(6), z: v(9) })
    }
  }
  // What was knocked about, and what still stands: a tyre as large as he is.
  eachLoose(w, s, (kind, f) => {
    if (Math.max(...kind.half) > 0.6 && Math.hypot(f.o[0] - s.ride.at[0], f.o[1] - s.ride.at[1], f.o[2] - s.ride.at[2]) < NEAR) stamp(sink, partOf(kind), f)
  })
  return sink
}
/** Everything there are copies of and one goes through, right round a camera: it would hang before the lens. */
export function* hangs(w: World, at: V3, far = 6): Generator<Sink> {
  const sink = new Sink()
  for (const { prop, at: f, n } of w.copies) {
    if (prop.solid === true) continue
    for (let i = 0; i < n * 15; i += 15) {
      if (Math.abs(f[i]! - at[0]) > far || Math.abs(f[i + 2]! - at[2]) > far || Math.abs(f[i + 1]! - at[1]) > far) continue
      const v = (k: number): V3 => [f[i + k]!, f[i + k + 1]!, f[i + k + 2]!]
      sink.clear()
      stamp(sink, partOf(prop), { o: v(0), x: v(3), y: v(6), z: v(9) })
      yield sink
    }
  }
}
/** How many of these triangles lie between two points, but not within two metres of the second. */
export function between({ data: d, n }: { data: Float32Array; n: number }, a: V3, b: V3): number {
  const v: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...v) || 1, most = 1 - 2 / long
  let hits = 0
  for (let i = 0; i < n; i += FLOATS * 3) {
    const [j, k] = [i + FLOATS, i + 2 * FLOATS]
    const [e1x, e1y, e1z] = [d[j]! - d[i]!, d[j + 1]! - d[i + 1]!, d[j + 2]! - d[i + 2]!]
    const [e2x, e2y, e2z] = [d[k]! - d[i]!, d[k + 1]! - d[i + 1]!, d[k + 2]! - d[i + 2]!]
    const [px, py, pz] = [v[1] * e2z - v[2] * e2y, v[2] * e2x - v[0] * e2z, v[0] * e2y - v[1] * e2x]
    const det = e1x * px + e1y * py + e1z * pz
    if (Math.abs(det) < 1e-9) continue
    const [tx, ty, tz] = [a[0] - d[i]!, a[1] - d[i + 1]!, a[2] - d[i + 2]!]
    const u = (tx * px + ty * py + tz * pz) / det
    if (u < 0 || u > 1) continue
    const [qx, qy, qz] = [ty * e1z - tz * e1y, tz * e1x - tx * e1z, tx * e1y - ty * e1x]
    const w = (v[0] * qx + v[1] * qy + v[2] * qz) / det
    if (w < 0 || u + w > 1) continue
    const t = (e2x * qx + e2y * qy + e2z * qz) / det
    if (t > 0.002 && t < most) hits++
  }
  return hits
}

/** The same for all that stands still and is there once: sheets of paper, banners, a tape that hangs in the air. Nobody bumps into those. */
export function still(w: World, a: V3, b: V3): number {
  let hits = 0
  for (const { low, high, data } of w.blocks) {
    let [from, to] = [0, 1]
    for (let k = 0; k < 3 && from <= to; k++) {
      const d = b[k]! - a[k]!
      if (Math.abs(d) < 1e-9) {
        if (a[k]! < low[k]! || a[k]! > high[k]!) to = -1
        continue
      }
      const [u, v] = [(low[k]! - a[k]!) / d, (high[k]! - a[k]!) / d]
      from = Math.max(from, Math.min(u, v))
      to = Math.min(to, Math.max(u, v))
    }
    if (from > to) continue
    hits += between({ data, n: data.length }, a, b)
  }
  return hits
}
