import { box, hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { at, ink, lathe, tau, white } from '../../../roll/props/kit'
import { cardCar } from '../../cast'
import { find } from '../../isle/finds'
import { fallIn } from '../../isle/sky'
import { say } from '../../ride'
import { lastSaid } from '../../ride/moments'
import type { Actor, Look, Place, State, V3 } from '../../types'
import { TOP } from '../plate/ground'
import { cover } from './floor'
import { Dark } from './Over'
import { BOXES, DEEP, HOLE, LAST, LOST } from './plan'
import { wires, type Touch } from './wires'

// New Folder: he is under the map, and nothing can be seen but he, in all his colours. The way out is down: whoever falls off
// anything here falls out of the sky.

export interface UnderMe {
  /** The tick at which he came, 0 while he is not here. */
  came: number
  touches: Touch[]
  squeak: { at: V3; tick: number } | null
  /** Where he has been, every fourth tick: what follows him follows this. */
  path: V3[]
  /** The tick at which the last square goes, because he took what stood on it; and whether it has gone. */
  goes: number
  gone: boolean
  /** The tick at which the cardboard car fell past last. */
  car: number
}
const ID = 'under'
export const isUnder = (s: State): boolean => s.ride.at[1] > DEEP - 60
const EVERY = 23 * 60, LAMP = 26

function enter(s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  r.at = [HOLE.x, DEEP + 7.5, HOLE.z]
  Object.assign(r, { v: 0, side: 0, vy: -5, air: 20, lean: 0, leanV: 0, yaw: -Math.PI / 2 })
  s.place = ID
  s.safe = { at: [HOLE.x, DEEP, HOLE.z], yaw: -Math.PI / 2 }
  const me = (s.cast[ID] ??= blank()) as UnderMe
  Object.assign(me, { came: s.tick, touches: [], squeak: null, path: [], goes: 0, gone: false, car: s.tick - EVERY + 420 })
  say(s, 'place', 4, r.at, 1, ID)
}
const blank = (): UnderMe => ({ came: 0, touches: [], squeak: null, path: [], goes: 0, gone: false, car: 0 })

const world: Actor<UnderMe> = {
  id: ID, at: [HOLE.x, DEEP, 215], wakes: 1e4, seen: 1e4,
  begin: blank,
  step(me, s) {
    if (!me.came) {
      // He was put down here: the last playtest ended under the map.
      if (!isUnder(s) || s.held) return
      Object.assign(me, blank(), { came: s.tick, car: s.tick - EVERY + 420 })
    }
    if (!isUnder(s)) {
      me.came = 0
      return
    }
    const r = s.ride
    const here = s.fall?.him.at ?? r.at
    const land = s.moments.find((m) => m.tick === s.tick && m.kind === 'land')
    if (land) me.touches.push({ at: here, tick: s.tick, far: 4 + 8 * land.power })
    const last = me.touches.at(-1)
    if (!r.air && (!last || Math.hypot(here[0] - last.at[0], here[2] - last.at[2]) > 0.7 || s.tick - last.tick > 50)) me.touches.push({ at: here, tick: s.tick, far: 3.4 })
    if (s.fall && s.tick % 12 === 0) me.touches.push({ at: s.fall.thing.at, tick: s.tick, far: 3 })
    if (me.touches.length > 44) me.touches.splice(0, me.touches.length - 44)
    if (s.tick % 4 === 0) {
      me.path.push(here)
      if (me.path.length > 60) me.path.shift()
    }
    if (lastSaid(s, 'hat', 'cube')?.tick === s.tick - 1) me.goes = s.tick + 50
    if (s.tick === me.goes) {
      me.gone = true
      say(s, 'gone', 3, LAST.at, 1, 'floor')
    }
    if (s.tick - me.car === EVERY) {
      me.car = s.tick
      say(s, 'aaaa', 3, [12, DEEP + 20, 222], 1, 'carGame')
    }
    if (here[1] < LOST) {
      me.came = 0
      fallIn(s, 0, 200)
    }
  },
  // Down there it is all round him.
  hears: 1e4,
  heard(me, s) { if (me.came) me.squeak = { at: s.ride.at, tick: s.tick } },
  // The last square is a body, so that it can be gone.
  body: (me) => (me.came && !me.gone ? [{ shape: 'box', f: turned(LAST.at, 0), half: LAST.half, floor: 'plate' }] : []),
  draw(me, sink, s, shot) {
    if (!me.came || !isUnder(s)) return
    // With a lamp on his head he sees where he is, and what they called it.
    const lit = s.top?.id === 'lamp' ? [{ at: s.fall?.him.at ?? s.ride.at, tick: s.tick, far: LAMP }] : []
    wires(sink, s, [...me.touches, ...lit], me.squeak, shot, (b) => b === LAST && me.gone)
    wheels(sink, me, s)
    // The cardboard car still falls, from top to bottom, for ever.
    const t = (s.tick - me.car) / 60
    if (t < 4.2) {
      const f = turned([12, DEEP + 46 - 9 * t - 7 * t * t, 222], t * 0.8, t * 0.5, t * 1.1)
      cardCar(sink, f, { far: 0 })
    }
  },
}

/** Four paper wheels that came off on day two. They roll after him in a row, like ducklings. */
function wheels(sink: Sink, me: UnderMe, s: State): void {
  // They lie in the yard until he comes by.
  for (let i = 0; i < 4; i++) {
    const k = me.path.length - 1 - (i + 1) * 7
    const met = me.path.findIndex((p) => p[2] > 221 && p[0] > 14 && p[0] < 46)
    const on = met >= 0 && k >= Math.max(1, met)
    const home: V3 = [27 + i * 1.6, DEEP, 233.5 + (i % 2) * 0.8]
    const [p, q] = on ? [me.path[k], me.path[k - 1]] : [home, home]
    const yaw = on ? Math.atan2(q[2] - p[2], p[0] - q[0]) : 0.4 * i
    const roll = on ? k * 0.9 + s.tick * 0.12 : 0
    const f = on ? turned([p[0], p[1] + 0.55, p[2]], yaw, 0.1 * Math.sin(s.tick * 0.2 + i), 0) : turned([home[0], DEEP + 0.06, home[2]], yaw, Math.PI / 2, 0)
    const g = at(f, [0, 0, 0], 0, 0, -roll)
    const disc = at(g, [0, 0, 0], 0, Math.PI / 2)
    lathe(sink, disc, [[-0.05, 0.55], [0.05, 0.55]], white, 16)
    for (const z of [-1, 1]) {
      const side = at(disc, [0, 0.052 * z, 0])
      lathe(sink, side, [[0, 0.16], [0.004 * z, 0.16]], ink, 10)
      for (let j = 0; j < 5; j++) box(sink, at(side, [Math.cos((j / 5) * tau) * 0.32, 0, Math.sin((j / 5) * tau) * 0.32], -(j / 5) * tau), [0.13, 0.006, 0.02], ink)
    }
  }
}

/** Black, and so much air that all beyond the boxes is black too. */
const night = { top: [0.006, 0.012, 0.01], low: [0.004, 0.01, 0.008], glow: [1.02, 1.02, 1.02], shade: [0.42, 0.5, 0.56], haze: [60, 140], clouds: -0.25, rain: 0,
  sun: [0.3, 0.9, 0.3] } as const
export const underLook = (s: State): Look | null => (isUnder(s) ? { weather: night } : null)

export const under: Place = {
  id: ID, file: 'New Folder', x: 0, z: 235, rx: 74, rz: 64, y: [DEEP - 100, DEEP + 100],
  holes: [[HOLE.x, HOLE.z, TOP - 0.18]],
  build(site) {
    cover(site, enter)
    for (const b of BOXES) if (b !== LAST) site.draw((s) => box(s, turned(b.at, 0), b.half, hex(0)), { solid: 'only', floor: 'plate' })
    site.actor(world)
    find(site, 'cube', -34.5, 231, { y: LAST.at[1] + LAST.half[1], abs: true })
  },
  Over: Dark,
}
