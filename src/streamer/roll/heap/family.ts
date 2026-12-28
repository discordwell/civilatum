import { box, hex, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { ease } from '../math'
import { stand } from '../model'
import { courseOf } from '../course'
import { at, peg } from '../toys'
import { plainFlank, plainWay, type Part } from './draw'

const paints = [0xb5532f, 0x3f8f8b, 0xc99a2e, 0x7a5aa6]
const green = 0x7fae6a

function wagon(m: Sink, f: Frame, long: number) {
  const L = long / 2
  // The far side whole, the near one cut away: a sill, two posts, wheels.
  box(m, at(f, [0, 1.1, -2.3]), [L, 1.2, 0.12], hex(green))
  for (const x of [-L + 0.2, -1.2, 1.4]) box(m, at(f, [x, 3.7, -2.3]), [0.12, 1.7, 0.08], hex(green))
  box(m, at(f, [0, -0.1, 2.35]), [L, 0.22, 0.1], hex(0x9a4828))
  box(m, at(f, [-1.4, 5.5, -0.75]), [L - 1.3, 0.12, 1.65], hex(green))
  for (const x of [-L + 1.7, L - 1.5]) for (const z of [-1, 1]) {
    const w = at(f, [x, -0.5, z * 2.3], 0, (z * Math.PI) / 2)
    peg(m, w, 0.95, 0.4, 0x20243a, 18)
    peg(m, at(w, [0, 0.4, 0]), 0.5, 0.05, 0xefe1c9, 14)
  }
  // Two rows of seats, the dash, the bonnet: as high as the rules have them.
  for (const x of [-1.7, 0.9]) box(m, at(f, [x, 0.33, 0]), [0.45, 0.36, 2], hex(0xc9574f))
  box(m, at(f, [-0.8, 0.12, 0]), [L - 0.9, 0.13, 2.1], hex(0x59627a))
  box(m, at(f, [3.25, 0.36, 0]), [1.1, 0.42, 2.1], hex(green))
}

/** Luggage everywhere, and the station wagon it comes from, its nose out over the well. */
export const family: Part = {
  id: 'family',
  way: plainWay([0xd9c7a3, 0xd2bf99], 0x7a4a34, 0x7fae6a),
  flank: plainFlank([...paints, 0xe9d5a8]),
  things: {
    suitcase: { draw(m, f, t, l, s) {
      if (l.gone) return
      const c = courseOf(s)
      const x = t.x + l.x
      const b = at(stand(c, x, 0.42 + l.y, l.z), [0, 0, 0], l.vy ? l.a : l.va ? (s.tick - l.hit) * l.va / 60 : 0, 0, l.vy ? l.a : 0)
      box(m, b, [0.48, 0.34, 0.72], hex(paints[s.things.indexOf(l) % 4]))
      for (const z of [-0.4, 0.4]) box(m, at(b, [0, 0, z]), [0.5, 0.36, 0.07], hex(0xf3e2bd))
      box(m, at(b, [0, 0.42, 0]), [0.08, 0.07, 0.24], hex(0x4a3140))
    } },
    wagon: { still: true, draw(m, f, t) {
      wagon(m, f, t.long)
    } },
    // She waves, and lifts her feet while he goes under.
    grandma: { draw(m, f, _t, _l, s) {
      const under = ease(1 - Math.abs(s.x - 209) / 3.4)
      const b = at(f, [0, 5.7, 0.2], -0.3)
      box(m, at(b, [0, 0.55, 0]), [0.42, 0.55, 0.4], hex(0x8f6cc7))
      box(m, at(b, [0, 1.42, 0]), [0.3, 0.32, 0.3], hex(0xffd2ab))
      box(m, at(b, [-0.04, 1.8, 0]), [0.36, 0.15, 0.36], hex(0xe6e6ee))
      box(m, at(b, [0, 1.35, 0.7], 0, 0.5 + Math.sin(s.tick / 7) * 0.5), [0.09, 0.5, 0.09], hex(0x8f6cc7))
      for (const x of [-0.2, 0.2]) box(m, at(b, [x, 0.12 + under * 0.5, 0.65 + under * 0.2], 0, 0.2 - under * 1.3), [0.11, 0.42, 0.12], hex(0x4a3140))
    } },
    dog: { draw(m, f, _t, _l, s) {
      const look = s.x < 214 ? Math.sin(s.tick / 50) * 0.15 - 0.9 : 0.6
      const b = at(f, [0, 0.95, 0])
      box(m, at(b, [0, 0.3, 0]), [0.35, 0.5, 0.35], hex(0xc98a4b))
      const h = at(b, [0.1, 1.05, 0], look)
      box(m, h, [0.36, 0.3, 0.32], hex(0xd79a58))
      box(m, at(h, [0.42, -0.08, 0]), [0.2, 0.14, 0.18], hex(0xf0d3a4))
      box(m, at(h, [0.62, -0.02, 0]), [0.05, 0.06, 0.07], hex(0x291d30))
      for (const z of [-1, 1]) box(m, at(h, [-0.1, -0.05, z * 0.38]), [0.14, 0.28, 0.06], hex(0x8a5a3c))
    } },
  },
}
