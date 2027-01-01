import type { Frame, Sink, V3 } from '../../deadwatch/ending/mesh'
import { ox } from '../../world/cast'

/** Greg, the ox of the first game: he lies there and chews on a daisy. `at`: whom he looks at, `looks` of the way, 0 to 1. */
export function greg(sink: Sink, f: Frame, t: number, at: V3 | null, tall = 1): Frame {
  const chews = Math.max(0, Math.sin(t * 7))
  return ox(sink, { ...f, y: [f.y[0] * tall, f.y[1] * tall, f.y[2] * tall] }, { sit: 1, chew: chews, daisy: 1, ears: Math.max(0, Math.min(1, Math.sin(t * 1.7) * 3 - 2)), ...(at ? { target: at } : { look: 0.4 }) }).crown
}
