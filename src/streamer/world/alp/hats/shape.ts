import { FLOATS, type Sink } from '../../../deadwatch/ending/mesh'
import { scale } from '../../hats/millinery'

// A hat as a black shape: what one sees of it in a clip as large as a stamp. For the sheet (shapes.check.ts) and for the rule that holds for all of them (hats.test.ts).

/** How wide the helmet is from one side to the other, in metres at the size of a hat (draw/portrait.ts, `helmet`). */
export const HELMET_WIDE = 1.52 * scale
/** `on`: how much of each point it covers, 0 to 1. `wide`: of the whole shape, in metres. */
export interface Shape { w: number; h: number; on: number[]; wide: number }

/** As one sees it from `yaw` to the left of the way he looks and a little above, `points` at its longest. */
export function shapeOf(s: Sink, yaw: number, points: number, up = 0.12, fine = 4): Shape {
  const d = s.data, c = Math.cos(yaw), n = Math.sin(yaw), many = s.n / FLOATS, p = new Float32Array(many * 2)
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (let i = 0; i < many; i++) {
    const [x, y, z] = [d[i * FLOATS]!, d[i * FLOATS + 1]!, d[i * FLOATS + 2]!], u = -x * n - z * c, v = y * Math.cos(up) - (x * c - z * n) * Math.sin(up)
    p[i * 2] = u
    p[i * 2 + 1] = v
    ;[x0, x1, y0, y1] = [Math.min(x0, u), Math.max(x1, u), Math.min(y0, v), Math.max(y1, v)]
  }
  const k = (points * fine) / Math.max(x1 - x0, y1 - y0), w = Math.ceil((x1 - x0) * k / fine) + 4, h = Math.ceil((y1 - y0) * k / fine) + 4, W = w * fine, H = h * fine, all = new Uint8Array(W * H)
  for (let i = 0; i < many; i += 3) {
    const q = [0, 1, 2].map((j) => [(p[(i + j) * 2]! - x0) * k + 2 * fine, (y1 - p[(i + j) * 2 + 1]!) * k + 2 * fine] as const), [a, b, e] = q as [readonly [number, number], readonly [number, number], readonly [number, number]]
    const area = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0])
    if (Math.abs(area) < 1e-9) continue
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], e[1]))); y <= Math.min(H - 1, Math.max(a[1], b[1], e[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], e[0]))); x <= Math.min(W - 1, Math.max(a[0], b[0], e[0])); x++) {
      const [px, py] = [x + 0.5, y + 0.5], r = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area, t = ((px - a[0]) * (e[1] - a[1]) - (py - a[1]) * (e[0] - a[0])) / area
      if (r >= -0.02 && t >= -0.02 && r + t <= 1.02) all[y * W + x] = 1
    }
  }
  const on = Array.from({ length: w * h }, (_, i) => { let sum = 0; for (let y = 0; y < fine; y++) for (let x = 0; x < fine; x++) sum += all[(Math.floor(i / w) * fine + y) * W + (i % w) * fine + x]!; return sum / (fine * fine) })
  return { w, h, on, wide: x1 - x0 }
}

/** How round it is: 1 is the upper half of an egg, whatever its height; what stands off it or is missing from it counts. And how wide. */
export function roundness({ w, h, on, wide }: Shape): { round: number; wide: number } {
  let [x0, x1, y0, y1] = [w, 0, h, 0]
  on.forEach((v, i) => { if (v > 0.5) [x0, x1, y0, y1] = [Math.min(x0, i % w), Math.max(x1, i % w + 1), Math.min(y0, Math.floor(i / w)), Math.max(y1, Math.floor(i / w) + 1)] })
  let [both, one] = [0, 0]
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const a = on[y * w + x]! > 0.5, b = Math.hypot((x + 0.5 - (x0 + x1) / 2) / ((x1 - x0) / 2), (y1 - y - 0.5) / (y1 - y0)) < 1
    both += +(a && b)
    one += +(a || b)
  }
  return { round: both / one, wide }
}
