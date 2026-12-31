import { add, cross, hex, mul, tube, along, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { puff } from '../../../../roll/props/kit'
import { wears } from '../../../hero/worn'
import { since, which, type Beat } from '../../../isle/beat'
import { STUFF, type State } from '../../../types'

// An ox who tosses somebody has been eating until then. The first time a daisy is left on him, behind his ear; the second time all of the rest.

const WHITE: RGB = [1.05, 1.02, 0.94], GOLD = hex(0xffc42e), GREEN = hex(0x5f9a35), PALE = hex(0x9fc04a)
const STAYS = 5.5, HAY = 2.6
export const DAISY = 'ring-ox'
wears(DAISY, {
  draw(sink, s, { head, lid }) {
    const b = (s.cast[DAISY] as { beat?: Beat } | undefined)?.beat, t = b && b.n > 0 ? since(b, s) : -1
    if (!b || t < 0 || s.fall || !(s.ride.kind === 'wheel')) return
    const up: V3 = [0, 1, 0], sway = 0.14 * Math.sin(s.tick * 0.17) + 0.25 * Math.exp(-t * 3) * Math.sin(t * 16)
    if (which(b, 2) === 0) {
      if (t > STAYS) return
      const k = Math.min(1, (STAYS - t) * 5), o = add(add(lid.o, lid.z, 0.66), lid.x, -0.05), way = unit(add(add(up, lid.z, 0.55 + sway), lid.x, -0.35)), top = add(add(o, way, 0.72 * k), lid.z, sway * 0.4)
      tube(sink, along([add(o, way, -0.15), add(o, way, 0.35 * k), top], () => 0.035, lid.x), { c: GREEN, segs: 5, caps: false, stuff: STUFF.matt })
      flower(sink, top, unit(add(add(mul(lid.x, -0.55), lid.z, 0.75), up, 0.35)), 0.52 * k)
      return
    }
    if (t > HAY) return
    // A bunch as large as his head, hanging down over his eyes.
    const drops = Math.max(0, t - HAY + 0.45) * 3
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996, r = 0.62 * Math.sqrt((i + 0.5) / 46), root = add(add(add(lid.o, lid.x, Math.cos(a) * r), lid.z, Math.sin(a) * r), lid.y, 0.62 - 0.5 * r * r), out = unit(add(add(mul(lid.x, Math.cos(a) * (0.7 + r)), lid.z, Math.sin(a) * (0.7 + r)), up, 0.55 - r))
      const long = 0.75 + 0.35 * ((i * 0.618) % 1), mid = add(root, out, long * 0.5), tip = add(add(add(root, out, long * 0.95), up, -0.75 * r - 0.2 + 0.06 * Math.sin(s.tick * 0.3 + i)), up, -drops * drops * ((i % 5) + 1) * 0.3), side = mul(unit(cross(out, up)), 0.05)
      sink.room(9)
      for (const [p, w, c] of [[root, 1, GREEN], [root, -1, GREEN], [mid, 1, PALE], [root, -1, GREEN], [mid, -1, PALE], [mid, 1, PALE], [mid, 1, PALE], [mid, -1, PALE], [tip, 0, PALE]] as const) sink.corner(p[0] + side[0] * w, p[1] + side[1] * w, p[2] + side[2] * w, out[0], 0.6, out[2], c, STUFF.matt)
    }
    flower(sink, add(add(head.o, lid.y, 0.95), lid.z, 0.35), unit(add(mul(lid.x, -0.3), add(lid.z, up, 0.5), 1)), 0.42)
  },
})
function flower(s: Sink, o: V3, z: V3, r: number): void {
  const x = unit(cross([0, 1, 0], z)), y = cross(z, x), at = (a: number, d: number, out: number): V3 => add(add(add(o, x, Math.cos(a) * d), y, Math.sin(a) * d), z, out)
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.2832, w = 0.24
    s.quad(at(a - w * 0.6, r * 0.25, 0), at(a - w, r * 0.86, 0.04), at(a, r * 1.05, 0.02), at(a + w, r * 0.86, 0.04), z, WHITE, STUFF.matt)
    s.quad(at(a - w * 0.6, r * 0.25, 0), at(a + w, r * 0.86, 0.04), at(a + w * 0.6, r * 0.25, 0), at(a, r * 0.2, 0), z, WHITE, STUFF.matt)
  }
  puff(s, { o: add(o, z, 0.03), x, y, z }, [r * 0.34, r * 0.34, r * 0.18], GOLD, 10, STUFF.matt)
}
