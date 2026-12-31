import type { Eye, Site, State, V3, World } from '../../../types'
import { heart } from '../../../ride/fall'
import { holds } from '../../../ride/frame'
import { clamp } from '../../../ride/tuning'
import { ACTS, refereeOf } from './acts'
import { beside, type Here, locate } from './route'
import { along, type Off } from './thrown'

// From where one sees it when something up here has thrown him; and over the canvases all the time.

/** The band of the tape measure hangs over the road here, by metres along: the eye keeps so far from it, or there is nothing else in the picture. */
const TAPE = { at: 107.5, room: 8 }
/** So far out and so high the eye stands. */
const EYE = { out: 13, up: 2.8 }

/** Where else it may stand if something is between it and him there: so much farther along, out and up. */
const ELSE = [[0, 0, 0], [5, 0, 0], [-5, 0, 0], [0, -5, 2], [0, -6, 6], [8, -4, 2], [-8, -4, 2], [5, -8, 6], [-5, -8, 6], [0, -9, 9], [10, -10, 4], [-10, -10, 4]] as const
/** From here one sees him all the way, or for most of it: all of that is known when he is thrown. "HE IS NOT IN THE PICTURE, only the wheel behind a blue beam" (a stranger, 2026-12-31). */
export function looksFrom(w: World, off: Off): Off['from'] {
  let [best, most]: [Off['from'], number] = [[0, 0, 0], -1]
  for (const by of ELSE) {
    const times = Array.from({ length: 16 }, (_, i) => (i / 15) * off.last)
    const free = times.filter((t) => {
      const him = along(off.him, t), at = stands(off, locate(him, 40)?.d ?? 0, by)
      return !w.solid.ray(him, at, false, true) && !w.solid.touch(at, 0.5).length
    }).length / times.length - 0.004 * Math.hypot(...by)
    if (free > most) [best, most] = [[...by], free]
    if (most > 0.99) break
  }
  return best
}
/** Beside where he is now, `d` metres along the way. */
function stands(off: Off, d: number, [on, out, up]: readonly [number, number, number]): V3 {
  const from = d + 1.2, clear = ACTS[off.act]!.from > TAPE.at ? Math.max(from, TAPE.at + TAPE.room) : Math.min(from, TAPE.at - TAPE.room)
  return beside(clear + on, EYE.out + out, EYE.up + up)
}

/** Over the canvases one eye from the first to the last, in the air, in the canvas and beside it: behind him and a little above, and forward is always up in the picture. It had changed from above to
 * behind five times in one jump, and he was out of it twice: "I don't know where forward is" (a stranger, 2026-12-31). `rises`: how much of a jump it goes along with. */
const HOPS = { from: -3, to: 4, back: 9.6, up: 4.7, right: 1.1, ahead: 5.5, over: 1.7, rises: 0.4, wide: 0.98, aside: 16 }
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
  // Whoever is thrown keeps the eye he has until it is over, wherever he flies past: it had gone over from beside him to behind him in the middle of it.
  const off = refereeOf(s)?.off as Off | null | undefined
  const over = off && s.fall ? ACTS[off.act] === BOUNCE : here.d > BOUNCE.from + HOPS.from && here.d < BOUNCE.to + HOPS.to
  if (over && Math.abs(here.aside) < HOPS.aside && Math.abs(him[1] - here.at[1]) < 12 && s.ride.kind === 'wheel') return hops(him, here)
  if (!off || !s.fall || (s.tick - off.tick) / 60 > off.scoop) return null
  // Until he is in it one sees what he is falling into.
  const t = (s.tick - off.tick) / 60
  const falls = clamp((off.leaves - t) / 0.35)
  const mid = beside(here.d, 2.5 + 1.5 * falls)
  // Whom it throws on down comes out here, under the eye: it goes back before him, and looks at him alone.
  const out = clamp((here.aside - 8.5) / 6) * Number(t > off.leaves), [on, far, up] = off.from ?? [0, 0, 0]
  const aim: V3 = [(mid[0] + him[0]) / 2, mid[1] * 0.42 + him[1] * 0.58 + 0.3 - 1.7 * falls, (mid[2] + him[2]) / 2]
  // Once he lies there it closes on him: from out here he had been a hundred pixels high, and the junk the hero of it (an art director, 2026-12-31).
  const lies = clamp((t - off.leaves - 0.2) / 0.7), looks = lies * lies * (3 - 2 * lies)
  const eye: Eye = { at: stands(off, here.d, [on, far + 10 * out, up + 1.5 * out]), aim: aim.map((v, i) => v + (him[i]! - v) * Math.max(out, looks * 0.75)) as unknown as V3, up: [0, 1, 0], wide: 0.82 - 0.24 * looks }
  return holds(eye, him, 1.2, 0.8)
}
export const watched = (site: Site): void => site.lens({ id: 'heap.way.eye', at: [0, 30, 0], half: [95, 40, 95], blend: 0.32, eye: (s) => eye(s) })
