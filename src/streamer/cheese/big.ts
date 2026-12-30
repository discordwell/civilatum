import { bigCheese } from '../world/games/bigCheese'
import type { Rules } from '../world/games/bigCheese/rules'
import type { Game } from '../world/types'

// Big Cheese 1.0 with all of its rules, and what one can set in its pause. The page is built with bigLater.ts in this file's place, which fetches this one after the first picture
// (vite.config.ts `placesLater`).

export { pauseFoot } from './PauseFoot'
export { wakes } from '../world/isle/first'
export const big: Game<Rules> = bigCheese
/** This run goes by them. */
export const here = (_r: Rules): boolean => true
export const fetchBig = async (): Promise<void> => {}
