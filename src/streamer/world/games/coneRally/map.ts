import { hex } from '../../../deadwatch/ending/mesh'
import { island } from '../../land/island'
import type { MapDef, Place } from '../../types'
import { field } from './field'
import { setCones } from './cones'
import { CUPS, trackOf } from './cups'
import { family } from './zebra'
import { rally } from '../../places/rally'

// The four maps of the race: the track, on the island's outline with nothing else on it.

const rest = (cup: number): Place => ({
  id: 'race', file: 'cone rally', x: 0, z: 0, rx: 0, rz: 0,
  build(site) {
    const t = trackOf(CUPS[cup].way)
    site.actor(field)
    site.actor(family(t))
    setCones(site, t)
  },
})

const mapOf = (cup: number): MapDef => ({
  id: `coneRally${cup + 1}`, half: 384, sea: 0, land: island.land, paint: island.paint, places: [rally, rest(cup)],
  weather: {
    top: hex(0x174ce1), low: hex(0xa2eaff), sun: [-0.4, 0.82, 0.41], glow: [1.08, 1.03, 0.94], shade: hex(0x6a78c4), haze: [140, 620], clouds: 0.5, rain: 0,
  },
  start: { at: [166, 0, 117], yaw: (63 * Math.PI) / 180 },
})
export const MAPS: readonly MapDef[] = CUPS.map((_, i) => mapOf(i))
