import { add, mul, turned, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { warmer, WARMER_JOINTS } from '../cast/figures/warmer'
import type { State } from '../types'
import { framesOf } from './bones'

// What Grandma leaves him once he has brought her to the sea: she has knitted it on his head. It is on his tail from then on, wherever he is and whatever has become of him, and goes on with him into the next playtest, for it is
// there as long as she is (isle/lift.ts `brought`); nothing else remembers it.

/** Seconds after she sits: she throws it, and it is on. */
export const THROWN = { goes: 1.25, on: 1.85 } as const
/** Where the frames of his tail begin among all of him (bones.ts), and on which of its rings it begins to be warm. */
const TAIL = 21, FROM = 8

/** How far it is on its way to him, 0 to 1; null: she has not got to it yet. */
function flown(s: State): { u: number; from: V3 } | null {
  const her = s.cast.grandma as { does?: string; since?: number; got?: number; at?: V3 } | undefined
  if (her?.does !== 'there' || !her.at) return null
  const t = (s.tick - (her.since ?? 0)) / 60
  // She has been there since an earlier playtest: then he has had it all the time.
  if (her.got === undefined || t >= THROWN.on) return { u: 1, from: her.at }
  return t < THROWN.goes ? null : { u: (t - THROWN.goes) / (THROWN.on - THROWN.goes), from: add(her.at, [0, 1, 0], 1.5) }
}
/** After him: `from` is where he begins in there. */
export function knitted(sink: Sink, s: State, from: number): void {
  const now = flown(s), all = now && framesOf(sink, from)
  if (!now || !all) return
  const tail = Array.from({ length: WARMER_JOINTS }, (_, i) => all[TAIL + FROM + i * 2]!)
  if (now.u >= 1) return warmer(sink, tail)
  // Head over heels, and straight as long as nobody is in it.
  const { u } = now, on = tail[0]!, k = Math.hypot(...on.x), o: V3 = [0, 1, 2].map((i) => now.from[i]! + (on.o[i]! - now.from[i]!) * u) as unknown as V3
  const f = turned(add(o, [0, 1, 0], 1.7 * 4 * u * (1 - u)), u * 9, 0, u * 13), g: Frame = { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) }
  warmer(sink, Array.from({ length: WARMER_JOINTS }, (_, i) => ({ ...g, o: add(g.o, g.x, (i - 2.5) * 0.234) })))
}
