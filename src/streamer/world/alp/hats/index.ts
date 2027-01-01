import type { Hat } from '../../types'
import { brings } from '../../hero/hats'
import { egg, peapod, strawberry, wedge } from './eaten'
import { bluebell, clock, daisies, SEEDS, tulip } from './flowers'
import { knowing } from './live'
import { cork, cowbell, felt, snail, thimble } from './lost'
import { acorn, agaric, husk, pinecone, walnut } from './wild'

const knows = (it: Hat, own?: Parameters<typeof knowing>[0]): Hat => ({ ...it, knows: knowing(own) })
/** What the alp has for a mouse's head: what grows, falls down or has been lost. What becomes of them while he wears them: live.ts. Where they lie: ../hats.ts. */
export const alpHats: readonly Hat[] = [
  acorn, walnut, egg, knows(bluebell), knows(agaric), knows(clock, (me) => Math.floor(me.bald) / SEEDS), knows(strawberry), knows(peapod), thimble, knows(cork), husk, knows(tulip), daisies,
  knows(snail, (me) => me.out), knows(felt), knows(pinecone, (me) => me.shut), knows(cowbell, (me) => me.swing), wedge,
]
brings(alpHats)
