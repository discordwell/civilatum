import { flips } from '../../places/flips'
import { flipsAlone } from '../../places/flips/alone'
import { pins } from '../../places/flips/plan'
import { BIGPIN } from '../../places/flips/toys'
import type { MapDef, Place, Site, Weather } from '../../types'
import { jury } from './jury'

// The map of the game: the island's own stunt park at its own place, and round it nothing but the sea and the evening sun.
// What lives in the park years later is not there yet, and the jury has a lift that goes where it likes.

const LATER = ['flips.lift', 'flips.car', 'flips.duckling']
/** Thirty pins (level 2): behind the loop, and in the pipe. */
const MORE = [...pins(224, -185.5), ...pins(190, -118)]

const lot = (level: number): Place => ({
  ...flips,
  *build(site: Site) {
    const mine: Site = { ...site, hat() {}, actor: (a) => { if (!LATER.includes(a.id)) site.actor(a) } }
    const work = flips.build(mine)
    if (work) yield* work
    site.actor(jury)
    if (level >= 2) for (const [x, z] of MORE) site.loose(BIGPIN, x, z)
  },
})

/** Always the last ten minutes of a summer day. */
const EVENING: Weather = { ...flipsAlone.weather, haze: [150, 700] }

const at = (level: number): MapDef => ({ ...flipsAlone, id: `flipLot.${level}`, places: [lot(level)], weather: EVENING })
const MAPS = [at(0), at(2)]
export const mapOf = (level: number): MapDef => MAPS[level >= 2 ? 1 : 0]
export const map = MAPS[0]
