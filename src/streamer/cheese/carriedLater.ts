import type * as All from '../world/isle/pocket'
import { axle, bottom } from '../world/isle/pocket/kind'

// What he carries in the gap of his cheese, and what the hat on top of him can do, until it is there. Whoever begins has neither a hat nor anything to carry; whoever comes back waits for
// all of it. It comes with the rules (bigLater.ts). `roundAt` is the gap alone, which he feels from the first turn on.

let all: typeof All | null = null
export const fetchCarried = (): Promise<void> => import('../world/isle/pocket').then((m) => { all = m })
export const stepCarried: typeof All.stepCarried = (w, s, squeaked) => all?.stepCarried(w, s, squeaked)
export const drawCarried: typeof All.drawCarried = (sink, s, shot) => all?.drawCarried(sink, s, shot)
export const drawStuck: typeof All.drawStuck = (sink, s, cheese, radius) => all?.drawStuck(sink, s, cheese, radius)
export const roundAt: typeof All.roundAt = (s, r) => all?.roundAt(s, r) ?? (r.air || r.whole ? 1 : axle(null, bottom(r)))
