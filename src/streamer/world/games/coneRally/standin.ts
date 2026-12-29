import { add, hex, mul, sub, unit, cross, type RGB, type Sink } from '../../../deadwatch/ending/mesh'
import { ease, mix } from '../../../roll/math'
import { bankAt, highAt, LAP, trackAt, trackNear } from '../../places/rally/line'
import type { Place, V3 } from '../../types'
import { STUFF } from '../../types'

// Stands in for places/rally until that is there: the same road by the numbers of its sheet, the kicker, the gap and the
// giant cone as plain shapes.

const LINE = Array.from({ length: Math.floor(LAP) + 1 }, (_, s) => trackAt(s).at)

/** The road at a point; where two lie above each other the lower one, for the upper one is missing there. */
const nearRoad = (x: number, z: number): { s: number; side: number; half: number } | null => {
  const low = trackNear(x, z, 3), high = trackNear(x, z)
  const on = Math.abs(low.side) < 9 && low.s > 401 && low.s < 540 ? low : high.s > 186 && high.s < 204 ? low : high
  if (on.s > 186 && on.s < 204) return null
  return { ...on, half: on.s < 204 ? 7 : on.s < 401 ? 7 : on.s < 540 ? 5.5 : 7 }
}
const L = LINE.length

const orange = hex(0xff6018), cream = hex(0xfff5d7)
function strip(s: Sink, from: number, to: number, left: (s: number) => V3, right: (s: number) => V3, c: (i: number) => RGB, stuff: number, step = 2) {
  for (let a = from, i = 0; a < to; a += step, i++) {
    const [p, q, r, t] = [left(a), right(a), right(Math.min(to, a + step)), left(Math.min(to, a + step))]
    s.quad(p, q, r, t, unit(cross(sub(q, p), sub(t, p))), c(i), stuff)
  }
}
const sideways = (s: number): V3 => {
  const a = LINE[Math.floor(s - 1 + L) % L], b = LINE[Math.floor(s + 1) % L]
  return unit([-(b[2] - a[2]), 0, b[0] - a[0]])
}
const mid = (s: number): V3 => {
  const i = Math.floor(s), a = LINE[i % L], b = LINE[(i + 1) % L]
  return [0, 1, 2].map((k) => mix(a[k], b[k], s - i)) as unknown as V3
}

const place: Place = {
  id: 'rally', file: 'cone rally', x: 215, z: 110, rx: 102, rz: 108,
  land(x, z, y) {
    if (Math.hypot(x, z) < 186) return y
    const hill = 9 * ease(1 - Math.hypot((x - 250) / 34, (z - 62) / 44))
    const cape = x > 240 ? Math.max(y, 5.5 * ease((318 - x) / 14)) : Math.max(y, 5)
    const pond = Math.hypot((x - 270) / 14, (z - 143) / 26)
    let out = Math.max(cape, 5 + hill) - 3.6 * ease((1.15 - pond) / 0.4)
    const on = nearRoad(x, z)
    if (on) out = mix(highAt(on.s) + bankAt(on.s) * on.side, out, ease((Math.abs(on.side) - on.half - 1.5) / 9))
    return out
  },
  paint(x, z) {
    const on = nearRoad(x, z)
    return on && Math.abs(on.side) < on.half ? { floor: 'road', tint: hex(0x3e5172) } : null
  },
  build(site) {
    site.draw((s) => {
      const high = (t: number) => mid(178)[1] + (13 - mid(178)[1]) * ((t - 178) / 8) ** 1.25
      const on = (t: number, side: number): V3 => {
        const p = add(mid(t), sideways(t), side * 5)
        return [p[0], high(t) + 0.02, p[2]]
      }
      strip(s, 178, 186, (t) => on(t, 1), (t) => on(t, -1), (i) => (i % 2 ? hex(0xe5a058) : hex(0xffbf67)), STUFF.wood, 1)
    }, { solid: true, floor: 'wood' })
    site.draw((s) => {
      // Inside and outside of the cone that lies there.
      const n = 28
      const ring = (t: number, k: number, more: number): V3 => {
        const u = (t - 136) / 40, r = mix(10.5, 3.8, u) + more, a = (k / n) * Math.PI * 2
        const p = add(mid(136 + u * 40), sideways(156), Math.cos(a) * r)
        return [p[0], p[1] + mix(10.5, 3.8, u) * 0.82 + Math.sin(a) * r, p[2]]
      }
      for (let t = 136, i = 0; t < 176; t += 2, i++) for (let k = 0; k < n; k++) {
        const c = Math.floor((t - 136) / 6) % 2 ? cream : orange
        const [a, b, d, e] = [ring(t, k, 0), ring(t, k + 1, 0), ring(t + 2, k + 1, 0), ring(t + 2, k, 0)]
        const m = unit(cross(sub(b, a), sub(e, a)))
        if (Math.sin((k + 0.5) / n * Math.PI * 2) > -0.75) s.quad(a, b, d, e, mul(m, -1), c, STUFF.glow)
        const [f, g, h, j] = [ring(t, k, 0.4), ring(t, k + 1, 0.4), ring(t + 2, k + 1, 0.4), ring(t + 2, k, 0.4)]
        s.quad(f, g, h, j, m, c, STUFF.gloss)
      }
    }, { solid: true, floor: 'rubber' })
    site.way({ id: 'lap', loop: true, points: LINE })
    site.spot('view', 216, 105, (354 * Math.PI) / 180)
  },
}

export const standinPlace = place
