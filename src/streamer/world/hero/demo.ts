import { atIn, turned, WORLD } from '../../deadwatch/ending/mesh'
import { newCar } from '../ride/cars'
import { newWheel, still } from '../ride/state'
import type { CarModel, Fall, Shot, State, Wheel, World } from '../types'

import { beats, route } from './tumble'
import { samples } from './hats'

const cars: Record<string, CarModel> = {
  'Trail West': 'wagon', 'Box car': 'card', 'Cone Rally': 'racer', 'Flip Lot': 'stunt', 'Last Exit': 'family',
  'Pedal': 'racer', 'Bump': 'family', 'Skid': 'racer', 'Thrown': 'stunt', 'Fetch': 'stunt',
}
export const poses = ['Trot', 'Wobble', 'Crouch', 'Jump', 'Thunk', 'Landing', 'Lean', 'Push', 'Brake',
  'Swim', 'Wire', 'Uphill', 'Cylinder', 'Idle', 'View', 'Look back', 'Knock', 'Yawn', ...beats, ...Object.keys(cars)]

export const eye = { yaw: -0.93, pitch: 0.29 }
export const shot: Shot = {
  at: atIn(turned([0, 1.8, 0], eye.yaw, -eye.pitch), [0, 0, 10]), aim: [0, 1.8, 0], up: WORLD.y,
  wide: 0.76, w: 1054, h: 593, vp: new Float32Array(16), see: () => null,
}
export const world = {
  map: { sea: -0.1 }, rails: [{ id: 'line', kind: 'wire' }], waters: [],
} as unknown as World

/** The stand's fall counts from its beginning, the engine by its own clock. */
function now(s: State, f: Fall): Fall {
  const from = s.tick - f.tick
  return { ...f, tick: from, still: f.still + from, up: f.up + from, heave: f.heave + from, on: f.on + from }
}

export function example(pose: string, t: number, lean: number, count: number): State {
  const r: Wheel = { ...newWheel({ at: [0, 0, 0], yaw: 0 }), v: 5, turn: 1.22 + 5 * t, lean, floor: 'grass' }
  const s: State = {
    tick: Math.round(60 * t), map: 'trash', seed: 1, dice: 1, ride: r, fall: null, rail: null, bugs: [],
    input: still(), place: null, safe: { at: WORLD.o, yaw: 0 },
    loose: [], cast: {}, hats: [], sway: [], swayV: [], found: [], rider: null, moments: [], game: null,
  }
  for (let i = 0; i < count; i++) {
    s.hats.push(samples[i % samples.length].id)
    const u = (i + 1) / count
    s.sway.push([0.16 * u * Math.sin(5 * t - i * 0.41), u * (0.33 * Math.cos(t * 4 - i * 0.27) - lean)])
  }
  const event = (kind: string, age: number) =>
    s.moments.push({ kind, tick: s.tick - age, at: r.at, power: 1, weight: 1 })
  if (cars[pose]) {
    const bounce = pose === 'Bump' ? Math.abs(Math.cos(t * 8)) : 0
    s.input.drive = pose === 'Pedal' ? 1 : 0
    s.ride = {
      ...newCar(cars[pose], { at: r.at, yaw: 0 }), v: s.input.drive ? 1 : 13, side: pose === 'Skid' ? 6 : 0,
      pitch: bounce * 0.09, roll: lean * 0.37, spin: WORLD.o, steer: lean + 0.23 * Math.sin(t * 3),
      wheels: Array.from({ length: 4 }, () => ({ press: 0.5 + 0.48 * bounce, turn: t * 12 })),
    }
    if (pose === 'Thrown' || pose === 'Fetch') {
      const f = now(s, route(pose === 'Thrown' ? 'Fall' : 'Recovery', t + 1.55))
      f.kind = 'thrown'
      f.thing = { ...f.thing, at: WORLD.o, q: [0, 0, 0, 1] }
      const u = Math.min((s.tick - f.tick) / 32, 1)
      f.him.at = [-0.36 + 1.38 * u, 2.58 - 2.19 * u + 3.2 * Math.sin(u * Math.PI), u * 3.32]
      s.fall = f
    }
    return s
  }
  if (beats.includes(pose)) {
    s.fall = now(s, route(pose, t))
    return s
  }
  switch (pose) {
    case 'Trot': r.turn -= 0.04; break
    case 'Lean': r.lean += 0.37; break
    case 'Wobble':
      r.danger = 0.54 + 0.35 * Math.sin(t * 5.23)
      r.leanV = 1.62 * Math.cos(t * 9)
      r.lean += 0.58 + 0.18 * Math.sin(t * 9)
      break
    case 'Push': s.input.drive = 1; r.v = 1.4; r.turn = 1.45 + 1.4 * t; break
    case 'Brake': s.input.drive = -1; break
    case 'Crouch': r.crouch = 1; break
    case 'Jump':
    case 'Thunk':
      r.air = 18 + s.tick % 21
      r.at = [0, 0.42 + Math.sin(t * 5) * 0.32, 0]
      if (pose === 'Thunk') event('thunk', r.air)
      break
    case 'Landing': event('land', 9); r.lean += 0.29; break
    case 'Swim': r.at = [0, -1.37 + 0.06 * Math.sin(t * 6), 0]; break
    case 'Uphill': r.up = [-0.4, 0.9165, 0]; break
    case 'Cylinder': s.map = 'grey'; break
    case 'Wire': s.rail = { id: 'line', along: t, v: r.v, back: false, since: 0 } as NonNullable<State['rail']>; break
    default:
      r.v = 0
      r.turn = 1.29
      s.tick = Math.round(60 * ({ View: 2.4, 'Look back': 4.74, Knock: 7.4, Yawn: 11.54 }[pose] ?? 0) + (t % 1.35) * 60)
  }
  return s
}
