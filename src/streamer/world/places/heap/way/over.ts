import type { V3 } from '../../../types'
import { onTrack, type Track } from '../ball'
import { centre, N } from './bounce'
import { ends } from './planks'

// How the beetle's ball gets over the acts in which there is no road: the planks fling it from one to the next, the canvases throw it, and he comes after it the
// same way. In between it is over the head of whoever is just there.

const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
const HOPS: readonly number[][] = [[...ends(), ends().at(-1)! + 4], [centre(0) - 5, ...Array.from({ length: N }, (_, i) => centre(i)), centre(N - 1) + 8]]
/** How high over the road, `d` metres up it. */
export function lift(d: number, high: number): number {
  for (const hops of HOPS) for (let i = 1; i < hops.length; i++) if (d > hops[i - 1]! && d < hops[i]!) {
    const u = (d - hops[i - 1]!) / (hops[i]! - hops[i - 1]!)
    return 4 * high * u * (1 - u)
  }
  return 0
}
/** A place beside the middle of the road; where there is only a plank it is that middle. */
export function overTrack(t: Track, d: number, right: number, high: number): { at: V3; go: V3 } {
  const inside = Math.max(...HOPS.map((h) => ease((d - h[0]! + 6) / 5) * ease((h.at(-1)! + 5 - d) / 5)))
  const p = onTrack(t, d, right * (1 - inside))
  return { at: [p.at[0], p.at[1] + lift(d, high), p.at[2]], go: p.go }
}
