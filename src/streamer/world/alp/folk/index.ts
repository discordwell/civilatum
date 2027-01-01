import type { Lift } from '../../isle/lift'
import { DORMOUSE } from './dormouse'
import { FROG } from './frog'
import { HEDGEHOG } from './hedgehog'
import { MARMOT } from './marmot'
import { SNAIL } from './snail'

/** The small ones of the alp, by their names. */
export const FOLK: Readonly<Record<string, Lift>> = { snail: SNAIL, dormouse: DORMOUSE, frog: FROG, hedgehog: HEDGEHOG, marmot: MARMOT }

import { WORLD, type Sink } from '../../../deadwatch/ending/mesh'
import { show, type Figure } from '../../cast/craft/figure'
import { at } from '../../cast/paint'
import { LOADS, TROUT } from './crowds'
import { NEST, SWALLOW } from './flyers'
import { ANT, BEE, BUTTERFLIES, GRASSHOPPER, LADYBIRD } from './insects'
import { jackdaw, standing, type Daw } from './jackdaw'
/** Those who want nothing, for whoever wants to look at one by himself. */
/** As it was made, its wings (whatever is called wing, fore, hind or case) lifted by so much. */
const still = (it: Figure) => (s: Sink, p: { open?: number }): void => show(s, it, Object.fromEntries(it.names.map((n) => { const j = it.bones[n]!, k = /L$/.test(n) ? -1 : 1; return [n, at(WORLD, j, 0, /wing|fore|hind|case|w1/.test(n) ? -k * (p.open ?? 0) : 0)] })))
export const NEIGHBOURS: Readonly<Record<string, (s: Sink, p: never) => void>> = {
  ...Object.fromEntries([['ladybird', LADYBIRD], ['bee', BEE], ['blue', BUTTERFLIES[0]], ['fox', BUTTERFLIES[1]], ['apollo', BUTTERFLIES[2]], ['grasshopper', GRASSHOPPER], ['ant', ANT], ['swallow', SWALLOW], ['trout', TROUT], ['nest', NEST], ...LOADS.map((l) => [l.id.slice(9), l] as const)].map(([n, it]) => [n, still(it as unknown as Figure)])),
  jackdaw: (s: Sink, d: Partial<Daw>): void => jackdaw(s, { frame: standing([0, 0, 0], 0), flies: 0, flap: 0, works: 0, look: [0, 0, 0], reach: 0, gape: 0, shut: 0, me: {}, now: 1, ...d }),
}

// The great ones of the alp: what each looks like is in shapes/, what he does beside this, and he stands there with one line: `site.actor(hen({ ... }))`, or, where one can ride on him, `layGreg(site, { at, yaw })`.
export { cat, layCat } from './cat'
export { chicks } from './chicks'
export { greg, gregsBank, layGreg } from './greg'
export { cock, grain, hasGrain, hen } from './hens'
export { CAT } from './shapes/cat'
export { CHICK } from './shapes/chick'
export { COCK, HEN } from './shapes/hen'
export { GREG } from './shapes/ox'
