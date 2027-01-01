import { Sink } from '../deadwatch/ending/mesh'
import type * as Glitches from '../roll/glitches'
import type * as Cars from '../world/hero/car'
import type * as Carried from '../world/isle/pocket'
import { axle, bottom } from '../world/isle/pocket/kind'
import type * as Drives from '../world/ride/car'
import type { Hat } from '../world/types'

// What of him nobody sees in the first seconds: what he carries in the gap of his cheese, his hats and what they can do, how he sits in a car and drives it, and what the old bugs made of
// him. Whoever begins has none of it, and whoever comes back waits for all of it. It comes with the rules (bigLater.ts), and vite.config.ts (`HIM`) puts this in its place where the ride and
// the picture ask for it.

let carried: typeof Carried | null = null
let cars: typeof Cars | null = null
let drives: typeof Drives | null = null
/** Nothing, until it is there. */
const bare: Hat = { id: '', tall: 0, weight: 0, draw() {} }, nothing = new Sink()
export let hats: readonly Hat[] = [bare]
export let [top, golden]: [Hat, Hat] = [bare, bare]
export let [cube, missing, still]: [typeof Glitches.cube, typeof Glitches.missing, typeof Glitches.still] = [nothing, nothing, nothing]

/** `all`: also what there is only on the island: its hats, its bugs, its cars. */
export async function fetchHim(everything = true): Promise<void> {
  carried = await import('../world/isle/pocket')
  if (!everything) return
  const [all, sunday, lost, glitches, ...rest] = await Promise.all([import('../world/hats'), import('../world/hats/sunday'), import('../world/hats/lost'), import('../roll/glitches'), import('../world/hero/car'), import('../world/ride/car')])
  ;[cars, drives] = rest
  ;[hats, top, golden] = [all.hats, sunday.top, lost.golden]
  ;({ cube, missing, still } = glitches)
}

export const stepCarried: typeof Carried.stepCarried = (w, s, squeaked) => carried?.stepCarried(w, s, squeaked)
export const drawCarried: typeof Carried.drawCarried = (sink, s, shot) => carried?.drawCarried(sink, s, shot)
export const drawStuck: typeof Carried.drawStuck = (sink, s, cheese, radius) => carried?.drawStuck(sink, s, cheese, radius)
/** The gap alone, which he feels from the first turn on. */
export const roundAt: typeof Carried.roundAt = (s, r) => carried?.roundAt(s, r) ?? (r.air || r.whole ? 1 : axle(null, bottom(r)))
// Cars are in the machines, and what is in those is fetched later still.
export const car: typeof Cars.car = (sink, s, r, shot) => cars!.car(sink, s, r, shot)
export const newCar: typeof Drives.newCar = (...how) => drives!.newCar(...how)
export const stepCar: typeof Drives.stepCar = (...how) => drives!.stepCar(...how)
export const stepThrown: typeof Drives.stepThrown = (...how) => drives!.stepThrown(...how)
