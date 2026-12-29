import { add, atIn, cross, dot, turned, unit, within, type Sink } from '../../deadwatch/ending/mesh'
import { cheese, spin } from '../../roll/cheese'
import { create as climb } from '../../roll/engine'
import { mouse } from '../../roll/mouse'
import type { Eye, Input, Spot, State, V3, World } from '../types'
import { clamp } from './noise'

// Stands in until the jobs `ride` and `hero` have theirs: a cheese that cannot fall over, steered over the land.

const TICK = 1 / 60

export function create(w: World, { seed = 1, bugs = [], at = w.spots.start }: { seed?: number; bugs?: string[]; at?: Spot }): State {
  return {
    map: w.map.id, seed, dice: seed, tick: 0, bugs, fall: null, rail: null, input: { drive: 0, lean: 0, jump: false, squeak: false },
    ride: { kind: 'wheel', at: at.at, yaw: at.yaw, v: 0, side: 0, vy: 0, turn: 0, lean: 0, leanV: 0, up: [0, 1, 0], floor: 'grass', air: 0, crouch: 0,
      radius: 1, danger: 0 },
    place: null, safe: at, loose: [], cast: {}, hats: [], sway: [], found: [], rider: null, moments: [], game: null,
  }
}

export function step(w: World, s: State, input: Input): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  s.tick++
  const { drive = 0, lean = 0, jump = false } = input
  const want = drive > 0 ? 9 : drive < 0 ? -3 : 0
  r.v += clamp(want - r.v, -5 * TICK, 4 * TICK)
  r.lean += (lean * 0.42 * Math.min(1, Math.abs(r.v) / 5) - r.lean) * 0.06
  r.yaw -= r.lean * 2.4 * TICK * Math.sign(r.v || 1) * (1.5 - Math.min(1, Math.abs(r.v) / 12))
  const [x, z] = [r.at[0] + Math.cos(r.yaw) * r.v * TICK, r.at[2] - Math.sin(r.yaw) * r.v * TICK]
  const g = w.solid.under(x, r.at[1] + 1, z)
  if (!g) {
    r.v = 0
    return
  }
  // Down a slope it goes faster.
  if (!r.air) r.v += (g.n[0] * Math.cos(r.yaw) - g.n[2] * Math.sin(r.yaw)) * 6 * TICK
  r.crouch = jump && !r.air ? Math.min(1, r.crouch + 0.05) : 0
  if (!jump && s.input.jump && !r.air) r.vy = 7
  s.input = { drive, lean, jump, squeak: !!input.squeak }
  r.vy -= 22 * TICK
  let y = r.at[1] + r.vy * TICK
  if (y <= g.y + 0.05 && r.vy <= 0) [y, r.vy, r.air] = [g.y, 0, 0]
  else r.air++
  r.at = [x, Math.max(y, g.y, w.map.sea ?? -1e9), z]
  r.up = unit(add(r.up, g.n, 0.2))
  r.floor = g.floor
  r.turn += r.v * TICK
}

const still = climb()

/** Him on his cheese, as the climb draws them. */
export function rider(sink: Sink, s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  still.tick = s.tick
  const ahead: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)]
  const x = unit(add(ahead, r.up, -dot(ahead, r.up)))
  const wheel = within({ o: r.at, x, y: r.up, z: cross(x, r.up) }, turned([0, 0, 0], 0, r.lean))
  const hub = { ...wheel, o: atIn(wheel, [0, 1, 0]) }
  cheese(sink, within(hub, spin(r.turn)))
  mouse(sink, { ...wheel, o: atIn(wheel, [0, 1.98, 0]) }, still)
}

/** Behind him and round to one side. */
export function eyeOf(w: World, s: State): Eye {
  const { at, yaw, v } = s.ride
  const [far, side] = [8.6 + Math.abs(v) * 0.16, 0.5]
  const aim: V3 = add([at[0], at[1] + 2.4, at[2]], [Math.cos(yaw), 0, -Math.sin(yaw)], 2.6)
  const o: V3 = [at[0] - Math.cos(yaw + side) * far, at[1] + 4.1, at[2] + Math.sin(yaw + side) * far]
  const y = w.solid.under(o[0], 1e9, o[2])?.y ?? 0
  return { at: [o[0], Math.max(o[1], y + 1.4), o[2]], aim, up: [0, 1, 0], wide: 0.86 }
}
