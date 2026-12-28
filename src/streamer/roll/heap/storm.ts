import { ball, dice, hex, rod } from '../../deadwatch/ending/mesh'
import { courseOf } from '../course'
import { ease } from '../math'
import { point, stand } from '../model'
import { at } from '../toys'
import { T } from '../tuning'
import { plainFlank, plainWay, type Part } from './draw'

/** A cloud as big as a car over him alone. The rain says where the wind will come from. */
export const storm: Part = {
  id: 'storm',
  way: plainWay([0x6d7688, 0x667085], 0x3a4560, 0x9aa6bd),
  flank: plainFlank([0x6d7688, 0x9aa6bd, 0xc9574f, 0xe9d5a8]),
  things: {
    cloud: { draw(m, _f, t, _l, s) {
      const c = courseOf(s)
      if (s.x < t.x - 4 || s.x > t.x + t.long + 2 || s.fall?.kind === 'well') return
      const x = Math.min(t.x + t.long, Math.max(t.x, s.x + 0.3))
      const age = s.gust ? (s.tick - s.gust.tick) / 60 : 9
      // It slants a moment before the push, and harder while it blows.
      const slant = s.gust ? s.gust.side * ease(age / 0.3) * ease((T.gust.warn + T.gust.blow - age) / 0.2) * (age < T.gust.warn ? 0.5 : 1.15) : 0
      const o = point(c, x, s.height + 6.2, s.z * 0.4 - slant * 2.2)
      const f = { ...stand(c, x), o }
      const dark = hex(s.gust ? 0x4a5168 : 0x626b82)
      ball(m, f, [1.9, 0.72, 1.25], dark, 0, 14)
      ball(m, at(f, [-1.2, -0.12, 0.2]), [1.2, 0.55, 1], dark, 0, 12)
      ball(m, at(f, [1.25, -0.08, 0.1]), [1.15, 0.6, 1.05], dark, 0, 12)
      ball(m, at(f, [0.2, 0.42, -0.1]), [1.1, 0.7, 0.9], hex(0x7a849c), 0, 12)
      for (let i = 0; i < 46; i++) {
        const u = (s.tick * 0.028 + dice(i)) % 1
        // None between us and him: the ink line would draw it black on his cheese.
        const [across, deep] = [(dice(i + 60) - 0.5) * 4.6, (dice(i + 120) - 0.5) * 2.6]
        const near = Math.abs(across) < 1.6
        const p = (v: number) => at(f, [across, -0.5 - v * 5.6, near ? Math.min(-1.2, deep - 1.6 + slant * v * 3.4) : deep + slant * v * 3.4]).o
        rod(m, p(u), p(Math.min(1, u + (s.gust ? 0.13 : 0.08))), 0.035, hex(0xbfe6ff), 3, 3)
      }
    } },
    gust: { draw() {} },
  },
}
