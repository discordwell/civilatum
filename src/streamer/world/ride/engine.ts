import { rememberAct } from '../hero/cue'
import { stepCarried } from '../isle/pocket'
import type { Input, State, World } from '../types'
import { stepUnasked } from '../unasked'
import { bodiesNear } from './bodies'
import { blinked, stepBody } from './body'
import { stepCar } from './car'
import { stepCast } from './cast'
import { stepFall } from './fall'
import { stepHang } from './hang'
import { stepHats } from './hats'
import { stepLoose } from './loose'
import { minds } from './mind'
import { say } from './moments'
import { stepRail } from './rails'
import { regards } from './regard'
import { keepSafe, stepPlace } from './safe'
import { rounded } from './state'
import { edgeOf, stepWheel } from './wheel'

// The rules of the open world: a pure step at 60 ticks a second. The state is plain JSON; the same world, seed and keys give
// the same run. Who is called when is all that is decided here, and everybody writes only what is his:
//
//   the ride    a fall, a rail, his paws on an edge, or his own wheel or car: `s.ride`, `s.fall`, `s.rail`, `s.hang`
//   loose       what was knocked about: `s.loose`; it may knock back
//   the cast    everybody awake: his own part of `s.cast`, and whatever he does to the others
//   his hats    `s.hats`, `s.sway`, `s.found`
//   carried     `s.gifts`, `s.carry`: what sticks in his cheese, and what it asks of the ride in the next tick
//   where he is `s.place`, `s.safe`
//
// A game's own rules (`Game.step`) come after all of this.

export { create } from './state'
export type { Begin } from './state'

export function step(w: World, s: State, input: Input = {}): void {
  if (s.act || s.acting) rememberAct(s)
  // What the arrow has cut out of the world is not there for anybody.
  w.solid.heed?.(s.cuts)
  s.tick++
  rounded(w, s)
  // A puddle dries wherever he is by then: whoever spilled it may be asleep.
  if (s.slick?.some((p) => s.tick >= p.till)) s.slick = s.slick.filter((p) => s.tick < p.till)
  const was = s.input
  const squeaked = !!input.squeak && !was.squeak
  const now = (s.input = { drive: input.drive ?? 0, lean: input.lean ?? 0, jump: !!input.jump, squeak: !!input.squeak })
  if (squeaked) say(s, 'squeak', 1, s.ride.at)
  const near = bodiesNear(w, s)
  // Somebody else has him in his hands: a machine, the sky, a crane.
  // Somebody else has taken him off it: the sky, a folder in the pause, a cannon.
  if (s.hang && (s.held !== 'hang' || s.fall)) {
    s.hang = null
    if (s.held === 'hang') s.held = null
  }
  if (s.hang) stepHang(w, s, was)
  else if (!s.held) ridden(w, s, now, near)
  // A moment in which everybody holds his breath.
  if (s.frozen) s.frozen--
  else {
    stepLoose(w, s, near)
    stepCast(w, s, squeaked)
  }
  if (s.unasked) stepUnasked(w, s)
  stepHats(w, s)
  stepCarried(w, s, squeaked)
  stepPlace(w, s)
  keepSafe(w, s)
  // Whoever has given him a new wheel in this tick has not thought of it: one picture showed it with a piece missing.
  rounded(w, s)
}

function ridden(w: World, s: State, now: Required<Input>, near: ReturnType<typeof bodiesNear>): void {
  const was = s.ride.v
  moved(w, s, now, near)
  if (s.ride.kind !== 'wheel' || s.fall || s.hang) return
  stepBody(s.ride, now, edgeOf(s, s.ride), was)
  regards(w, s, s.ride, now)
  if (w.map.level) minds(s, s.ride, now)
  blinked(s.ride)
}

function moved(w: World, s: State, now: Required<Input>, near: ReturnType<typeof bodiesNear>): void {
  if (s.fall) stepFall(w, s, near)
  else if (s.rail) stepRail(w, s, now, near)
  else if (s.ride.kind === 'wheel') stepWheel(w, s, s.ride, now, near)
  else stepCar(w, s, s.ride, now, near)
}
