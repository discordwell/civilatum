import { atIn, dice, dirIn, hex, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { fxOf } from '../../fx'
import { puff } from '../../fx/memory'
import type { State } from '../../types'

const PALE = hex(0xe9bd8a)
/** Which cloud each run has seen last: like all that flies because of somebody (fx/) it lives beside the state. */
const seen = new WeakMap<State, Map<string, number>>()

/**
 * Soft dust, once, where something large has struck the ground at `tick`: from a strip in this frame, `long` metres to each side along its z and `deep` along its x, out to
 * all sides. Called while it is drawn, as often as one likes.
 */
export function dust(s: State, id: string, tick: number, f: Frame, long: number, deep = 0.3, n = 16): void {
  const age = s.tick - tick, fx = fxOf(s)
  if (age < 0 || age > 14 || !fx) return
  let all = seen.get(s)
  if (!all) seen.set(s, (all = new Map()))
  if (all.get(id) === tick) return
  all.set(id, tick)
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [dice(i * 3.7 + tick), dice(i * 1.9 + tick + 0.3), dice(i * 2.3 + tick + 0.6)], side = (i + 0.5) / n * 2 - 1
    const at = atIn(f, [(a - 0.5) * 2 * deep, 0.12, side * long]), out: V3 = [(a - 0.35) * 5.5, 0.5 + b * 1.3, side * 2.6 + (c - 0.5) * 2]
    const v = dirIn(f, out)
    puff(fx, { life: 52 + 46 * b, at: [at[0], at[1], at[2]], v: [v[0], v[1], v[2]], size: 0.7 + 0.7 * c, grows: 2.2 + a, tint: PALE, thick: 0.85 })
  }
}
