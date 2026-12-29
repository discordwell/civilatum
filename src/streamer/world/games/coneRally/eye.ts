import { add, dot, mix3, mul, sub, unit } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { GATE } from '../../places/rally/gate'
import { keptIn } from '../../places/rally/giant'
import { heart } from '../../ride/cars'
import type { Eye, State, V3, World } from '../../types'
import { pointAt, yawAt } from './course'
import { trackFor } from './cups'
import { KINDS } from './ducks'
import { fieldOf } from './field'
import { END, endEye, since } from './end'
import { GO } from './start'
import type { Rally } from './state'

// Where the race lends an eye of its own: behind the grid before the start, and far back and low as they all fly out of the
// tip, so that they stand against the sky. Over and back it goes softly, all by itself: the race never gives its eye back.

interface Lent { tick: number; k: number; eye: Eye | null; over: number; at?: V3 }
const lent = new WeakMap<Rally, Lent>()
/** Where the race is seen from, this picture. */
export const seenFrom = (r: Rally): V3 | undefined => lent.get(r)?.at

const flat = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]
const right = (yaw: number): V3 => [Math.sin(yaw), 0, Math.cos(yaw)]

/** The eye it wants now, how soon it goes over to it, and how soon back. */
function wants(r: Rally, s: State, w: World, shape?: number): { eye: Eye; rate: number } | null {
  const t = trackFor(w)
  if (s.ride.kind !== 'car') return null
  if (since(r, s) >= END.cut) return { eye: endEye(r, s, w, shape), rate: 999 }
  if (r.t < GO - 14) {
    // Eight times as big he would have it inside him.
    if (s.bugs.includes('hugeCar')) return null
    // Behind the grid, a little to his right: the backs of all of them, the gate, and the name of the game in it.
    const u = ease(r.t / (GO - 14))
    const from = pointAt(t, -40 + u * 4.5, 2.7 - u * 0.6), to = pointAt(t, 6, -0.9)
    return { eye: { at: [from[0], from[1] + 4.7 - u * 0.7, from[2]], aim: [to[0], to[1] + 2.5, to[2]], up: [0, 1, 0], wide: 0.76 }, rate: 99 }
  }
  if (t.way < 0 && s.held === 'rally.tip' && !s.bugs.includes('cameraStuck')) {
    // The other way round he is seen through the hole he has come in by, from beside the line on which the others come in after him.
    const from = pointAt(t, t.tip - 17, 2.6), to = pointAt(t, t.tip + 2)
    return { eye: { at: [from[0], from[1] + 3.2, from[2]], aim: [to[0], to[1] + 1.7, to[2]], up: [0, 1, 0], wide: 0.72 }, rate: 6 }
  }
  // hugeCar: no room for an eye inside the cone, nor close behind him.
  if (s.bugs.includes('hugeCar')) {
    if (!r.roof && !s.held && !r.flew) return null
    const him = heart(s.ride), go = flat(yawAt(t, r.s))
    return { eye: { at: add(add(him, go, -46), [0, 1, 0], 27), aim: add(add(him, go, 8), [0, 1, 0], 7), up: [0, 1, 0], wide: 0.86 }, rate: 3 }
  }
  // cameraStuck: it stays where it was left (ride/careye.ts), whatever happens.
  if (s.bugs.includes('cameraStuck')) return null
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
  // In the giant cone it goes along with him and looks at its other end, however he climbs its wall, and keeps out of that itself,
  // until it is out of the tip as well.
  if (r.roof || (t.way > 0 && r.s >= t.tip - 1 && r.s < t.tip + 11 && Math.abs(r.off) < 5)) {
    const him = heart(s.ride), yaw = yawAt(t, r.s), go = flat(yaw), beside = right(yaw)
    const at = keptIn(add(add(add(him, go, -8.8), beside, 2.4), [0, 1, 0], 2.1))
    return { eye: { at, aim: add(add(add(him, go, 4), beside, 1.2), [0, 1, 0], 0.7), up: [0, 1, 0], wide: 0.96 }, rate: 4 }
  }
  return null
}

/** How much higher it may go here: in the gate hangs its name, and the sticker below that. */
function room(at: V3): number {
  const d = sub(at, GATE.o), along = Math.abs(dot(d, GATE.x))
  return Math.abs(dot(d, GATE.z)) > 8 ? 99 : Math.max(0, 4.2 + Math.max(0, along - 3) * 0.5 - d[1])
}
/** How much somebody stands between the eye and him: 0, 1, and more for who is high. */
function behind(s: State, his: Eye): number {
  if (s.ride.kind !== 'car') return 0
  const [ax, , az] = his.at, dx = s.ride.at[0] - ax, dz = s.ride.at[2] - az, long = Math.hypot(dx, dz) || 1
  let most = 0
  for (const d of fieldOf(s).ducks) {
    const x = d.car.at[0] - ax, z = d.car.at[2] - az, on = (x * dx + z * dz) / long, off = Math.abs(x * dz - z * dx) / long
    // The filing cabinet is the highest.
    if (on > -2.5 && on < long - 1.5) most = Math.max(most, clamp((3.6 - off) / 1.4) * (KINDS[d.who].half[1] / 0.8))
  }
  return most
}

export function eye(r: Rally, s: State, w: World, his: Eye, shape?: number): Eye {
  let l = lent.get(r)
  const fresh = !l || s.tick < l.tick || s.tick > l.tick + 90
  if (!l || fresh) lent.set(r, (l = { tick: s.tick, k: 0, eye: null, over: 0 }))
  const dt = Math.min(0.2, (s.tick - l.tick) / 60)
  l.tick = s.tick
  const now = wants(r, s, w, shape)
  if (now) l.eye = now.eye
  // The first picture of all, after a reload too, has nothing to come from.
  l.k = fresh ? Number(!!now) : clamp(l.k + (now ? now.rate : -2.2) * dt)
  // Somebody close behind him would fill the picture: it looks over his head.
  l.over += (behind(s, his) - l.over) * (1 - Math.exp(-dt * 4))
  const a: Eye = l.over < 0.01 ? his : { ...his, at: add(his.at, [0, 1, 0], Math.min(l.over * 2.7, room(his.at))), aim: add(his.aim, [0, 1, 0], l.over * 0.35) }
  l.at = a.at
  if (!l.eye || l.k <= 0) return a
  const k = ease(l.k), b = l.eye
  l.at = mix3(a.at, b.at, k)
  return { at: l.at, aim: mix3(a.aim, b.aim, k), up: unit(add(mul(a.up, 1 - k), b.up, k)), wide: a.wide + (b.wide - a.wide) * k }
}
