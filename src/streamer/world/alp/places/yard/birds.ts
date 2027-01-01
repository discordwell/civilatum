import { atIn, clamp, smooth, type Frame, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Figure } from '../../../cast/craft/figure'
import type { Actor } from '../../../types'
import { SWALLOW } from '../../folk/flyers'
import { looking, Pen, rolled, sizedBy } from '../../folk/pen'

// Three more swallows, over the yard. One hardly looks at them; but their shadows run over the stones. (The two that live under the eaves are folk's.)

/** Where the nth of them is at t seconds: wide bends, low over the trough, up along the wall and round again. */
const flight = (n: number, t: number): V3 => {
  const u = t * (0.5 + 0.045 * n) + n * 2.3
  return [-6 + 44 * Math.sin(u) + 9 * Math.sin(u * 2.7 + n), 42 + 8.5 * Math.sin(u * 1.31 + n * 1.7) + 3 * Math.sin(u * 3.1), 86 + 21 * Math.sin(u * 2 + n * 0.9) + 5 * Math.cos(u * 3.3)]
}
const to = (a: V3, b: V3): V3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
const pen = new Pen(SWALLOW as unknown as Figure)
const joint = (name: 'w1R' | 'w2R'): V3 => SWALLOW.bones[name]!
export const swallows: Actor<{ t: number }> = {
  id: 'yard.swallows', at: [0, 40, 84], wakes: 150, seen: 190, roams: true,
  begin: () => ({ t: 0 }),
  // By night they sleep.
  step(me, s) { me.t = (s.night ?? 0) < 0.4 ? me.t + 1 : 0 },
  draw() {},
  herds(me) {
    pen.n = 0
    if (me.t) for (let n = 0; n < 3; n++) {
      const t = me.t / 60, o = flight(n, t), way = to(o, flight(n, t + 0.06)), next = to(flight(n, t + 0.15), flight(n, t + 0.21)), [a, b] = [Math.hypot(way[0], way[2]) || 1, Math.hypot(next[0], next[2]) || 1]
      // They lean into every bend, and stroke only when they climb.
      const bend = clamp((way[0] * next[2] - way[2] * next[0]) / (a * b * 0.16), -1.2, 1.2), beat = 0.12 + (0.18 + 0.75 * smooth(0.5 + way[1] * 2.5)) * Math.sin(t * 31 + n), f = sizedBy(rolled(looking(o, way), bend * 0.9), 1.12), [shoulder, elbow] = [joint('w1R'), joint('w2R')]
      const wing = (side: 1 | -1): [Frame, Frame] => { const w1 = rolled({ ...f, o: atIn(f, [shoulder[0], shoulder[1], shoulder[2] * side]) }, -side * beat); return [w1, rolled({ ...w1, o: atIn(w1, [0, 0, (elbow[2] - shoulder[2]) * side]) }, -side * (0.1 + 0.4 * beat))] }
      const [r1, r2] = wing(1), [l1, l2] = wing(-1)
      pen.put(f, (bone) => (bone === 'w1R' ? r1 : bone === 'w2R' ? r2 : bone === 'w1L' ? l1 : bone === 'w2L' ? l2 : 0), n + 5)
    }
    return [pen.done()]
  },
}
