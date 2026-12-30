import type { V3 } from '../../../types'
import { G } from '../../../ride/tuning'
import { BALL, onTrack, type Track } from '../ball'
import { centre, N } from './bounce'
import { ends } from './planks'

// How the beetle's ball gets over the two holes in the road. Down it goes by itself: the planks fling it from one to the next, the canvases throw it, and he comes after it the same way.
// Up he kicks it over the whole hole at once, higher than anybody on it, and goes after it when nobody is on there.

/** Where he stops with his ball before each, and where it comes down behind it, in metres along the way: past where an act before it ends, and short of where one is set down again
 * who has fallen in. */
export const HOLES: readonly { from: number; to: number }[] = [{ from: 63.4, to: 107.5 }, { from: 181, to: 218.5 }]
/** Seconds from his kick until it comes down. */
export const FLIES = 2.3
/** Where it is so long after the kick: straight over, not round the bend, and as high as that takes. */
export function kicked(t: Track, i: number, right: number, sec: number): { at: V3; go: V3 } {
  const { from, to } = HOLES[i]!
  const [a, b] = [onTrack(t, from, right).at, onTrack(t, to, right).at]
  const u = Math.max(0, Math.min(1, sec / FLIES))
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d)
  return { at: [a[0] + d[0] * u, a[1] + BALL + d[1] * u + (G * FLIES * FLIES * u * (1 - u)) / 2, a[2] + d[2] * u], go: [d[0] / l, d[1] / l, d[2] / l] }
}

const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
const HOPS: readonly number[][] = [[...ends(), ends().at(-1)! + 4], [centre(0) - 5, ...Array.from({ length: N }, (_, i) => centre(i)), centre(N - 1) + 8]]
/** How high over the road one hops, `d` metres up it: over the planks, over the canvases. */
export function hops(d: number, high: readonly [planks: number, canvases: number]): number {
  for (const [k, at] of HOPS.entries()) for (let i = 1; i < at.length; i++) if (d > at[i - 1]! && d < at[i]!) {
    const u = (d - at[i - 1]!) / (at[i]! - at[i - 1]!)
    return 4 * high[k]! * u * (1 - u)
  }
  return 0
}
/** How much there is only the middle of the road here, 0 to 1. */
export const middle = (d: number): number => Math.max(...HOPS.map((h) => ease((d - h[0]! + 6) / 5) * ease((h.at(-1)! + 5 - d) / 5)))
/** A place beside the middle of the road on the way down; where there is only a plank it is that middle. */
export function overTrack(t: Track, d: number, right: number, high: number): { at: V3; go: V3 } {
  const p = onTrack(t, d, right * (1 - middle(d)))
  return { at: [p.at[0], p.at[1] + hops(d, [high, high]), p.at[2]], go: p.go }
}
