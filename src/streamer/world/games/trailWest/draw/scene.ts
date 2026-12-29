import { atIn, dice, dot, sub, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, ease, wrap } from '../../../../roll/math'
import { at, lathe, line, puff } from '../../../../roll/props/kit'
import { frameOf } from '../../../ride/cars'
import type { Car, Shot, State } from '../../../types'
import { aboard, pegFrame } from '../crew'
import { ROUND } from '../float'
import { HOUR, LOOKS, WEST } from '../game'
import { flight } from '../leaps'
import { drift, TINT, WATER } from '../course'
import { ducks, sagOf } from '../river'
import type { Ox, Run } from '../run'
import { HEARD } from '../road'
import { fatOf, FLAT, flatOf, SEAT, seats } from '../tower'
import { bridge, first, haul, lamp, porch, shopBeside } from './crowd'
import { daisies, daisyOf } from './daisy'
import { goods } from './goods'
import { mouse } from './mouse'
import { calm, COATS, fish, ox, type OxPose } from './ox'
import { peg } from './peg'
import { wagon } from './wagon'
import { bubbles, crest, foam, rock, spray, streaks, weeds } from './water'

// The whole picture of a tick, out of the run and nothing else.

export const GROUND: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
/** Which way each of them sits on the one below: some look at the river, some at you. */
const FACES = [0, 0, 0.14, Math.PI - 0.5, -0.16, Math.PI + 0.45, 0.2, 1.35, 0]
const faces = (o: Ox): number => (o.no > 1 ? FACES[o.no % FACES.length]! : 0)
const coatOf = (o: Ox): number => (o.no - 1) % COATS.length
/** Him, as he stands about. */
const self = (r: Run, o: Ox): OxPose => ({ ...calm(coatOf(o)), daisy: o.no === 1, fat: fatOf(r, o) })
const stand = (o: V3, yaw: number, pitch = 0): Frame => at({ ...GROUND, o }, [0, 0, 0], yaw, 0, pitch)

/** Turned to a point: to the left and up, from a head at the front of `f`. */
function to(f: Frame, eye: V3): readonly [number, number] {
  const d = sub(eye, atIn(f, [1.6, 1.2, 0]))
  const [x, y, z] = [dot(d, f.x), dot(d, f.y), dot(d, f.z)]
  return [Math.atan2(-z, x), Math.atan2(y, Math.hypot(x, z))]
}
/** He turns his head to a point, `u` of the way. */
function looks(p: OxPose, f: Frame, eye: V3, u: number): void {
  if (u <= 0) return
  const [turn, nod] = to(f, eye)
  p.turn += (clamp(turn, -2.3, 2.3) - p.turn) * u
  p.nod += (clamp(nod, -0.7, 0.7) - p.nod) * u
}
/** Up and down, now and then a rest. */
const chew = (now: number, no: number): number => ((now + no * 71) % 400 < 290 ? 0.5 + 0.5 * Math.sin((now + no * 31) / 8) : 0)

/** He on his box. The painter lets him through whatever stands before him, so only he is in here. */
export const hero = (r: Run, s: Sink, st: State, shot: Shot): void => {
  // Under water, and on the way there and back, nobody sees him.
  if (Math.cos((st.ride as Car).roll) > 0.3) mouse(s, frameOf(st.ride as Car), st, r, shot)
}

export function draw(r: Run, s: Sink, st: State, shot: Shot): void {
  const c = st.ride as Car
  const f = frameOf(c)
  const eye = shot.at as V3
  // Somebody lives in there. Nobody has ever asked.
  const t = st.tick % 700
  wagon(s, f, c, sagOf(r), SEAT[0], t < 330 || (t % 190) < 7 ? null : Math.sin(t / 23) > 0 ? 1 : -1)
  const round = r.now === 'floats' ? r.float.round : null
  const lean = r.now === 'floats' && !round ? r.float.a : 0
  const places = seats(r, f, sagOf(r))
  goods(s, f, r, st.tick)
  if ((r.goods?.n ?? 0) > 1) shopBeside(s, f)
  tower(r, s, st, places, eye, lean)
  for (const o of r.oxen) if (o.where !== 'rides') loose(r, s, st, o, places.at(-1)!.o, eye)
  people(r, s, st, f, eye, lean)
  daisies(s, r, st.tick, shot)
  porch(s, r, st.tick, c.at)
  first(s, r, st.tick, c.at)
  bridge(s, r, st.tick)
  river(r, s, st, c, f, round?.t ?? null)
}

/** Those who sit on the roof. */
function tower(r: Run, s: Sink, st: State, places: readonly Frame[], eye: V3, lean: number): void {
  const now = st.tick
  const round = r.now === 'floats' ? r.float.round : null
  const duck = flatOf(r)
  r.tower.forEach((k, i) => {
    const o = r.oxen[k]!
    const seat = at(places[i]!, [0, 0, 0], faces(o))
    const p = self(r, o)
    p.sit = 1
    p.chew = chew(now, o.no)
    p.turn = 0.25 * Math.sin(now / 47 + o.no * 2)
    if (o.no === 7 || o.no === 12) p.eyes = 0
    // The higher he sits, the sooner he looks down to see how far it is.
    const worry = ease((Math.abs(lean) * (0.7 + 0.12 * i) - 0.3) / 0.25) * (o.no === 1 || o.no === 7 ? 0 : 1)
    if (worry > 0) {
      const side = Math.sign(lean) * (dot(seat.z, places[i]!.z) > 0 ? 1 : -1)
      p.turn += (-side * 1.1 - p.turn) * worry
      p.nod += (-0.6 - p.nod) * worry
      p.eyes = worry > 0.5 ? 2 : p.eyes
      p.ears = worry
    }
    // It hangs there. Everybody looks at you.
    if (round && round.t < ROUND.falls) {
      looks(p, seat, eye, ease((round.t - 3 - i * 2) / 7))
      p.eyes = o.no === 1 ? 1 : 2
      p.ears = 1
    }
    if (duck) {
      p.flat = duck
      p.nod = 0.12 * duck
      p.ears = 0
      p.eyes = o.no === 1 ? 1 : 2
    }
    ox(s, seat, p, o.press + FLAT * duck)
  })
}

/** Those who pull, wait, leap, or have been left behind. */
function loose(r: Run, s: Sink, st: State, o: Ox, roof: V3, eye: V3): void {
  const c = st.ride as Car
  const now = st.tick
  const p = self(r, o)
  p.chew = chew(now, o.no)
  if (o.where === 'leaps') {
    const u = clamp(o.t / o.long)
    const goal = o.goal === 'top' ? roof : o.at
    const face = o.goal === 'dry' ? o.turn : o.turn + wrap(c.yaw + (o.goal === 'top' ? faces(o) : 0) - o.turn) * ease(u)
    p.out = Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.5
    p.sit = o.goal === 'top' ? ease((u - 0.7) / 0.3) : o.goal === 'yoke' ? 1 - ease(u / 0.4) : o.goal === 'bridge' ? 1 : 0
    p.eyes = o.no === 1 ? 1 : 2
    p.ears = 1
    return ox(s, stand(flight(o, goal), face, (o.goal === 'bridge' ? 0.15 : 0.5) * Math.cos(u * Math.PI)), p)
  }
  if (o.where === 'pulls') {
    p.gait = r.gait * 1.15 + o.no * 1.3
    p.stride = clamp(Math.abs(c.v) / 7)
    if (r.hop > 0.05) p.out = clamp(r.hop * 1.5)
    const f = stand(o.at, o.yaw)
    // stopEverySecond: that is enough. He sits.
    if ((r.goods?.n ?? 0) > 8) p.sit = 1
    if (o.no === 1) wishes(r, st, p, f, eye)
    else p.turn = 0.2 * Math.sin(now / 60 + o.no)
    if (r.now === 'west') looks(p, f, eye, ease((r.t - WEST.look - o.no * 5) / 14))
    ox(s, f, p)
    if (o.no < 4) reins(s, f, c)
    return
  }
  if (o.where === 'bridge') p.sit = 1
  // Whoever waits looks at the wagon as soon as he sees it; whoever was left behind looks after it.
  const f = stand(o.at, o.yaw)
  const far = Math.hypot(o.at[0] - c.at[0], o.at[2] - c.at[2])
  // They are waiting. For whom? For you.
  if (o.where === 'waits' && !o.d && r.now === 'sits' && r.t > 90) looks(p, f, eye, ease((r.t - 90 - o.no * 4) / 12))
  else looks(p, f, [c.at[0], c.at[1] + 5, c.at[2]], ease((46 - far) / 8))
  if (o.where === 'waits' && far < 30) p.ears = 1
  ox(s, f, p)
}

/** What Greg wants, one sees in his head before he does it. */
function wishes(r: Run, st: State, p: OxPose, f: Frame, eye: V3): void {
  p.turn = 0.12 * Math.sin(st.tick / 50)
  if (r.now === 'looks') {
    const { t } = r
    p.turn = 0
    p.nod = -0.55
    p.ears = 0.5
    const you = ease((t - LOOKS.you) / 12) - ease((t - LOOKS.water) / 10) + ease((t - LOOKS.sure) / 8)
    looks(p, f, eye, clamp(you))
    if (t > LOOKS.sure) p.eyes = 2
    return
  }
  if (r.fuel <= 0) {
    p.tongue = true
    p.nod = -0.25
  }
  if (r.hour >= 12) p.eyes = 0
  const heard = r.heard ? st.tick - r.heard : 999
  if (heard < HEARD) {
    p.ears = 1
    p.eyes = 1
    return looks(p, f, eye, ease(heard / 16) * ease((HEARD - heard) / 14))
  }
  if (r.flower) {
    const { eats, t } = r.flower
    p.ears = 1
    looks(p, f, flowerAt(r), ease(t / 14))
    if (eats) {
      p.nod = -0.3 + 0.35 * Math.sin(eats / 5)
      p.chew = 0.5 + 0.5 * Math.sin(eats / 3)
    }
    return
  }
  // He has stood for a while, or it has not begun: he looks back at you.
  const back = r.off ? ease((r.idle - 200) / 20) * (1 - ease((r.idle - 480) / 20)) : ease((st.tick - 60) / 20)
  looks(p, f, eye, back)
}
const flowerAt = (r: Run): V3 => {
  const { x, z } = daisyOf(r.flower!.i)
  return [x, 4.5, z]
}

function reins(s: Sink, f: Frame, c: Car): void {
  const hand = atIn(frameOf(c), [4.3, 5.1, 0])
  for (const side of [-1, 1]) line(s, GROUND, atIn(f, [2, 2.5, side * 0.5]), [hand[0], hand[1], hand[2] + side * 0.2], 0.045, TINT.black, 4)
}

function people(r: Run, s: Sink, st: State, f: Frame, eye: V3, lean: number): void {
  const now = st.tick
  // Greg is tired. They pull.
  if (r.round.tired && r.now === 'road' && !r.across) return haul(s, r, f, now, (st.ride as Car).v)
  const round = r.now === 'floats' ? r.float.round : null
  // The sun has jumped: they look up. Greg flies over them: they duck.
  const up = clamp(1 - ((now % HOUR) - 40) / 20) * (now > HOUR && now < 13 * HOUR ? 1 : 0)
  const greg = r.oxen[0]!
  const duck = greg.where === 'leaps' && greg.goal === 'top' ? 0.5 : ducks(r) * 0.5
  aboard(r.pegs).forEach((p, i) => {
    const g = pegFrame(f, p, i, lean, r.room)
    const [turn] = to(g, eye)
    const seen = round && round.t < ROUND.falls ? ease((round.t - 4) / 6) : r.now === 'west' ? ease((r.t - WEST.look - 30 - p.who * 3) / 10) : 0
    const away = p.z > 0 ? -0.5 : 0.5
    const h = at(g, [0, 0, 0], away * Math.abs(p.z) + (clamp(turn, -3, 3) - away) * seen, 0, 0.5 * up)
    const airs = p.h > 0.15 ? 1 : 0
    peg(s, h, p.who, { fear: Math.max(round ? seen : 0, airs, Math.abs(lean) > 0.55 ? 1 : 0), blink: (now + p.who * 37) % 190 < 6, squash: duck })
    if (r.hour >= 12) lamp(s, h)
    // The rope he hangs on.
    if (Math.abs(p.z) > 0.7 && !round) line(s, GROUND, atIn(g, [0, 0.75, 0]), atIn(f, [(i - 1.5) * 1.8 - 1.2, 5, 0]), 0.05, TINT.black, 4)
    for (let k = 0; k < p.fish; k++) fish(s, at(h, [0, 1.5 + k * 0.26, 0], 0.7 + k), 0.75, 0.5 * Math.sin(now / 4 + k))
    if (p.wet > 40) drips(s, g.o, now, p.who, p.wet / 200)
  })
  for (const p of r.pegs) if (p.where === 'swims') {
    const q = drift.at(p.d, p.u)
    peg(s, stand([q.x, WATER - 0.55 + 0.15 * Math.sin(now / 7), q.z], q.yaw), p.who)
    foam(s, [q.x, 0, q.z], q.yaw, 0.8, 0.5, Math.floor(now / 8))
  }
}

function river(r: Run, s: Sink, st: State, c: Car, f: Frame, t: number | null): void {
  const now = st.tick
  if (c.at[0] > 170 || c.at[0] < -150) return
  streaks(s, now, 60 + (r.now === 'floats' ? r.float.d : 0))
  const sunk = r.now === 'floats' && st.bugs.includes('riverFloor')
  for (const k of r.float.rocks) if (!sunk) rock(s, k.d, k.u, now)
  for (const k of r.float.waves) if (k.u !== null) crest(s, k.d, k.u, k.side, now)
  for (const k of r.splashes) spray(s, k, now)
  if (r.now !== 'floats') return
  const mid = atIn(f, [0, 1.95, 0])
  if (sunk) return wading(s, r, f, now)
  const deep = t !== null && t > ROUND.falls && t < ROUND.under
  if (c.at[1] < WATER - 0.6 || t !== null) foam(s, mid, c.yaw, 4.9 + (deep ? 0.4 : 0), 2.5 + 1.4 * Math.abs(Math.sin(c.roll)), Math.floor(now / 9))
  if (t !== null && t > ROUND.falls - 6 && t < ROUND.under + 10) bubbles(s, mid, c.yaw, t)
  if (r.pegs.some((p) => p.wet > 60)) r.tower.forEach((k, i) => drips(s, atIn(f, [SEAT[0], SEAT[1] + 1 + i * 1.5, 0]), now, 11 + k, 1))
}

/** riverFloor: things grow there, everybody has bubbles, and fish look in. */
function wading(s: Sink, r: Run, f: Frame, now: number): void {
  bubbles(s, atIn(f, [0, 2, 0]), 0, now)
  weeds(s, r.float.d, now)
  // One looks at him, and a few who were going there anyway.
  const round = now / 50
  fish(s, at(f, [4.6 + Math.cos(round) * 2.4, 6.6 + 0.3 * Math.sin(now / 13), -1.2 + Math.sin(round) * 2.6], -round - Math.PI / 2), 1.7, 0.5 * Math.sin(now / 4))
  for (let i = 0; i < 5; i++) {
    const p = drift.at(r.float.d + 34 - ((now * (0.03 + 0.01 * i) + i * 11) % 38), (i % 2 ? 1 : -1) * (4.4 + 0.5 * i))
    fish(s, stand([p.x, -5.4 + 0.8 * i + 0.3 * Math.sin(now / 20 + i), p.z], p.yaw + Math.PI), 1.3, 0.5 * Math.sin(now / 5 + i))
  }
  aboard(r.pegs).forEach((p, i) => {
    const g = pegFrame(f, p, i, 0, r.room)
    for (let k = 0; k < 4; k++) {
      const age = (now / 110 + k / 4 + i * 0.21) % 1
      const big = 0.12 + 0.26 * age
      const o = at(g, [0.4, 1.9 + age * 3.6, 0.35 * Math.sin(age * 9 + i)])
      if (o.o[1] < WATER) puff(s, o, [big, big, big], TINT.white, 6)
    }
  })
}

/** Water runs off him. */
function drips(s: Sink, o: V3, now: number, seed: number, much: number): void {
  for (let i = 0; i < 7 * much; i++) {
    const age = (now / 34 + dice(i + seed * 13)) % 1
    const q: V3 = [o[0] + (dice(i * 3 + seed) - 0.5) * 2.6, o[1] - 4.5 * age * age + 0.4, o[2] + (dice(i * 7 + seed) - 0.5) * 2.6]
    if (q[1] > WATER) lathe(s, { ...GROUND, o: q }, [[0, 0.1], [0.34, 0.02]], TINT.ice, 4)
  }
}
