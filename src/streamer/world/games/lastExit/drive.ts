// The road: how the tower feels the car, what comes off it, and the storm behind.
import { atIn, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, wrap } from '../../../roll/math'
import { say } from '../../ride'
import { frameOf, speedOf } from '../../ride/cars'
import type { Car, Input, State, World } from '../../types'
import { drop, stepDropped } from './drop'
import type { Trip } from './state'
import { stepStorm } from './storm'
import { jolt, stepTower, tall } from './tower'
import { ROOF } from './wagon'
import { along, at, GAP } from './way'

const DT = 1 / 60

/** How the tower is pulled by what the car does, in this tick. */
export function stepLoad(r: Trip, s: State) {
  const c = s.ride as Car, { was, tower } = r
  const turn = wrap(c.yaw - was.yaw) / DT
  const side = clamp(-c.v * turn, -20, 20), fore = clamp((c.v - was.v) / DT, -16, 16)
  // A kerb, a landing, something hit: it feels all of them.
  if (Math.abs(r.off) > 5 !== Math.abs(was.off) > 5 && !c.air && Math.abs(c.v) > 4) jolt(tower, 7 * Math.sign(r.off))
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick === s.tick; i--) {
    const m = s.moments[i]!
    if (m.kind === 'land') jolt(tower, m.power * 12 * (Math.abs(c.roll) > 0.03 ? Math.sign(c.roll) : Math.sign(tower.lean) || 1))
    if (m.kind === 'bump') jolt(tower, 4 + m.power * 9 * (Math.sign(tower.lean) || 1))
  }
  const told = stepTower(tower, { side, fore, air: c.air > 8 })
  if (told === 'slips') say(s, 'slips', 2, c.at, 1, tower.tip > 0 ? 'right' : 'left')
  if (told === 'saved') say(s, 'save', 2, c.at)
  if (told === 'falls') {
    const top = tower.up.pop()!
    const [x, y, z] = speedOf(c), out = Math.sign(tower.lean) * 5
    const lean = (tower.lean * Math.PI) / 180, high = tall(tower) + top.tall
    const from = atIn(frameOf(c), [ROOF[0], ROOF[1] + Math.cos(lean * 1.8) * high, Math.sin(lean * 1.8) * high])
    drop(r, top.id, from, [x * 0.8 + Math.sin(c.yaw) * out, y + 2.5, z * 0.8 + Math.cos(c.yaw) * out], s.tick)
    say(s, 'lost', 2, from, 1, top.id)
  }
  r.hangV += ((tower.tip - r.hang) * 120 - r.hangV * 15) * DT
  r.hang += r.hangV * DT
  r.was = { yaw: c.yaw, v: c.v, off: r.off, air: c.air }
}

/** The storm comes, takes, is hit on the nose. */
export function chased(r: Trip, s: State) {
  const c = s.ride as Car, { tower, boot, storm } = r
  const did = stepStorm(storm, { x: c.at[0], way: r.way, left: tower.up.length + boot.packed.length, tick: s.tick })
  if (did === 'bites') say(s, 'bites', 2, c.at)
  if (did === 'takes') {
    const top = tower.up.pop() ?? boot.packed.pop()
    if (top) {
      const from = atIn(frameOf(c), 'tall' in top ? [ROOF[0], ROOF[1] + tall(tower) + top.tall, 0] : [-4, 2.6, 0])
      drop(r, top.id, from, [0, 0, 0], s.tick, s.tick)
      say(s, 'taken', 2, from, 1, top.id)
    }
  }
  if (did === 'bonk') {
    r.bag = s.tick
    say(s, 'handbag', 4, c.at)
    c.v += 8
    c.push = 1
  }
  if (did === 'pushes') say(s, 'nudge', 2, c.at)
  if (storm.mood === 'pushes') c.v = Math.max(c.v, 8)
}

/** The keys as the car gets them: hands off, and it keeps to its lane a little; pushed by the storm it steers itself. */
export function hands(r: Trip, s: State, input: Input): Input {
  const c = s.ride as Car
  if (input.lean || c.air) return input
  const pushed = r.storm.mood === 'pushes' && !input.drive
  const off = wrap(at(r.way + 4 + Math.abs(c.v) * 0.5).yaw - c.yaw)
  const back = Math.abs(r.off) > 4 || pushed ? r.off * 0.05 : 0
  const want = clamp((-off + -back) * (pushed ? 3 : 1.1), -1, 1) * (pushed ? 1 : 0.35)
  return c.v > 4 && Math.abs(off) < (pushed ? 2 : 0.5) ? { ...input, lean: want } : input
}

export function stepDrive(r: Trip, s: State, w: World) {
  const c = s.ride as Car
  Object.assign(r, along(c.at[0], c.at[2], r.way))
  stepLoad(r, s)
  chased(r, s)
  stepDropped(r, w, s.tick)
  // The wind comes up out of the canyon and carries them.
  if (c.air && r.way > GAP.from - 1 && r.way < GAP.to + 1) c.vy += 5 * DT
}
export type { V3 }
