import { turned } from '../../../deadwatch/ending/mesh'
import { cone } from '../../../roll/props/road'
import { frameAt } from '../../ride/loose'
import { CONE } from '../../ride/things'
import type { Loose, LooseKind, Quat, Site, State, V3, World } from '../../types'
import { title } from '../../signs'
import { along, pointAt, yawAt } from './course'
import type { Track } from './cups'

// The cones. Whatever was not made in time is one, and one that has been knocked over lies there for the rest of the race.

/** Nobody ever puts one back. */
export const RACE_CONE: LooseKind = { ...CONE, id: 'race.cone', back: 0 }
/** Kept out of sight until somebody needs one: the one from a duck's head, those from the trolley. */
export const SPARES = 14
const AWAY = -60

/** Both edges of the road: close together outside a bend, far apart along the straights. */
function* edges(t: Track): Generator<readonly [s: number, side: 1 | -1]> {
  for (const side of [1, -1] as const) for (let s = 4; s < t.long - 3; ) {
    const bend = along(t, t.bend, s + 2) * side
    // Above 0 the road bends away from this side: that is the outside.
    const outside = bend > 0.02
    const free = (s < t.mouth - 5 || s > t.land + 14) && Math.abs(s - t.zebra) > 5
    if (free) yield [s, side]
    s += outside ? 5 : bend < -0.02 ? 12 : 11
  }
}

export function setCones(site: Site, t: Track, word: string): void {
  // On the beam of the gate, for the start; the duck pushes them off.
  for (const off of BEAM) {
    const at = pointAt(t, 0, off)
    site.loose(RACE_CONE, at[0], at[2], { abs: true, y: at[1] + BEAM_HIGH + RACE_CONE.half[1] })
  }
  for (let i = 0; i < SPARES; i++) site.loose(RACE_CONE, 215 + i * 2, 110, { abs: true, y: AWAY })
  for (const [s, side] of edges(t)) {
    const [x, , z] = pointAt(t, s, side * (along(t, t.half, s) - 0.2))
    site.loose(RACE_CONE, x, z, { yaw: site.dice() * 6 })
  }
  // There were no signs either. Nobody who races can read.
  const at = pointAt(t, WALL)
  const [{ kind }] = title(site, word, 'cones', { x: at[0], z: at[2], yaw: yawAt(t, WALL) + (t.way > 0 ? Math.PI : 0), high: 5.2 })
  kind.seen = 240
}
const WALL = 27
export const BEAM = [2.9, 0, -3] as const
/** How high the beam of the gate is over the road. */
export const BEAM_HIGH = 8.3

/** Throws one, wherever it stands or lies: it wakes there and flies. */
export function throwCone(s: State, i: number, at: V3, v: V3, w: V3, q: Quat = [0, 0, 0, 1]) {
  const l: Loose = { i, at, q, v, w, quiet: 0 }
  const k = s.loose.findIndex((o) => o.i === i)
  if (k < 0) s.loose.push(l)
  else s.loose[k] = l
}
/** The next spare that is still out of sight, by its number in the world; the oldest one again when all are out. */
export function spare(w: World, s: State, used: number): number {
  const first = w.loose.findIndex((l) => l.kind === RACE_CONE && l.at[1] === AWAY)
  void s
  return first + (used % SPARES)
}

/** How many he and the ducks have knocked over. */
export const knocked = (w: World, s: State): number => s.loose.filter((l) => {
  const { at, q } = w.loose[l.i]
  return at[1] > AWAY + 1 && (Math.hypot(l.at[0] - at[0], l.at[2] - at[2]) > 0.8 || frameAt(l.at, l.q).y[1] < 0.6 || q === l.q)
}).length

export { cone, turned }
