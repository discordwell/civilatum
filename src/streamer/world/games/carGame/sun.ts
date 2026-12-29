import { add, atIn, clamp, Sink, stamp, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { ease, wrap } from '../../../roll/math'
import { say } from '../../ride/moments'
import { bittenSun, sun as wholeSun } from '../../things/card'
import type { Actor, Body, Car, State, V3 } from '../../types'
import { LANE, LANES, PLATE, turnOf } from './lanes'
import { front, pen, string, PEN } from './paper'
import type { Plan } from './plan'
import { nearest, pointAt, routeOf, type Route } from './route'

// The SUN: a disc of cardboard, nine metres across, on a string. It has hung over the start since the first round. In some
// rounds the string snaps, and it rolls after him through all three lanes.

export const SUN = 'sun'
const R = 4.5, HANGS: V3 = [-41, PLATE.top + 10.6, 277.5], G = 20, DT = 1 / 60
/** So far it turns its face to him while it rolls, as no wheel would: edge on, it would be a line in his mirror. */
const ASKEW = 0.85
/** `room`: so far behind somebody who keeps his foot down that the eye has room before it, metres to its middle. */
const SPEED = { first: 11, more: 0.5, room: 17 }
/** It waits so many ticks before it comes for somebody who no longer runs, and he has got away when he has run again for so many, or is so far off. */
const HUNT = { waits: 40, shakes: 45, far: 20 }

export interface SunNow {
  /** `leaps`: it has got him, and bounces back. `sinks`: it is over the edge, and it gets dark. */
  how: 'hangs' | 'falls' | 'rolls' | 'leaps' | 'goes' | 'sinks' | 'gone'
  since: number
  /** The middle of the disc, how fast up, and how far along the way it has come. */
  at: [number, number, number]
  vy: number
  along: number
  aside: number
  yaw: number
  turn: number
  v: number
  bitten: boolean
  /** Whether he runs from it, and since which tick. */
  runs: boolean
  turned: number
  /** It comes for him, and it is not over yet: until he has got away, or it has had him and he drives on. The eye is beside him for so long. */
  hunts: boolean
}

// ---- the way it takes: down the middle of the lanes, and round the turns

const WAY: Route = routeOf(LANES.flatMap((l, i): V3[] => {
  const t = turnOf(i), out = [l.at(14, 0), l.at(98, 0)]
  return i < 2 ? [...out, l.at(106, 5 * t), l.at(109, 14.5 * t), l.at(106, 24 * t)] : [...out, l.at(LANE.long + 26, 0)]
}))
const END = WAY.points.length

/** Where on its way the shark waits for it. */
const POOL = (plan: Plan): number | null => {
  const p = plan.pools[0]
  return p ? nearest(WAY, LANES[p.lane]!.at(52, 0)) : null
}

export interface Prey {
  /** He may be caught now; he keeps his foot down, or is still on his way; he has something else to look at, and it waits to one side; it may go past. */
  open: boolean
  runs: boolean
  /** 1, or -1 for somebody who can only go backwards. */
  way: 1 | -1
  busy: boolean
  /** It can still have him, or has just had him. */
  hunted: boolean
  won: boolean
  /** Ticks since he set off, or null. */
  off: number | null
}
/** `caught` is told once for each time it gets him, `sinks` when it is over the edge. */
export const sunActor = (plan: Plan, prey: (s: State) => Prey, caught: (s: State) => void, sinks: (s: State) => void): Actor<SunNow> => ({
  id: SUN, at: [PLATE.x, PLATE.top, PLATE.z], wakes: 400, seen: 400,
  begin: () => ({ how: 'hangs', since: 0, at: [...HANGS], vy: 0, along: 0, aside: 0, yaw: Math.PI, turn: 0, v: 0, bitten: false, runs: true, turned: 0, hunts: false }),
  step(me, s) {
    if (!plan.sun || me.how === 'gone') return
    const he = prey(s), t = s.tick - me.since
    const enter = (how: SunNow['how']) => Object.assign(me, { how, since: s.tick })
    const land = PLATE.top + R
    switch (me.how) {
      case 'hangs':
        if (he.off === null || he.off < 20) return
        enter('falls')
        say(s, 'plink', 3, me.at)
        return
      case 'falls': {
        me.vy -= G * DT
        me.at[1] += me.vy * DT
        // It turns its face along the lane while it comes down.
        me.yaw += wrap(Math.PI / 2 + ASKEW - me.yaw) * 0.06
        if (me.at[1] < land) {
          me.at[1] = land
          if (me.vy < -3) say(s, 'thud', 2, me.at, clamp(-me.vy / 16))
          me.vy = me.vy < -4 ? -me.vy * 0.42 : 0
        }
        // It waits until he is past, and the eye with him.
        if (t < 80 || s.ride.at[0] < me.at[0] + 14) return
        enter('rolls')
        me.along = nearest(WAY, me.at, 0, 60)
        me.aside = 11
        return
      }
      case 'rolls': {
        const car = s.ride as Car
        const his = nearest(WAY, s.fall?.him.at ?? car.at, me.along - 20, me.along + 75)
        const lane = me.along > 260 ? 2 : me.along > 125 ? 1 : 0
        // Never nearer than that to somebody who keeps his foot down, round a turn neither.
        const room = Math.min(his - me.along, Math.hypot(car.at[0] - me.at[0], car.at[2] - me.at[2]))
        const want = SPEED.first + SPEED.more * lane + clamp((room - 28) * 0.35, 0, 7)
        // And where he comes down out of the sky it makes room for him. Whoever drives at it can have it.
        const flees = car.v * Math.cos(car.yaw - pointAt(WAY, me.along).yaw) * he.way
        if (he.runs !== me.runs) Object.assign(me, { runs: he.runs, turned: s.tick })
        const so = s.tick - me.turned, comes = he.open && (he.runs ? flees < -2 : so > HUNT.waits)
        me.v += (Math.min(want, comes ? want : Math.max(-22, (room - SPEED.room) * 1.6 + Math.max(0, flees))) - me.v) * 0.09
        if (me.hunts) me.hunts = he.hunted && !(he.runs && (so > HUNT.shakes || room > HUNT.far))
        else me.hunts = comes && !he.runs && room < HUNT.far
        me.along = clamp(me.along + me.v * DT, 4, END - 30)
        me.turn += (me.v * DT) / R
        // Straight after him, as far as the lane is wide.
        const p = pointAt(WAY, me.along)
        const right: V3 = [Math.sin(p.yaw), 0, Math.cos(p.yaw)]
        const off = clamp((car.at[0] - p.at[0]) * right[0] + (car.at[2] - p.at[2]) * right[2], -8, 8)
        me.aside += clamp((he.busy ? 7.5 : off) - me.aside, -5 * DT, 5 * DT)
        const last = me.at[1]
        me.vy -= G * DT
        me.at[1] = last + me.vy * DT
        if (me.at[1] < land) {
          me.at[1] = land
          me.vy = me.vy < -4 ? -me.vy * 0.4 : 0
        }
        // A wedge is missing: once a turn it drops.
        if (me.bitten && me.v > 2 && Math.floor(me.turn / (2 * Math.PI)) !== Math.floor((me.turn - (me.v * DT) / R) / (2 * Math.PI))) {
          me.vy = 2.4
          say(s, 'fwump', 1, me.at, 0.6)
        }
        me.at[0] = p.at[0] + right[0] * me.aside
        me.at[2] = p.at[2] + right[2] * me.aside
        me.yaw = wrap(me.yaw + clamp(wrap(p.yaw + Math.PI / 2 + ASKEW + 0.16 * Math.sin(me.turn * 1.5) - me.yaw), -3 * DT, 3 * DT))
        const pool = POOL(plan)
        if (!me.bitten && pool !== null && me.along > pool) {
          me.bitten = true
          me.vy = 5
          say(s, 'nom', 4, me.at, 1, 'sun')
        }
        if (he.won) return void enter('goes')
        if (he.open && Math.hypot(car.at[0] - me.at[0], car.at[2] - me.at[2]) < R + 1.6 && !car.air) {
          caught(s)
          me.vy = 9
          me.v = 0
          enter('leaps')
          say(s, 'caught', 4, car.at)
        }
        return
      }
      case 'leaps': {
        // Back the way it came, in one high bow.
        me.v = -28
        me.along = Math.max(8, me.along + me.v * DT)
        me.turn += (me.v * DT) / R
        me.vy -= G * DT
        me.at[1] = Math.max(land, me.at[1] + me.vy * DT)
        const p = pointAt(WAY, me.along)
        me.at[0] = p.at[0] + Math.sin(p.yaw) * me.aside
        me.at[2] = p.at[2] + Math.cos(p.yaw) * me.aside
        if (me.at[1] > land || t < 6) return
        me.v = 0
        enter('rolls')
        return
      }
      case 'goes': case 'sinks': {
        // Past him on the side where there is more room, slowly, and down behind the edge. It is very tired.
        me.v += ((me.at[0] > 53 ? 6.5 : 14) - me.v) * 0.04
        me.along = Math.min(END - 2, me.along + me.v * DT)
        me.turn += (me.v * DT) / R
        const p = pointAt(WAY, me.along)
        const his = s.ride.at[2] - p.at[2], side = his > 2.5 ? -1 : 1
        me.aside += clamp((clamp(his + side * 8.8, -9.5, 9.5) - me.aside) * 0.05, -7 * DT, 7 * DT)
        me.at[0] = p.at[0] + Math.sin(p.yaw) * me.aside
        me.at[2] = p.at[2] + Math.cos(p.yaw) * me.aside
        me.yaw += wrap(p.yaw + Math.PI / 2 + ASKEW * 0.4 - me.yaw) * 0.05
        if (me.at[0] > PLATE.rx + 0.5) {
          me.vy -= G * 0.3 * DT
          me.at[1] += me.vy * DT
        } else me.at[1] += (land - me.at[1]) * 0.2
        if (me.how === 'goes' && me.at[1] < PLATE.top + 1.5) {
          enter('sinks')
          say(s, 'tsss', 4, me.at)
          sinks(s)
        } else if (me.at[1] < PLATE.top - 9) enter('gone')
      }
    }
  },
  /** What lies in its way flies. For the car the rules have a word of their own. */
  body(me): readonly Body[] {
    if (me.how !== 'rolls' && me.how !== 'leaps' && me.how !== 'goes') return []
    const f = turned([me.at[0], me.at[1] - 1.5, me.at[2]], me.yaw)
    const p = pointAt(WAY, me.along)
    return [{ shape: 'box', f, half: [0.5, 2.8, 3.2], floor: 'card', v: [Math.cos(p.yaw) * me.v, 0, -Math.sin(p.yaw) * me.v] }]
  },
  draw(me, sink) {
    if (me.how === 'gone') return
    const part = drawn(me.bitten, me.how === 'hangs')
    // Its face to whoever looks at it from the side it hangs or rolls on; the disc turns about its middle.
    const f: Frame = turned(me.at, me.yaw)
    const g = turned([0, 0, 0], 0, me.how === 'hangs' ? 0 : me.turn, 0)
    const h: Frame = { o: me.at, x: f.x, y: atIn({ ...f, o: [0, 0, 0] }, g.y), z: atIn({ ...f, o: [0, 0, 0] }, g.z) }
    stamp(sink, part, { ...h, o: add(me.at, h.y, -R) })
    if (me.how === 'hangs') string(sink, add(me.at, [0, 1, 0], R - 0.4), add(me.at, [0, 1, 0], 70), 0.08, PEN)
  },
})

const parts = new Map<string, Sink>()
/** With its name on both sides. */
function drawn(bitten: boolean, whole: boolean): Sink {
  const name = `${bitten} ${whole}`
  let s = parts.get(name)
  if (s) return s
  parts.set(name, (s = new Sink()))
  ;(bitten ? bittenSun : whole ? wholeSun : { draw: (m: Sink) => cutString(m) }).draw(s)
  const f = turned([0, R, 0], 0)
  for (const side of [front(f, -0.2, 0, 0.27), { ...front(f, 0, 0, 0.27), o: add(f.o, f.x, -0.14), x: f.z, z: [-f.x[0], -f.x[1], -f.x[2]] as V3 }])
    pen(s, side, 'SUN', { high: 2.1, seed: 5, fat: 0.62 })
  return s
}
/** Without the string it hung on: everything over its topmost ray. */
function cutString(m: Sink): void {
  const all = new Sink()
  wholeSun.draw(all)
  for (let i = 0; i < all.n; i += 30) {
    if (Math.max(all.data[i + 1]!, all.data[i + 11]!, all.data[i + 21]!) > 9.05) continue
    m.room(3)
    m.data.set(all.data.subarray(i, i + 30), m.n)
    m.n += 30
  }
}

/** Where its light comes from while it rolls: from behind him, low. */
export function lowSun(me: SunNow): V3 {
  const { yaw } = pointAt(WAY, clamp(me.along + 12, 0, END - 3))
  return [-Math.cos(yaw), 0.42, Math.sin(yaw) + 0.25]
}
/** How far down it has come, for the light: 0 it hangs there at noon, 1 it is on the ground behind him. */
export const evening = (me: SunNow | undefined, tick: number): number =>
  !me || me.how === 'hangs' || me.how === 'gone' ? 0 : me.how === 'falls' ? ease((tick - me.since) / 70) : me.how === 'sinks' ? 1 - ease((tick - me.since) / 50) : 1
