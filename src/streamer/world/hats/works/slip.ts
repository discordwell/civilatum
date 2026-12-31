import { add, hex, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { duckling, oldCar, ox } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { sized } from '../../cast/paint'
import { byHim, flat, floorAt } from '../../isle/first/feet'
import { seenBy, sidesFor } from '../../isle/first/comers/move'
import { giftsOf } from '../../isle/pocket/rules'
import { smoke } from '../../isle/pocket/smoke'
import { delight } from '../../ride/body'
import { standsNear, type Crown } from '../../ride/crowns'
import { say } from '../../ride/moments'
import { farther, roadAt } from '../../ride/pull'
import { DT, clamp, wrap } from '../../ride/tuning'
import type { Shot, Slip, State, Wheel, World } from '../../types'

// Whoever makes ice behind him never sees who slips on it. So somebody comes who is in a hurry, on his own road, right behind him: he gets onto the ice, and from there on he goes by
// without steering, past him, round and round and on into the picture, until the ground takes hold of him again. An ox first, then a car that has been wound up, then a mother's worth of
// ducklings, one behind the other.

const WHO: readonly Slip['who'][] = ['ox', 'car', 'ducks']
/** How far beside him they go by, how much room each of them wants to turn round in. */
const BESIDE: Record<Slip['who'], number> = { ox: 4, car: 3.2, ducks: 2.7 }
/** Half of each, to whatever it runs into. */
const WIDE: Record<Slip['who'], number> = { ox: 1.3, car: 0.9, ducks: 0.5 }
/** Metres behind him: where he comes from, and where he slips. */
const FROM = 17, SLIPS = 6.2
/** Metres a second faster than he is. How fast the ground stops whoever is off the ice. */
const HURRY = 7.5, STOPS = 7
/** Ticks he lies there; and after which nobody waits for any more of it. */
const LIES = 190, OVER = 60 * 9
/** Ticks from one of them to the next. */
const AGAIN = 420

/** What each of them has to say to it, and whose voice that is. */
const CRIES = { ox: ['moo', 'ox'], car: ['honk', 'toy'], ducks: ['peep', 'duckling'] } as const
const cries = (s: State, q: Slip, weight: number): void => say(s, CRIES[q.who][0], weight, q.at, 1, CRIES[q.who][1])

/** So many ticks he waits for a stretch on which nothing hides it. */
const WAITS = 40
/** From where one looks at him as he rolls, seen from him: metres ahead, to his right, and up (ride/eye.ts). The rules do not know the eye that is there now: a film has others. */
const EYE = [-7.6, 4.2, 4.4] as const
/** Where it will be, seen from him: seconds from now, metres ahead of him, and how far beside him for each metre of BESIDE. */
const GOES = [[1.2, -6, 0.5], [1.6, -3, 0.8], [2, 0, 1], [2.4, 3, 1.2], [2.8, 5, 1.4], [3.2, 6.2, 1.6], [3.6, 6.5, 1.8], [4, 6, 2]] as const
/** How often of these something stands before it on this side, as the road goes on from here: half of the way of the car had been behind a bush and a tree (2026-12-31). */
function hides(all: readonly Crown[], s: State, w: World, r: Wheel, side: number, beside: number): number {
  const road = roadAt(w, r)
  return GOES.filter(([t, ahead, k]) => {
    const on = Math.abs(r.v) * t, him = road ? farther(road, r.at, on) : byHim(s, on, 0), next = road ? farther(road, r.at, on + 4) : byHim(s, on + 4, 0)
    const l = flat(him, next) || 1, [c, n] = [(next[0] - him[0]) / l, (him[2] - next[2]) / l]
    const by = (a: number, b: number, up: number): V3 => [him[0] + c * a + n * b, him[1] + up, him[2] - n * a + c * b]
    const eye = by(...EYE), it = by(ahead, side * beside * k, 0.9), [dx, dy, dz] = [it[0] - eye[0], it[1] - eye[1], it[2] - eye[2]]
    return !!w.solid.ray(eye, it) || all.some((p) => {
      const u = clamp(((p.x - eye[0]) * dx + (p.z - eye[2]) * dz) / (dx * dx + dz * dz), 0.05, 1), y = eye[1] + dy * u
      return y > p.low && y < p.high && Math.hypot(eye[0] + dx * u - p.x, eye[2] + dz * u - p.z) < p.r * 0.85
    })
  }).length
}
/** Somebody comes along behind him, as soon as there is room for it: on the side on which one sees more of him. `waited`: ticks since one could. */
export function hurries(s: State, w: World, r: Wheel, waited: number): void {
  const g = giftsOf(s)
  if (g.slip || r.v < 3 || (g.slipped && s.tick - g.slipped.tick < AGAIN)) return
  const who = WHO[(g.slipped?.n ?? 0) % WHO.length]!
  const sides = sidesFor(s, w, 12, BESIDE[who]), all = sides.length ? standsNear(w, s, byHim(s, r.v * 2.6, 0), 12 + r.v * 2) : []
  const [best] = sides.map((side) => ({ side, much: hides(all, s, w, r, side, BESIDE[who]) })).sort((a, b) => a.much - b.much)
  if (!best || (best.much && waited < WAITS)) return
  const { side } = best
  const p = byHim(s, -FROM, side * 1.2), y = floorAt(w, p, 6)
  if (y === null) return
  g.slipped = { n: (g.slipped?.n ?? 0) + 1, tick: s.tick }
  g.slip = { who, does: 'comes', side, at: [p[0], y, p[2]], yaw: r.yaw, way: r.yaw, v: r.v + HURRY + 2, spin: 0, hop: 0, tick: s.tick, since: s.tick }
  cries(s, g.slip, 2)
}

export function stepSlip(s: State, w: World): void {
  const g = s.gifts, q = g?.slip
  if (!g || !q) return
  const r = s.ride as Wheel, { ahead, right } = seenBy(s, q.at), age = s.tick - q.since
  const now = (does: Slip['does']): void => void Object.assign(q, { does, since: s.tick })
  if (s.tick - q.tick > OVER || ahead < -30 || r.kind !== 'wheel') return void (g.slip = null)
  if (q.does === 'comes') {
    // Straight after him, on the ice; and there his feet go out from under him.
    q.way = r.yaw - clamp((q.side * 1.2 - right) * 0.2, -0.3, 0.3)
    q.yaw = q.way
    q.v = r.v + HURRY + 2
    if (ahead > -SLIPS) {
      now('slides')
      // So much to the side that he is well beside him when he goes by.
      q.v = Math.max(9, r.v + HURRY)
      q.way = r.yaw - q.side * Math.atan2(((BESIDE[q.who] - 1.2) * HURRY) / SLIPS, q.v)
      say(s, 'slipsOn', 3, q.at, 1, q.who)
    }
  } else if (q.does === 'slides') {
    q.spin += (q.side * 9.5 - q.spin) * 0.09
    q.yaw += q.spin * DT
    if (age % 26 === 12) cries(s, q, 1)
    // He sees it go by, and nothing could be finer.
    if (ahead > -1 && !q.seen && !s.fall) {
      q.seen = true
      delight(r, 1)
    }
    if (ahead > 2.5 || q.hit) {
      q.v = Math.max(0, q.v - STOPS * DT)
      // On, and not away: one wants to see where it ends.
      if (!q.hit) q.way += wrap(r.yaw - q.side * 0.06 - q.way) * 0.03
      q.spin *= 0.985
    } else q.v = Math.max(q.v, r.v + HURRY)
    if (q.v < 1.2) {
      now('lies')
      say(s, 'land', 2, q.at, 0.8, q.who === 'ox' ? 'ox' : 'toy')
    }
  } else if (age > LIES) return void (g.slip = null)
  else [q.v, q.spin] = [q.v * 0.9, q.spin * 0.86]
  if (q.does === 'lies') q.yaw += q.spin * DT
  // What stands in its way does not make way.
  const d: V3 = [Math.cos(q.way), 0, -Math.sin(q.way)], low = add(q.at, [0, 0.7, 0])
  if (q.does === 'slides' && !q.hit && w.solid.ray(low, add(low, d, WIDE[q.who] + q.v * DT))) {
    Object.assign(q, { hit: true, way: q.way + Math.PI + 0.7 * q.side, v: q.v * 0.3, spin: -q.spin * 0.6 })
    say(s, 'knock', 3, q.at, 0.9, 'wood')
  }
  q.hop += q.v * DT
  const p: V3 = [q.at[0] + Math.cos(q.way) * q.v * DT, q.at[1], q.at[2] - Math.sin(q.way) * q.v * DT], y = floorAt(w, p, 6)
  q.at = [p[0], q.at[1] + (y === null ? 0 : clamp(y - q.at[1], -0.3, 0.3)), p[2]]
}

const FROST: RGB = [0.93, 0.98, 1], DUST = hex(0xcdb896)
export function drawSlip(sink: Sink, s: State, shot: Shot): void {
  const q = s.gifts?.slip
  if (!q || Math.hypot(q.at[0] - shot.at[0], q.at[2] - shot.at[2]) > 120) return
  const age = s.tick - q.since, t = s.tick / 60, slides = q.does === 'slides', lies = q.does === 'lies'
  const size = Math.min(1, (s.tick - q.tick) / 8, lies ? (LIES - age) / 12 : 1)
  if (size <= 0.02) return
  const way: V3 = [Math.cos(q.way), 0, -Math.sin(q.way)]
  // What he scrapes off the ice hangs behind him, and where the ice ends it is dust.
  if (slides && q.v > 2) for (let i = 0; i < 9; i++) {
    const u = ((s.tick + i * 3.1) % 28) / 28, a = i * 2.4 + Math.floor((s.tick + i * 3.1) / 28)
    const o = add(add(q.at, way, -u * q.v * 0.42 - 0.4), [Math.cos(a) * (0.7 + u), 0.2 + 0.7 * u, Math.sin(a) * (0.7 + u)])
    smoke(o, 0.25 + 0.75 * u, age < 50 ? FROST : DUST, 0.75 * (1 - u) * Math.min(1, age / 8), i + 40)
  }
  const wobbles = slides ? 0.13 * Math.sin(age * 0.33) : 0, live = (i = 0) => lives(s, q, i)
  if (q.who === 'ox') {
    // On his belly, all four of them out; and then he sits there and thinks about it.
    const down = slides ? Math.min(1, age / 9) : 0, sits = lies ? Math.min(1, age / 16) : 0, flat = slides ? 0.62 * down : 0.62 * (1 - sits)
    const f = turned(add(q.at, [0, 1, 0], slides ? 0.12 * Math.abs(Math.sin(age * 0.5)) : 0), q.yaw, wobbles, wobbles * 0.6)
    return void ox(sink, sized(f, 0.92 * size), { step: slides ? 0 : q.hop * 0.19, run: slides || lies ? 0 : 1, flat, sit: sits, ears: slides ? 1 : 0.2, toss: slides ? 0.75 : 0, sneeze: lies && age > 40 && age < 62 ? 1 : 0, coat: 0, live: live() })
  }
  if (q.who === 'car') {
    // Off the ice it goes over, and lies there on its roof, its wheels still at it.
    const over = lies ? Math.min(1, age / 14) : 0, high = (Math.sin(over * Math.PI) * 0.9 + 3 * over) * 0.36
    const f = turned(add(q.at, [0, 1, 0], high), q.yaw, over * Math.PI + wobbles, 0)
    return oldCar(sink, sized(f, 0.45 * size), { turn: slides ? t * 26 : q.hop / 0.24, honk: Math.max(0, Math.sin(t * 14)), tired: 0, live: live() })
  }
  // One behind the other, each on his belly and each his own way round.
  for (let i = 0; i < 4; i++) {
    const back = i * 1.15 * (lies ? 1.25 : 1), aside = Math.sin(i * 2.1 + t * (slides ? 3 : 0)) * 0.4, on = slides || lies
    const f = turned(add(add(add(q.at, way, -back), [-way[2], 0, way[0]], aside), [0, 1, 0], slides ? 0.05 + 0.25 * Math.abs(Math.sin(age * 0.4 + i * 2)) : 0), on ? q.yaw * (i % 2 ? -1.3 : 1) + i : q.way, slides ? 0.2 * Math.sin(age * 0.5 + i) : 0, slides ? -0.25 : 0)
    duckling(sink, sized(f, 1.35 * size), { step: on ? 0 : q.hop * 0.42 + i * 0.3, jump: slides ? 0.7 : 0, squash: slides ? 0.35 : lies && age < 20 ? 0.6 * (1 - age / 20) : 0, call: slides ? 1 : 0, live: live(i + 1) })
  }
}
