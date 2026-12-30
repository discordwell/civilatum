import { unit, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { cloth as c, Sculpt, tau, type Point } from './sculpt'

const cos = Math.cos, sin = Math.sin
const pad = ([x, y, z]: V3): V3 => [x, y < 0 ? Math.max(y * 0.91, -0.099) : y, z * (1 + 0.41 * x)]

function paws(m: Sculpt, n: number, b: number) {
  m.ball(b, c.Paw, 2 * n, [0, 0, 0], [0.133, 0.093, 0.137])
  const d = b === 5 ? -1 : 1
  for (let i = -1; i <= 1; i++) {
    // In the shader the fingers wrap around whatever he is holding, from the knuckle out.
    // Rings closer together towards both ends, which are half balls.
    const along = (v: number) => 0.5 - 0.5 * cos(v * Math.PI)
    const end = (v: number) => Math.max(0, Math.abs(along(v) - 0.5) - 0.29) / 0.21 * Math.sign(v - 0.5)
    const thick = (v: number) => Math.sqrt(Math.max(0, 1 - end(v) ** 2))
    m.patch(b, c.Finger, n, n, (u, v) => [along(v), 0.049 * thick(v) * cos(tau * u), 0.049 * thick(v) * sin(tau * u)],
      (u, v) => [i, along(v)], false, (u, v) => [end(v), thick(v) * cos(tau * u), thick(v) * sin(tau * u)])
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
  // A repair on his back, sewn onto the coat: it lies on the curve of whichever of the two balls is further out.
  if (m.level) {
    const back = (y: number, z: number, up = 0.007): V3 => {
      const low = 1 - 0.38 * (y - 0.023), high = 1 - 0.16 * (y - 0.01), root = (x: number) => Math.sqrt(Math.max(0, x))
      const a = 0.45 * low * root(1 - ((y - 0.023) / 0.494) ** 2 - (z / low / 0.444) ** 2) - 0.033 * cos(7 * (y - 0.023))
      const b = 0.47 * high * root(1 - ((y - 0.325) / 0.355) ** 2 - (z / high / 0.43) ** 2)
      return [-Math.max(a, b) - up, y, z]
    }
    const [y, z, h, w] = [-0.03, 0.15, 0.09, 0.08]
    const sewn: Point = (u, v) => back(y + (2 * v - 1) * h, z + (2 * u - 1) * w)
    m.patch(4, c.Patch, 8, 8, sewn, undefined, false, (u, v) => unit(sewn(u, v)))
    for (let i = 0; i < 14; i++) {
      // Across the edge, half on the patch and half on the coat.
      const t = (i + 0.5) / 14 * 4, k = Math.floor(t), e = (t - k) * 2 - 1
      const [a, b] = [[e, -1], [1, e], [-e, 1], [-1, -e]][k]!, [dy, dz] = k % 2 ? [0, a!] : [b!, 0]
      m.line(4, c.Stitch, 4, 3, v => back(y + b! * h + dy * (v - 0.5) * 0.036, z + a! * w + dz * (v - 0.5) * 0.036, 0.012),
        () => 0.005, WORLD.x)
    }
  }
  m.part('mouse', 0)
}
