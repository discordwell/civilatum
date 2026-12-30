import { cross, dot, unit, type Frame, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { say } from '../../../ride'
import { clamp, wrap } from '../../../ride/tuning'
import type { State } from '../../../types'
import { HALF, LIPS, LONG, on } from '../line'
import { decode } from './link'
import type { Me, Other, Over } from './state'
import { after, placeOf, type Way } from './way'

// The cardboard. It is a puppet on a stick: somebody under the rug pushes it down the road exactly as its owner has ridden, and it makes room for whoever comes too near.

/** Where he waits, beside whoever comes off the belt; and where he stands when he is down: before the line with the washing on it, on the left, and farther out with a tower that would hide what hangs there, and higher, for
 * there is corn. */
const WAITS = { s: 1.1, u: -2.75 }, THERE = { s: LONG + 8, u: -3.1, h: 0.3 }, TOWER = { hats: 3, u: -5, h: 1.7 }
/** So far to the side he makes room, more to the right, for from there one looks at whoever plays; from so many metres before and behind him on; and so far he may be from the middle. */
const ROOM = { left: 2.45, right: 4.3 }, NEAR = 2.2, FAR = 7.5, MOST = HALF + 0.5
/** He looks back at whoever comes after him, and a little to the right, where the eye is. */
const LOOKS = 0.42
/** Ticks from the rug to where he stands, and those in which he has to be there when all is decided; and for so long he stands there and thinks nothing of it. */
const SLIDES = 46, HURRIES = 70, STANDS = 48
/** Whoever lies there is so high over the ground, in the middle: his cardboard is not. */
const BODY = 0.6

let read: { code: string; way: Way } | null = null
const wayOf = (o: Other): Way => {
  if (read?.code !== o.code) read = { code: o.code, way: decode(o.code)! }
  return read.way
}
export const other = (code: string, { ticks, hats }: Way, tick: number): Other => ({
  code, ticks, hats, does: 'waits', since: tick, run: 0, ...WAITS, h: 0, lean: 0, aside: 0, side: -1, yaw: on(WAITS.s).yaw + Math.PI + LOOKS, yawV: 0, flat: 0, flatV: 0, falls: 1, waves: 0, flew: false, hung: 0, won: 0,
})
const goes = (o: Other, does: Other['does'], tick: number): void => void Object.assign(o, { does, since: tick })

/** Where his soles are, and which way the ground looks there. */
export function footOf(o: Pick<Other, 's' | 'u' | 'h' | 'aside'>): { at: V3; up: V3 } {
  const u = o.u + o.aside, at = placeOf({ s: o.s, u, h: Math.max(0, o.h) })
  if (o.h > 0.3 || o.s > LONG) return { at, up: [0, 1, 0] }
  const p = (s: number, v: number): V3 => placeOf({ s, u: v, h: 0 }), [a, b, c, d] = [p(o.s, u + 0.4), p(o.s, u - 0.4), p(o.s + 0.4, u), p(Math.max(0, o.s - 0.4), u)]
  const n = unit(cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]]))
  // It stands more upright than the wall is steep: it is held from below.
  return { at, up: unit([n[0] * 0.7, Math.abs(n[1]), n[2] * 0.7]) }
}
/** As drawCard wants it: x to the right of whoever looks at his picture, z towards him. */
export function frameOf(o: Other): Frame {
  const { at, up } = footOf(o), way: V3 = [Math.cos(o.yaw), 0, -Math.sin(o.yaw)], k = dot(way, up)
  const z = unit([way[0] - up[0] * k, way[1] - up[1] * k, way[2] - up[2] * k]), x = cross(up, z)
  const side = o.lean - (o.falls < 0 ? o.flat * 1.62 : 0), [cl, sl] = [Math.cos(side), Math.sin(side)], y1: V3 = [0, 1, 2].map((i) => up[i]! * cl + x[i]! * sl) as unknown as V3, x1 = cross(y1, z)
  // On his side he leans back a little, and lies on the rim of his cheese.
  const a = o.flat * (o.falls > 0 ? Math.PI / 2 - 0.03 : 0.42), [c, s] = [Math.cos(a), Math.sin(a)], rim = o.falls > 0 ? 0 : 1.12 * Math.sin((o.flat * Math.PI) / 2)
  return { o: [at[0], at[1] + 0.07 + 0.05 * o.flat + rim, at[2]], x: x1, y: [0, 1, 2].map((i) => y1[i]! * c - z[i]! * s) as unknown as V3, z: [0, 1, 2].map((i) => z[i]! * c + y1[i]! * s) as unknown as V3 }
}
/** He was faster, and bows: once, deep, and stays down there for a moment. */
export const bows = (over: Over | null, tick: number): number => {
  if (!over || over.how === 'won') return 0
  const t = (tick - over.tick) / 60 - 0.7
  return 1.45 * Math.min(rise(0, 0.32, t), 1 - rise(1.15, 1.6, t))
}

/** `his`: where whoever plays is on the road now, null if he is not. */
export function moves(o: Other, me: Me, s: State, his: { s: number; u: number } | null): void {
  const v = Math.abs(s.ride.v), was = { s: o.s, h: o.h }
  let down = false, wants = on(Math.min(LONG, Math.max(0, o.s))).yaw + Math.PI + LOOKS
  if (o.does === 'waits' && me.from === s.tick) {
    Object.assign(o, { run: s.tick, flat: 0, flatV: 0 })
    goes(o, 'rides', s.tick)
    say(s, 'cardboard', 2, footOf(o).at, 1, 'goes')
  } else if (o.does === 'there' && s.rail?.id === 'runner.belt' && s.rail.along > 5) {
    // Nobody sees how he gets up there again.
    Object.assign(o, WAITS, { h: 0, lean: 0, aside: 0, flat: 0, flatV: 0, waves: 0.05, yaw: on(WAITS.s).yaw + Math.PI + LOOKS, yawV: 0 })
    goes(o, 'waits', s.tick)
  } else if (o.does === 'rides') {
    const way = wayOf(o), left = way.ticks + SLIDES - (s.tick - o.run)
    // It is decided, and he is still on his way: he comes in as fast as he can.
    if (me.over && left > 1) o.run -= Math.max(0, Math.ceil(left / Math.max(1, me.over.tick + HURRIES - s.tick)) - 1)
    const t = s.tick - o.run
    if (t <= way.ticks) {
      const now = after(way, t)
      down = now.down
      Object.assign(o, { s: Math.max(Math.min(WAITS.s, WAITS.s * 0.4 + t * 0.12), now.s), u: now.u, h: now.down ? Math.max(0, now.h - BODY) : now.h, lean: now.lean * 0.8 })
    } else {
      o.hung ||= s.tick
      const u = clamp((t - way.ticks) / SLIDES), k = 1 - (1 - u) ** 2.2, end = after(way, way.ticks)
      const to = o.hats.length < TOWER.hats ? THERE : TOWER
      Object.assign(o, { s: mix(LONG + 0.01, THERE.s, k), u: mix(end.u, to.u, k * k), h: to.h * k, lean: 0 })
      if (u >= 1) goes(o, 'there', s.tick)
    }
  }
  if (o.does === 'there' || o.s > LONG) wants = on(LONG).yaw + Math.PI + LOOKS * 0.7
  // Whoever rides where he rode would be inside of him: he goes to the side on which there is room, and stays on it until they are apart.
  const gap = his ? Math.abs(o.s - his.s) : 99, near = o.does === 'rides' ? clamp((FAR - gap) / (FAR - NEAR)) : 0, late = !!me.over && o.does === 'rides' && o.s < LONG
  // He who comes in when all is decided runs along the edge of the picture, with his feet on the ground.
  if (late) (o.aside += (Math.min(0, -2.6 - o.u) - o.aside) * 0.16), (o.h = 0)
  else if (!near) o.side = -1
  else if (his) {
    const [left, right] = [his.u - ROOM.left, his.u + ROOM.right]
    if (o.side < 0 ? left < -MOST - 0.4 : right > MOST + 1) o.side = o.side < 0 ? 1 : -1
    const to = o.side < 0 ? Math.min(0, left - o.u) : Math.max(0, right - o.u)
    o.aside += (to * near - o.aside) * 0.13
  }
  if (!near && !late) o.aside *= 0.95
  if (o.does === 'rides' && o.s < LONG) o.aside = clamp(o.u + o.aside, -MOST, MOST) - o.u
  // A puppet has no hurry to look where it is carried.
  o.yawV += wrap(wants + (o.does === 'rides' ? 0.1 * Math.sin(s.tick * 0.11) : 0) - o.yaw) * 0.035 - o.yawV * 0.17
  o.yaw = wrap(o.yaw + o.yawV)
  tips(o, me, s, down)
  flutters(o, s, was, v)
}

/** It falls over, with a clack, and stands up again: flat onto its back where he fell on the way, so that he grins at the sky; and onto its side where he has lost, so that he goes on grinning at you, and one sees
 * who has stood behind him. */
function tips(o: Other, me: Me, s: State, down: boolean): void {
  const beaten = me.over?.how === 'won' && o.does === 'there' && s.tick - o.since > STANDS
  // Not in the air: there he only flutters.
  if ((down && o.h < 0.35) || beaten) {
    if (!o.flat && !o.flatV) o.falls = beaten ? -1 : 1
    if (beaten) o.h *= 0.85
    // First it stands there for a moment, and then all of it at once.
    o.flatV += 0.0035 + 0.016 * o.flat
    o.flat += o.flatV
    if (o.flat >= 1) {
      if (o.flatV > 0.06) say(s, 'clack', 3, footOf(o).at, 1, beaten ? 'beaten' : 'down')
      ;[o.flat, o.flatV] = [1, o.flatV > 0.05 ? -o.flatV * 0.22 : 0]
    }
  } else if (o.flat > 0 || o.flatV) {
    o.flatV += -0.012 - o.flatV * 0.06
    o.flat += o.flatV
    if (o.flat <= 0) [o.flat, o.flatV, o.waves] = [0, 0, 0.2]
  }
}
function flutters(o: Other, s: State, was: { s: number; h: number }, v: number): void {
  const flies = o.h > 0.5 && o.s < LONG
  if (o.does === 'rides' && LIPS.some((l) => was.s < l && o.s >= l)) say(s, 'cardboard', 1, footOf(o).at, 0.7, 'flies')
  if (o.flew && !flies) (o.waves = 0.24), say(s, 'cardboard', 1, footOf(o).at, 0.6, 'lands')
  o.flew = flies
  const least = o.does === 'rides' ? (flies ? 0.17 : 0.025) : 0.012 + 0.01 * clamp(v / 10)
  o.waves += (least - o.waves) * (flies ? 0.12 : 0.045)
}
/** How fast he goes, metres a second: the wind that bends him. */
export const paceOf = (o: Other, tick: number): number => {
  if (o.does !== 'rides') return 0
  const way = wayOf(o), t = tick - o.run
  return clamp((after(way, t + 3).s - after(way, Math.max(0, t - 3)).s) * 10, 0, 22)
}
