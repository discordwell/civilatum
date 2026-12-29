import { add, mix3, mul, unit } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { heart } from '../../ride/cars'
import type { Eye, State, V3, World } from '../../types'
import { pointAt, yawAt } from './course'
import { trackFor } from './cups'
import { END, endEye, since } from './end'
import { GO } from './start'
import type { Rally } from './state'

// Where the race lends an eye of its own: behind the grid before the start, and far back and low as they all fly out of the
// tip, so that they stand against the sky. Over and back it goes softly.

interface Lent { tick: number; k: number; eye: Eye | null }
const lent = new WeakMap<Rally, Lent>()

const flat = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]
const right = (yaw: number): V3 => [Math.sin(yaw), 0, Math.cos(yaw)]

/** The eye it wants now, how soon it goes over to it, and how soon back. */
function wants(r: Rally, s: State, w: World): { eye: Eye; rate: number } | null {
  const t = trackFor(w)
  if (s.ride.kind !== 'car') return null
  if (since(r, s) >= END.cut) return { eye: endEye(r, s, w), rate: 999 }
  if (r.t < GO - 14) {
    // Behind the grid, a little to his right: the backs of all of them, the gate, and the name of the game in it.
    const u = ease(r.t / (GO - 14))
    const from = pointAt(t, -33 + u * 3, 6.6 - u * 1.2), to = pointAt(t, 6, 0.9)
    return { eye: { at: [from[0], from[1] + 4.7 - u * 0.7, from[2]], aim: [to[0], to[1] + 3.4, to[2]], up: [0, 1, 0], wide: 0.74 }, rate: 99 }
  }
  if (r.flew) {
    const him = heart(s.ride), yaw = yawAt(t, t.tip - 4), go = flat(yaw)
    const since = (s.tick - r.flew) / 60
    // As far behind him as it has room for, and never through the wall of the cone.
    const back = 6 + 8 * ease(since / 0.35)
    const mid = pointAt(t, r.s - back)
    const at = add(add(him, go, -back), right(yaw), 1.6)
    const y = Math.max(mid[1] + 1.3, him[1] - 1.4)
    return { eye: { at: [at[0], y, at[2]], aim: add(add(him, go, 7), [0, 1, 0], 1.4), up: [0, 1, 0], wide: 0.98 }, rate: 9 }
  }
  return null
}

export function eye(r: Rally, s: State, w: World, his: Eye): Eye | null {
  let l = lent.get(r)
  if (!l || s.tick < l.tick) lent.set(r, (l = { tick: s.tick, k: 0, eye: null }))
  const dt = Math.min(0.2, (s.tick - l.tick) / 60)
  l.tick = s.tick
  const now = wants(r, s, w)
  if (now) l.eye = now.eye
  l.k = clamp(l.k + (now ? now.rate : -2.2) * dt)
  if (!l.eye || l.k <= 0) return null
  const k = ease(l.k), a = his, b = l.eye
  return { at: mix3(a.at, b.at, k), aim: mix3(a.aim, b.aim, k), up: unit(add(mul(a.up, 1 - k), b.up, k)), wide: a.wide + (b.wide - a.wide) * k }
}
