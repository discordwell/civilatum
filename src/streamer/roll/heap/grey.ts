import { box, hex } from '../../deadwatch/ending/mesh'
import { courseOf, width } from '../course'
import { clamp, ease } from '../math'
import { at } from '../toys'
import { lying, slab, type Part } from './draw'

export const grey: Part = {
  id: 'grey',
  way(m, c, a, b) {
    const w = width(c, (a + b) / 2)
    slab(m, c, a, b, -w, w, 0, 0.5, 0xbac0c6, 0x808894)
    for (let j = -Math.floor(w); j <= w; j++)
      slab(m, c, a, b, Math.max(-w, j - 0.022), Math.min(w, j + 0.022), 0.007, 0, 0x919ba8)
    if (Number.isInteger(a)) slab(m, c, a, a + 0.04, -w, w, 0.01, 0, 0x919ba8)
  },
  things: {
    // It hops off as he comes near (things.ts) and lands like something soft. At the end it can only tremble, and when he
    // is there it lets its corners hang.
    cube: { draw(m, _f, t, l, s) {
      const age = (s.tick - l.hit) / 60
      const squash = l.vy ? -0.12 * clamp(1 - age * 3) : 0.34 * Math.exp(-age * 9) * Math.cos(age * 26)
      const high = 1 - squash - 0.16 * (s.goal ? ease((s.tick - s.goalTick!) / 40) : 0)
      const fear = l.x === 0 && !s.goal ? clamp((s.x - t.x + 7) / 5) : 0
      const f = lying(courseOf(s), t.x + t.long / 2 + l.x + 0.045 * fear * Math.sin(s.tick * 1.25), l.y, t.z)
      box(m, at(f, [0, high, 0], 0, 0, l.a), [1 / Math.sqrt(high), high, 1 / Math.sqrt(high)], hex(0x38f45a))
    } },
  },
}
