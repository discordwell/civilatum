import { cross, unit } from '../../../deadwatch/ending/mesh'
import { CHANNELS, FULL, offChannel } from '../../alp/places/brook/works'
import { heightAt } from '../../solid'
import { railOf } from '../../ride/rails'
import { waterAt } from '../../ride/water'
import type { Floor, State, V3, World } from '../../types'

// Where he was at each tick, and what of that decides what flies. Whoever draws fewer pictures than there are ticks gets those between two of them as well: what he throws up is the same at thirty pictures a second as at a hundred and twenty.

export interface Step {
  tick: number
  /** The lowest point of his cheese, the way it goes there, to his right, and out of the ground. */
  at: V3
  ahead: V3
  right: V3
  up: V3
  v: number
  vy: number
  lean: number
  skid: number
  /** How much faster he gets, in metres a second each second. */
  push: number
  air: number
  /** How high the water stands over his lowest point; 0: he is in none. And the height it stands at. */
  deep: number
  level: number
  floor: Floor
  /** He rides, and nobody has hold of him. */
  rides: boolean
  /** The water of the mill has him in its channel, of which no map of water knows. */
  race: boolean
  /** He goes along something of iron: a wire, the rim of a can. */
  iron: boolean
}

/** How high water stands at a point, the puddle on the path too, which is no deeper than a finger. */
export function levelAt(w: World, [x, y, z]: V3): number {
  const level = waterAt(w, x, z, y)
  if (level !== null) return level
  for (const { pools: p } of w.map.places) if (p && Math.abs(y - p.at[1]) < 0.4 && p.deep(x, z) > 0.5) return Math.max(p.at[1], y) + 0.07
  return -Infinity
}
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const mix3 = (a: V3, b: V3, u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]

export function stepAt(w: World, s: State, last?: Step): Step {
  const r = s.ride, c = Math.cos(r.yaw), n = Math.sin(r.yaw), wheel = r.kind === 'wheel' ? r : null, [ux, uy, uz] = wheel?.up ?? [0, 1, 0]
  const race = s.rail?.id === CHANNELS && offChannel(r.at[0], r.at[2]) < 1.5, v = s.rail ? s.rail.v : r.v, level = race ? r.at[1] + FULL - 0.1 : levelAt(w, r.at), ticks = last ? Math.max(1, s.tick - last.tick) : 1
  const ahead = unit([c, (-ux * c + uz * n) / Math.max(0.3, uy), -n]), up = unit([ux, uy, uz])
  return {
    tick: s.tick, at: r.at, ahead, right: cross(ahead, up), up, v, vy: wheel?.vy ?? 0, lean: wheel?.lean ?? 0, skid: wheel?.skid ?? 0, push: last ? ((v - last.v) * 60) / ticks : 0, air: wheel?.air ?? 0,
    deep: Math.max(0, level - r.at[1]), level, floor: wheel?.floor ?? 'grass', rides: !!wheel && !s.fall && !s.held && !s.rail && !s.hang, race, iron: !!s.rail && railOf(w, s.rail.id)?.floor === 'metal',
  }
}
/** Each tick from the one after `a` to `b`. */
export function* between(w: World, a: Step, b: Step): Generator<Step> {
  const n = b.tick - a.tick
  for (let i = 1; i < n; i++) {
    const u = i / n, at = mix3(a.at, b.at, u), level = b.race ? at[1] + b.level - b.at[1] : levelAt(w, at)
    yield { ...b, tick: a.tick + i, at, ahead: unit(mix3(a.ahead, b.ahead, u)), right: unit(mix3(a.right, b.right, u)), up: unit(mix3(a.up, b.up, u)), v: mix(a.v, b.v, u), vy: mix(a.vy, b.vy, u), lean: mix(a.lean, b.lean, u), skid: mix(a.skid, b.skid, u), deep: Math.max(0, level - at[1]), level, rides: a.rides && b.rides }
  }
  yield b
}
/** How high the ground is beside his foot, as it slopes there; where water stands, that. */
export function under(w: World, p: Step, x: number, z: number): number {
  const slope = p.at[1] - (p.up[0] * (x - p.at[0]) + p.up[2] * (z - p.at[2])) / Math.max(0.3, p.up[1]), land = heightAt(w.land, x, z), ground = Number.isFinite(land) && Math.abs(land - slope) < 1.2 ? land : slope
  return Math.max(ground, p.deep > 0 ? p.level : -Infinity)
}
