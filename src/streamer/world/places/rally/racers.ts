import { turned, type Frame } from '../../../deadwatch/ending/mesh'
import { lives, wobble } from '../../cast/craft/alive'
import { beginFall } from '../../ride'
import { knock } from '../../ride/wheel'
import { say } from '../../ride/moments'
import { clamp } from '../../land/noise'
import type { Actor, Body, State, V3, World } from '../../types'
import { outOfHisCar } from './protest'
import { floorAt } from './giant'
import { drawRacer, WHO, type Who } from './racerdraw'
import { kickerAt } from './track'
import { bankAt, GAP, highAt, KICKER, LAP, trackAt, trackNear, TUNNEL, UNDER } from './line'
import { GRID, ZEBRA } from './marks'
import { showtime } from './pit'
import { noRace, orders, stepRace, type Race } from './race'

// The race never stopped. Five ducks go round, one behind the other, and every quarter of a minute somebody flies out of the
// thin end of the cone. Nobody has told them.

export interface Racer {
  who: Who
  /** Metres it has driven since the first start; the place on the track is this, round and round. */
  gone: number
  side: number
  v: number
  /** Above the road, and how fast up: the great jump. */
  y: number
  vy: number
  /** 0 at the lip, 1 when it comes down; null on the road. `air`: seconds this jump takes. */
  fly: number | null
  air: number
  /** How far its wheels have turned; how it leans; ticks since it was knocked, and how it spins from it. */
  turn: number
  hit: number
  spin: number
  /** Ticks it has stood still, and what for. */
  waits: number
  stops: '' | 'zebra' | 'sign' | 'grid'
  seen: boolean
}
export interface Racers {
  all: Racer[]
  /** Which lap it says on the gate. */
  lap: number
  /** The place each keeps, as if nobody were in the way: metres of the first one. */
  pace: number
  /** Ticks he has held them up at the zebra. */
  held: number
  race: Race
}
export const RACERS = 'rally.ducks'
export const racersOf = (s: State): Racers | undefined => s.cast[RACERS] as Racers | undefined

/** Half its length and its width, its height, and which side of the road it likes. */
export const SIZES: Record<Who, readonly [long: number, wide: number, high: number, side: number]> = {
  one: [1.7, 1, 1.2, -1.6], tub: [1.85, 1.05, 1.5, 1.4], shoe: [1.9, 0.95, 1.6, 2.4], trolley: [1.6, 0.9, 1.9, -2.6], cabinet: [1.15, 0.9, 2.4, 0.4],
}
const G = 16, DT = 1 / 60
/** Metres a second on the road, in a hurry, and out of the tip. */
const EASY = 10.2, HURRY = 21, SHOT = 22.5
/** Faster than this it would fly past the straight on which it has to land. */
const FLIES = 29
const FIRST = 4182

export const placeOf = (r: Racer): number => ((r.gone % LAP) + LAP) % LAP
export const heightOf = (s: number, side: number): number => highAt(s) + bankAt(s) * side + (s >= KICKER.from && s < GAP.from ? kickerAt(s) : 0)

/** Where it is and how it stands. */
export function frameOf(r: Racer): Frame {
  const s = placeOf(r), { at, yaw } = trackAt(s, r.side)
  // Over the lip it still stands as on the kicker.
  const edge = s < GAP.from ? GAP.from - 0.01 : Infinity
  const [a, b] = [heightOf(Math.min(s, edge - 1) - 1, r.side), heightOf(Math.min(s + 1, edge), r.side)]
  const nose = r.fly === null ? Math.atan2(b - a, 2) : clamp(Math.atan2(r.vy, r.v), -0.5, 0.5) * 0.8
  const ticks = r.hit
  return turned([at[0], r.fly === null ? heightOf(s, r.side) : r.y, at[2]], yaw + (ticks ? r.spin * (ticks / 50) ** 2 : 0), r.fly === null ? Math.atan(bankAt(s)) : 0, nose)
}

/** How far to the left one has to turn one's head to see that. */
const turnTo = ({ o, x, z }: Frame, at: V3): number => {
  const [dx, dz] = [at[0] - o[0], at[2] - o[2]]
  return Math.atan2(-(dx * z[0] + dz * z[2]), dx * x[0] + dz * x[2])
}
/** From one place on the track to another, the short way round. */
const ahead = (from: number, to: number): number => ((((to - from) % LAP) + LAP * 1.5) % LAP) - LAP / 2

export const racers: Actor<Racers> = {
  id: RACERS, at: [220, 5, 108], wakes: 330, seen: 330, traffic: true,
  begin: () => ({
    lap: FIRST, pace: LAP + 230, held: 0, race: noRace(),
    all: WHO.map((who, i): Racer => ({ who, gone: LAP + 230 - (i * LAP) / 5, side: SIZES[who][3], v: EASY, y: 0, vy: 0, fly: null, air: 1, turn: 0, hit: 0, spin: 0, waits: 0, stops: '', seen: false })),
  }),
  step(me, s, w) {
    const him = trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1])
    const road = highAt(him.s) - 2.5 < s.ride.at[1] && s.ride.at[1] < highAt(him.s) + 3 && !s.held
    const crosses = (s.cast['rally.mother'] as { walks?: boolean } | undefined)?.walks
    const onZebra = road && me.race.is === 'none' && Math.abs(ahead(ZEBRA, him.s)) < 3.4 && Math.abs(him.side) < 8.5
    stepRace(me, s, road ? him : null)
    const queue = me.all.filter((r) => r.stops === 'zebra').length
    me.held = onZebra ? me.held + 1 : 0
    if (!queue && me.race.is === 'none') me.pace += EASY * 1.14 * DT
    const before = me.all.map(placeOf)
    for (const [i, r] of me.all.entries()) step(r, i, me, w, s, onZebra || !!crosses, road ? him : null, before)
    // After a race the first one is the first again, and the others drop back to where they belong.
    if (me.race.is !== 'none') me.pace = me.all[0].gone
    const first = me.all[0]
    if (Math.floor(first.gone / LAP) + FIRST - 1 > me.lap) me.lap = Math.floor(first.gone / LAP) + FIRST - 1
  },
  body: (me) => me.all.map((r): Body => {
    const f = frameOf(r), [x, z, high] = SIZES[r.who]
    return { shape: 'box', f: { ...f, o: [f.o[0], f.o[1] + high / 2 + 0.15, f.o[2]] }, half: [x, high / 2, z], floor: 'metal', v: [f.x[0] * r.v, r.fly === null ? 0 : r.vy, f.x[2] * r.v], bounce: 0.2 }
  }),
  hit(me, i, hard, s) {
    const r = me.all[i]
    if (hard < 2.5 || r.hit) return
    r.hit = 50
    r.spin = (r.who === 'trolley' ? 12.566 : 1.2) * (i % 2 ? 1 : -1)
    r.v *= 0.4
    say(s, 'quack', 2, frameOf(r).o, clamp(hard / 10), r.who)
  },
  heard(me, s) {
    for (const r of me.all) if (Math.hypot(frameOf(r).o[0] - s.ride.at[0], frameOf(r).o[2] - s.ride.at[2]) < 25) r.seen = true
  },
  draw(me, sink, s, shot) {
    for (const [i, r] of me.all.entries()) {
      const f = frameOf(r), here = placeOf(r)
      const far = Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2])
      if (far > 300) continue
      // Long and thin in the tip; out of it he is short and wide for a moment.
      const squeeze = r.fly === null ? clamp((here - TUNNEL.tip + 14) / 10) * (here < KICKER.from ? 1 : here > GAP.from ? 0 : 1 - clamp((here - KICKER.from) / 5) * 1.5) : -0.5 * Math.exp(-r.fly * 6)
      const t = s.tick / 60 + i * 1.7
      // The shoe limps.
      const limp = r.who === 'shoe' && r.fly === null && r.v > 2 ? Math.abs(Math.sin(t * 4.2)) * 0.32 : 0
      // On the grid each has a look at him, until the cones fall. When it is over whoever has lost cannot believe it.
      const { is, since, first } = me.race, done = is === 'after' ? clamp((s.tick - since) / 30) * clamp((400 - s.tick + since) / 40) : 0
      const look = is === 'gather' && r.stops === 'grid' && r.v < 1 ? clamp(turnTo(f, s.ride.at), -1.5, 1.5) * clamp((s.tick - since - i * 17) / 20) : 0
      drawRacer(sink, r.who, limp ? { ...f, o: [f.o[0], f.o[1] + limp, f.o[2]] } : f, {
        t, fly: r.fly, squeeze, turn: r.turn, drive: t * 0.8, far: far > 48 ? 1 : 0, bag: 6,
        steer: clamp((trackAt(here + 5).yaw - trackAt(here).yaw) * 2, -1, 1), stop: r.stops === 'sign' ? 1 : 0,
        wave: r.who === 'one' && here > LAP - 34 && r.v > 4 ? 1 : 0, part: r.who === 'one' && outOfHisCar(s) ? 1 : 0,
        live: lives(s, r, i + 1), shake: r.hit ? wobble((50 - r.hit) / 60) : 0,
        look, win: first === i ? done : 0, lose: first === i ? 0 : done,
      })
    }
  },
}

/** Where they stop for the zebra. */
const HALT = ZEBRA - 3.4
/** Ticks he waits there. */
const SIGN = 330
/** The sign that says STOP is from before the road went under. He obeys it. */
export const STOP = UNDER.from + 2

function step(r: Racer, i: number, me: Racers, w: World, s: State, blocked: boolean, him: { s: number; side: number } | null, places: readonly number[]): void {
  const here = placeOf(r), size = SIZES[r.who]
  if (r.hit) r.hit--
  if (r.fly !== null) return flies(r, s)

  const near = Math.hypot(frameOf(r).o[0] - s.ride.at[0], frameOf(r).o[2] - s.ride.at[2])
  // How fast: at its place in the row, out of the tip, or on the brake.
  let want = EASY * (1 + clamp((me.pace - (i * LAP) / 5 - r.gone) / 70, -0.22, 0.45))
  if (blocked && r.stops !== 'zebra') want = near > 120 ? 45 : HURRY
  const told = orders(me, i, r, s)
  const races = !!told && !told.stop
  if (told) want = told.want
  const inCone = here > TUNNEL.mouth - 8 && here < GAP.from
  // While he is on his way to the pit, or stands in it, somebody comes through the cone behind it, and takes his time: one sees his shadow go by (lantern.ts).
  const show = told ? null : showtime(s)
  if (show !== null && here > ZEBRA + 2 && here < TUNNEL.mouth) want = clamp((TUNNEL.mouth + 7 - here) / Math.max(0.6, show), 6, 25)
  // In a race they go into it together, and all of them out of it.
  if (inCone && show !== null && here < TUNNEL.tip - 19) want = Math.min(want, 11.5)
  else if (inCone) want = told?.stop ? clamp(want, SHOT + 0.5, FLIES) : races && here < TUNNEL.tip - 9 ? want : SHOT + 0.5
  else if (here > GAP.to && here < GAP.to + 45) want = Math.max(want, 15)
  let stop = Infinity
  const block = (at: number, kind: Racer['stops']) => {
    const d = ahead(here, at) - size[0]
    if (d > -0.5 && d < stop) {
      stop = d
      if (d < 3) r.stops = kind
    }
  }
  if (told?.stop) block(told.stop + size[0] - 1.2, 'grid')
  if (r.stops === 'grid' && !told?.stop) r.stops = ''
  // Whoever was over the line already when he came goes on, and hurries round to it again.
  if (r.stops === 'zebra' && (!blocked || ahead(here, HALT) < size[0] - 0.5)) r.stops = ''
  if (blocked) block(HALT, 'zebra')
  // Nobody drives into the one before him; in the tip of the cone they come one behind the other, whoever they are.
  let most = Infinity
  const behind = (d: number, side: number, v: number, wide: number, long: number) => {
    if (d <= 0 || d > 26 || Math.abs(side - r.side) > size[1] + wide + (inCone ? 0.6 : 0.2)) return Infinity
    const room = d - size[0] - long - 0.7
    most = Math.min(most, room > 0 ? v + Math.sqrt(7 * room) : v * 0.8)
    return room
  }
  for (const [k, p] of places.entries()) if (k !== i && me.all[k].fly === null) {
    const o = me.all[k], [long, wide] = SIZES[o.who]
    const tail = o.who === 'cabinet' ? 3.9 : 0
    if (behind(ahead(here, p) - tail, o.side, o.v, wide, long) < 3 && o.stops) r.stops = o.stops
  }
  if ((inCone || races) && him && s.ride.kind === 'wheel') behind(ahead(here, him.s), him.side, s.ride.v, 0.5, 1)
  if (r.who === 'cabinet' && !told) {
    const d = ahead(here, STOP)
    if (d > -0.5 && d < 20 && r.waits < SIGN) block(STOP + size[0], 'sign')
    if (r.stops === 'sign' && r.waits >= SIGN) r.stops = ''
    if (Math.abs(d) > 30) r.waits = 0
  }
  const brake = told?.stop ? 24 : r.v > 25 ? 26 : 9
  want = Math.min(want, most, Math.sqrt(2 * brake * Math.max(0, stop - 0.15)))
  if (r.stops === 'sign') r.waits++
  r.v += clamp(want - r.v, -brake * 2 * DT, (told?.stop || blocked ? 26 : inCone ? (races ? 40 : 14) : show === null ? 4.5 : 13) * DT)
  if (r.v < 0.05 && (stop < 0.4 || most < 0.4)) r.v = 0

  // Where on the road: its own side, round whoever stands there, and in the cone the middle.
  let side = told?.stop && ahead(here, told.stop) < 40 && ahead(here, told.stop) > -3 ? GRID[me.race.slots[i]][1] : size[3]
  // It draws up at the ledge.
  if (r.who === 'cabinet' && !told && ahead(here, STOP) < 30 && ahead(here, STOP) > -8) side = -4.1
  if (here > TUNNEL.mouth - 12 && here < GAP.to + 4) side *= 1 - clamp((here - TUNNEL.mouth + 12) / 40) * 0.95
  if (him) {
    const d = ahead(here, him.s)
    // The cabinet has its letter tray behind it.
    const [tail, half] = r.who === 'cabinet' ? [5.4, 1.25] : [size[0], size[1]]
    if ((races || (!blocked && !told && Math.abs(s.ride.v) > 3)) && d > -tail && d < 14) {
      side = clears(s, r, here, him.side, [size[0], -tail], half + 0.9, inCone ? floorAt(here) - half : 5.6, inCone)
    } else if (races && d < 0 && d > -7 - tail && Math.abs(him.side - r.side) < half + 1.4) side = him.side + (r.side > him.side ? 1 : -1) * (half + 1.8)
    else if (d > -3 && d < 24 && !blocked && Math.abs(him.side - side) < size[1] + 2) side = him.side + (him.side > side ? -1 : 1) * (size[1] + 2.1)
    const near = Math.hypot(d, him.side - r.side)
    if (near < 5 && !r.seen && Math.abs(d) < 1.5 && s.ride.kind === 'wheel' && !s.fall) pass(r, w, s, him.side - r.side, size[1])
    else if (near > 9) r.seen = false
  }
  r.side += clamp(clamp(side, -5.6, 5.6) - r.side, -SWERVES * DT, SWERVES * DT) * Math.min(1, r.v / 2)
  r.gone += r.v * DT
  r.turn += (r.v * DT) / 0.7
  if (placeOf(r) >= GAP.from && here < GAP.from) {
    leaves(r)
    say(s, 'cork', 2, frameOf(r).o, 0.8, r.who)
  }
}

/** How fast it changes its side of the road, in m/s. */
const SWERVES = 4
/** The eye is so far behind him, and round to his right or his left by so much (ride/eye.ts); in the giant cone always to his right (eyes.ts). */
const EYE = { back: 13.4, round: 0.5, inCone: 0.3 }
/** How far to the right of the road's middle an eye looks past `here` at him. Null where it does not. */
function lineOfSight(s: State, here: number, round: number): number | null {
  const yaw = s.ride.yaw + round
  const [ex, ez] = [-Math.cos(yaw) * EYE.back, Math.sin(yaw) * EYE.back]
  const { at, yaw: way } = trackAt(here), [nx, nz] = [Math.sin(way), Math.cos(way)]
  const [dx, dz] = [at[0] - s.ride.at[0], at[2] - s.ride.at[2]]
  const det = nx * ez - ex * nz
  if (Math.abs(det) < 1) return null
  const u = (nx * dz - nz * dx) / det
  return u > 0 && u < 1 ? (ex * dz - ez * dx) / det : null
}
/** Nobody drives between him and whoever looks after him: the side of the road next to its own on which it is clear of him and of both lines
 * of sight, from its front to its rear (`ends`); or as far over as the road goes. */
function clears(s: State, r: Racer, here: number, his: number, ends: readonly [number, number], wide: number, room: number, inCone: boolean): number {
  const [front, rear] = ends.map((x) => (inCone ? [EYE.inCone, 0] : [EYE.round, -EYE.round]).map((round) => lineOfSight(s, here + x, round) ?? his))
  const right = Math.max(his, rear[0]) + wide, left = Math.min(his, rear[1]) - wide
  const all = [left, right].filter((x) => Math.abs(x) < room + 0.4)
  if (inCone && Math.abs(left) < room + 0.4) return left
  // Far enough behind him there is room between the two.
  if (!inCone && front[0] - front[1] > wide * 2) all.push((front[0] + front[1]) / 2)
  return all.length ? all.reduce((a, b) => (Math.abs(b - r.side) < Math.abs(a - r.side) ? b : a)) : r.side > his ? room : -room
}

/** The wind of one that goes past close shoves the cheese; one that hits it tips it over. */
function pass(r: Racer, w: World, s: State, off: number, wide: number): void {
  r.seen = true
  if (s.ride.kind !== 'wheel') return
  const c = frameOf(r), right: V3 = [Math.sin(s.ride.yaw), 0, Math.cos(s.ride.yaw)]
  const way = Math.sign((s.ride.at[0] - c.o[0]) * right[0] + (s.ride.at[2] - c.o[2]) * right[2]) || 1
  say(s, 'whoosh', 1, c.o, clamp(r.v / 12))
  if (Math.abs(off) < wide + 0.55 && r.v > 4) {
    beginFall(w, s, 'squash')
    r.hit = 40
    r.spin = 0.8 * way
  } else if (Math.abs(off) < wide + 2.2) knock(s, s.ride, way * 0.55 * clamp(r.v / 10))
}
/** The great jump, from the lip on: how long it takes is known when it begins. */
function leaves(r: Racer): void {
  const y = heightOf(GAP.from - 0.01, r.side)
  let [h, v, s, t] = [y, r.v * 0.36, GAP.from, 0]
  while (t < 4 && (s < GAP.to || h > heightOf(s, r.side))) {
    v -= G * DT
    h += v * DT
    s += r.v * DT
    t += DT
  }
  Object.assign(r, { fly: 0, air: t, y, vy: r.v * 0.36 })
}
function flies(r: Racer, s: State): void {
  r.vy -= G * DT
  r.y += r.vy * DT
  r.gone += r.v * DT
  r.turn += 9 * DT
  r.fly = Math.min(1, r.fly! + DT / r.air)
  const here = placeOf(r)
  if (here < GAP.to || r.y > heightOf(here, r.side)) return
  say(s, 'land', 1, frameOf(r).o, 0.7, r.who)
  Object.assign(r, { fly: null, y: 0, vy: 0 })
}
