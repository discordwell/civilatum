import { box, hex, len, sub, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { at, ink, lathe, tau, white } from '../../../roll/props/kit'
import { cardCar } from '../../cast'
import { find } from '../../isle/finds'
import { fallIn } from '../../isle/sky'
import { say } from '../../ride'
import { lastSaid } from '../../ride/moments'
import type { Actor, Look, Place, RGB, State, V3, Wires } from '../../types'
import { TOP } from '../plate/ground'
import { models } from './cat'
import { EYES } from './eyes'
import { cover } from './floor'
import { asleep, hears, SEATS, thinks, type CatMe, type Wave } from './mind'
import { Dark } from './Over'
import { BOXES, DEEP, HOLE, LAST, LATE, LOST } from './plan'
import { seen } from './show'
import { BLACK, ROOM } from './wires'

// New Folder: he is under the map, and nothing can be seen but he, in all his colours, and what he touches. Somebody sleeps there (mind.ts). The way out is down: whoever falls off
// anything here, or is pushed, falls out of the sky.

/** Where the cheese has touched something, or he: so far around it the wire shines. */
interface Touch { at: V3; tick: number; far: number }
export interface UnderMe {
  /** The tick at which he came, 0 while he is not here. */
  came: number
  touches: Touch[]
  /** His last squeaks. */
  waves: Wave[]
  /** He has just fallen in; and the tick at which he squeaks by himself, for fright: so everybody has seen once what that does here. */
  fell: boolean
  gasp: number
  /** Where he has been, a point every third of a metre: what follows him follows this. */
  path: V3[]
  /** The tick at which the cardboard car fell past last. */
  car: number
  cat: CatMe
}
const ID = 'under'
export const isUnder = (s: State): boolean => s.ride.at[1] > DEEP - 60
const EVERY = 23 * 60, LAMP = 26, ROLLS = 3.6

function enter(s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  r.at = [HOLE.x, DEEP + 7.5, HOLE.z]
  Object.assign(r, { v: 0, side: 0, vy: -5, air: 20, lean: 0, leanV: 0, yaw: -Math.PI / 2 })
  s.place = ID
  s.safe = { at: [HOLE.x, DEEP, HOLE.z], yaw: -Math.PI / 2 }
  const me = (s.cast[ID] ??= blank()) as UnderMe
  Object.assign(me, blank(), { came: s.tick, fell: true, car: s.tick - EVERY + 420 })
  say(s, 'place', 4, r.at, 1, ID)
}
const blank = (): UnderMe => ({ came: 0, touches: [], waves: [], fell: false, gasp: 0, path: [], car: 0, cat: asleep() })

function squeaks(me: UnderMe, s: State): void {
  const v = { at: [s.ride.at[0], s.ride.at[1] + 1, s.ride.at[2]] as V3, tick: s.tick }
  me.waves.push(v)
  if (me.waves.length > 3) me.waves.shift()
  hears(me.cat, v, s)
}

const world: Actor<UnderMe> = {
  id: ID, at: [HOLE.x, DEEP, 215], wakes: 1e4, seen: 1e4,
  begin: blank,
  step(me, s) {
    if (!me.came) {
      // He was put down here: the last playtest ended under the map.
      if (!isUnder(s) || s.held) return
      Object.assign(me, blank(), { came: s.tick, car: s.tick - EVERY + 420 })
      // By the map alone he would be on the plate, a mile over it, and the band would play.
      s.place = ID
    }
    if (!isUnder(s)) {
      me.came = 0
      return
    }
    const r = s.ride
    const here = s.fall?.him.at ?? r.at
    const land = s.moments.find((m) => m.tick === s.tick && m.kind === 'land')
    if (land && me.fell) Object.assign(me, { fell: false, gasp: s.tick + 26 })
    if (s.tick === me.gasp && !s.held) {
      say(s, 'squeak', 1, r.at)
      squeaks(me, s)
    }
    if (land) me.touches.push({ at: here, tick: s.tick, far: 4 + 8 * land.power })
    const last = me.touches.at(-1)
    if (!r.air && !s.fall && (!last || Math.hypot(here[0] - last.at[0], here[2] - last.at[2]) > 0.7 || s.tick - last.tick > 50)) me.touches.push({ at: here, tick: s.tick, far: ROLLS })
    if (s.fall && !s.held && s.tick % 12 === 0) me.touches.push({ at: s.fall.thing.at, tick: s.tick, far: 3 })
    if (me.touches.length > 32) me.touches.splice(0, me.touches.length - 32)
    const [px = 0, , pz = 0] = me.path.at(-1) ?? []
    if (!s.fall && Math.hypot(here[0] - px, here[2] - pz) > 0.36) {
      me.path.push(here)
      if (me.path.length > 60) me.path.shift()
    }
    if (me.waves.length && s.tick - me.waves[0]!.tick > 60 * 6) me.waves.shift()
    thinks(me.cat, me.waves, s, s.tick - (lastSaid(s, 'hat', 'cube')?.tick ?? -1e4), s.tick - me.came)
    if (s.tick - me.car === EVERY) {
      me.car = s.tick
      say(s, 'aaaa', 3, [12, DEEP + 20, 222], 1, 'carGame')
    }
    if (here[1] < (me.cat.push?.off ? LATE : LOST) && s.held !== 'sky' && !me.cat.push?.touch) fallIn(s, 0, 200)
    if (!isUnder(s)) me.came = 0
  },
  // Down there it is all round him.
  hears: 1e4,
  heard(me, s) { if (me.came) squeaks(me, s) },
  // It is as soft as a pillow, and when he rolls into it an ear turns.
  body(me) {
    const { at, wide, pose } = SEATS[me.cat.seat]!
    return me.came && !me.cat.push ? [{ shape: 'post', f: turned([at[0], at[1] + 1.7, at[2]], 0), half: [wide, pose === 'peeks' ? 0.4 : 1.7, wide], floor: 'cloud' }] : []
  },
  hit(me, _i, _hard, s) {
    const c = me.cat
    if (s.tick - c.bump < 50) return
    if (!c.woke && s.tick - c.bump < 60 * 12) c.woke = s.tick + 30
    c.bump = s.tick
    say(s, 'cat-soft', 2, SEATS[c.seat]!.at, 1)
  },
  draw(me, sink, s) {
    if (!me.came || !isUnder(s)) return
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
    // They are no wire, and shine for nobody: from afar they were four white dashes.
    if (!on && Math.hypot(home[0] - s.ride.at[0], home[2] - s.ride.at[2]) > 13) continue
    const [p, q] = on ? [me.path[k], me.path[k - 1]] : [home, home]
    const yaw = on ? Math.atan2(q[2] - p[2], p[0] - q[0]) : 0.4 * i
    const roll = on ? (me.path.length + i * 3) * 0.6 : 0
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

/** Black, and so much air that all beyond the boxes is black too. He has a little light of his own; the rest comes from what he touches. */
const night = { top: [0.004, 0.008, 0.007], low: [0.003, 0.007, 0.006], glow: [0.7, 0.72, 0.76], shade: [0.36, 0.43, 0.46], haze: [60, 140], clouds: -0.25, rain: 0, sun: [0.3, 0.9, 0.3] } as const
const GREEN: RGB = [0.06, 1, 0.34], GOLD: RGB = [0.62, 1, 0.12]
export function underLook(s: State): Look | null {
  if (!isUnder(s)) {
    // It takes a while to model a cat: somebody who comes near the hole may want to see it soon.
    if (Math.hypot(s.ride.at[0] - HOLE.x, s.ride.at[2] - HOLE.z) < 70) models(1.5)
    return null
  }
  const me = s.cast[ID] as UnderMe | undefined
  return { weather: night, ...(me?.came && lit(me, s)) }
}
/** The lines, what lights them, and what of that falls on him. */
function lit(me: UnderMe, s: State): Pick<Look, 'wires' | 'lamp'> {
  const cat = seen(me.cat, me.waves, s), him = s.fall?.him.at ?? s.ride.at, age = (tick: number): number => (s.tick - tick) / 60
  // With a lamp on his head he sees where he is, and what they called it.
  const touches: Wires['touches'][number][] = [...me.touches.map((t) => ({ at: t.at, far: t.far, age: age(t.tick) })), ...(s.top?.id === 'lamp' ? [{ at: him, far: LAMP, age: 0 }] : []), ...(cat?.touches ?? [])]
  // From below, out of the floor he stands on; from a pair of eyes, when they are near.
  const now = me.touches.reduce((k, t) => Math.max(k, len(sub(t.at, him)) < 3 ? 1 - age(t.tick) / 1.6 : 0), 0), squeak = me.waves.reduce((k, v) => Math.max(k, 1 - age(v.tick) / 0.5), 0)
  const eyes = cat?.eyes ? cat.eyes.open * Math.max(0, 1 - len(sub(cat.eyes.at, him)) / 13) : 0
  const lamp = eyes > now * 0.6 && eyes > 0.15 ? { at: cat!.eyes!.at, hue: mix(GOLD, 5 * eyes), reach: 16 } : { at: [him[0], him[1] - 0.5, him[2]] as V3, hue: mix(GREEN, 4 * Math.max(0, now) + 5 * squeak), reach: 6 }
  return { lamp, wires: { lines: [...ROOM, ...(cat?.lines ?? [])], bodies: [BLACK, ...(cat?.bodies ?? [])], touches, waves: me.waves.map((v) => ({ at: v.at, age: age(v.tick) })) } }
}
const mix = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]

export const under: Place = {
  id: ID, file: 'New Folder', x: 0, z: 235, rx: 74, rz: 64, y: [DEEP - 100, DEEP + 100],
  holes: [[HOLE.x, HOLE.z, TOP - 0.18]],
  build(site) {
    cover(site, enter)
    for (const b of BOXES) site.draw((s) => box(s, turned(b.at, 0), b.half, hex(0)), { solid: 'only', floor: 'plate' })
    site.actor(world)
    for (const l of EYES) site.lens(l)
    find(site, 'cube', -34.5, 231, { y: LAST.at[1] + LAST.half[1], abs: true })
  },
  Over: Dark,
  hear(s) {
    const c = (s.cast[ID] as UnderMe | undefined)?.cat
    return c?.woke && s.tick >= c.woke - 30 ? { purr: { at: c.push?.o ?? SEATS[c.seat]!.at, much: Math.min(1, (s.tick - c.woke + 30) / 200) } } : null
  },
}
