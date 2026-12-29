import { island } from './land/island'
import { flipsAlone } from './places/flips/alone'
import { carpark } from './ride/carpark'
import type { MapDef } from './types'

/** Every map by its name: `?game=streamer&only=world&map=<name>`. */
export const MAPS: Record<string, MapDef> = { island, carpark, flips: flipsAlone }
