import { atIn, box, cross, hex, sub, turned, unit, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'

// What some of the climb's props look like from so far away that nobody counts their staves.

const cloth = hex(0xe4d9b7), teal = hex(0x0a9b9a), oak = hex(0x934031), dark = hex(0x302035), red = hex(0xef273a)
/** A covered wagon in seventy triangles; near by it has two thousand. */
export function wagon(s: Sink, f: Frame = turned([0, 0, 0], 0)): void {
  box(s, { ...f, o: atIn(f, [0, 1.7, 0]) }, [4.3, 0.85, 1.9], oak, STUFF.wood)
  for (const x of [-2.88, 2.88]) for (const z of [-2.12, 2.12]) box(s, { ...f, o: atIn(f, [x, 1.1, z]) }, [0.85, 0.85, 0.1], dark, STUFF.wood)
  const n = 6, p = (x: number, i: number): V3 => { const a = (i / n - 0.5) * Math.PI; return atIn(f, [x, 2.66 + 2.39 * Math.cos(a), 2.05 * Math.sin(a)]) }
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p(-4.39, i), p(4.39, i), p(4.39, i + 1), p(-4.39, i + 1)]
    s.quad(a, b, c, d, unit(cross(sub(d, a), sub(b, a))), i % (n - 1) ? cloth : teal, STUFF.cloth)
    for (const x of [-4.39, 4.39]) {
      const [q, r, m] = [p(x, i), p(x, i + 1), atIn(f, [x, 2.66, 0])], k = Math.sign(x)
      s.room(3)
      for (const v of [q, r, m]) s.corner(v[0], v[1], v[2], f.x[0] * k, f.x[1] * k, f.x[2] * k, dark, STUFF.cloth)
    }
  }
  for (const [w, c, y] of [[1, red, 5.08], [0.66, cloth, 5.1], [0.36, red, 5.12]] as const) s.quad(atIn(f, [-w, y, w]), atIn(f, [w, y, w]), atIn(f, [w, y, -w]), atIn(f, [-w, y, -w]), f.y, c, STUFF.cloth)
}
