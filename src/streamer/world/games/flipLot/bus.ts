import { atIn, turned } from '../../../deadwatch/ending/mesh'
import { at, block, box, ink, lathe, metal, red, tyreBlack, white } from '../../cast/paint'
import { C } from '../../places/flips/shapes'
import { write } from '../../signs'
import type { Prop } from '../../types'

// "At the end of the mega ramp there's a school bus, and you jump the bus." He asked for it, so it is parked there, across the
// gap between the ramp and the canvas. There is nobody in it.

const LONG = 5.6, HALF = 1.34
export const BUS: Prop = {
  id: 'flips.bus', floor: 'metal', solid: (s) => box(s, turned([0, 1.75, 0], 0), [LONG, 1.7, HALF], C.yellow),
  draw(s) {
    const f = turned([0, 0, 0], 0)
    block(s, at(f, [-0.55, 2.05, 0]), [LONG - 0.6, 1.3, HALF], C.yellow, 0.26, 1)
    block(s, at(f, [LONG - 0.55, 1.35, 0]), [0.62, 0.62, HALF - 0.1], C.yellow, 0.22, 1)
    block(s, at(f, [-0.55, 3.34, 0]), [LONG - 0.8, 0.1, HALF - 0.2], white, 0.08)
    for (const k of [-1, 1]) {
      const wall = at(f, [0, 0, k * (HALF + 0.012)], k < 0 ? Math.PI : 0)
      for (let i = 0; i < 7; i++) block(s, at(wall, [k * (-4.75 + i * 1.32), 2.52, 0]), [0.52, 0.42, 0.02], ink, 0.1)
      for (const y of [1.18, 1.72]) box(s, at(wall, [k * -0.55, y, 0]), [LONG - 0.75, 0.05, 0.015], ink)
      write(s, at(wall, [k * -0.6, 1.45, 0.01]), 'SCHOOL BUS', { high: 0.36, middle: true, seed: 4 })
      for (const x of [-3.7, 3.55]) {
        const hub = at(f, [x, 0.62, k * (HALF - 0.18)], 0, (k * Math.PI) / 2)
        lathe(s, hub, [[-0.2, 0.58], [-0.12, 0.62], [0.2, 0.62], [0.26, 0.55], [0.26, 0.34], [0.28, 0.3, metal]], tyreBlack, 14)
      }
      // Lights, and the arm that says stop: it is out.
      lathe(s, at(f, [LONG + 0.05, 1.42, k * 0.86], 0, 0, -Math.PI / 2), [[0, 0.19], [0.1, 0.17, white], [0.13, 0.1]], metal, 10)
      block(s, at(f, [LONG - 1.05, 3.5, k * 0.95]), [0.12, 0.14, 0.18], red, 0.05, 1)
    }
    const stop = at(f, [3.1, 1.95, HALF + 0.52], Math.PI / 2)
    lathe(s, at(stop, [0, 0, 0], 0, Math.PI / 2, Math.PI / 8), [[-0.03, 0.42], [0.03, 0.42]], red, 8)
    for (const k of [-1, 1]) write(s, at(stop, [0, 0, 0.035 * k], k < 0 ? Math.PI : 0), 'STOP', { high: 0.22, middle: true, colour: white, seed: 6 })
    box(s, { ...stop, o: atIn(stop, [0.45, 0, 0]) }, [0.1, 0.05, 0.03], metal)
    block(s, at(f, [LONG - 0.88, 2.5, 0]), [0.08, 0.48, HALF - 0.24], ink, 0.06)
    for (const x of [-LONG - 0.12, LONG + 0.14]) block(s, at(f, [x, 0.66, 0]), [0.09, 0.14, HALF], ink, 0.05)
  },
}
