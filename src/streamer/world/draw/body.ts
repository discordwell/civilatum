import { WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { cloth as c, Sculpt, tau } from './sculpt'

const cos = Math.cos, sin = Math.sin
const pad = ([x, y, z]: V3): V3 => [x, y < 0 ? Math.max(y * 0.91, -0.099) : y, z * (1 + 0.41 * x)]

function paws(m: Sculpt, n: number, b: number) {
  m.ball(b, c.Paw, 2 * n, [0, 0, 0], [0.133, 0.093, 0.137])
  const d = b === 5 ? -1 : 1
  for (let i = -1; i <= 1; i++) {
    // In the shader the fingers wrap around whatever he is holding, from the knuckle out.
    m.patch(b, c.Finger, n, n, (u, v) => {
      const r = 0.049 * Math.min(1, sin(Math.PI * v) * 1.87)
      return [v, r * cos(tau * u), r * sin(tau * u)]
    }, (u, v) => [i, v], false, (u, v) => {
      const a = Math.max(-1, Math.min(1, 3.7 * (v - 0.5))) * Math.PI * 0.5
      const t = Math.abs(v - 0.5) < 0.29 ? 0 : a * (Math.abs(v - 0.5) - 0.29) / 0.21
      return [sin(t), cos(t) * cos(tau * u), cos(t) * sin(tau * u)]
    })
  }
  m.ball(b, c.Paw, n + 4, [0.039, -0.041, -0.111 * d], [0.087, 0.064, 0.052],
    ([x, y, z]) => [x - 0.33 * y, y - 0.45 * x, z + d * 0.15 * x])
  m.ball(b + 2, c.Paw, 2 * n, [-0.018, 0.01, 0], [0.205, 0.129, 0.143], pad)
  // Three little toe pads pressed together, a stitch back along the instep.
  for (let j = -1; j <= 1; j++) {
    m.ball(b + 2, c.Paw, n + 4, [0.157 - 0.033 * j * j, -0.021, 0.096 * j], [0.101, 0.079, 0.058], pad)
  }
  if (!m.level) return
  for (let i = 0; i < 9; i++) {
    m.line(b + 2, c.Seam, 4, 3, v => {
      const a = (i + v * 0.62) * 0.306 + 0.72
      return pad([-0.018 + 0.205 * cos(a), -0.014 - sin(v * Math.PI) * 0.01, 0.144 * sin(a) * d])
    }, () => 0.0044, WORLD.y)
  }
}

export function* body(m: Sculpt) {
  const n = [5, 9, 18][m.level]!
  m.ball(4, c.Coat, 3 * n, [0, 0, 0], [0.45, 0.494, 0.444], ([x, y, z]) => {
    const swell = 1 - 0.38 * y
    return [x * swell + 0.033 * cos(y * 7), y + 0.023, z * swell]
  })
  // The upper body rolls into the head instead of ending at a shirt-like rim.
  m.ball(4, c.Coat, 2 * n, [0, 0.315, 0], [0.47, 0.355, 0.43], ([x, y, z]) => {
    const swell = 1 - 0.16 * y
    return [x * swell, y + 0.01, z * swell]
  })
  // A soft collar bridges the head and coat, so the back has one continuous shoulder.
  m.patch(4, c.Collar, n * 2, 7, (u, v) => {
    const a = tau * u
    const swell = 0.075 * sin(Math.PI * v)
    return [(0.41 + swell) * cos(a), 0.16 + 0.23 * v + 0.014 * sin(3 * a + v), (0.43 + swell) * sin(a)]
  }, undefined, false)
  yield
  for (const b of [5, 6]) {
    paws(m, n, b)
    yield
  }
  for (const b of [9, 12, 15, 18, 21]) {
    const tail = b === 21, leg = b > 14
    const steps = tail ? 18 : 2
    const rings = tail ? [18, 54, 126][m.level]! : n
    m.patch(b, tail ? c.Cord : c.Wool, tail && m.level ? n + 6 : n, rings, (u, v) => {
      const taper = Math.min(1, (1 - v) * (tail ? 63 : 10))
      const r = tail ? 0.108 - v * 0.081 : leg ? 0.186 - v * 0.083 : 0.138 - v * 0.047
      const twist = tail ? 1 + 0.056 * cos(3 * (u + v * 5.5) * tau) : 1
      const size = r * twist * Math.sqrt(taper)
      return [0, cos(tau * u) * size, sin(tau * u) * size]
    }, (u, v) => [v * steps, u], false, u => [0, cos(tau * u), sin(tau * u)])
  }
  // A small repair seam gives the back a hand-made detail when the camera comes round.
  if (m.level) m.line(4, c.Seam, 4, 10, v => [-0.474, -0.31 + v * 0.62, 0], () => 0.009, WORLD.y)
  if (m.level) {
    m.patch(4, c.Patch, 4, 4, (u, v) => [-0.489, -0.08 + v * 0.16, 0.17 + (u - 0.5) * 0.14],
      undefined, false, () => [-1, 0, 0])
    for (let i = 0; i < 4; i++) {
      const y = -0.08 + i * 0.053
      m.line(4, c.Stitch, 3, 2, v => [-0.498, y, 0.095 + v * 0.15], () => 0.004, WORLD.y)
    }
  }
  m.part('mouse', 0)
}
