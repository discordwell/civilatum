import type { Car, Floor, Input, State, V3, World } from '../types'
import { windAt } from './air'
import { struck, type Near } from './bodies'
import { DT, move, type Felt, type Road } from './carbody'
import { afterwards, oddly } from './carbugs'
import { CARS, frameOf, speedOf, turnsOf } from './cars'
import { groundAt, touching } from './ground'
import { say } from './moments'
import { mount } from './rails'
import { throwOut } from './thrown'
import { waterAt } from './water'

export { newCar } from './cars'
export { stepThrown } from './thrown'

/** What a car says in `s.moments`, and what its `power` tells: 0 to 1 where nothing else is said. */
export const CAR_SAYS = {
  hop: 'how high it meant it', land: 'how hard', slide: 'its tail is out', push: 'it straightens and shoots off: 0.5 after orange sparks, 1 after white ones',
  flip: 'it came down on its wheels: how many times it went round, `what` over, back or round',
  bump: 'into something, how hard', trampoline: 'how hard', splash: 'into the water', roof: 'it lies there and rocks', flop: 'and is back on its wheels',
  tired: 'the ox stands still and looks at you', hya: 'he runs again',
  thrown: 'he flies out', oof: 'he comes down, how hard', flew: 'he sits: `power` is how far he flew, in metres', fetched: 'he is in his seat again',
  honk: 'the horn sticks', wheels: 'all four have come off', wheelsBack: 'and are on again', gone: 'the floor is gone', sky: 'it falls out of the sky',
  floats: 'gravity has quit', apart: 'it is all over the place', whole: 'and in one piece', spins: 'like a top', space: 'it has bounced out of the air',
} as const

/** How each floor holds a car, and how much of its speed it leaves it. */
const HOLDS: Partial<Record<Floor, readonly [grip: number, fast: number]>> = {
  grass: [0.8, 0.86], dirt: [0.72, 0.95], sand: [0.5, 0.72], mud: [0.38, 0.6], ice: [0.07, 1], metal: [0.85, 1], paper: [0.8, 1], glass: [0.45, 1],
}
/** Afloat: how deep it lies, and how it goes. */
const AFLOAT = { deep: 1, grip: 0.22, fast: 0.32 }

/** One tick of driving. `near` are the bodies of everybody awake; the still world is `w.solid`. */
export function stepCar(w: World, s: State, c: Car, key: Required<Input>, near: readonly Near[]): void {
  if (s.slick?.length) s.slick = s.slick.filter((p) => s.tick < p.till)
  const k = CARS[c.model]
  const before = speedOf(c)
  const [grip, fast] = HOLDS[c.floor] ?? [1, 1]
  const road: Road = { ...roadOf(w, s, near), grip: grip * gripAt(s, c.at), fast: fast * (c.pulled?.fast ?? 1) }
  const y = waterAt(w, c.at[0], c.at[2])
  const wet = y !== null && c.at[1] < y - 0.35 && (w.solid.under(c.at[0], y, c.at[2])?.y ?? -99) < y - AFLOAT.deep
  if (wet) {
    if (!c.bug.wet) say(s, 'splash', 3, c.at, Math.min(1, -c.vy / 14 + 0.2))
    Object.assign(road, { grip: AFLOAT.grip, fast: AFLOAT.fast })
  }
  c.bug.wet = wet ? 1 : 0

  let input: Input = c.pulled?.aside ? { ...key, lean: Math.max(-1, Math.min(1, key.lean + c.pulled.aside)) } : key
  if (c.model === 'wagon') input = ox(s, c, input)
  if (s.bugs.length) input = oddly(w, s, c, input, road)
  if (w.airs.length) blown(w, s, c)
  const felt = move(c, input, road)
  if (s.bugs.length) afterwards(w, s, c, felt, key)
  tell(w, s, c, felt)

  // Straight into something that does not give: the car stops and he does not. Rubber gives.
  const nose = frameOf(c).x
  const wall = felt.knocks.find((t) => t.floor !== 'rubber' && t.hard > k.crash && t.n[1] < 0.6 && t.n[0] * nose[0] + t.n[1] * nose[1] + t.n[2] * nose[2] < -0.7)
  if (wall) return throwOut(s, c, before, wall)
  mount(w, s, c)
}

/** How much of their grip the tyres have left at this spot: somebody may have spilled something. */
export function gripAt(s: State, at: V3): number {
  let grip = 1
  for (const p of s.slick ?? []) if (s.tick < p.till && Math.hypot(p.at[0] - at[0], p.at[2] - at[2]) < p.r && Math.abs(p.at[1] - at[1]) < 1.5) grip = Math.min(grip, p.grip)
  return grip
}

/** The world as a car asks for it, with the water to float on. */
export function roadOf(w: World, s: State, near: readonly Near[]): Road {
  return {
    under(x, from, z) {
      const y = waterAt(w, x, z)
      if (y === null || y - AFLOAT.deep > from) return groundAt(w, near, x, from, z)
      const g = groundAt(w, near, x, from, z)
      const top = y - AFLOAT.deep + Math.sin(s.tick * DT * 2.1 + x * 0.3 + z * 0.2) * 0.12
      return g && g.y > top ? g : { y: top, n: [0, 1, 0], floor: g?.floor ?? 'sand' }
    },
    touch: (at, r) => touching(w, near, at, r),
    ray: w.solid.ray,
  }
}

/** A gust pushes it, the lighter and the higher the more. */
function blown(w: World, s: State, c: Car) {
  const [x, y, z] = windAt(w, s, c.at)
  if (!x && !y && !z) return
  const k = (0.5 / (0.5 + CARS[c.model].mass)) * (c.air ? 2 : 1) * DT * 2
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw)
  c.v += (x * cy - z * sy) * k
  c.side += (x * sy + z * cy) * k
  c.vy += y * k
}

/** The ox: he trots until he has had enough. Then he stands and looks at you. E makes him run, and he remembers it. */
function ox(s: State, c: Car, key: Input): Input {
  const fast = Math.abs(c.v) / CARS.wagon.top
  if (c.bug.rests) {
    c.bug.rests--
    c.breath = Math.min(1, c.breath + DT / 3.2)
    return { ...key, drive: Math.abs(c.v) > 0.5 ? -Math.sign(c.v) * 0.6 : 0, jump: false }
  }
  if (key.squeak && !c.bug.hya) {
    c.push = Math.max(c.push, 1.1)
    c.breath -= 0.24
    say(s, 'hya', 2, c.at)
  }
  c.bug.hya = key.squeak ? 1 : 0
  c.breath = Math.min(1, c.breath + (key.drive && fast > 0.5 ? -DT / 17 : DT / 7))
  if (c.breath <= 0) {
    c.breath = 0
    c.bug.rests = 130
    say(s, 'tired', 3, c.at)
  }
  return key
}

function tell(w: World, s: State, c: Car, felt: Felt) {
  if (felt.hopped) say(s, 'hop', 1, c.at, Math.min(1, felt.hopped / 3))
  if (felt.landed && felt.up > 10) say(s, 'land', felt.landed > 12 ? 2 : 1, c.at, Math.min(1, felt.landed / 18))
  if (felt.landed && felt.up > 20) {
    const [flip, twirl] = turnsOf(c)
    if (flip) say(s, 'flip', 2 + flip, c.at, flip, c.trick[0] > 0 ? 'back' : 'over')
    if (twirl) say(s, 'flip', 1 + twirl, c.at, twirl, 'round')
  }
  if (felt.thrown > 5) say(s, 'trampoline', 2, c.at, Math.min(1, felt.thrown / 20))
  if (felt.slid) say(s, 'slide', 1, c.at)
  if (felt.pushed) say(s, 'push', 1 + felt.pushed, c.at, felt.pushed / 2)
  if (c.over === 12) say(s, 'roof', 2, c.at)
  if (felt.flopped) say(s, 'flop', 2, c.at)
  let hard = 0
  for (const t of felt.knocks) {
    if (t.who) struck(w, s, t.who, Math.max(0, t.hard))
    // The ground counts when it is not the wheels that come down on it.
    if ((t.n[1] < 0.75 || c.air > 0) && t.hard > hard) hard = t.hard
  }
  // One bump, not one a tick while it scrapes along.
  if (hard > 2 && s.tick - (c.bug.bumped ?? -99) > 9) {
    c.bug.bumped = s.tick
    say(s, 'bump', hard > 9 ? 3 : 1, felt.knocks[0].at, Math.min(1, hard / 20))
  }
}
