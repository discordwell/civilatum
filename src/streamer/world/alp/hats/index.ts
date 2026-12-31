import type { Hat } from '../../types'
import { brings } from '../../hero/hats'
import { egg, peapod, strawberry, wedge } from './eaten'
import { bluebell, clock, daisies, tulip } from './flowers'
import { cork, cowbell, felt, snail, thimble } from './lost'
import { acorn, agaric, husk, pinecone, walnut } from './wild'

/** What the alp has for a mouse's head: what grows, falls down or has been lost. */
export const alpHats: readonly Hat[] = [acorn, walnut, egg, bluebell, agaric, clock, strawberry, peapod, thimble, cork, husk, tulip, daisies, snail, felt, pinecone, cowbell, wedge]
brings(alpHats)
