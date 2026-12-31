import type { Hat } from '../../types'
import { brings } from '../../hero/hats'
import { cork } from './cork'

/** What the alp has for a mouse's head: what grows, falls down or has been lost. */
export const alpHats: readonly Hat[] = [cork]
brings(alpHats)
