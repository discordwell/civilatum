import type { State, Wheel, World } from '../types'
import { beginFall } from './fall'
import { say } from './moments'
import { newWheel } from './state'
import { DT, SKY, clamp, wrap } from './tuning'
import type { Key } from './wheel'
import { waterAt } from './water'

// Out of the sky: who falls off the world, or through it, comes down here, on his cheese, steered by the keys, and leaves a hole.

/** He falls from the top of the sky, over (x, z). */
export function fromSky(_w: World, s: State, x: number, z: number, from: number = SKY.from): void {
  s.fall = null
  s.rail = null
  if (s.ride.kind === 'wheel') s.ride = { ...newWheel({ at: [x, from, z], yaw: s.ride.yaw }), radius: s.ride.radius, whole: s.ride.whole, sky: s.tick, air: 1, vy: -SKY.fast * 0.6 }
  else Object.assign(s.ride, { at: [x, from, z], v: 0, side: 0, vy: -20, air: 1, spin: [0, 0, 0], pitch: 0, roll: 0 })
  say(s, 'sky', 3, s.ride.at)
}

export function stepSky(w: World, s: State, r: Wheel, key: Key): void {
  r.shift += (key.lean - r.shift) * 0.1
  r.air++
  r.vy += (-SKY.fast - r.vy) * 1.6 * DT
  r.v += (key.drive * SKY.steer - r.v) * 2 * DT
  r.side += (key.lean * SKY.steer * 0.6 - r.side) * 2 * DT
  r.yaw = wrap(r.yaw - r.shift * 0.9 * DT)
  r.lean += (r.shift * 0.5 + Math.sin(s.tick * 0.11) * 0.12 - r.lean) * 4 * DT
  r.turn += 3 * DT
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  const was = r.at[1]
  const edge = w.map.half - 12
  r.at = [clamp(r.at[0] + (c * r.v + n * r.side) * DT, -edge, edge), was + r.vy * DT, clamp(r.at[2] + (c * r.side - n * r.v) * DT, -edge, edge)]
  const ground = w.solid.under(r.at[0], was + 1, r.at[2])
  const water = waterAt(w, r.at[0], r.at[2])
  const floor = Math.max(ground?.y ?? -Infinity, water ?? -Infinity)
  if (r.at[1] > floor) return
  r.at = [r.at[0], floor, r.at[2]]
  const wet = water !== null && water > (ground?.y ?? -Infinity) + 0.6
  r.sky = undefined
  r.air = 0
  r.v = Math.min(r.v, 3)
  r.side = 0
  say(s, wet ? 'splash' : 'splat', 4, r.at, 1, ground?.floor)
  beginFall(w, s, wet ? 'splash' : 'squash')
}
