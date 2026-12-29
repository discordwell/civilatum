import { ball, FLOATS, Sink, WORLD } from '../../deadwatch/ending/mesh'
import { puff } from '../../roll/props/kit'
import type { Frame, RGB, V3 } from '../types'

/** The same latitude rings as the props. Index their corners once. Only transform a
 * point and work out its normal once per frame, even where six triangles meet. */
function template(n: number, rows: number) {
  const m = new Sink()
  puff(m, WORLD, [1, 1, 1], WORLD.x, n, 0, rows)
  const points: number[] = [], order: number[] = []
  const found = new Map<string, number>()
  for (let i = 0; i < m.n; i += FLOATS) {
    const p = m.data.slice(i, i + 3)
    const key = p.join()
    let j = found.get(key)
    if (j === undefined) {
      j = points.length
      found.set(key, j)
      points.push(...p)
    }
    order.push(j * 2)
  }
  const src = new Float32Array(points), indices = new Uint16Array(order)
  const tmp = new Float32Array(points.length * 2)
  return (out: Sink, { o, x, y, z }: Frame, [rx, ry, rz]: V3, c: RGB, stuff: number) => {
    const sx = 1 / rx, sy = 1 / ry, sz = 1 / rz
    for (let i = 0; i < src.length; i += 3) {
      const u = src[i], v = src[i + 1], w = src[i + 2]
      const a = u * sx, b = v * sy, d = w * sz
      const k = 1 / Math.sqrt(a * a + b * b + d * d)
      const j = i * 2
      tmp[j] = o[0] + x[0] * rx * u + y[0] * ry * v + z[0] * rz * w
      tmp[j + 1] = o[1] + x[1] * rx * u + y[1] * ry * v + z[1] * rz * w
      tmp[j + 2] = o[2] + x[2] * rx * u + y[2] * ry * v + z[2] * rz * w
      tmp[j + 3] = (x[0] * a + y[0] * b + z[0] * d) * k
      tmp[j + 4] = (x[1] * a + y[1] * b + z[1] * d) * k
      tmp[j + 5] = (x[2] * a + y[2] * b + z[2] * d) * k
    }
    out.room(indices.length)
    for (let i = 0; i < indices.length; i++) {
      const j = indices[i]
      out.corner(tmp[j], tmp[j + 1], tmp[j + 2], tmp[j + 3], tmp[j + 4], tmp[j + 5], c, stuff)
    }
  }
}

const big = template(14, 7), mid = template(10, 5), paw = template(8, 4), glint = template(6, 3)
const brim = template(18, 4)
export function small(m: Sink, f: Frame, r: V3, c: RGB, stuff = 0, n = 14, from = 0, to = 1) {
  if (to < 1) return ball(m, f, r, c, stuff, n === 30 ? 18 : 12, from, to)
  const put = n >= 20 ? (r[1] < 0.08 ? brim : big) : n >= 16 ? mid : n >= 12 ? paw : glint
  put(m, f, r, c, stuff)
}
