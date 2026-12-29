import { GAP, LAP, stretch, TUNNEL } from '../../places/rally/line'
import type { World } from '../../types'
import { courseOf, type Course } from './course'

// The four cups, and where things are on the track the way each of them is driven.

export interface Cup {
  name: string
  /** 1 as the track was drawn, -1 the other way round. */
  way: 1 | -1
}
export const CUPS: readonly Cup[] = [
  { name: 'CONE CUP', way: 1 },
  { name: 'CONE CUP (OTHER WAY)', way: -1 },
  { name: 'CONE CUP (WET)', way: 1 },
  { name: 'CONE CUP (NO LIGHTS YET)', way: 1 },
]
export const LAPS = 3

/** The line of a cup with the marks on it, all in metres from the gate the way it is driven. */
export interface Track extends Course {
  way: 1 | -1
  /** The giant cone: where one goes in, where it gets tight, where one is stuck, and where it lets go. */
  mouth: number
  tight: number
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
    ? { ...c, way, mouth: TUNNEL.mouth, tight: 160, tip: TUNNEL.tip, foot: 178, lip: GAP.from, land: GAP.to, gates: [TUNNEL.mouth, 342, 502], zebra: 10 }
    : { ...c, way, mouth: at(TUNNEL.tip), tight: at(TUNNEL.tip), tip: at(TUNNEL.tip) + 8, foot: at(212), lip: at(GAP.to), land: at(GAP.from), gates: [at(502), at(342), at(TUNNEL.mouth)], zebra: at(10) }))
  return t
}

/** Its map says which cup it is. */
export const cupOf = (w: World): number => Number(w.map.id.at(-1)) - 1 || 0
export const trackFor = (w: World): Track => trackOf(CUPS[cupOf(w)].way)
/** Where everybody has to go through one hole, the line stays in the middle. */
export const pinned = (t: Track) => (s: number): number => (s > t.mouth - 4 && s < t.land + 10 ? 0.35 : 1)
