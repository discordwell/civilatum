import type { MapDef, Paint } from '../../types'
import { BANKS, BED, drift, EDGE, TINT, east, HALF, land, lane, ISLET, river, WATER, west } from './course'
import { lightAt } from './hours'
import { mix, rise } from '../../land/noise'
import { roundOf, type Round } from './rounds'
import { town } from './town'
import { over } from './track'

const GRASS: Paint = { floor: 'grass', tint: TINT.green }
const SAND: Paint = { floor: 'sand', tint: TINT.yellow }
const TRAIL: Paint = { floor: 'dirt', tint: TINT.orange }

/** Where an ox has been left behind there is an island for one. */
function withIslets({ stranded }: Round): MapDef['land'] {
  const at = stranded.map(([d, u]) => drift.at(d, u))
  return (x, z) => {
    let y = land(x, z)
    for (const p of at) {
      const far = Math.hypot(x - p.x, z - p.z)
      if (far < 5) y = Math.max(y, mix(ISLET, BED, rise(2.3, 5, far)))
    }
    return y
  }
}

const made = new Map<number, MapDef>()
/** The map of a round: they differ in what stands on it. */
export function mapOf(level: number): MapDef {
  let m = made.get(level)
  if (!m) made.set(level, (m = { ...trailwest, id: level ? `trailwest${level + 1}` : 'trailwest', land: withIslets(roundOf(level)), build: (site) => town(site, roundOf(level), level) }))
  return m
}
const trailwest: MapDef = {
  id: 'trailwest',
  half: HALF,
  cell: 2,
  land,
  paint: (x, z) => {
    if (x < EDGE) return { floor: 'plate', tint: TINT.grey }
    const off = Math.abs(river.near(x, z, BANKS + 3).u)
    return off < BANKS + 2.6 || Math.hypot(x + 88, z - 44) < 17 ? SAND : GRASS
  },
  sea: null,
  weather: { top: TINT.sky, low: TINT.ice, sun: [0.35, 0.8, 0.45], glow: [1, 1, 1], shade: [0.6, 0.6, 0.72], haze: [150, 560], clouds: 0.35, rain: 0, ...lightAt(0) },
  places: [],
  roads: [
    ...([-1, 1] as const).map((side) => ({ id: side < 0 ? 'left' : 'right', points: over(lane(side), 0, lane(side).long, land), wide: 6, paint: TRAIL, dish: 0 })),
    { id: 'east', points: over(east, 0, 32, land), wide: 7, paint: TRAIL, dish: 0 },
    { id: 'river', points: over(east, 94, east.long - 8, land), wide: 7, paint: TRAIL, dish: 0, bridge: false },
    { id: 'west', points: over(west, 16, west.long - 38, land), wide: 7, paint: TRAIL, dish: 0 },
  ],
  waters: [{
    id: 'river', y: WATER, box: [-120, -165, 110, 165], inside: (x, z) => Math.abs(river.near(x, z, BANKS + 2).u) < BANKS + 1.4,
    flow: (x, z) => {
      const { yaw } = river.at(river.near(x, z).d)
      return [Math.cos(yaw) * 5, -Math.sin(yaw) * 5]
    },
  }],
  start: { at: [286, 5, 12.6], yaw: Math.PI - 0.24 },
}

