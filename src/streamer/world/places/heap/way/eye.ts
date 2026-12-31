import type { Eye, Site, State, V3 } from '../../../types'
import { heart } from '../../../ride/fall'
import { clamp } from '../../../ride/tuning'
import { ACTS, refereeOf } from './acts'
import { beside, type Here, locate } from './route'
import type { Off } from './thrown'

// From where one sees it when something up here has thrown him; and over the canvases all the time.

/** The band of the tape measure hangs over the road here, by metres along: the eye keeps so far from it, or there is nothing else in the picture. */
const TAPE = { at: 107.5, room: 8 }
/** So far out and so high the eye stands. */
const EYE = { out: 18.5, up: 3.9 }

/** Over the canvases one eye from the first to the last, in the air, in the canvas and beside it: behind him and a little above, and forward is always up in the picture. It had changed from above to
 * behind five times in one jump, and he was out of it twice: "I don't know where forward is" (a stranger, 2026-12-31). `rises`: how much of a jump it goes along with. */
const HOPS = { from: -3, to: 4, back: 10.4, up: 5.6, right: 1.1, ahead: 5.5, over: 1.7, rises: 0.4, wide: 0.98, aside: 16 }
const BOUNCE = ACTS.find((a) => a.id === 'bounce')!
function hops(him: V3, here: Here): Eye {
  // It looks along the road as it will be under him in a moment, and stays over it when he goes beside it.
  const next = beside(here.d + 4), k = Math.hypot(next[0] - here.at[0], next[2] - here.at[2]) || 1
  const [x, z] = [(next[0] - here.at[0]) / k, (next[2] - here.at[2]) / k]
  const high = him[1] - here.at[1] - 2.2, by = clamp(here.aside, -9, 9)
  const falls = clamp(-high / 3)
  const to = (ahead: number, right: number, up: number): V3 => [here.at[0] + x * ahead - z * right, here.at[1] + up + Math.max(0, high) * HOPS.rises, here.at[2] + z * ahead + x * right]
  return { at: to(-HOPS.back, HOPS.right + by * 0.45, HOPS.up + falls * 1.6), aim: to(HOPS.ahead - falls * 4, by * 0.8, HOPS.over - falls * 3.2), up: [0, 1, 0], wide: HOPS.wide, on: him }
}

/** From out there, as one sees the climb: the mountain behind him, the road and what lies under it one over the other. */
export function eye(s: State): Eye | null {
  const him = heart(s), here = locate(him, 40)
  if (!here) return null
  if (here.d > BOUNCE.from + HOPS.from && here.d < BOUNCE.to + HOPS.to && Math.abs(here.aside) < HOPS.aside && Math.abs(him[1] - here.at[1]) < 12 && s.ride.kind === 'wheel') return hops(him, here)
  const off = refereeOf(s)?.off as Off | null | undefined
  if (!off || !s.fall || (s.tick - off.tick) / 60 > off.scoop) return null
  // Until he is in it one sees what he is falling into.
  const t = (s.tick - off.tick) / 60
  const falls = clamp((off.leaves - t) / 0.35)
  const mid = beside(here.d, 2.5 + 1.5 * falls)
  const from = here.d + 1.2
  const clear = ACTS[off.act]!.from > TAPE.at ? Math.max(from, TAPE.at + TAPE.room) : Math.min(from, TAPE.at - TAPE.room)
  return { at: beside(clear, EYE.out, EYE.up), aim: [(mid[0] + him[0]) / 2, mid[1] * 0.42 + him[1] * 0.58 + 0.3 - 1.7 * falls, (mid[2] + him[2]) / 2], up: [0, 1, 0], wide: 0.82 }
}
export const watched = (site: Site): void => site.lens({ id: 'heap.way.eye', at: [0, 30, 0], half: [95, 40, 95], blend: 0.32, eye: (s) => eye(s) })
