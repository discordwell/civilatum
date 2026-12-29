import { island } from './land/island'
import { carpark } from './ride/carpark'
import { signs } from './signs/yard'
import type { MapDef } from './types'

/** Every map by its name: `?game=streamer&only=world&map=<name>`. */
export const MAPS: Record<string, MapDef> = { island, carpark, signs }
