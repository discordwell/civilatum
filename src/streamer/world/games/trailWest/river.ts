import { add } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { frameOf } from '../../ride/cars'
import { say } from '../../ride/moments'
import { DT } from '../../ride/tuning'
import type { Car, Input, State, V3 } from '../../types'
import { aboard, crew, toss } from './crew'
import { FLOAT, floats, ROUND, type Felt } from './float'
import { down, up } from './leaps'
import { BANKS, BRIDGE, drift, land, WATER } from './course'
import type { Run } from './run'
import { slide, yoke } from './road'
import { seats, sway } from './tower'
import { nameOf, once, ROUNDS, tell } from './words'

/** How deep it lies in the water, and how high over its wheels it turns when it goes round. */
export const DEEP = 1.25
const HUB = 1.95
/** How far the canvas hangs under them. */
export const sagOf = (r: Run): number => (r.tower.length ? Math.min(0.75, 0.32 + 0.05 * r.tower.length) : 0)

const splash = (r: Run, s: State, at: V3, big: number): void => {
  r.splashes.push({ tick: s.tick, at, big })
  if (r.splashes.length > 8) r.splashes.shift()
}

/** How the one loudspeaker says it (noise/beeps.ts). */
const BLIP: Record<Felt['kind'], string> = { wave: 'splash', under: 'jump', rock: 'knock', bank: 'knock', hop: 'jump', over: 'bad', splash: 'splash', up: 'splash' }

/** One tick afloat. True: it has run up the beach. */
export function river(r: Run, s: State, key: Required<Input>): boolean {
  const c = s.ride as Car
  const f = r.float
  const lean = f.round ? 0 : key.lean
  const pull = crew(r.pegs, lean, r.buffers?.who) + cargo(r, f.a)
  if (r.buffers && --r.buffers.left <= 0) r.buffers = null
  // Nobody gets up in the middle of it.
  const jump = key.jump || (!!r.bridge?.done && r.tower.length > 0 && f.d < BRIDGE.d + BRIDGE.to)
  const turns = floats(f, { ...key, lean, jump }, Math.max(1, r.tower.length), pull, r.round.crew, r.round.flow - (r.goods?.what === 'anvil' ? 0.7 : 0), r.round.wave, (e) => felt(r, s, c, e))
  sway(r, f.a, turns)
  // Whoever stands near enough gets on.
  if (!f.round) r.oxen.forEach((o, i) => {
    if (o.where === 'waits' && o.d && Math.abs(o.d - f.d - 1) < 5 && Math.abs(o.u - f.u) < 8.5) up(r, s, i)
  })
  if (r.round.bridge) under(r, s, f.d)
  if (r.level && f.d > 78 && !r.said.includes('buffers')) buffers(r, s)
  for (const p of r.pegs) if (p.where === 'swims') {
    p.d += 7.4 * DT
    p.u *= 0.995
    if (p.d > drift.long - 4) p.where = 'west'
  }
  return settle(r, s, c)
}

/** How far he and the pegs duck by themselves, 0 to 1: they know a bridge when they see one. */
export const ducks = (r: Run): number => {
  if (r.now !== 'floats') return 0
  const near = r.bridge ? clamp((9 - Math.abs(r.float.d - BRIDGE.d)) / 2.5) : 0
  return Math.max(r.float.crouch, near)
}

/** The footbridge: sitting oxen never fit under it, flat ones always do. */
function under(r: Run, s: State, d: number): void {
  if (d < BRIDGE.d - 34) return
  if (r.bridge?.done) {
    if (r.tower.length && !r.float.round && d > BRIDGE.d + 4.6) once(r, s, 'GREG FITS.')
    return
  }
  // It is hung for as many as he has.
  if (!r.bridge) {
    r.bridge = { high: BRIDGE.over + BRIDGE.each * r.tower.length, n: r.tower.length, done: 0 }
    tell(r, s, 'HOLD SPACE OR LOSE GREG.')
  }
  if (d < BRIDGE.d - BRIDGE.from) return
  r.bridge.done = s.tick
  if (r.float.crouch > 0.5 || r.float.round) return
  const all = seats(r, frameOf(s.ride as Car), sagOf(r))
  r.tower.splice(0).forEach((i, k, was) => {
    const p = drift.at(BRIDGE.d, (k - (was.length - 1) / 2) * 1.9)
    down(r, s, i, all[k]!.o, 'bridge', [p.x, WATER + r.bridge!.high + 0.1, p.z])
  })
  toss(r.pegs, 0.7)
  say(s, 'bonk', 4, s.ride.at, 1, 'knock')
  tell(r, s, 'GREG TOOK THE BRIDGE.')
}

/** One of them stops in the middle of a hop. His line is bad. */
function buffers(r: Run, s: State): void {
  const on = aboard(r.pegs)
  const p = on[s.seed % Math.max(1, on.length)]
  if (!p) return
  r.said.push('buffers')
  r.buffers = { who: p.who, left: 330 }
  p.h = 0.9
  tell(r, s, `${nameOf(s, p.who)} IS BUFFERING.`)
}

/** What he bought does something here, and only here. */
function cargo(r: Run, a: number): number {
  if (!r.goods) return 0
  if (r.goods.what === 'barrels') return -0.4 * Math.sin(a) - 0.12 * r.float.b
  if (r.goods.what === 'anvil') return -0.55 * Math.sin(a) - 0.2 * r.float.b
  slide(r, a)
  return r.goods.z * 0.16
}

/** riverFloor: along the bottom on its wheels, the pegs with bubbles, and over them Greg, who walks on the water as on a road. */
export function wade(r: Run, s: State, key: Required<Input>): boolean {
  const c = s.ride as Car
  const f = r.float
  crew(r.pegs, key.lean)
  f.v += (6 + key.drive * 2.5 - f.v) * 0.03
  f.d += f.v * DT
  f.u = clamp(f.u + key.lean * 2.6 * DT, -2.6, 2.6)
  // Round what the stranded ones stand on.
  for (const o of r.oxen) if (o.where === 'waits' && o.d && Math.abs(o.d - f.d) < 11) f.u += (-Math.sign(o.u) * Math.max(0, 6.4 - Math.abs(o.u - f.u))) * 0.05
  Object.assign(f, { a: f.a * 0.9, b: 0, round: null, y: 0 })
  const p = drift.at(f.d, f.u)
  f.off = [f.off[0] * 0.982, f.off[1] * 0.982]
  p.x += f.off[0]
  p.z += f.off[1]
  c.yaw += Math.atan2(Math.sin(p.yaw - c.yaw), Math.cos(p.yaw - c.yaw)) * 0.06
  const [front, back] = [2.9, -2.9].map((k) => land(...on(p.x, p.z, c.yaw, k))) as [number, number]
  c.pitch += (Math.atan2(front - back, 5.8) - c.pitch) * 0.12
  c.roll = f.a
  Object.assign(c, { v: f.v, side: 0, vy: 0, air: 0, at: [p.x, (front + back) / 2, p.z] })
  c.wheels.forEach((k) => { k.turn += (f.v / 1.2) * DT })
  r.gait += f.v * DT
  r.team.forEach((i, k) => {
    const q = yoke(c, k, r.team.length)
    Object.assign(r.oxen[i]!, { at: [q.x, Math.max(WATER, land(q.x, q.z)), q.z], yaw: q.yaw })
  })
  return f.d > 90 && land(p.x, p.z) > WATER - 0.2
}

/** Puts the wagon where the river has it. */
function settle(r: Run, s: State, c: Car): boolean {
  const f = r.float
  const p = drift.at(f.d, f.u)
  f.off = [f.off[0] * 0.982, f.off[1] * 0.982]
  p.x += f.off[0]
  p.z += f.off[1]
  const slip = FLOAT.side * Math.sin(f.a) + f.w
  const want = p.yaw - clamp(slip * 0.06, -0.3, 0.3)
  c.yaw += Math.atan2(Math.sin(want - c.yaw), Math.cos(want - c.yaw)) * (f.round ? 0.02 : 0.06)
  const sunk = f.round ? 0.75 * Math.sin(clamp((f.round.t - ROUND.hang) / (ROUND.up - ROUND.hang)) * Math.PI) : 0
  const afloat = WATER - DEEP + f.y + 0.05 * Math.sin(s.tick / 23)
  const ground = land(p.x, p.z)
  const ahead = land(...on(p.x, p.z, c.yaw, 2.9)), behind = land(...on(p.x, p.z, c.yaw, -2.9))
  const dry = clamp((ground - (WATER - DEEP)) / 0.5)
  const y = Math.max(afloat, ground) + f.h - sunk
  const nose = Math.atan2(Math.max(ahead, WATER - DEEP) - Math.max(behind, WATER - DEEP), 5.8)
  c.pitch += (nose + (0.03 * Math.sin(s.tick / 31) + f.yv * 0.015) * (1 - dry) - c.pitch) * 0.15
  c.roll = f.a
  c.v = f.v
  c.side = slip
  c.vy = 0
  c.air = 0
  const mid: V3 = [p.x, y + HUB, p.z]
  c.at = mid
  c.at = add(mid, frameOf(c).y, -HUB)
  const turning = f.round && f.round.t > ROUND.hang ? 1.4 : 0.35
  c.wheels.forEach((k, i) => { k.turn += (dry ? (c.v / 1.2) * dry : turning * (i % 2 ? 1 : -0.8)) * DT })
  // Up the beach it stands on its wheels again.
  if (f.d > 90 && dry > 0) f.b -= (f.a * 14 + f.b * 5) * dry * DT
  return f.d > 90 && ground > WATER - 0.2 && !f.round
}
const on = (x: number, z: number, yaw: number, far: number): [number, number] => [x + Math.cos(yaw) * far, z - Math.sin(yaw) * far]

function felt(r: Run, s: State, c: Car, e: Felt): void {
  const f = r.float
  const beside = (k: number): V3 => {
    const q = drift.at(f.d, f.u + e.side * k)
    return [q.x, WATER, q.z]
  }
  const at = beside(2.4)
  say(s, e.kind, e.kind === 'over' ? 5 : e.kind === 'under' ? 3 : 2, at, e.side, BLIP[e.kind])
  switch (e.kind) {
    case 'wave':
      toss(r.pegs, 0.35)
      return splash(r, s, at, 0.6)
    case 'rock':
    case 'bank':
      toss(r.pegs, 0.6)
      return splash(r, s, at, 0.8)
    case 'over':
      r.rounds++
      return halve(r, s, c, e.side)
    case 'splash': {
      for (const [k, big] of [[2.4, 2], [3.2, 1.6], [6, 1.6]] as const) splash(r, s, beside(k), big)
      const wet = aboard(r.pegs)
      if (wet.length > 1) Object.assign(wet[r.rounds % wet.length]!, { where: 'swims', d: f.d + 6, u: f.u + e.side * 3.5 })
      return
    }
    case 'up': {
      splash(r, s, at, 2.2)
      const wet = aboard(r.pegs)
      for (const p of wet) p.wet = 200
      if (wet.length) wet[r.rounds % wet.length]!.fish++
      tell(r, s, ROUNDS[Math.min(r.rounds, ROUNDS.length - 1)]!)
    }
  }
}

/** It is going over. The upper half gets off in time, to the bank it leans to. */
function halve(r: Run, s: State, c: Car, side: number): void {
  const all = seats(r, frameOf(c), sagOf(r))
  const stay = Math.max(1, Math.ceil((r.tower.length + 1) / 2))
  r.tower.splice(stay).forEach((i, k) => {
    const p = drift.at(r.float.d + 1 + k * 3.4, side * (BANKS + 4.5 + (k % 2) * 1.5))
    down(r, s, i, all[stay + k]!.o, 'dry', [p.x, land(p.x, p.z), p.z])
  })
}
