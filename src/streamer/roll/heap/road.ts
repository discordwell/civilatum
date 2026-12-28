import { box, hex, Sink, stamp, WORLD } from '../../deadwatch/ending/mesh'
import { courseOf, slope } from '../course'
import { along } from '../math'
import { place } from '../model'
import { at, car, cone } from '../toys'
import { plainFlank, plainWay, slab, type Part } from './draw'

const plain = plainWay([0x596887, 0x57667f], 0x266aaa, 0xf53a41)
const box4 = new Sink()
car(box4, WORLD, 0xe83542)

/** Asphalt, cones, the parked box car, and the red rail over the second half of it. */
export const road: Part = {
  id: 'road',
  way(m, c, a, b, i) {
    plain(m, c, a, b, i)
    if (i % 3 === 0) slab(m, c, a, b, -0.08, 0.08, 0.012, 0, 0xfff2cb)
  },
  flank: plainFlank([0x596887, 0x3a4560, 0xf5813a, 0xdfe5ee, 0x7f8fac]),
  things: {
    cone: { draw(m, f, t, l) {
      if (l.gone) return
      cone(m, at(f, [l.x, l.y, l.z], 0, 0, -l.a), 0.95)
    } },
    // Its top is where the rules have it: 1.05 over the way at the bonnets, 1.95 at the roof. It sags as he lands.
    car: { draw(m, f, t, l, s) {
      const age = (s.tick - l.hit) / 60
      const sag = age < 0.9 ? Math.exp(-age * 5) * Math.cos(age * 18) * 0.2 : 0
      stamp(m, box4, at(f, [0, -0.02 - Math.max(0, sag), 0]), [1.12, 0.735 - sag * 0.08, 1.22])
    } },
    rail: { still: true, draw(m, _f, t, _l, s) {
      const c = courseOf(s)
      const n = Math.ceil(t.long)
      for (let i = 0; i < n; i++) {
        const [a, b] = [t.x + (t.long * i) / n, t.x + (t.long * (i + 1)) / n]
        const P = (x: number) => along(t.tops!, x - t.x)
        const mid = (a + b) / 2
        const grade = slope(c, mid) + (P(b) - P(a)) / (b - a)
        box(m, place(c, mid, P(mid) - 0.1, t.z, grade), [(b - a) / 2 + 0.02, 0.1, t.wide], hex(i % 2 ? 0xf53a41 : 0xff5a55))
        box(m, place(c, mid, P(mid) + 0.012, t.z, grade), [0.12, 0.012, t.wide * 0.6], hex(0xffbf29))
        if (i % 4 === 1) box(m, place(c, mid, P(mid) / 2 - 0.1, t.z - 0.3), [0.07, P(mid) / 2, 0.07], hex(0x303858))
      }
    } },
  },
}
