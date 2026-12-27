import { atIn, box, hex, Sink, stamp, turned, type Frame } from '../deadwatch/ending/mesh'
import { at, car, cone, crate, peg, pennant, wagon } from './toys'
import { ease } from './course'
import { radius } from './model'

// A distant view of the destination. The close coil masks the foot of the Heap.
function panorama() {
  const m = new Sink()
  for (let i = 0; i < 10; i++) {
    const r = 9.4 - i * 0.69
    const f = turned([0, -6 + i * 1.1, 0], i * 0.74, 0, Math.sin(i * 3) * 0.13)
    box(m, f, [r, 0.81, r * 0.6], hex([0x158baf, 0xffab25, 0x2578d0, 0x41bc75, 0xfa3735][i % 5]))
    for (const x of [-1, 0, 1]) {
      peg(m, at(f, [x * r * 0.62, 0.8, 0]), 0.529, 0.55, 0xb6dfea)
    }
  }
  crate(m, turned([-5.73, 2.4, 0.8], -0.573, 0, 0.25))
  car(m, turned([-2.36, 3.44, 1.4], -0.368, 0, 0.25))
  wagon(m, turned([4, 0.22, 1.67], 0.58, 0, -0.46))
  box(m, turned([-0.12, 6.36, 0], 0.31, 0, -0.18), [3.61, 0.26, 1.93], hex(0x364475))
  const c = new Sink()
  cone(c, turned([0, 0, 0], 0))
  stamp(m, c, turned([2.42, 5.88, 0], 0.21, 0, -0.21), 2)
  stamp(m, c, turned([-5.494, 3.67, 0.9], 0.32, 0, 0.67), 1.5)
  pennant(m, turned([-0.59, 6.54, 0], 0), true)
  return m
}

const pile = panorama()
export function skyline(m: Sink, x: number, view: Frame) {
  if (x > 164) return
  const anchor = 3.79 + Math.sin(x / 11) - 1.3 * ease(x / 4)
  const h = 1.74 - ease(x / 4) * 0.87 - ease((x - 145) / 19) * 7
  const o = atIn(view, [anchor, h, -13.5])
  stamp(m, pile, turned(o, x / radius), 0.217)
}
