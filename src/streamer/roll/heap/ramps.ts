import { ball, box, hex, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { ease } from '../math'
import { at, pennant } from '../toys'
import { plainFlank, plainWay, type Part } from './draw'

/** A number out of bars, as on a clock radio: no text in WebGL. */
const BARS: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }
const AT: Record<string, [number, number, boolean]> = {
  a: [0, 1, false], b: [0.5, 0.5, true], c: [0.5, -0.5, true], d: [0, -1, false], e: [-0.5, -0.5, true], f: [-0.5, 0.5, true], g: [0, 0, false],
}
export function figure(m: Sink, f: Frame, n: number, k: number, color = 0x291d30) {
  const text = String(n)
  ;[...text].forEach((d, i) => {
    const o = (i - (text.length - 1) / 2) * 1.5
    for (const bar of BARS[d]) {
      const [x, y, up] = AT[bar]
      box(m, at(f, [(o + x) * k, y * k, 0]), up ? [0.13 * k, 0.5 * k, 0.02] : [0.5 * k, 0.13 * k, 0.02], hex(color), 3)
    }
  })
}

/** Blue and red: two runs down, two kickers, a jury of rubber ducks, a small green flag. */
export const ramps: Part = {
  id: 'ramps',
  way: plainWay([0x4173b0, 0x3c6aa4], 0xf53a41, 0xffbf29),
  flank: plainFlank([0x3772cf, 0xf0525c, 0xfff2cb, 0x5b8fd6, 0xffbf29]),
  things: {
    ducks: { draw(m, f, t, _l, s) {
      const age = s.jury ? (s.tick - s.jury.tick) / 60 : 99
      const up = ease(age / 0.25) * (1 - ease((age - 2.2) / 0.3))
      box(m, at(f, [0, 0.2, -0.3]), [2.4, 0.3, 0.7], hex(0xe9e2d0))
      for (let i = 0; i < 3; i++) {
        const d = at(f, [(i - 1) * 1.6, 0.5 + Math.abs(Math.sin(s.tick / 14 + i)) * 0.06, 0], -0.25)
        ball(m, at(d, [0, 0.38, 0]), [0.62, 0.42, 0.46], hex(0xffd22e), 1, 12)
        ball(m, at(d, [0.28, 1, 0]), [0.34, 0.34, 0.34], hex(0xffd22e), 1, 12)
        box(m, at(d, [0.66, 0.94, 0]), [0.17, 0.06, 0.17], hex(0xff7e2d))
        if (up <= 0) continue
        const board = at(d, [0, 1.35 + up * 1.05, 0.1])
        box(m, board, [0.62, 0.62 * up, 0.05], hex(0xfff6d8))
        if (up > 0.8 && s.jury) figure(m, at(board, [0, 0, 0.08]), s.jury.marks[i], 0.32)
      }
    } },
    flag: { draw(m, f, _t, _l, s) {
      pennant(m, f, true, s.tick / 9)
    } },
  },
}
