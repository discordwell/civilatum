import { follow, nearestOn } from '../land/pilot'
import type { Input, Spot, State, Way, Wheel, World } from '../types'

// A dozen things that happen on the island, each by its keys alone, for whoever wants to see what the film makes of them (part.tsx, film.check.ts).

export interface Scene {
  id: string
  /** Where he begins: a spot of the map, or a point and the way he looks, in degrees. */
  at: string | readonly [x: number, z: number, yaw: number, y?: number]
  hats?: readonly string[]
  /** Seconds. */
  long: number
  keys(): (s: State, w: World, i: number) => Input
}

const W: Input = { drive: 1 }
/** Along a way of the map, and `then` something else as soon as it says so. */
const along = (id: string, extra?: (s: State, w: World, i: number, k: number) => Input | null) => () => {
  let k = -1
  return (s: State, w: World, i: number): Input => {
    const way = w.ways[id] as Way
    if (k < 0) k = nearestOn(s, way)
    const r = follow(s, way, k)
    k = r.k
    return extra?.(s, w, i, k) ?? r.input
  }
}
/** Space held, and let go just before the wedge is at the bottom. */
function thunk(s: State, from: number): boolean {
  if (s.tick < from || s.ride.kind !== 'wheel') return false
  const { turn, v } = s.ride
  const left = 2 * Math.PI - (((turn % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI))
  return !(s.tick > from + 45 && left < (Math.abs(v) / 60) * 1.5)
}

export const SCENES: readonly Scene[] = [
  { id: 'fall', at: [252, 52, 0, 36], hats: ['cowboy', 'duck'], long: 14, keys: () => (_s, _w, i) => (i > 20 ? W : {}) },
  // On the telephone wire; he catches himself late.
  { id: 'wire', at: 'exit.wires', hats: ['party', 'bowl'], long: 14.6, keys: () => {
    let on = 0
    return (s) => {
      const r = s.ride as Wheel
      if (r.danger > 0.85) on = -Math.sign(r.lean)
      else if (Math.abs(r.lean) < 0.15) on = 0
      return { drive: 1, lean: on }
    }
  } },
  { id: 'cannon', at: 'flips.cannon', hats: ['propeller'], long: 24, keys: () => () => W },
  { id: 'flamingo', at: 'coast.pier', hats: ['top'], long: 14, keys: () => () => W },
  { id: 'hat', at: [-6, 246, 100], long: 14, keys: () => (s) => ({ drive: 1, lean: s.ride.at[2] > 205 ? Math.sign(Math.sin(s.ride.yaw - Math.atan2(s.ride.at[2] - 203, -s.ride.at[0]))) * (Math.abs(Math.sin(s.ride.yaw - Math.atan2(s.ride.at[2] - 203, -s.ride.at[0]))) > 0.08 ? 1 : 0) : 0 }) },
  // He stands on the place that is free on the grid, and the ducks come.
  { id: 'ducks', at: [161.56, 116.51, 67.9], hats: ['light'], long: 24, keys: along('rally.lap', (s) => ((s.cast['rally.ducks'] as { race: { is: string } } | undefined)?.race.is === 'on' ? null : {})) },
  // Off the edge of the plate, into the sea.
  { id: 'splash', at: [-14, 256, -90], hats: ['top'], long: 15, keys: () => () => W },
  { id: 'beetle', at: 'heap.foot', long: 30, keys: along('heap.wide') },
  { id: 'thunk', at: 'ring.gate-rally', hats: ['viking'], long: 12, keys: along('ring', (s, w, i, k) => (thunk(s, 300) ? { ...follow(s, w.ways.ring!, k).input, jump: true } : null)) },
  { id: 'nothing', at: 'ring.bell', long: 14, keys: along('ring') },
  // The first thing everybody does, and so the first film of most.
  { id: 'title', at: 'start', long: 6.2, keys: () => () => W },
  // Over an edge, and he holds on; a second later somebody finds a key.
  { id: 'hang', at: [-73, 236, 30, 31.5], hats: ['cowboy'], long: 9, keys: () => {
    let hung = 0
    return (s) => {
      if (s.hang) hung ||= s.tick
      return { drive: hung ? -1 : 1, squeak: hung > 0 && s.tick > hung + 75 && s.tick < hung + 81 }
    }
  } },
  // From so high that he meets somebody on the way down (isle/meets).
  { id: 'meets', at: [-73, 236, 30, 31.5], hats: ['cowboy'], long: 13, keys: () => (s) => ({ drive: 1, squeak: !!s.hang }) },
  { id: 'town', at: 'trail', long: 6.4, keys: () => () => W },
  // The last square in the black room: he stops on it.
  { id: 'paw', at: [-30.5, 231, 180, 1601.5], long: 13, keys: () => (_s, _w, i) => ({ drive: i < 60 ? 1 : i < 90 ? -1 : 0 }) },
  { id: 'beach', at: 'coast.row', long: 16, keys: along('coast.along') },
]

export const spotOf = (w: World, { at }: Scene): Spot => {
  if (typeof at === 'string') return w.spots[at] ?? w.map.start
  const [x, z, yaw, y] = at
  return { at: [x, y ?? w.land.half, z], yaw: (yaw * Math.PI) / 180 }
}
