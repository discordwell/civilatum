import { island } from './land/island'
import { trailthings } from './places/trail/stall'
import { flipsAlone } from './places/flips/alone'
import { carpark } from './ride/carpark'
import { park } from './ride/park'
import { signs } from './signs/yard'
import type { MapDef } from './types'

/** Every map by its name, one a line: `?game=streamer&only=world&map=<name>`. */
export const MAPS: Record<string, MapDef> = {
  island,
  park,
  carpark,
  signs,
  trailthings,
}
/** Every map by its name: `?game=streamer&only=world&map=<name>`. */
export const MAPS: Record<string, MapDef> = { island, park, carpark, signs, flips: flipsAlone }
