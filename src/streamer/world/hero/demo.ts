import { atIn, turned, WORLD } from '../../deadwatch/ending/mesh'
import { newPoise } from '../ride/body'
import { newCar } from '../ride/cars'
import { newWheel, still } from '../ride/state'
import type { CarModel, Fall, Gear, Shot, State, Wheel, World } from '../types'

import { expressions } from './mirror'
import { acts, kinds } from './act'
import { beats, route } from './tumble'
import { hats } from '../hats'
import { FIRSTS, IDEAS, lasts, type Idling } from './bored'

const cars: Record<string, CarModel> = {
  'Trail West': 'wagon', 'Box car': 'card', 'Cone Rally': 'racer', 'Flip Lot': 'stunt', 'Last Exit': 'family',
  'Pedal': 'racer', 'Bump': 'family', 'Skid': 'racer', 'Thrown': 'stunt', 'Fetch': 'stunt',
}
const kit: NonNullable<Gear['head']>[] = ['box', 'cowboy', 'glasses', 'goggles', 'cone', 'golden']
const dress = [...kit, 'Gold paws', 'Brrrrm', 'Holding breath']
export const groups: Record<string, string[]> = {
  ...Object.fromEntries(Object.entries(acts).map(([k, v]) => [k, [...v]])),
  Wardrobe: dress,
  Mirror: [...expressions],
  'Wheel & water': ['Cylinder', 'Whole', 'Ring', 'Swimming hats', 'Flamingo', 'Landing mark'],
  Riding: ['Trot', 'Wobble', 'Crouch', 'Jump', 'Thunk', 'Landing', 'Lean', 'Push', 'Brake',
  'Swim', 'Wire', 'Uphill', 'Idle'],
  Standing: [...Object.keys(IDEAS).filter((k) => k !== 'yawn'), 'drew'],
  Falls: beats, Garage: Object.keys(cars),
}
export const poses = Object.values(groups).flat()

export const eye = { yaw: -0.93, pitch: 0.29 }
export const shot: Shot = {
  at: atIn(turned([0, 1.8, 0], eye.yaw, -eye.pitch), [0, 0, 10]), aim: [0, 1.8, 0], up: WORLD.y,
  wide: 0.76, w: 1054, h: 593, vp: new Float32Array(16), see: () => null,
}
export const world = {
  solid: { under: () => ({ y: 0, n: WORLD.y }) }, map: { sea: -0.1, half: 100 },
  rails: [{ id: 'line', kind: 'wire' }], waters: [], actors: [], blocks: [], land: { y: [] },
} as unknown as World

export const rides = {
  auto: 'As staged', foot: 'On foot', wheel: 'Cheese', wagon: 'Covered wagon', card: 'Box car',
  racer: 'Racer', stunt: 'Stunt car', family: 'Station wagon',
}
export type Ride = keyof typeof rides
const seats: Record<string, CarModel> = {
  nothing: 'family', hole: 'card', tada: 'card', where: 'card', feet: 'card', duck: 'wagon', reins: 'wagon', out: 'racer', tip: 'racer', wheelie: 'stunt',
}
const freeze: Record<string, number> = {
  breath: 3.4, flat: 0.84, tada: 0.4, where: 0.7, nothing: 0.92, bite: 0.99, reins: 0.68, bow: 0.7, cone: 0.48, Ring: 1.32,
}
const height: Record<string, number> = {
  fly: 0.88, sail: 0.88, dive: 0.88, hang: 0.88, wires: 0.88, climb: 0.88, bucket: 0.73, buttons: 0.21, ball: 0.98,
}
export const stillTime = (pose: string) => freeze[pose] ?? (kinds.includes(pose) ? 0.85 : 0)
export function lens(pose: string) {
  if (groups.Mirror.includes(pose)) return { yaw: 1.57, pitch: 0.08 }
  if (dress.includes(pose)) return { yaw: pose === 'golden' ? 0.21 : 1.06, pitch: 0.13 }
  if (pose === 'Swimming hats') return { yaw: 0.74, pitch: 0.28 }
  if (groups['Wheel & water'].includes(pose)) return { yaw: 0.52, pitch: 0.32 }
  if (!kinds.includes(pose)) return eye
  switch (pose) {
    case 'bow': case 'paw': case 'push': case 'wheelie': case 'tip': return { yaw: 0.32, pitch: 0.19 }
    case 'bucket': return { yaw: 0.86, pitch: 0.39 }
    case 'lookUp': return { yaw: 0.11, pitch: 0.27 }
    case 'hat': return { yaw: 0.3, pitch: 0.2 }
    case 'fly': return { yaw: 0.68, pitch: 0.32 }
    case 'feet': return { yaw: 0.06, pitch: 0.055 }
    case 'duck': case 'reins': return { yaw: 0.22, pitch: 0.31 }
    case 'sticker': return { yaw: 0.19, pitch: 1.31 }
    case 'flat': return { yaw: 0.5, pitch: 1.01 }
    case 'buttons': return { yaw: -1.12, pitch: 0.35 }
    case 'dive': case 'climb': case 'point': case 'shove': case 'pull':
      return { yaw: 0.18, pitch: 0.15 }
    default: return { yaw: 0.84, pitch: 0.17 }
  }
}
export function camera(yaw: number, pitch: number): Shot {
  return { ...shot, at: atIn(turned(shot.aim, yaw, -pitch), [0, 0, 14]) }
}

/** The stand's fall counts from its beginning, the engine by its own clock. */
function now(s: State, f: Fall): Fall {
  const from = s.tick - f.tick
  return { ...f, tick: from, still: f.still + from, up: f.up + from, heave: f.heave + from, on: f.on + from }
}

export function example(pose: string, t: number, lean: number, count: number, ride: Ride = 'auto'): State {
  const r: Wheel = { ...newWheel({ at: [0, 0, 0], yaw: 0 }), v: 5, turn: 1.22 + 5 * t, lean, floor: 'grass' }
  const s: State = {
    tick: Math.round(60 * t), map: 'trash', seed: 1, dice: 1, ride: r, fall: null, rail: null, bugs: [],
    input: still(), place: null, safe: { at: WORLD.o, yaw: 0 },
    loose: [], cast: {}, hats: [], sway: [], swayV: [], found: [], rider: null, moments: [], game: null,
  }
  if (pose === 'Swimming hats' && !count) count = 5
  for (let i = 0; i < count; i++) {
    s.hats.push(hats[i % hats.length]!.id)
    const u = (i + 1) / count
    s.sway.push([0.16 * u * Math.sin(5 * t - i * 0.41), u * (0.33 * Math.cos(t * 4 - i * 0.27) - lean)])
  }
  const event = (kind: string, age: number) =>
    s.moments.push({ kind, tick: s.tick - age, at: r.at, power: 1, weight: 1 })
  if (dress.includes(pose) || groups.Mirror.includes(pose)) {
    s.foot = turned(WORLD.o, 0, lean)
    const head = kit.find(k => k === pose)
    const motor = pose === 'Brrrrm'
    if (head) s.gear = { head, motor: 0, coneTick: Math.floor(s.tick / 120) * 120 }
    else if (pose === 'Gold paws') {
      s.gear = { goldPaws: true }
      s.act = { kind: 'shrug', tick: -60 }
    } else if (motor || pose === 'Holding breath') {
      s.gear = { head: 'box', mouth: 0.57 + 0.41 * Math.cos(s.tick * 0.86), motor: 1 }
      s.act = { kind: motor ? 'look' : 'breath', tick: Math.floor(s.tick / 180) * 180 - 9 }
    }
    return s
  }
  let model = cars[pose]
  if (kinds.includes(pose)) {
    const cycle = pose === 'breath' ? 360 : 180
    const age = s.tick % cycle
    const what = pose === 'sign' ? '10' : pose === 'sticker' ? '125' : undefined
    const cue = { kind: pose, tick: s.tick - age, at: [3, 1.8, 0] as const, what }
    if (age >= cycle - 27) s.acting = { seen: null, from: cue, tick: cue.tick + cycle - 27 }
    else s.act = cue
    const vehicle = ride === 'auto' ? seats[pose] ?? (pose === 'sit' || pose === 'sticker' ? 'wheel' : 'foot') : ride
    if (vehicle === 'foot') {
      if (pose === 'pull' || pose === 'paw') r.whole = true
      const yaw = pose === 'hang' || pose === 'wires' ? -0.73 : 0
      s.foot = turned([0, height[pose] ?? 0, 0], yaw, lean)
    } else if (vehicle === 'wheel') {
      if (pose === 'sit') {
        r.v = 0
        r.turn = 1.25
      }
    } else model = vehicle
  }
  if (model) {
    const bounce = pose === 'Bump' ? Math.abs(Math.cos(t * 8)) : 0
    s.input.drive = pose === 'Pedal' ? 1 : 0
    s.ride = {
      ...newCar(model, { at: r.at, yaw: 0 }), v: s.input.drive ? 1 : 13, side: pose === 'Skid' ? 6 : 0,
      pitch: bounce * 0.09, roll: lean * 0.37, spin: WORLD.o,
      steer: lean + 0.23 * Math.sin(t * 3),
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
  if (s.act || s.acting) return s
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
      r.vy = 3
      event('jump', r.air)
      if (pose === 'Thunk') s.moments.push({ kind: 'thunk', tick: s.tick - r.air, at: r.at, power: 1, weight: 4 })
      break
    case 'Landing': event('land', 9); r.lean += 0.29; break
    case 'Whole': r.whole = true; break
    case 'Ring':
    case 'Swimming hats':
      r.wet = 1
      r.ring = pose === 'Ring' ? Math.min(1, t % 4 / 1.15) : 1
      r.at = [0, -1.05 + 0.33 * r.ring + 0.04 * Math.sin(t * 5), 0]
      break
    case 'Flamingo': s.gear = { flamingo: true }; break
    case 'Landing mark':
      r.at = [0, 1.38 + Math.sin(t * 2) * 0.84, 0]
      r.air = 49
      break
    case 'Swim': r.at = [0, -1.37 + 0.06 * Math.sin(t * 6), 0]; break
    case 'Uphill': r.up = [-0.4, 0.9165, 0]; break
    case 'Cylinder': s.style = 'grey'; r.whole = true; break
    case 'Wire': s.rail = { id: 'line', along: t, v: r.v, back: false, since: 0 } as NonNullable<State['rail']>; break
    default:
      r.v = 0
      r.turn = 1.29
      if (pose in IDEAS) {
        // Two of them never come first: they come after another one.
        const last = { knock: 'snack', whistle: 'toss' }[pose as string] as Idling | undefined
        s.tick = Math.round(60 * (0.8 + (last ? lasts(last) + 1 : 0) + (t % lasts(pose as Idling))))
        r.body = { ...newPoise(), still: s.tick, idea: FIRSTS.indexOf(last ?? (pose as Idling)) }
      } else if (pose === 'drew') {
        s.gifts = { in: { kind: 'pen', home: '', n: 99, tick: 0 }, shoved: null, out: [], away: {} }
        s.tick = Math.round(60 * (0.8 + (t % 2.4)))
        r.body = { ...newPoise(), still: s.tick }
      } else r.body = { ...newPoise(), still: s.tick }
  }
  return s
}
