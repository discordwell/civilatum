import { PLACES as ALL } from '../../world/alp/places'
import type { Place } from '../../world/types'
import { bin } from './bin'
import { FLORA } from './flora'

// The alp as its page has it until the first picture is there: all of its ground, and what stands where he wakes. In the build `../../world/alp/places` comes in here without what its places set down (vite.config.ts,
// `groundOnly`), and the map takes this for its places; everywhere else it is the whole, as the map has it.

/** The cellar, and the yard with the door between them. */
export const FIRST: readonly string[] = ['cellar', 'yard']
/** What only the page has: the bin. */
const own = (p: Place): Place => (p.id === 'yard' ? { ...p, *build(site) { yield* p.build(site) ?? []; bin(site) } } : p)
export const ours = (all: readonly Place[]): readonly Place[] => all.map(own)
/** A place as long as it has not come: its ground alone. (In the build that is all there is of it anyway.) */
const ground = ({ more, crown, grove, runs, now, Over, covers, takes, hear, leads, ...p }: Place): Place => ({ ...p, flora: FLORA[p.id] ?? p.flora, later: true, build() {} })
export const PLACES: readonly Place[] = ours(ALL.map((p) => (FIRST.includes(p.id) ? p : ground(p))))
