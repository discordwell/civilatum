import { GAP, KICKER, LAP, stretch, TUNNEL } from '../../places/rally/line'
import type { World } from '../../types'
import { courseOf, type Course } from './course'

// The four cups, and where things are on the track the way each of them is driven.

export interface Cup {
  name: string
  /** 1 as the track was drawn, -1 the other way round. */
  way: 1 | -1
  /** How much of what they could do the ducks do. */
  field: number
  /** What stands across the road behind the gate, in cones; and the sticker on the gate: a round is an update. */
  wall: string
  update?: string
}
export const CUPS: readonly Cup[] = [
  { name: 'CONE CUP', way: 1, field: 0.87, wall: 'STOP' },
  { name: 'CONE CUP (OTHER WAY)', way: -1, field: 0.91, wall: 'STOP', update: 'UPDATE 2: THE OTHER WAY' },
  { name: 'CONE CUP (WET)', way: 1, field: 0.95, wall: 'SLOW', update: 'UPDATE 3: NOW WITH RAIN' },
  { name: 'CONE CUP (NO LIGHTS YET)', way: 1, field: 1, wall: 'SORRY', update: 'UPDATE 4: NO LIGHTS YET' },
]
export const LAPS = 3

/** The line of a cup with the marks on it, all in metres from the gate the way it is driven. */
export interface Track extends Course {
  way: 1 | -1
  /** The giant cone: where one goes in, and its tip. */
  mouth: number
  tip: number
  /** The kicker, from its foot to its lip, and where the road goes on after the gap. */
  foot: number
  lip: number
  land: number
  /** The three gates of a lap. */
  gates: readonly number[]
  zebra: number
}

/** Half of the road's width at `s`, the way it was drawn. */
const half = (s: number): number =>
  s < TUNNEL.mouth ? 7 : s < TUNNEL.tip ? 6 - (2.8 * (s - TUNNEL.mouth)) / (TUNNEL.tip - TUNNEL.mouth) : s < GAP.to ? 4.6 : s < 230 ? 8 : s < 401 ? 6.5 : s < 540 ? 5.5 : 7

const tracks = new Map<1 | -1, Track>()
export function trackOf(way: 1 | -1): Track {
  let t = tracks.get(way)
  if (t) return t
  const at = (s: number) => (way > 0 ? s : LAP - s)
  const points = stretch(0, LAP - 1, 1)
  if (way < 0) points.reverse()
  // Turned round, the gate is still where it begins.
  if (way < 0) points.unshift(points.pop()!)
  const c = courseOf(points, (s) => half(((at(s) % LAP) + LAP) % LAP))
  tracks.set(way, (t = way > 0
    ? { ...c, way, mouth: TUNNEL.mouth, tip: TUNNEL.tip, foot: KICKER.from, lip: GAP.from, land: GAP.to, gates: [TUNNEL.mouth, 342, 502], zebra: 10 }
    : { ...c, way, mouth: at(TUNNEL.tip), tip: at(TUNNEL.tip) + 8, foot: at(GAP.to + KICKER.long), lip: at(GAP.to), land: at(GAP.from), gates: [at(502), at(342), at(TUNNEL.mouth)], zebra: at(10) }))
  return t
}

/** Its map says which cup it is. */
export const cupOf = (w: World): number => Number(w.map.id.at(-1)) - 1 || 0
export const trackFor = (w: World): Track => trackOf(CUPS[cupOf(w)].way)
/** Where everybody has to go through one hole, the line stays in the middle. */
export const pinned = (t: Track) => (s: number): number => (s > t.mouth - 4 && s < t.land + 10 ? 0.35 : 1)
