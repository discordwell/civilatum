import { add, cross, dot, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Actor } from '../../../types'
import { ALP } from '../../stuff'
import { skin } from './form'

// Three swallows over the yard. One hardly looks at them; but their shadows run over the stones. (folk2 has the pair that lives under the eaves.)

const BACK: RGB = [0.055, 0.07, 0.13], BELLY: RGB = [0.62, 0.55, 0.46], THROAT: RGB = [0.3, 0.09, 0.05]
/** Where the nth of them is at t seconds: wide bends, low over the trough, up along the wall and round again. */
const at = (n: number, t: number): V3 => {
  const u = t * (0.5 + 0.045 * n) + n * 2.3
  return [-6 + 44 * Math.sin(u) + 9 * Math.sin(u * 2.7 + n), 41 + 8.5 * Math.sin(u * 1.31 + n * 1.7) + 3 * Math.sin(u * 3.1), 84 + 22 * Math.sin(u * 2 + n * 0.9) + 5 * Math.cos(u * 3.3)]
}
function swallow(s: Sink, n: number, t: number): void {
  const o = at(n, t), go = unit(sub(at(n, t + 0.05), o)), next = unit(sub(at(n, t + 0.3), at(n, t + 0.25)))
  // It leans into its bend.
  const turns = dot(cross(go, next), [0, 1, 0]), level = unit(cross(go, [0, 1, 0])), up0 = cross(level, go), lean = Math.max(-1.1, Math.min(1.1, turns * 3.4)), side = unit(add(mul(level, Math.cos(lean)), up0, -Math.sin(lean))), up = cross(side, go)
  const p = (x: number, y: number, z: number): V3 => [o[0] + go[0] * x + up[0] * y + side[0] * z, o[1] + go[1] * x + up[1] * y + side[1] * z, o[2] + go[2] * x + up[2] * y + side[2] * z]
  skin(s, 8, 7, (u, v) => { const a = u * 2 * Math.PI, r = 0.36 * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.86)) ** 0.7; return p(1.05 - v * 2.2, Math.sin(a) * r, Math.cos(a) * r) }, { c: (u, v) => (Math.sin(u * 2 * Math.PI) < -0.2 ? (v < 0.25 ? THROAT : BELLY) : BACK), stuff: ALP.feather, flip: true })
  // Some strokes, and then it glides.
  const beats = Math.max(0, Math.sin(t * 0.9 + n * 2)) ** 0.5, flap = 0.18 + beats * 0.75 * Math.sin(t * 17 + n)
  for (const k of [-1, 1]) for (const flip of [false, true]) {
    skin(s, 7, 2, (u, v) => { const w = u * 2.75, h = flap * w * (0.55 + 0.2 * u), sweep = 0.34 - 0.2 * w - 0.34 * u * u * w; return p(sweep - v * (0.78 * (1 - u) ** 0.7 + 0.03), h, k * (0.24 + w * Math.cos(flap * 0.5))) }, { c: BACK, stuff: ALP.feather, flip: flip !== k > 0 })
    skin(s, 1, 3, (u, v) => p(-1 - v * 1.35, 0.03, k * (0.05 + v * 0.42 + u * 0.13 * (1 - v))), { c: BACK, stuff: ALP.feather, flip: flip !== k > 0 })
  }
}
export const swallows: Actor<{ t: number }> = {
  id: 'yard.swallows', at: [0, 40, 84], wakes: 150, seen: 190,
  begin: () => ({ t: 0 }),
  // By night they sleep.
  step(me, s) { if ((s.night ?? 0) < 0.4) me.t++ },
  draw(me, sink, s) { if ((s.night ?? 0) < 0.4) for (let n = 0; n < 3; n++) swallow(sink, n, me.t / 60) },
}
