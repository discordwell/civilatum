import { clamp, wrap } from '../../roll/math'
import type { Car, Input, V3, Way } from '../types'
import { bendAt, DT } from './carbody'
import { specOf } from './cars'

// Somebody at a wheel who follows a line as fast as he can: the ducks, and whoever plays by himself. He looks ahead, brakes for
// what is coming, cuts a bend and drifts wide out of it, looks away now and then, and backs out when he is stuck.

export interface Driver {
  /** How far along the line he is, in metres. */
  far: number
  laps: number
  /** 0 a beginner, 1 as good as it gets. */
  skill: number
  /** His own number: when he looks away, and to which side. */
  odd: number
  /** Ticks he has pushed and not moved, and ticks he still backs out. */
  stuck: number
  backs: number
}
export const newDriver = (skill = 0.8, odd = 0, far = 0): Driver => ({ far, laps: 0, skill, odd, stuck: 0, backs: 0 })

interface Track { at: V3[]; d: number[]; long: number; bend: number[]; loop: boolean }
const tracks = new WeakMap<Way, Track>()

/** The line every two metres, and how sharply it bends to the right there: one over the radius. */
function trackOf(way: Way): Track {
  let t = tracks.get(way)
  if (t) return t
  const p = way.points, loop = !!way.loop, n = p.length
  const get = (i: number) => (loop ? p[(i + n) % n] : p[clamp(i, 0, n - 1)])
  const dense: V3[] = []
  for (let i = 0; i < (loop ? n : n - 1); i++) for (let u = 0; u < 1; u += 0.05) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    dense.push([0, 1, 2].map((k) => b[k] + 0.5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + u * (3 * (b[k] - c[k]) + d[k] - a[k])))) as unknown as V3)
  }
  dense.push(loop ? dense[0] : p[n - 1])
  const at: V3[] = [dense[0]], d = [0]
  let long = 0
  for (let i = 1; i < dense.length; i++) {
    long += Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][2] - dense[i - 1][2])
    if (long - d[d.length - 1] >= 2) {
      at.push(dense[i])
      d.push(long)
    }
  }
  const m = at.length
  const bend = at.map((_, i) => {
    const step = 4
    const [a, b, c] = [i - step, i, i + step].map((j) => at[loop ? (j + m) % m : clamp(j, 0, m - 1)])
    const turn = wrap(Math.atan2(c[2] - b[2], c[0] - b[0]) - Math.atan2(b[2] - a[2], b[0] - a[0]))
    return turn / Math.max(1, Math.hypot(c[0] - a[0], c[2] - a[2]) / 2)
  })
  tracks.set(way, t = { at, d, long, bend, loop })
  return t
}
const index = (t: Track, far: number) => {
  const x = t.loop ? ((far % t.long) + t.long) % t.long : clamp(far, 0, t.long)
  return Math.min(t.at.length - 1, Math.round((x / t.long) * (t.at.length - 1)))
}

/** The point so far along a line, for whoever sets somebody down on it: and which way it goes there. */
export function onWay(way: Way, far: number): { at: V3; yaw: number } {
  const t = trackOf(way), i = index(t, far), j = index(t, far + 3)
  return { at: t.at[i], yaw: Math.atan2(-(t.at[j][2] - t.at[i][2]), t.at[j][0] - t.at[i][0]) }
}
export const wayLong = (way: Way) => trackOf(way).long

/** Onto another line, from where he is: a short cut that has just opened, the way home. */
export function turnInto(way: Way, me: Driver, c: Car): void {
  const t = trackOf(way)
  let best = Infinity
  t.at.forEach((p, i) => {
    const off = Math.hypot(p[0] - c.at[0], p[2] - c.at[2])
    if (off < best) [best, me.far] = [off, t.d[i]]
  })
  me.laps = 0
}

const CONE = 2.7
/** What else he minds: cones that lie about, a point of the line at which he stops, and whether he waits behind others instead of passing. */
export interface Minds { cones?: readonly V3[]; stop?: number; queues?: boolean }

/** The keys he presses now. `others`: who else is on the road. */
export function drives(way: Way, me: Driver, c: Car, tick: number, others: readonly V3[] = [], minds: Minds = {}): Input {
  const t = trackOf(way), k = specOf(c)
  const fast = Math.hypot(c.v, c.side)
  // Where he is: the nearest point a little before or after where he was.
  let best = Infinity, far = me.far
  for (let d = -8; d <= 14 + fast * 0.3; d += 2) {
    const p = t.at[index(t, me.far + d)]
    const off = Math.hypot(p[0] - c.at[0], p[2] - c.at[2])
    if (off < best) [best, far] = [off, me.far + d]
  }
  if (best > 40) {
    // Far off it: wherever it is nearest.
    t.at.forEach((p, i) => {
      const off = Math.hypot(p[0] - c.at[0], p[2] - c.at[2])
      if (off < best) [best, far] = [off, t.d[i] + me.laps * t.long]
    })
  }
  me.far = far
  if (t.loop) me.laps = Math.floor(me.far / t.long)

  if (me.backs > 0) {
    me.backs--
    return { drive: -1, lean: me.odd % 2 ? 1 : -1 }
  }
  const waits = minds.stop !== undefined && me.far > minds.stop - 4
  me.stuck = Math.abs(c.v) < 1.2 && !c.air && !waits && !minds.queues ? me.stuck + 1 : 0
  if (me.stuck > 70) {
    me.stuck = 0
    me.backs = 45
  }

  // As fast as the bends ahead let him: he sees each from as far as he needs to brake.
  const nerve = 0.78 + 0.26 * me.skill
  let may = way.speed ?? k.top * (0.8 + 0.2 * me.skill)
  for (let d = 0; d < 12 + (fast * fast) / k.brake; d += 2) {
    const bend = Math.abs(t.bend[index(t, me.far + d)])
    if (bend < 0.004) continue
    const holds = 20 * Math.sqrt(Math.max(0.03, (1 / bend - k.bend[0]) / (k.bend[1] - k.bend[0]))) * nerve
    may = Math.min(may, Math.sqrt(holds * holds + 1.1 * k.brake * Math.max(0, d - 2)))
  }

  if (minds.stop !== undefined) may = Math.min(may, Math.sqrt(Math.max(0, minds.stop - me.far) * 1.1 * k.brake))

  // He aims at a point ahead, off the middle as he feels like, inside in a bend, and round whoever is in his way.
  const ahead = 5 + fast * 0.5
  const i = index(t, me.far + ahead), j = index(t, me.far + ahead + 3)
  const [dx, dz] = [t.at[j][0] - t.at[i][0], t.at[j][2] - t.at[i][2]]
  const l = Math.hypot(dx, dz) || 1
  const s = tick * DT + me.odd * 7.3
  let aside = (Math.sin(s * 0.7) * 0.8 + Math.sin(s * 1.9 + me.odd) * 0.4) * (1.5 - me.skill) + clamp(t.bend[index(t, me.far + ahead + 6)] * 30, -1.6, 1.6)
  for (const o of others) {
    const [ox, oz] = [o[0] - c.at[0], o[2] - c.at[2]]
    const along = (ox * dx + oz * dz) / l, side = (-ox * dz + oz * dx) / l
    if (along <= 0 || along > 14 || Math.abs(side) > 3.4) continue
    if (minds.queues) may = Math.min(may, Math.max(0, along - 6.5) * 1.4)
    else aside += (side > 0 ? -1 : 1) * (3.6 - Math.abs(side)) * (1 - along / 18)
  }
  // Round a cone by so much, on the side he is nearer to.
  for (const o of minds.cones ?? []) {
    const [ox, oz] = [o[0] - c.at[0], o[2] - c.at[2]]
    const along = (ox * dx + oz * dz) / l
    if (along < -1 || along > 9 + fast * 0.9 || Math.abs(-ox * dz + oz * dx) / l > 12) continue
    const p = t.at[index(t, me.far + along)], q = t.at[index(t, me.far + along + 3)]
    const [ex, ez] = [q[0] - p[0], q[2] - p[2]], e = Math.hypot(ex, ez) || 1
    const at = (-(o[0] - p[0]) * ez + (o[2] - p[2]) * ex) / e, mine = (-(c.at[0] - p[0]) * ez + (c.at[2] - p[2]) * ex) / e
    if (Math.abs(aside - at) < CONE) aside = at + (mine > at ? CONE : -CONE)
  }
  const [tx, tz] = [t.at[i][0] - (dz / l) * aside, t.at[i][2] + (dx / l) * aside]
  const reach = Math.hypot(tx - c.at[0], tz - c.at[2]) || 1
  // Which way he goes counts, not where the nose is.
  const goes = fast > 3 && c.v > 0 ? Math.atan2(-(-c.v * Math.sin(c.yaw) + c.side * Math.cos(c.yaw)), c.v * Math.cos(c.yaw) + c.side * Math.sin(c.yaw)) : c.yaw
  const off = wrap(Math.atan2(-(tz - c.at[2]), tx - c.at[0]) - (goes * 0.5 + (goes + wrap(c.yaw - goes)) * 0.5))
  const lean = clamp(-((2 * Math.sin(off)) / reach) * bendAt(k, fast) * 1.15, -1, 1)
  // Behind him: he turns round on the spot.
  if (Math.abs(off) > 2) return { drive: fast > 9 ? -1 : 0.7, lean: off > 0 ? -1 : 1 }
  if (may < 0.6) return { drive: c.v > 0.8 ? -0.6 : 0, lean }
  const drive = fast < may - 0.6 ? 1 : fast > may + 1.2 ? -clamp((fast - may) / 4, 0.25, 1) : 0.35
  return { drive, lean }
}
