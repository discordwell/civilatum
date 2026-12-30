import type { V3, World } from '../../../types'
import { clamp } from '../../../ride/tuning'
import { ACTS, MOUTH, rampHalf, type ActId } from './acts'
import { onCanvas } from './bounce'
import { onPlank } from './planks'
import { beside, locate } from './route'

// Where somebody lies whom a ball has rolled flat, where the road is gone or he is on something narrow.

/** From where to where a ball would leave him over nothing, in metres along the way. */
const NARROW: readonly { id: ActId; from: number; to: number }[] = ACTS.filter((a) => a.both).map(({ id, from, to }) => ({ id, from: id === 'planks' ? MOUTH.from : from, to: to + 1 }))

/** Rolled flat at `p` by a ball that goes on `far` metres along `go`: if there is no road all that way he stays where he is, on the road, on the plank or on the canvas, and lies here.
 * Null: it takes him along. */
export function bed(w: World, p: V3, go: V3, far: number): V3 | null {
  const here = locate(p, 8)
  if (!here) return null
  const to = here.d + (go[0] * here.go[0] + go[2] * here.go[2] < 0 ? -far : far)
  const [low, high] = [Math.min(here.d, to), Math.max(here.d, to)]
  if (!NARROW.some((n) => high > n.from && low < n.to)) return null
  const ground = w.solid.under(p[0], here.at[1] + 1.2, p[2])
  if (ground && ground.y > here.at[1] - 0.8) return [p[0], ground.y, p[2]]
  const on = NARROW.find((n) => here.d > n.from - 1 && here.d < n.to + 3)?.id
  if (on === 'planks') return onPlank(here.d, here.aside)
  if (on === 'bounce') return onCanvas(here.d, here.aside)
  const half = rampHalf(here.d) - 0.6
  return beside(here.d, clamp(here.aside, -half, half), 0.1)
}
