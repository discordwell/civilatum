import { alp } from '../../world/alp/map'
import { inParts } from '../parts'
import { fetchRest } from './rest'
import { FIRST, ours, PLACES } from './places'

// The alp in two parts (../parts.ts). He sleeps on his shelf for ten seconds, and nobody has to do anything meanwhile: most of each picture's time is there for what stands outside.
export const { worldOf, restOf } = inParts({
  mapOf: (_level, places) => ({ ...alp, first: FIRST, places: places ? ours(places) : PLACES }),
  everything: async () => (await Promise.all([import('../../world/alp/places'), fetchRest()]))[0].PLACES,
  looked: { ms: 8, share: 0.6 },
})
