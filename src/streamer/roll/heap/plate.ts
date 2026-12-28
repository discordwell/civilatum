import { box, hex } from '../../deadwatch/ending/mesh'
import { slope } from '../course'
import { place } from '../model'
import { at, peg } from '../toys'
import { plainFlank, plainWay, type Part } from './draw'

const plain = plainWay([0xbecbd1, 0xc0cfd7], 0x266aaa, 0x8fa3b3)

/** Grey baseplates and big bricks. */
export const plate: Part = {
  id: 'plate',
  way(m, c, a, b, i) {
    plain(m, c, a, b, i)
    const x = (a + b) / 2
    for (let j = -2; j <= 2; j++) peg(m, place(c, x, -0.065, j * 1.1, slope(c, x)), 0.24, 0.1, 0xd2dce2)
  },
  flank: plainFlank([0xef4a4a, 0x3772cf, 0xffc13b, 0x4fb477, 0xe9e2d0]),
  things: {
    // Where the box car of CAR GAME (1) used to stand.
    chalk: { still: true, draw(m, f, t) {
      const line = (x: number, z: number, long: number, wide: number) => box(m, at(f, [x, 0.012, z]), [long, 0.01, wide], hex(0xffffff), 3)
      for (const k of [-1, 1]) {
        line(0, k * t.wide, t.long / 2, 0.06)
        line((k * t.long) / 2, 0, 0.06, t.wide)
        line(-0.5 + k * 1.1, 0, 0.06, t.wide * 0.8)
        for (const x of [-1.7, 1.7]) line(x, k * (t.wide + 0.24), 0.5, 0.05)
      }
    } },
    bar: { still: true, draw(m, f, t) {
      const n = Math.round(t.wide / 0.82)
      for (let i = 0; i < n * 2; i++) {
        const b = at(f, [0, t.tops![0][1] / 2, -t.wide + 0.41 + i * 0.82 * (t.wide / (n * 0.82))])
        box(m, b, [t.long / 2, t.tops![0][1] / 2, 0.39], hex(i % 2 ? 0xe23c3c : 0xf25252))
        peg(m, at(b, [0, t.tops![0][1] / 2, 0]), 0.17, 0.07, 0xf25252)
      }
    } },
  },
}
