import { island } from './land/island'
import { trailthings } from './places/trail/stall'
import { carpark } from './ride/carpark'
import type { MapDef } from './types'

/** Every map by its name: `?game=streamer&only=world&map=<name>`. */
export const MAPS: Record<string, MapDef> = { island, carpark, trailthings }
