// What happens on the way: the stop at the filling station, the sneeze before the jump, the jump, and the family once over in it.
import type { V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../../roll/math'
import { say } from '../../ride'
import type { Car, Input, State } from '../../types'
import { LOO, STOP } from './desert'
import type { Trip } from './state'
import { at, beside, GAP } from './way'

const car = (s: State) => s.ride as Car

/** The stop, in seconds since Mom pulled the handbrake: it stands; the kid is out; in the loo; flush; back in; and off. */
export const WAIT = { stands: 1.25, out: 1.6, in: 3.2, flush: 6.3, comes: 6.8, back: 8.2, slam: 8.45, goes: 8.9, /** From when to when one sees it from in front. */ cut: 1.05, uncut: 8.6 }

/** Is it time to pull it? The car comes to stand under the canopy. */
export const pulls = (r: Trip, s: State): boolean => !r.stopped && r.way > STOP - car(s).v * WAIT.stands * 0.52 && r.way < STOP + 12

/** One tick of standing there. True when they go on. */
export function stepWait(r: Trip, s: State, input: Input): boolean {
  const c = car(s), t = (s.tick - r.since) / 60
  if (t < WAIT.stands) {
    const u = 1 - t / WAIT.stands
    c.v = Math.min(c.v, r.brake * u)
    c.side *= 0.9
    c.yaw = wrap(c.yaw + clamp(wrap(at(r.way + 3).yaw - r.off * 0.03 - c.yaw), -0.02, 0.02))
  } else c.v = c.side = 0
  // It waits on the line of the forecourt and looks at the sky.
  const line = c.at[0] - 14
  if (r.storm.mood !== 'waits') Object.assign(r.storm, { mood: 'waits', since: s.tick })
  r.storm.x += clamp(line - r.storm.x, -1.4, 0.55)
  r.storm.reach *= 0.9
  const now = (at_: number) => Math.round(at_ * 60) === s.tick - r.since
  if (now(0.02)) say(s, 'handbrake', 2, c.at)
  if (now(WAIT.stands)) say(s, 'quiet', 1, c.at)
  if (now(WAIT.in)) say(s, 'loo.shut', 1, kidAt(WAIT.in))
  if (now(WAIT.flush)) say(s, 'flush', 2, kidAt(WAIT.in))
  if (now(WAIT.comes)) say(s, 'loo.open', 1, kidAt(WAIT.in))
  if (now(WAIT.slam)) say(s, 'door', 2, c.at)
  if (input.squeak && !r.keys.squeak && t > WAIT.in && t < WAIT.flush) say(s, 'hears', 3, kidAt(WAIT.in))
  if (t < WAIT.goes) return false
  r.stopped = true
  c.v = 9
  c.push = 1.2
  Object.assign(r.storm, { mood: 'comes', since: s.tick })
  say(s, 'roar', 4, c.at)
  return true
}
/** Where the kid runs: out of the car, to the loo, and back. */
export function kidAt(t: number): V3 {
  const from = beside(STOP - 1, 2.6), door = beside(LOO.way, LOO.off - 2.2)
  const u = t < WAIT.flush ? ease((t - WAIT.out) / (WAIT.in - WAIT.out)) : 1 - ease((t - WAIT.comes) / (WAIT.back - WAIT.comes))
  const hop = Math.abs(Math.sin(t * 15)) * 0.35 * Number(u > 0.01 && u < 0.99)
  return [mix(from[0], door[0], u), mix(from[1], door[1], u) + hop, mix(from[2], door[2], u)]
}

/** The jump over the canyon. `flip` counts the family's turns. */
const JUMP = { sneeze: GAP.from - 42, least: 20, gets: 22.5, lift: 5, once: 1.65 }
export function stepJump(r: Trip, s: State, input: Input) {
  const c = car(s)
  // Too slow for it: the storm gets dust up its nose.
  if (r.way > JUMP.sneeze && r.way < GAP.from && c.v < JUMP.least && !r.sneezed) {
    r.sneezed = s.tick
    say(s, 'sneeze', 4, c.at)
  }
  if (r.sneezed && r.way < GAP.from + 1) {
    if (c.v < JUMP.gets) c.v += 26 / 60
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
  c.v = Math.max(c.v, 17)
  c.side *= 0.96
  if (r.way > GAP.to - 12 && c.at[1] < at(GAP.to + 2).y + 1.5) c.vy = Math.max(c.vy, 6)
  const drive = Math.sign(input.drive ?? 0)
  if (drive && drive !== Math.sign(r.keys.drive) && !j.dir) {
    j.dir = -drive
    j.from = s.tick
  }
  // It flies as a dart does, and comes down on its wheels.
  const path = Math.atan2(c.vy, Math.max(6, c.v)) * 0.55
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
  c.yaw = wrap(c.yaw + clamp(wrap(at(GAP.to + 10).yaw - r.off * 0.02 - c.yaw), -0.012, 0.012))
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
