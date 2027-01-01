import { FIRST } from '../world/places/first'
import { fetchBig } from './big'
import { cheese } from './game'
import { inParts } from './parts'

// The island in two parts: whoever comes by a link waits for its ground and for what stands where he begins, and rolls. With the other places come the rules of the game (big.ts).
// In the build `../places` is places/first.ts for the map (vite.config.ts `placesLater`), and here the whole. Without a build it is the whole everywhere, and nothing is left to do.
export const { worldOf: islandOf, restOf } = inParts({
  mapOf: (level, places) => ({ ...cheese.maps!(level), first: FIRST, ...(places && { places }) }),
  everything: async () => (await Promise.all([import('../world/places'), fetchBig()]))[0].PLACES,
})
