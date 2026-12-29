// What happens on the way: the stop at the filling station, the sneeze before the jump, the jump, and the family once over in it.
import type { V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../../roll/math'
import { say } from '../../ride'
import type { Car, Input, State } from '../../types'
import { LOO, STOP } from './desert'
import type { Trip } from './state'
import { goOf, setGo } from './drive'
import { roundOf } from './goods'
import { has, sense } from './odd'
import { at, beside, GAP } from './way'

const car = (s: State) => s.ride as Car

/** The stop, in seconds since Mom pulled the handbrake: it stands; the kid is out; in the loo; flush; back in; and off. */
export const WAIT = { stands: 1.25, out: 1.6, in: 3.2, flush: 6.3, comes: 6.8, back: 8.2, slam: 8.45, goes: 8.9, /** From here on one sees it from in front. */ cut: 1.05 }

/** In the round with the cake it is the storm that needs to go: how far it is behind the loo by now, 0 to 1. */
export const awayOf = (r: Trip, tick: number): number => {
  if (r.phase !== 'wait' || r.stopped || roundOf(r.level).goes !== 'storm') return 0
  const t = (tick - r.since) / 60
  return ease((t - WAIT.out) / 1.1) * (1 - ease((t - WAIT.comes) / 1.1))
}

/** Is it time to pull it? The car comes to stand under the canopy. */
export const pulls = (r: Trip, s: State): boolean => (has(s, 'stopEverySecond') && r.stopped && s.tick - r.since > 150 && r.way < GAP.from - 90) || (!r.stopped && r.way > STOP - goOf(s) * WAIT.stands * 0.52 && r.way < STOP + 12)

/** One tick of standing there. True when they go on. */
export function stepWait(r: Trip, s: State, input: Input): boolean {
  const c = car(s), t = (s.tick - r.since) / 60
  if (t < WAIT.stands) {
    const u = 1 - t / WAIT.stands
    setGo(s, Math.min(goOf(s), r.brake * u))
    c.side *= 0.9
    c.yaw = wrap(c.yaw + clamp(wrap(at(r.way + 3).yaw + (sense(s) < 0 ? Math.PI : 0) - r.off * 0.03 - c.yaw), -0.02, 0.02))
  } else c.v = c.side = 0
  // One second later the kid needs to go again (the bug stopEverySecond): then behind the next cactus.
  if (r.stopped) return again(r, s, t)
  // It waits on the line of the forecourt and looks at the sky.
  const line = c.at[0] - 14
  if (r.storm.mood !== 'waits') Object.assign(r.storm, { mood: 'waits', since: s.tick })
  r.storm.x += clamp(line - r.storm.x, -1.4, 0.55)
  r.storm.reach *= 0.9
  const now = (at_: number) => Math.round(at_ * 60) === s.tick - r.since
  if (now(0.02)) say(s, 'handbrake', 2, c.at)
  if (now(WAIT.stands)) say(s, 'quiet', 1, c.at)
  if (now(WAIT.in)) say(s, 'loo.shut', 1, kidAt(WAIT.in))
  // One hears it on the tin.
  if (roundOf(r.level).goes === 'storm' && t > WAIT.in && t < WAIT.flush - 0.4 && s.tick % 9 === 0) say(s, 'drip', 1, kidAt(WAIT.in))
  if (now(WAIT.flush)) say(s, 'flush', 2, kidAt(WAIT.in))
  if (now(WAIT.comes)) say(s, 'loo.open', 1, kidAt(WAIT.in))
  if (now(WAIT.slam)) say(s, 'door', 2, c.at)
  if (input.squeak && !r.keys.squeak && t > WAIT.in && t < WAIT.flush) say(s, 'hears', 3, kidAt(WAIT.in))
  if (t < WAIT.goes) return false
  r.stopped = true
  setGo(s, 9)
  c.push = 1.2
  Object.assign(r.storm, { mood: 'comes', since: s.tick })
  say(s, 'roar', 4, c.at)
  return true
}
const AGAIN = 2.9
function again(r: Trip, s: State, t: number): boolean {
  if (s.tick - r.since === 2) {
    r.again++
    say(s, 'again', 2, s.ride.at)
  }
  r.storm.x = Math.min(r.storm.x, s.ride.at[0] - 24)
  if (t < AGAIN) return false
  setGo(s, 11)
  return true
}
/** The same, behind the next cactus. */
export function bushAt(from: V3, right: V3, t: number): V3 {
  const u = Math.sin(clamp((t - 0.9) / (AGAIN - 1.1)) * Math.PI) ** 0.6
  return [from[0] + right[0] * (2.6 + u * 6), from[1] + Math.abs(Math.sin(t * 15)) * 0.3, from[2] + right[2] * (2.6 + u * 6)]
}
/** How much farther than usual it is from the car to the loo: whoever has stopped on the wrong side of the road is looked at from so much
 * farther away. */
export const spread = (r: Trip): number => clamp(1 - r.off / LOO.off, 0.85, 1.9)
/** Where the kid runs: out of the car, to the loo, and back. */
export function kidAt(t: number, from: V3 = beside(STOP - 1, 2.6)): V3 {
  const door = beside(LOO.way, LOO.off - 2.2)
  const u = t < WAIT.flush ? ease((t - WAIT.out) / (WAIT.in - WAIT.out)) : 1 - ease((t - WAIT.comes) / (WAIT.back - WAIT.comes))
  const hop = Math.abs(Math.sin(t * 15)) * 0.35 * Number(u > 0.01 && u < 0.99)
  return [mix(from[0], door[0], u), mix(from[1], door[1], u) + hop, mix(from[2], door[2], u)]
}

/** The jump over the canyon. `flip` counts the family's turns. */
const JUMP = { sneeze: GAP.from - 42, least: 20, gets: 22.5, lift: 5, once: 1.65 }
export function stepJump(r: Trip, s: State, input: Input) {
  const c = car(s)
  // Too slow for it: the storm gets dust up its nose.
  if (r.way > JUMP.sneeze && r.way < GAP.from && goOf(s) < JUMP.least && !r.sneezed) {
    r.sneezed = s.tick
    say(s, 'sneeze', 4, c.at)
  }
  if (r.sneezed && r.way < GAP.from + 1) {
    if (goOf(s) < JUMP.gets) setGo(s, goOf(s) + 26 / 60)
    c.push = 0.2
    r.storm.x = Math.max(r.storm.x, c.at[0] - 20)
  }
  const over = r.way > GAP.from - 1.5 && r.way < GAP.to + 14
  if (!over || !c.air) {
    if (r.jump && !c.air && r.way > GAP.to - 4) land(r, s)
    return
  }
  if (!r.jump) {
    r.jump = { tick: s.tick, flips: 0, from: 0, dir: 0 }
    say(s, 'jump', 4, c.at)
  }
  const j = r.jump
  c.vy += JUMP.lift / 60
  // Nobody falls into it.
  setGo(s, Math.max(goOf(s), 17))
  c.side *= 0.96
  if (r.way > GAP.to - 12 && c.at[1] < at(GAP.to + 2).y + 1.5) c.vy = Math.max(c.vy, 6)
  const drive = Math.sign(input.drive ?? 0)
  if (drive && drive !== Math.sign(r.keys.drive) && !j.dir) {
    j.dir = -drive
    j.from = s.tick
  }
  // It flies as a dart does, and comes down on its wheels.
  const path = Math.atan2(c.vy, Math.max(6, goOf(s))) * 0.55 * sense(s)
  let pitch = path
  if (j.dir) {
    const u = clamp((s.tick - j.from) / 60 / JUMP.once)
    pitch += j.dir * Math.PI * 2 * (u * 0.7 + ease(u) * 0.3)
    if (u >= 1) {
      j.flips++
      j.dir = 0
      say(s, 'over', 5, c.at, j.flips)
    }
  }
  c.pitch = wrap(pitch)
  c.roll *= 0.9
  c.spin = [0, 0, 0]
  c.yaw = wrap(c.yaw + clamp(wrap(at(GAP.to + 10).yaw + (sense(s) < 0 ? Math.PI : 0) - r.off * 0.02 - c.yaw), -0.012, 0.012))
}
function land(r: Trip, s: State) {
  const c = car(s)
  // Not quite round yet: the last bit goes by itself.
  if (r.jump!.dir) {
    r.jump!.flips++
    say(s, 'over', 5, c.at, r.jump!.flips)
  }
  c.pitch = c.roll = 0
  r.landed = r.landed || s.tick
  r.jump = null
  say(s, 'landed', 3, c.at)
}
