import { box, hex, rod, type V3 } from '../../deadwatch/ending/mesh'
import { floor } from '../course'
import { clamp, ease } from '../math'
import { spotAt } from '../model'
import { at, peg } from '../toys'
import { slab, type Part } from './draw'

/** A door, a ladder, a road sign and a surfboard one after the other, sky on both sides, and the button at the end. */
export const tower: Part = {
  id: 'tower',
  way(m, c, a, b, i) {
    const x = (a + b) / 2
    // Between the boards only a beam; the boards themselves are things.
    const board = c.things.some((t) => t.kind === 'board' && x > t.x && x < t.x + t.long)
    slab(m, c, a, b, -0.16, 0.16, -0.22, 0.24, 0x303858)
    if (!board) slab(m, c, a, b - 0.012, -1.2, 1.2, 0, 0.2, 0x4fb477, 0x2f8f5a)
    if (i % 2 === 0) {
      const turn = c.shape.bearing(a)
      const p = (y: number, out: number): V3 => spotAt([turn, out, y])
      rod(m, p(floor(c, a) - 0.45, 6.5), p(floor(c, a) - 5.2, 3.4), 0.1, hex(0x303858), 0, 5)
    }
  },
  flank() {},
  set(m) {
    // What holds it up: a stack of crates in the middle.
    for (let i = 0; i < 6; i++) box(m, { o: [0, 14.6 + i * 2.1, 0], x: [Math.cos(i), 0, Math.sin(i)], y: [0, 1, 0], z: [-Math.sin(i), 0, Math.cos(i)] },
      [3 - i * 0.22, 1.04, 3 - i * 0.22], hex([0xe9d5a8, 0x7f8fac, 0xd98a4e][i % 3]), 10)
  },
  things: {
    board: { draw(m, f, t, _l, s) {
      // It tips under the wheel: down at the end he is on.
      const u = clamp((s.x - t.x) / t.long)
      const on = !s.fall && s.x > t.x && s.x < t.x + t.long && !s.air
      const give = on ? 0.13 * ease(Math.min(s.x - t.x, t.x + t.long - s.x) / 1.2) : 0
      const b = at(f, [0, -give - 0.1, 0], 0, 0, on ? (0.5 - u) * 0.05 : 0)
      const L = t.long / 2 - 0.05
      if (t.look === 'ladder') {
        for (const z of [-0.85, 0.85]) box(m, at(b, [0, 0, z]), [L, 0.09, 0.13], hex(0xc3cad6))
        for (let i = 0; i < 9; i++) box(m, at(b, [-L + 0.3 + i * ((2 * L - 0.6) / 8), 0, 0]), [0.16, 0.07, 0.85], hex(0xaeb7c6))
        return
      }
      const paint = { door: 0x2f9e8f, sign: 0xffc72e, surf: 0xff6fae }[t.look!] ?? 0xffffff
      box(m, b, [L, 0.1, t.wide], hex(paint))
      if (t.look === 'door') {
        for (const x of [-1.1, 1.1]) box(m, at(b, [x, 0.105, 0]), [0.85, 0.012, 0.85], hex(0x278577))
        box(m, at(b, [L - 0.4, 0.16, 0.9]), [0.12, 0.08, 0.12], hex(0xffc72e))
      }
      if (t.look === 'sign') for (const z of [-1, 1]) box(m, at(b, [0, 0.105, z * (t.wide - 0.14)]), [L - 0.1, 0.012, 0.05], hex(0x291d30))
      if (t.look === 'surf') box(m, at(b, [0, 0.105, 0]), [L, 0.012, 0.13], hex(0xfff1cf))
    } },
    button: { draw(m, f, _t, _l, s, look) {
      const age = s.pressed === null ? 99 : (s.tick - s.pressed) / 60
      // Lit it stays down; not lit it goes down, click, and comes up again, click.
      const down = s.pressed === null ? 0 : look.lit ? ease(age / 0.14) : ease(age / 0.14) * (1 - ease((age - 0.7) / 0.14))
      peg(m, at(f, [0, -0.12, 0]), 1.5, 0.14, 0x303858, 28)
      peg(m, at(f, [0, 0.02 - down * 0.02, 0]), 1.2, 0.2 - down * 0.17, look.lit ? 0x2ff07a : 0x9aa6a2, 28)
      if (look.lit) peg(m, at(f, [0, 0.03 - down * 0.02, 0]), 0.9, 0.2 - down * 0.17, 0xb6ffd0, 24)
    } },
  },
}
