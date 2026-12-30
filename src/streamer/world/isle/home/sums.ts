import { Sink } from '../../../deadwatch/ending/mesh'
import { Distant } from '../../../roll/props/kit'

export { clamp, smooth, wrap } from '../../places/trail/sums'

/** A drawing that is wanted again and again, made the first time; of one that has many poses the oldest goes when there are too many of them. `small`:
 * somebody a hand high, or who stands farther back, with half of the corners. */
const made = new Map<string, Sink>(), MOST = 400
export function bake(name: string, draw: (s: Sink) => void, small = false): Sink {
  let p = made.get(name)
  if (p) return p
  if (made.size >= MOST) made.delete(made.keys().next().value!)
  p = small ? new Distant() : new Sink()
  p.data = new Float32Array(1 << 14)
  draw(p)
  p.data = p.data.slice(0, p.n)
  made.set(name, p)
  return p
}
