import { axes } from '../draw/alp/axes'
import { blots, hills } from '../land/noise'
import type { MapDef, Paint, RGB, Weather } from '../types'
import { edge, land } from './height'
import { flora, tallAt } from './flora/grows'
import { PLACES } from './places'
import { lightAt } from './hours'
import { brook, WATERS } from './stream'
import { ROADS } from './ways'

// The alp: the world of the finished game (.drafts/streamer/FINISHED.md). It is not the island and has nothing of it: no place, no prop, no joke in writing.

const TURF: readonly RGB[] = [[0.36, 0.56, 0.2], [0.44, 0.62, 0.22], [0.3, 0.5, 0.22], [0.5, 0.62, 0.26]]
const rock: RGB = [0.56, 0.55, 0.55], gravel: RGB = [0.66, 0.6, 0.52]
function paint(x: number, z: number, _y: number, steep: number): Paint {
  const e = edge(x, z), b = brook(x, z)
  // Turf to the very edge: below that stands the cliff before the land (places/alp/cliff.ts). As long as there was none, the last four metres had to be bare stone, or their green ran down in stripes thirty metres long.
  if (e < -2.5 || (steep > 1.05 && e > 5)) return { floor: 'stone', tint: rock }
  if (b.d < b.wide + 1.5 + hills(x / 5, z / 5, 8)) return { floor: 'stone', tint: gravel }
  // What a meadow has: here clover, there moss, there dry grass.
  const k = blots(x / 23, z / 23, 9), n = k > 0.35 ? 3 : k > 0 ? 1 : k > -0.35 ? 0 : 2
  return { floor: 'grass', tint: TURF[n] }
}
export const alp: MapDef = {
  id: 'alp', half: 384, sea: null, edge, land, paint, roads: ROADS, waters: WATERS, places: PLACES, flora, lays: axes, level: { grass: tallAt }, round: true, wears: 2,
  // The sun has just come up. The game says which hour it is (hours.ts).
  weather: { ...lightAt(0).light as Weather, rain: 0 },
  start: { at: [8, 22.4, -31], yaw: -Math.PI / 2 },
  ahead: ['yard.view', 'garden.view', 'hens.view', 'tree.view', 'brook.fall', 'meadow.view', 'wood.view', 'rocks.view', 'hut.view'],
}
