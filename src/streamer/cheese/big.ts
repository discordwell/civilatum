import { bigCheese } from '../world/games/bigCheese'
import type { Rules } from '../world/games/bigCheese/rules'
import { storyOf } from '../world/isle/story'
import { Trash } from '../world/isle/Trash'
import type { Game, State } from '../world/types'

// Big Cheese 1.0 with all of its rules. The page is built with bigLater.ts in this file's place, which fetches this one after the first picture
// (vite.config.ts `placesLater`).

export { wordsOf } from '../world/games/bigCheese/rounds'
export { pauseEye } from '../world/isle/eyes'
export { wakes } from '../world/isle/first'
export { climbOf } from '../world/places/heap/gate'
export const trash = (): typeof Trash | null => Trash
export const looksOn = (s: State): void => void Object.assign(storyOf(s) ?? {}, { rode: 0 })
export const big: Game<Rules> = bigCheese
/** This run goes by them. */
export const here = (_r: Rules): boolean => true
export const fetchBig = async (): Promise<void> => {}
