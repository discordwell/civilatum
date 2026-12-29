import { island } from './land/island'
import { carpark } from './ride/carpark'
import { park } from './ride/park'
import type { MapDef } from './types'

/** Every map by its name: `?game=streamer&only=world&map=<name>`. */
export const MAPS: Record<string, MapDef> = { island, carpark, park }
