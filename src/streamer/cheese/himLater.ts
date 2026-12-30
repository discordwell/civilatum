import type * as Cars from '../world/hero/car'
import type * as Carried from '../world/isle/pocket'
import { axle, bottom } from '../world/isle/pocket/kind'

// What of him nobody sees in the first seconds: what he carries in the gap of his cheese, what the hat on top of him can do, and how he sits in a car. Whoever begins has none of it, and
// whoever comes back waits for all of it. It comes with the rules (bigLater.ts), and vite.config.ts puts this in its place where the ride and the picture ask for it.

let carried: typeof Carried | null = null
let cars: typeof Cars | null = null
export const fetchHim = async (): Promise<void> => { [carried, cars] = await Promise.all([import('../world/isle/pocket'), import('../world/hero/car')]) }

export const stepCarried: typeof Carried.stepCarried = (w, s, squeaked) => carried?.stepCarried(w, s, squeaked)
export const drawCarried: typeof Carried.drawCarried = (sink, s, shot) => carried?.drawCarried(sink, s, shot)
export const drawStuck: typeof Carried.drawStuck = (sink, s, cheese, radius) => carried?.drawStuck(sink, s, cheese, radius)
/** The gap alone, which he feels from the first turn on. */
export const roundAt: typeof Carried.roundAt = (s, r) => carried?.roundAt(s, r) ?? (r.air || r.whole ? 1 : axle(null, bottom(r)))
/** Cars are in the machines, and what is in those is fetched later still. */
export const car: typeof Cars.car = (sink, s, r, shot) => cars!.car(sink, s, r, shot)
