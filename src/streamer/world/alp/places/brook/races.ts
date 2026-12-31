import { add, cross, dice, mix3, sub, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import { CHANNEL, FULL, LEAK } from './works'
import { HOLLOW } from './timber'

// The water in the channel (works.ts): quick from the first trunk on, white where one trunk ends in the next, and lower behind the joint through which it runs out.

const ACROSS = 6, STEP = 0.7
export function races(): { points: Float32Array; order: Uint16Array } {
  const points: number[] = [], order: number[] = []
  let v = 4.2, rows = 0
  for (let i = 1; i < CHANNEL.length; i++) {
    const a = CHANNEL[i - 1]!, b = CHANNEL[i]!, go = unit(sub(b, a)), long = Math.hypot(...sub(b, a)), side = unit(cross(go, [0, 1, 0])), n = Math.round(long / STEP), flat = Math.hypot(go[0], go[2]), slope = go[1] / flat
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const u = k / n, d = u * long, full = FULL * (i > LEAK ? 0.8 : 1), half = Math.sqrt(HOLLOW.in ** 2 - (HOLLOW.in - full) ** 2) + 0.05, o = add(mix3(a, b, u), [0, 1, 0], full)
      v = Math.min(12.5, Math.sqrt(Math.max(9, v * v + 2 * 14.5 * -go[1] * STEP * 0.55 - v * v * 0.012 * STEP)))
      // Behind a joint it stands up and is white, and calms down on the next few metres.
      const joint = i > 1 ? Math.exp(-d / 2.6) : 0, end = i === CHANNEL.length - 1 ? Math.exp(-(long - d) / 3) : 0, foam = 0.2 + 0.62 * joint + 0.5 * end + 0.18 * hills(i * 9 + d / 2.2, i, 51), wild = 0.22 + 0.5 * joint + 0.3 * (v / 12.5)
      for (let j = 0; j <= ACROSS; j++) {
        const e = (j / ACROSS) * 2 - 1, y = 0.05 * hills(i * 13 + d / 0.9, e * 1.6, 52) + 0.22 * joint * Math.sin(d * 1.7 + 0.6) + 0.06 * e * e, q = add(add(o, side, e * half), [0, 1, 0], y)
        points.push(...q, (go[0] / flat) * slope, (go[2] / flat) * slope, wild * (1 - 0.6 * e * e), (go[0] / flat) * v, (go[2] / flat) * v, foam * (0.75 + 0.6 * e * e) + 0.1 * (dice(rows * 7 + j) - 0.5))
      }
      if (rows++) for (let j = 0; j < ACROSS; j++) { const p = (rows - 2) * (ACROSS + 1) + j, q = p + ACROSS + 1; order.push(p, q, q + 1, p, q + 1, p + 1) }
    }
  }
  return { points: Float32Array.from(points), order: Uint16Array.from(order) }
}
