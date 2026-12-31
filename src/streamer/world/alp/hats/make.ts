import type { Hat, Profile, State } from '../../types'
import { scale } from '../../hats/millinery'

// How a hat of the alp is made: as the island's are (`hat` in hats/millinery.ts, cast/craft/README.md), of stuffs of its own (draw/alp/finery.ts), and it says how it sits on others and lets others sit on it.
// Its foot stands at y = 0 and the next one on its `height`, both on the axis. One unit is 0.65 m, 3.9 cm of the real world: the crown of his helmet is as round as a ball of 0.65.

export interface Fits {
  /** From its rim up, half its width inside, at last up to where it is closed: it comes down over whatever fits in there. */
  hollow?: Profile
  /** From its top down, half its width outside: what goes up into a hollow one above it. */
  crown?: Profile
  /** What it knows of him besides what every hat knows (HatMove): what has become of it, how wet he is. */
  knows?: Hat['knows']
}
const metres = (p?: Profile): Profile | undefined => p?.map(([y, r]) => [y * scale, r * scale] as const)
export const fits = (it: Hat, { hollow, crown, knows }: Fits): Hat => ({ ...it, hollow: metres(hollow), crown: metres(crown), knows })
/** A ball's top, or what is hollow like a ball, `r` round and so deep. */
export const domed = (r: number, deep: number): Profile => Array.from({ length: 9 }, (_, i) => { const d = (deep * i) / 8; return [d, Math.sqrt(Math.max(0, 2 * r * d - d * d))] as const })
/** The same seen from inside: from its rim up to its ceiling. */
export const cupped = (r: number, deep: number, thick = 0): Profile => domed(r - thick, deep - thick).map(([d, w]) => [deep - thick - d, w] as const).reverse()
export type { State }
