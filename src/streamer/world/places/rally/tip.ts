import { dot, FLOATS, sub, unit, add, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { rise } from '../../land/noise'
import { model, put } from '../../../roll/heap/fit'
import type { Actor, State } from '../../types'
import { GIANT, LONG, radiusAt, sleeve } from './giant'
import { trackAt, trackNear, TUNNEL } from './line'

// The thin half of the giant cone is rubber: whoever goes through it can be seen from outside as a bulge, as in a snake that
// has eaten. It hangs on to him, longer and longer, and then: plop. After that it wobbles.

/** From so many metres along the cone it can swell and stretch. */
export const SOFT = 20

/** What goes through it: how far along, and how thick it makes it. */
export interface Bulge { along: number; big: number }
export interface Tip { out: number; bulges: Bulge[] }
export const TIP = 'rally.tip'

const END = trackAt(TUNNEL.tip).at
/** How far a point of the track is into the cone, and how big somebody there makes it. */
export function bulgeAt(at: V3, wide: number): Bulge | null {
  if (Math.hypot(at[0] - END[0], at[2] - END[2]) > LONG) return null
  const { s, side } = trackNear(at[0], at[2], at[1])
  const along = s - TUNNEL.mouth
  if (along < SOFT - 4 || along > LONG + 2.5 || Math.abs(side) > 6 || at[1] > trackAt(s).at[1] + 6) return null
  return { along, big: wide }
}

/** `others`: who else goes through it besides him. `loaded`: the platform of the way up lies on its back (ridge.ts). */
export const tip = (others: (s: State) => readonly { at: V3; wide: number }[], loaded: boolean): Actor<Tip> => ({
  id: TIP, at: trackAt(TUNNEL.tip).at, wakes: 800, seen: 800,
  begin: () => ({ out: -1e6, bulges: [] }),
  step(me, s) {
    if (loaded) toTheLight(s)
    const was = me.bulges.length ? Math.max(...me.bulges.map((b) => b.along)) : 0
    const all = [...others(s), { at: s.ride.at, wide: s.ride.kind === 'car' ? 1 : 0.75 }]
    me.bulges = all.flatMap(({ at, wide }) => bulgeAt(at, wide) ?? [])
    // One that was in its end a tick ago and is no more has popped out.
    if (was > LONG - 1.5 && !me.bulges.some((b) => b.along >= was - 0.5 && b.along <= LONG + 0.6)) me.out = s.tick
  },
  draw(me, sink, s, shot) {
    const far = Math.hypot(shot.at[0] - GIANT.o[0], shot.at[2] - GIANT.o[2])
    const index = (loaded ? 2 : 0) + Number(far > 68)
    const part = patterns[index] ??= pattern(far > 68, loaded)
    rubber(sink, me, (s.tick - me.out) / 60, part)
  },
})

/** In there one goes one way only. Whoever had steered up the wall was turned round by it, and with W held he rolled along in there for seven seconds and got nowhere (a stranger, 2026-12-31):
 * with no key down he turns to where the light comes in. */
function toTheLight(s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held || r.air > 3 || s.input.drive <= 0 || Math.abs(s.input.lean) > 0.3 || Math.hypot(END[0] - r.at[0], END[2] - r.at[2]) > LONG) return
  const { s: here, side } = trackNear(r.at[0], r.at[2], r.at[1])
  if (here < TUNNEL.mouth + 6 || here > TUNNEL.tip || Math.abs(side) > 8) return
  const by = trackAt(here).yaw + side * 0.05 - r.yaw
  r.yaw += Math.max(-0.035, Math.min(0.035, Math.atan2(Math.sin(by), Math.cos(by)) * 0.12))
}

// Keep the rings, seam, scuffs and both skins together. Only the radius and pull of each cross
// section change. At rest even the normals are a straight copy.
function pattern(far: boolean, loaded: boolean) {
  const mesh = model(s => sleeve(s, SOFT, far, loaded))
  const n = mesh.length / FLOATS
  const row = new Uint16Array(n), weight = new Float32Array(n * 4), way = new Int8Array(n)
  const rows = new Map<number, number>()
  for (let i = 0; i < n; i++) {
    const j = i * FLOATS
    const v = sub([mesh[j], mesh[j + 1], mesh[j + 2]], GIANT.o)
    const along = dot(v, GIANT.x), key = Math.round(along * 1000)
    if (!rows.has(key)) rows.set(key, rows.size)
    row[i] = rows.get(key)!
    const d = unit(add(v, GIANT.x, -along)), up = dot(d, GIANT.y)
    const gives = rise(-0.4, 0.15, up) * (loaded ? 1 - rise(0.45, 0.93, up) : 1)
    weight[4 * i] = gives
    for (let k = 0; k < 3; k++) weight[4 * i + k + 1] = d[k] * gives
    const face = dot(d, [mesh[j + 3], mesh[j + 4], mesh[j + 5]])
    if (Math.abs(face) > 0.9) way[i] = Math.sign(face)
  }
  const along = Array.from(rows.keys(), k => k / 1000)
  return { mesh, row, weight, way, along, offsets: new Float32Array(rows.size * 3) }
}
type Pattern = ReturnType<typeof pattern>
const patterns: Pattern[] = []

/** After the plop it swings, wide and narrow, for a second. */
const swings = (since: number): number => (since < 1.6 ? Math.sin(since * 27) * Math.exp(-since * 3.4) : 0)
/** How much wider it is, so far along. */
function swell(bulges: readonly Bulge[], swing: number, u: number): number {
  let r = 0
  for (const b of bulges) r = Math.max(r, b.big * 1.05 * Math.exp(-(((u - b.along) / 2.1) ** 2)) * Math.min(1, Math.max(0, (6.9 - radiusAt(u)) / 2.2)))
  return r + swing * 0.75 * ((u - SOFT) / (LONG - SOFT)) ** 3
}
/** The same for whatever lies on it: `high` is the cosine of the angle from its ridge. */
export const swollen = ({ bulges }: Tip, since: number) => (u: number, high: number): number => (u < SOFT ? 0 : swell(bulges, swings(since), Math.min(u, LONG)) * rise(-0.4, 0.15, high))

function rubber(s: Sink, { bulges }: Tip, since: number, part: Pattern): void {
  const { mesh, weight, way, row, along, offsets } = part
  const start = s.n
  put(s, mesh)
  if (!bulges.length && since >= 1.6) return
  const swing = swings(since)
  const pull = bulges.reduce((m, b) => Math.max(m, b.big * Math.exp(-(((b.along - LONG) / 2.2) ** 2))), 0)
  const swells = (u: number) => swell(bulges, swing, u)
  for (let i = 0; i < along.length; i++) {
    const u = along[i], t = Math.max(0, (u - SOFT) / (LONG - SOFT))
    offsets[i * 3] = swells(u)
    offsets[i * 3 + 1] = (pull * 1.3 - swing * 0.8) * t ** 6
    offsets[i * 3 + 2] = (swells(u - 0.3) - swells(Math.min(LONG, u + 0.3))) / 0.6
  }
  const dst = s.data, axis = GIANT.x
  for (let i = 0, j = start; i < row.length; i++, j += FLOATS) {
    const r = row[i] * 3, w = i * 4
    if (!weight[w]) continue
    const out = offsets[r], stretch = offsets[r + 1] * weight[w], tilt = way[i] * offsets[r + 2] * weight[w]
    for (let k = 0; k < 3; k++) {
      dst[j + k] += weight[w + 1 + k] * out + axis[k] * stretch
      dst[j + k + 3] += axis[k] * tilt
    }
  }
}
