// What is broken about Last Exit, each a switch on `s.bugs`, seen at once, and one can still play on. The car's own are in
// ride/carbugs.ts; here they meet the family.
import { along, atIn, box, FLOATS, hex, mul, tube, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { at, lathe, metal, puff, tau } from '../../../roll/props/kit'
import { umbrella } from '../../../roll/props'
import { grandma, kid, mom } from '../../cast'
import { INK, write } from '../../signs'
import { say } from '../../ride'
import type { Actor, Body, Car, State } from '../../types'
import { CHURCH, STOP } from './desert'
import { drop } from './drop'
import { awake } from './folk'
import type { Trip } from './state'
import { newStorm } from './storm'
import { speak } from './talk'
import { danger } from './tower'
import { at as wayAt, beside, FROM, GAP } from './way'

/** All that this game can show, and what the engine does to any car. Left out: fuelBackwards, riverFloor, gatesShuffled, timerHours, scoreNegative, everythingKickflip; and gravityQuits and spinForever, which wait for a flip that is landed. */
export const OWN = ['familyCubes', 'grandmaRoof', 'dogDriving', 'cargoYeet', 'familyInTrunk', 'tapeBall', 'fogWall', 'stormAhead', 'rainUp', 'stopEverySecond', 'treeTrampoline', 'cloudsFall'] as const
export const CARS_OWN = ['fallThrough', 'wheelsOff', 'hornStuck', 'steerInverted', 'cameraStuck', 'reverseOnly', 'hugeCar', 'iceRoad', 'bounceDoubles', 'landingExplodes'] as const

export const has = (s: State, bug: string) => s.bugs.includes(bug)
/** He drives it all backwards, and all look the storm in the face: -1, else 1. */
export const sense = (s: State) => (has(s, 'reverseOnly') ? -1 : 1)

/** The wall of fog has other places to be: seconds that it stands there, and that it is gone, and in which it comes and goes. */
const FOG = { stays: 15, gone: 11, soft: 1.3 }
/** How thick it stands now, 0 to 1. For the whole drive it was three and a half minutes of grey, and a stranger took that for the game (2026-12-29). */
export function fogNow(r: Trip, s: State, tick = s.tick): number {
  if (!has(s, 'fogWall') || r.phase !== 'drive') return 0
  const t = (tick / 60) % (FOG.stays + FOG.gone)
  return clamp(Math.min(t, FOG.stays - t) / FOG.soft)
}

/** What the bugs remember. */
export interface Odd {
  /** A hard knock costs a door: which one (1 to 4), when, and which one has tape on it now. */
  door: { i: number; tick: number } | null
  taped: number
  /** tapeBall: bands round the car, three each time. */
  wraps: number
  yeeted: boolean
  /** Grandma has come off the roof: where she stands, waving. */
  gran: V3 | null
  /** stormAhead: where it stands, how often it has spat them out, and when last. */
  wall: number
  spat: number
  spits: number
  braked: boolean
  horn: boolean
}
export const newOdd = (): Odd => ({ door: null, taped: 0, wraps: 0, yeeted: false, gran: null, wall: wayAt(330).x, spat: -999, spits: 0, braked: false, horn: false })

/** Seconds until the door is back, with a cross of tape on it. */
const TAPES = 3

export function stepOdd(r: Trip, s: State) {
  const o = r.odd, c = s.ride as Car, drives = r.phase === 'drive', here = s.moments.filter((m) => m.tick === s.tick)
  // With the ball of tape a small knock will do.
  const least = has(s, 'tapeBall') ? 0.1 : 0.34
  const hard = here.find((m) => (m.kind === 'bump' && m.power > least) || (m.kind === 'land' && m.power > least * 2.5 && !r.landed))
  if (hard && drives && !o.door) {
    o.door = { i: 1 + ((s.tick * 7) % 4), tick: s.tick }
    say(s, 'door.off', 2, c.at)
  }
  if (o.door && s.tick - o.door.tick > TAPES * 60) {
    o.taped = o.door.i
    o.door = null
    if (has(s, 'tapeBall')) o.wraps += 3
    say(s, 'taped', 2, c.at)
  }
  if (has(s, 'hornStuck') && drives && !o.horn && s.tick - r.since > 100) o.horn = speak(r, s, 'horn')
  if (!drives) return
  if (has(s, 'cargoYeet') && !o.yeeted && s.tick - r.since > 14) yeet(r, s)
  if (has(s, 'grandmaRoof') && !o.gran && r.way > 200 && (c.air > 9 || here.some((m) => m.kind === 'land'))) {
    o.gran = beside(r.way + 4, 3.4)
    say(s, 'gran.off', 4, o.gran)
    speak(r, s, 'gran.off')
  }
  if (has(s, 'dogDriving') && !o.braked && r.way > CHURCH - 34) {
    c.v = Math.min(c.v, Math.max(2, c.v - 0.5))
    if (r.way > CHURCH - 16) o.braked = true
  }
  if (has(s, 'treeTrampoline') && !c.air) for (const w of ALONG) {
    const p = beside(w, 17.5)
    if (Math.hypot(p[0] - c.at[0], p[2] - c.at[2]) < 3.2) {
      c.vy = 21
      c.air = 2
      say(s, 'trampoline', 4, c.at)
    }
  }
  if (has(s, 'stormAhead')) ahead(r, s)
  // On ice it goes where it went, and only by and by where the road does.
  if (has(s, 'iceRoad') && !c.air && Math.abs(r.off) < 7) {
    c.side *= 0.988
    c.yaw += clamp(Math.atan2(Math.sin(wayAt(r.way + 7).yaw - c.yaw), Math.cos(wayAt(r.way + 7).yaw - c.yaw)), -1, 1) * 0.02
    if (c.v < 11) c.v += 2.4 / 60
  }
}
const ALONG = Array.from({ length: 11 }, (_, i) => FROM.desert + 6 + i * 41)

/** Roof and boot go off like a toaster. */
function yeet(r: Trip, s: State) {
  const c = s.ride as Car, f = turned(c.at, c.yaw)
  r.odd.yeeted = true
  const all = [...r.tower.up.map((l) => l.id), ...r.boot.packed.map((p) => p.id)]
  r.tower.up = []
  r.boot.packed = []
  all.forEach((id, i) => {
    const u = i / all.length
    const v: V3 = [f.x[0] * (13 + u * 26) + f.z[0] * Math.sin(i * 2.4) * 5, 11 + Math.sin(i * 3.1) * 4, f.x[2] * (13 + u * 26) + f.z[2] * Math.sin(i * 2.4) * 5]
    drop(r, id, atIn(f, [-1 - (i % 3), 4.8 + i * 0.4, 0]), v, s.tick)
  })
  say(s, 'yeet', 5, c.at)
  speak(r, s, 'yeet')
}

/** It stands on the road and comes towards them, swallows them, and spits them out farther back. In the end it has had enough of them. */
function ahead(r: Trip, s: State) {
  const o = r.odd, c = s.ride as Car
  // Nothing comes from behind.
  Object.assign(r.storm, newStorm(-900))
  if (o.spits > 2) return
  if (o.wall - c.at[0] < 130) o.wall -= 5 / 60
  if (s.tick - o.spat < 24 || c.at[0] < o.wall - 7) return
  o.spits++
  o.spat = s.tick
  const back = o.spits > 2 ? 24 : -150, way = Math.max(14, r.way + back)
  const p = beside(way, 0, 9)
  c.at = p
  c.yaw = wayAt(way).yaw
  Object.assign(c, { v: 13, side: 0, vy: 2, pitch: 0, roll: 0, spin: [0, 0, 0], air: 4 })
  r.way = way
  o.wall = wayAt(way + 215).x
  say(s, 'spat', 5, c.at)
  speak(r, s, 'spat')
}

/** Which of them are in the picture now. */
export function showing(r: Trip, s: State): string[] {
  const c = s.ride as Car, o = r.odd, d = r.phase === 'drive', sits = r.phase !== 'pack' && !r.stopped_, b = c.bug
  const seen: Record<string, boolean> = {
    familyCubes: r.phase !== 'end' || !r.stopped_, grandmaRoof: true, dogDriving: sits, cargoYeet: o.yeeted, familyInTrunk: sits, tapeBall: o.wraps > 0,
    fogWall: fogNow(r, s) > 0.5 || r.phase === 'out', stormAhead: d && (o.wall - c.at[0] < 260 || s.tick - o.spat < 120), rainUp: true, stopEverySecond: r.again > 0, treeTrampoline: s.moments.some((m) => m.kind === 'trampoline' && s.tick - m.tick < 90),
    cloudsFall: d && r.way > 40, hornStuck: d, steerInverted: d && Math.abs(c.steer) > 0.25 && Math.abs(c.v) > 4, reverseOnly: d && Math.abs(c.v) > 2, iceRoad: d && Math.abs(c.side) > 2.5, hugeCar: sits, cameraStuck: d && r.way > 40,
    fallThrough: !!b.hole, wheelsOff: c.lost.length > 0, bounceDoubles: !!b.spent || c.vy > 12, landingExplodes: c.burst > 0,
  }
  return s.bugs.filter((id) => seen[id])
}

// ---- what one sees of them

const grey = hex(0xb9bdc6), edge = hex(0x8a8f9c)
const NAMES = { mom: 'MOM', kid: 'KID', grandma: 'GRANDMA' } as const
/** One of them as nobody has drawn them yet. It sticks out through the roof, and leans and talks as ever. */
export function cube(s: Sink, f: Frame, who: keyof typeof NAMES, talk: number, tick: number) {
  const g = at(f, [0, 2.95 + talk * 0.16, 0], 0, 0, Math.sin(tick * 0.4) * 0.03 * talk), r = who === 'kid' ? 0.72 : 0.9
  box(s, g, [r, r, r], grey)
  for (const k of [-1, 1]) for (const j of [-1, 1]) {
    box(s, at(g, [k * r, j * r, 0]), [0.03, 0.03, r], edge)
    box(s, at(g, [k * r, 0, j * r]), [0.03, r, 0.03], edge)
    box(s, at(g, [0, k * r, j * r]), [r, 0.03, 0.03], edge)
  }
  for (const [yaw, side] of [[0, 0], [Math.PI, 0], [Math.PI / 2, 0], [-Math.PI / 2, 0]] as const) write(s, at(g, [Math.sin(yaw) * (r + 0.02), side, Math.cos(yaw) * (r + 0.02)], yaw), NAMES[who], { high: who === 'grandma' ? 0.3 : 0.5, wide: r * 1.8, colour: INK, seed: 2, lines: 1 })
}
/** Grandma as she comes out of the box: arms out. */
export const tee = (s: Sink, f: Frame, wave = 0) => grandma(s, f, { tee: 1 - wave * 0.4, wave } as never)

/** Mom, the kid and Grandma lie where the luggage lies, sideways, and talk on through the back window. */
export function packedFamily(s: Sink, body: Frame, talks: (who: string) => number, tick: number) {
  const lie = (y: number, z: number, k: number, flip: number): Frame => {
    const f = at(body, [-3.72, y, z], Math.PI, 0, 0), g = at(f, [0, 0, 0], 0, (tau / 4) * flip)
    return { o: g.o, x: [g.x[0] * k, g.x[1] * k, g.x[2] * k], y: [g.y[0] * k, g.y[1] * k, g.y[2] * k], z: [g.z[0] * k, g.z[1] * k, g.z[2] * k] }
  }
  const look = Math.sin(tick / 60) * 0.3
  mom(s, lie(2.05, 1.35, 0.82, 1), { talk: talks('mom'), look, live: awake(tick, 'mom') })
  kid(s, lie(2.85, -1.2, 0.86, -1), { talk: talks('kid'), look: -look, spin: tick / 60, live: awake(tick, 'kid') })
  grandma(s, lie(3.5, 1.3, 0.78, 1), { talk: talks('grandma'), look, live: awake(tick, 'grandma') })
}

/** Three bands each time; after the second time it is a ball of tape with a radio in it. */
export function wraps(s: Sink, body: Frame, n: number) {
  if (!n) return
  if (n >= 6) {
    puff(s, at(body, [0, 2.35, 0]), [5.3, 2.95, 3.3], metal, 18, 1)
    for (let i = 0; i < 9; i++) {
      const g = at({ o: atIn(body, [0, 2.35, 0]), x: mul(body.x, 5.4), y: mul(body.y, 3.03), z: mul(body.z, 3.38) }, [0, 0, 0], i * 0.7, i * 1.1)
      lathe(s, g, [[-0.07, 1], [0.07, 1]], i % 2 ? hex(0xb9c6d3) : hex(0x8496ab), 22, 1, 'none')
    }
    return
  }
  for (let i = 0; i < n; i++) {
    const x = -2.4 + i * 2.1 + Math.sin(i) * 0.2
    const ring = [[-1.86, 0.5], [-1.86, 4.3], [1.86, 4.3], [1.86, 0.5], [-1.86, 0.5]].map(([z, y], k) => atIn(body, [x + (k % 2) * 0.35, y!, z!]))
    tube(s, along(ring, () => 0.3, body.x, 0.12), { c: metal, segs: 5, stuff: 1 })
  }
}
/** The rain comes out of the road: Mom holds the umbrella out of the window, downwards. */
export const under = (s: Sink, body: Frame, tick: number) => umbrella(s, at(body, [1.1, 2.1, -2.3], 0, -Math.PI + 0.35 + Math.sin(tick * 0.07) * 0.05), 1)

/** hugeCar: all that was written since `from` is so many times bigger, from the point under the car. */
export function grown(s: Sink, from: number, foot: V3, k: number) {
  for (let i = from; i < s.n; i += FLOATS) for (let a = 0; a < 3; a++) s.data[i + a] = foot[a]! + (s.data[i + a]! - foot[a]!) * k
}

// ---- cloudsFall: lumps of the storm come down on the road, and stay there

interface Lumps { all: { way: number; off: number; tick: number; r: number }[] }
export const lumps: Actor<Lumps> = {
  id: 'lastExit.lumps', at: [0, 0, 0], wakes: 9000,
  begin: () => ({ all: [] }),
  step(me, s) {
    const r = s.game as Trip | null
    if (!r || !has(s, 'cloudsFall') || r.phase !== 'drive' || s.tick % 110 || r.way > GAP.from - 90 || Math.abs(r.way - STOP) < 70 || (r.way > FROM.climb - 40 && r.way < FROM.nothing)) return
    const k = s.tick / 110
    me.all.push({ way: r.way + 34 + Math.max(0, s.ride.v) * 1.5, off: Math.sin(k * 2.7) * 4.6, tick: s.tick, r: 1.5 + 0.7 * Math.abs(Math.sin(k * 5)) })
    if (me.all.length > 12) me.all.shift()
  },
  body(me): readonly Body[] {
    return me.all.map((l) => ({ shape: 'ball', f: turned(beside(l.way, l.off, l.r * 0.5), 0), half: [l.r, l.r, l.r], floor: 'cloud', bounce: 1.3 }))
  },
  draw(me, s, st) {
    for (const l of me.all) {
      const t = (st.tick - l.tick) / 60, u = clamp(t / 1.1), y = 60 * (1 - u * u) + l.r * 0.5, fat = u < 1 ? 0 : 0.35 * Math.exp(-(t - 1.1) * 5) * Math.cos((t - 1.1) * 18)
      const p = beside(l.way, l.off, y)
      for (const [x, h, z, q] of [[0, 0, 0, 1], [0.8, 0.2, 0.3, 0.7], [-0.7, 0.1, -0.4, 0.75], [0.1, 0.7, 0, 0.7]] as const)
        puff(s, turned([p[0] + x * l.r, p[1] + h * l.r, p[2] + z * l.r], x), [q * l.r * (1 + fat), q * l.r * (1 - fat), q * l.r * (1 + fat)], h > 0.5 ? hex(0x9890cb) : hex(0x686299), 10)
    }
  },
}
export { danger, ease }
