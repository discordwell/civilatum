import type { Car, Floor, Input, State, V3, World } from '../types'
import { windAt } from './air'
import { struck, type Near } from './bodies'
import { DT, move, type Felt, type Road } from './carbody'
import { afterwards, oddly } from './carbugs'
import { CARS, frameOf, speedOf, turnsOf } from './cars'
import { groundAt, touching } from './ground'
import { say } from './moments'
import { breathes, walks } from './ox'
import { mount } from './rails'
import { DEEP, rises, swims } from './swims'
import { throwOut } from './thrown'
import { waterAt } from './water'

export { newCar } from './cars'
export { stepThrown } from './thrown'

/** What a car says in `s.moments`, and what its `power` tells: 0 to 1 where nothing else is said. */
export const CAR_SAYS = {
  hop: 'how high it meant it', land: 'how hard', slide: 'its tail is out', push: 'it straightens and shoots off: 0.5 after orange sparks, 1 after white ones',
  flip: 'it came down on its wheels: how many times it went round, `what` over, back or round',
  bump: 'into something, how hard', trampoline: 'how hard', splash: 'into the water, how hard', shakes: 'and out of it: like a wet dog', roof: 'it lies there and rocks', flop: 'and is back on its wheels',
  leap: 'out of the water, where there is only a wall: how high',
  tired: 'the ox stands still and looks at you', hya: 'he runs again',
  thrown: 'he flies out', oof: 'he comes down, how hard', flew: 'he sits: `power` is how far he flew, in metres', fetched: 'he is in his seat again',
  honk: 'the horn sticks', wheels: 'all four have come off', wheelsBack: 'and are on again', gone: 'the floor is gone', sky: 'it falls out of the sky',
  floats: 'gravity has quit', apart: 'it is all over the place', whole: 'and in one piece', spins: 'like a top', space: 'it has bounced out of the air',
} as const

/** How each floor holds a car, and how much of its speed it leaves it. */
const HOLDS: Partial<Record<Floor, readonly [grip: number, fast: number]>> = {
  grass: [0.8, 0.86], dirt: [0.72, 0.95], sand: [0.5, 0.72], mud: [0.38, 0.6], ice: [0.07, 1], metal: [0.85, 1], paper: [0.8, 1], glass: [0.45, 1],
}

/** One tick of driving. `near` are the bodies of everybody awake; the still world is `w.solid`. */
export function stepCar(w: World, s: State, c: Car, key: Required<Input>, near: readonly Near[]): void {
  if (s.slick?.length) s.slick = s.slick.filter((p) => s.tick < p.till)
  const k = CARS[c.model]
  const before = speedOf(c)
  const [grip, fast] = HOLDS[c.floor] ?? [1, 1]
  const road: Road = { ...roadOf(w, s, near), grip: grip * gripAt(s, c.at), fast: fast * (c.pulled?.fast ?? 1), hauls: !!c.bug.drips, claws: c.floor === 'ice' ? CLAWS : 0 }

  let input: Input = c.pulled?.aside ? { ...key, lean: Math.max(-1, Math.min(1, key.lean + c.pulled.aside)) } : key
  if (c.model === 'wagon') input = breathes(s, c, input)
  if (s.bugs.length) input = oddly(w, s, c, input, road)
  if (w.airs.length) blown(w, s, c)
  if (!c.bug.hole) rises(w, c)
  const felt = move(c, input, road)
  walks(c, road)
  if (s.bugs.length) afterwards(w, s, c, felt, key)
  spins(s, c, felt, input.drive ?? 0, road.claws ?? 0)
  tell(w, s, c, felt)
  swims(w, s, c, felt, input.drive ?? 0, near)

  // Straight into something that does not give: the car stops and he does not. Rubber gives.
  const nose = frameOf(c).x
  const wall = felt.knocks.find((t) => t.floor !== 'rubber' && t.hard > k.crash && t.n[1] < 0.6 && t.n[0] * nose[0] + t.n[1] * nose[1] + t.n[2] * nose[2] < -0.7)
  if (wall) return throwOut(s, c, before, wall)
  mount(w, s, c)
}

/** Of its pull, on ice. */
const CLAWS = 0.55
/** Against a wall with his foot down: after so many ticks it bucks, once in so many, so hard, m/s and radians a second: its heels go up. It hops where it is
 * and never back: what he pushes against may be something he gets over by and by. */
const BUCKS = { after: 18, every: 34, up: 1.5, rolls: 2.2, nods: -0.6 }

/** Where it does not get on its wheels spin; and at something that does not give it bucks like a dog at a door. */
function spins(s: State, c: Car, felt: Felt, drive: number, claws: number) {
  if (c.model === 'wagon') return
  const b = c.bug, k = CARS[c.model]
  const pushes = drive !== 0 && felt.against * Math.sign(drive) > 0.75 && Math.abs(c.v) < 3
  // It has let go of the wall for a moment, with its own buck.
  b.pushes = pushes ? (b.pushes ?? 0) + 1 : drive && Math.abs(c.v) < 3 ? Math.max(0, (b.pushes ?? 0) - 0.5) : 0
  const against = b.pushes > BUCKS.after
  const ice = claws && !c.air ? Math.abs(drive) * Math.max(0, 1 - (c.v * Math.sign(drive)) / (k.top * 0.8)) : 0
  c.slip = (c.slip ?? 0) + ((against ? 1 : ice) - (c.slip ?? 0)) * 0.12
  if (against && !c.air && s.tick % BUCKS.every === 0) {
    const side = s.tick % (BUCKS.every * 2) ? 1 : -1
    // The more it bounces the less: else it hops up onto it.
    c.vy += BUCKS.up * Math.max(0, 1 - k.bounce * 2.4)
    c.spin = [c.spin[0] + side * BUCKS.rolls, c.spin[1], c.spin[2] + Math.sign(drive) * BUCKS.nods]
    c.dent = Math.max(c.dent, 0.55)
  }
  if (!b.pushes) delete b.pushes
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
      const g = groundAt(w, near, x, from, z)
      if (y === null || y - DEEP > from) return g
      const top = y - DEEP + Math.sin(s.tick * DT * 2.1 + x * 0.3 + z * 0.2) * 0.12
      return g && g.y > top ? g : { y: top, n: [0, 1, 0], floor: g?.floor ?? 'sand', wet: true }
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
