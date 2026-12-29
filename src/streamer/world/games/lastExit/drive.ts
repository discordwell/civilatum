// The road: how the tower feels the car, what comes off it, and the storm behind.
import { atIn, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, wrap } from '../../../roll/math'
import { say } from '../../ride'
import { frameOf, speedOf } from '../../ride/cars'
import type { Car, Input, State, World } from '../../types'
import { drop, stepDropped } from './drop'
import type { Trip } from './state'
import { STORM, stepStorm } from './storm'
import { danger, jolt, middle, stepTower, tall } from './tower'
import { ROOF } from './wagon'
import { sense } from './odd'
import { roadOf, roundOf } from './goods'
import { roomAt } from './road'
import { along, FROM, LONG } from './way'

const DT = 1 / 60
const CHORD = [-15, -12, -8, -5, 0, 4, 7, 12, 16]
/** How fast it goes along the road, whichever way round it stands; and the same set. */
export const goOf = (s: State) => (s.ride as Car).v * sense(s)
export const setGo = (s: State, v: number) => { (s.ride as Car).v = v * sense(s) }

/** How the tower is pulled by what the car does, in this tick. */
export function stepLoad(r: Trip, s: State) {
  const c = s.ride as Car, { was, tower } = r
  const turn = wrap(c.yaw - was.yaw) / DT
  const side = clamp(-c.v * turn, -20, 20), fore = clamp((c.v - was.v) / DT, -16, 16)
  // A kerb, a landing, something hit: it feels all of them.
  if (Math.abs(r.off) > 5 !== Math.abs(was.off) > 5 && !c.air && Math.abs(c.v) > 4) jolt(tower, (r.way < FROM.bridge && !r.chase ? 7 : 3) * Math.sign(r.off))
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick === s.tick; i--) {
    const m = s.moments[i]!
    if (m.kind === 'land') jolt(tower, m.power * 12 * (Math.abs(c.roll) > 0.03 ? Math.sign(c.roll) : Math.sign(tower.lean) || 1))
    if (m.kind === 'bump') jolt(tower, 4 + m.power * 9 * (Math.sign(tower.lean) || 1))
  }
  const told = stepTower(tower, { side, fore, air: c.air > 8 })
  // The piano plays the chord of the lean: low on the left, high on the right.
  if (tower.up.some((l) => l.id === 'piano')) {
    const key = Math.round(tower.lean / 5)
    if (key !== r.key && Math.abs(tower.leanV) > 4) for (const [i, up] of [0, 4, 7].entries()) if (i < 1 + Math.abs(key) / 2) say(s, 'note', 1, c.at, 0.5, `bar:${60 + CHORD[Math.max(0, Math.min(8, key + 4))]! + up}`)
    r.key = key
  }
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
  c.load = tower.up.length ? { n: tower.up.length, high: middle(tower), lean: (tower.lean * Math.PI) / 180, leanV: (tower.leanV * Math.PI) / 180, danger: danger(tower) } : null
  r.hangV += ((tower.tip - r.hang) * 120 - r.hangV * 15) * DT
  r.hang += r.hangV * DT
  r.was = { yaw: c.yaw, v: c.v, off: r.off, air: c.air }
}

/** The storm comes, takes, is hit on the nose. */
export function chased(r: Trip, s: State) {
  const c = s.ride as Car, { tower, boot, storm } = r
  const did = stepStorm(storm, { x: c.at[0], way: r.way, left: tower.up.length + boot.packed.length, tick: s.tick, idle: r.idle, nearer: roundOf(r.level).nearer })
  if (did === 'bites') say(s, 'bites', 2, c.at)
  if (did === 'takes') {
    // One thing off the roof, and then out of the boot, so that there is still something up there that leans.
    const top = (storm.took < 2 || !boot.packed.length ? tower.up.pop() : null) ?? boot.packed.pop() ?? tower.up.pop()
    if (top) {
      const from = atIn(frameOf(c), 'tall' in top ? [ROOF[0], ROOF[1] + tall(tower) + top.tall, 0] : [-4, 2.6, 0])
      drop(r, top.id, from, [0, 0, 0], s.tick, s.tick)
      say(s, 'taken', 2, from, 1, top.id)
    }
  }
  if (did === 'bonk') {
    r.bag = s.tick
    say(s, 'handbag', 4, c.at)
    setGo(s, goOf(s) + 8)
    c.push = 1
  }
  if (did === 'pushes') say(s, 'nudge', 2, c.at)
  if (did === 'shoves') {
    say(s, 'shoved', 3, c.at)
    setGo(s, Math.max(goOf(s), STORM.flings))
    c.push = 1
  }
  if (storm.mood === 'pushes') setGo(s, Math.max(goOf(s), STORM.pushes))
  // It has them by the tail, and there is no getting away.
  if (storm.mood === 'bites') setGo(s, Math.min(goOf(s), Math.max(7, goOf(s) - 0.5)))
}

/** The keys as the car gets them: hands off, and it keeps to its lane a little; pushed by the storm it steers itself. */
export function hands(r: Trip, s: State, input: Input): Input {
  const c = s.ride as Car, k = sense(s), v = goOf(s)
  // Backwards, D is still to the right on the screen.
  if (input.lean || c.air) return k < 0 ? { ...input, lean: -(input.lean ?? 0) } : input
  const pushed = (r.storm.mood === 'pushes' && !input.drive) || r.storm.mood === 'bites'
  const off = wrap(roadOf(r).at(r.way + 4 + Math.abs(v) * 0.5).yaw - (k < 0 ? c.yaw + Math.PI : c.yaw))
  const back = Math.abs(r.off) > 4 || pushed ? r.off * 0.05 : 0
  const want = clamp((-off + -back) * (pushed ? 3 : 1.1), -1, 1) * (pushed ? 1 : 0.35) * k * (s.bugs.includes('steerInverted') ? -1 : 1)
  return v > 4 && Math.abs(off) < (pushed ? 2 : 0.5) ? { ...input, lean: want } : input
}

/** Standing: the tower comes to rest, and what fell goes on falling. */
export function stepRest(r: Trip, s: State, w: World) {
  const c = s.ride as Car
  Object.assign(r, along(c.at[0], c.at[2], r.way))
  stepLoad(r, s)
  stepDropped(r, w, s.tick)
}

/** Where the car is. Far from the road it does not count how far along it is: from there it will be put back. */
export function where(r: Trip, s: State) {
  const c = s.ride as Car, p = roadOf(r).along(c.at[0], c.at[2], r.way)
  r.off = p.off
  if (Math.abs(p.off) < 30) r.way = p.way
  // Whatever threw it: nothing is thrown faster than this.
  c.v = clamp(c.v, -46, 46)
  c.side = clamp(c.side, -30, 30)
  c.vy = clamp(c.vy, -70, 66)
}

/** How far its nose and its wheels stick out from its middle, how fast a rail turns it, radians a second, and how many seconds before it is there. */
const LED = { nose: 3.95, wide: 1.6, turns: 4, soon: 0.1 }
/** Along a rail: it takes the nose round, so that whoever holds W and steers too late slides along it and goes on. */
export function led(r: Trip, s: State) {
  const c = s.ride as Car, k = sense(s), room = roomAt(r.chase ? LONG - r.way : r.way)
  if (!room || c.air > 6 || s.input.drive * k <= 0) return
  const side = Math.sign(r.off) || 1, out = wrap(roadOf(r).at(r.way + 2).yaw - (k < 0 ? c.yaw + Math.PI : c.yaw)) * side
  if (out < 0.02 || out > 2.2 || Math.abs(r.off) + Math.sin(out) * (LED.nose + Math.max(0, goOf(s)) * LED.soon) + Math.cos(out) * LED.wide < room - 0.15) return
  c.yaw = wrap(c.yaw + side * Math.min(out, LED.turns * DT))
}

export function stepDrive(r: Trip, s: State, w: World) {
  where(r, s)
  led(r, s)
  stepLoad(r, s)
  chased(r, s)
  stepDropped(r, w, s.tick)
  unstick(r, s)
}

/** Off the road and stuck: somebody has to push. One heave, and they are back on it. */
export function unstick(r: Trip, s: State) {
  const c = s.ride as Car
  r.idle = Math.abs(c.v) < 9 && !s.input.drive ? r.idle + 1 : 0
  if (s.tick % 30 === 0) {
    const moved = Math.hypot(c.at[0] - r.seen[0], c.at[2] - r.seen[1])
    r.stuck = Math.abs(r.off) > (roomAt(r.chase ? LONG - r.way : r.way) ?? 16) + 1 || (moved < 1.2 && Math.abs(r.off) > 5.5) || (moved < 1.2 && (r.storm.mood === 'pushes' || !!s.input.drive)) ? r.stuck + 1 : 0
    r.seen = [c.at[0], c.at[2]]
    if (r.stuck > 3) heave(r, s)
  }
}

function heave(r: Trip, s: State) {
  const { at, beside } = roadOf(r), c = s.ride as Car, to = beside(r.way + 9, 0, 0.4), far = Math.hypot(to[0] - c.at[0], to[2] - c.at[2])
  // High enough to come over a rail.
  const t = (roomAt(r.chase ? LONG - r.way : r.way) ? 1.5 : 1.1) + far / 45
  r.stuck = 0
  // From too far away nobody can throw a car: it comes down out of the sky.
  if (far > 45) {
    c.at = beside(r.way + 5, 0, 7)
    c.yaw = at(r.way + 5).yaw + (sense(s) < 0 ? Math.PI : 0)
    Object.assign(c, { v: 7 * sense(s), side: 0, vy: 0, pitch: 0, roll: 0, spin: [0, 0, 0], air: 2 })
    return void say(s, 'heave', 3, c.at)
  }
  const v: V3 = [(to[0] - c.at[0]) / t, (to[1] - c.at[1]) / t + 8 * t, (to[2] - c.at[2]) / t]
  c.at = [c.at[0], c.at[1] + 0.3, c.at[2]]
  c.yaw = at(r.way).yaw + (sense(s) < 0 ? Math.PI : 0)
  const [cy, sy] = [Math.cos(c.yaw), Math.sin(c.yaw)]
  Object.assign(c, { v: v[0] * cy - v[2] * sy, side: v[0] * sy + v[2] * cy, vy: v[1], pitch: 0, roll: 0, spin: [0, 0, 0], air: 2 })
  say(s, 'heave', 3, c.at)
}
