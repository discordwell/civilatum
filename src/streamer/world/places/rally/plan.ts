import type { V3 } from '../../../deadwatch/ending/mesh'
import { rise } from '../../land/noise'

// The plan of a pit stop: who does it is crew.ts, what becomes of him pit.ts.

/** What happens at which tick of it. */
export const T = { stands: 12, hooked: 15, up: 27, out: 22, gone: 46, comes: 28, there: 54, down: 56, sits: 65, nuts: [66, 88], back: 90, go: 98, off: 108 } as const
export interface Pit {
  does: 'waits' | 'stop'
  since: number
  /** How often they have done it, and the tick at which they threw him out last. */
  n: number
  left: number
  from: V3
  yaw: number
  turn: number
  /** He comes: 0 to 1, for they get ready. */
  ready: number
  /** Metres to the box along the lane, null when he is not on it. */
  to: number | null
  /** The duck he ran into, and when. */
  hurt: number
  who: number
}
/** What it says on the board: each time a hundredth less. */
export const timeOf = (n: number): string => (1.81 - 0.01 * Math.min(n, 60)).toFixed(2)

/** How high his feet are: on the wheel, on the hook, and down on the new one. */
export function footAt(t: number): number {
  const up = rise(T.hooked, T.up, t) * (1 - rise(T.down, T.sits, t))
  return 1.96 + 1.5 * up + 0.07 * Math.sin(t / 4) * up
}

