import { stage } from './alp/folk/stage'
import { alp } from './alp/map'
import { samples } from './alp/samples'
import { island } from './land/island'
import { flipsAlone } from './places/flips/alone'
import { trailthings } from './places/trail/stall'
import { carpark } from './ride/carpark'
import { park } from './ride/park'
import { signs } from './signs/yard'
import { exitMap, homeMap } from './games/lastExit/map'
import { laidOut } from './small/lay'
import type { MapDef } from './types'

/** Every map by its name, one a line: `?game=streamer&only=world&map=<name>`. */
export const MAPS: Record<string, MapDef> = {
  island,
  alp,
  'alp.samples': samples,
  'alp.folk': stage,
  lastExit: exitMap,
  'lastExit.home': homeMap,
  park,
  carpark,
  signs,
  trailthings,
  flips: flipsAlone,
  small: laidOut({ row: true }),
}
