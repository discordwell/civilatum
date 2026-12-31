import { unit, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { cloth as c, Sculpt, tau, type Point } from './sculpt'

const cos = Math.cos, sin = Math.sin
/** Flat below, narrow at the heel. */
const pad = ([x, y, z]: V3): V3 => [x, y < 0 ? Math.max(y * 0.9, -0.071) : y * (1 - 0.7 * x), z * (1 + 0.95 * x)]

/** A hand: a palm, three slim fingers and a thumb, bent by the shader (fit.ts). And the sole that goes with it: long, with three toes. */
function paws(m: Sculpt, n: number, b: number) {
  const d = b === 5 ? -1 : 1
  m.ball(b, c.Paw, n + 5, [0, 0, 0], [0.108, 0.058, 0.098], ([x, y, z]) => [x, y * (1 - 1.6 * x), z * (1 + 1.5 * x)])
  // The ball of the thumb.
  m.ball(b, c.Paw, n, [-0.018, -0.022, -0.056 * d], [0.068, 0.042, 0.042])
  // Rings closer together towards both ends, which are half balls.
  const along = (v: number) => 0.5 - 0.5 * cos(v * Math.PI)
  const end = (v: number) => Math.max(0, Math.abs(along(v) - 0.5) - 0.32) / 0.18 * Math.sign(v - 0.5)
  const thick = (v: number) => Math.sqrt(Math.max(0, 1 - end(v) ** 2)) * (1 - 0.16 * along(v) + 0.07 * cos(along(v) * 11))
  for (const i of [-1, 0, 1, 2]) {
    const r = i > 1 ? 0.037 : 0.0345
    m.patch(b, c.Finger, Math.max(5, n - 6), Math.max(5, n - 4), (u, v) => [along(v), r * thick(v) * cos(tau * u), r * thick(v) * sin(tau * u)],
      (u, v) => [i, along(v)], false, (u, v) => [end(v), thick(v) * cos(tau * u), thick(v) * sin(tau * u)])
  }
  m.ball(b + 2, c.Paw, 2 * n, [-0.012, 0.004, 0], [0.218, 0.105, 0.108], pad)
  for (let j = -1; j <= 1; j++) {
    m.ball(b + 2, c.Paw, n + 2, [0.206 - 0.03 * j * j, -0.022, 0.073 * j], [0.086, 0.05, 0.043])
  }
  if (!m.level) return
  // A stitch back along the instep.
  for (let i = 0; i < 9; i++) {
    m.line(b + 2, c.Seam, 4, 3, v => {
      const a = (i + v * 0.62) * 0.306 + 0.72
      return pad([-0.012 + 0.218 * cos(a), -0.014 - sin(v * Math.PI) * 0.01, 0.109 * sin(a) * d])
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
  const from = m.count
  for (const b of [5, 6]) {
    paws(m, n, b)
    yield
  }
  m.front(from)
  for (const b of [9, 12, 15, 18, 21]) {
    const tail = b === 21, leg = b > 14
    const steps = tail ? 18 : 2
    const rings = tail ? [18, 54, 126][m.level]! : n
    m.patch(b, tail ? c.Cord : c.Wool, tail && m.level ? n + 6 : n, rings, (u, v) => {
      const taper = Math.min(1, (1 - v) * (tail ? 63 : 10))
      // An arm comes out of the chest wide, and a leg out of the haunch: no seam, and thin where the paw begins.
      // The tail comes out of his wool, and that runs a little way out along it: pink from the first it was a rope that somebody had stuck to him.
      const r = tail ? 0.108 - v * 0.081 + 0.05 * Math.exp(-(((v * 18 - 2.4) / 1.7) ** 2)) : leg ? 0.162 - v * 0.074 + 0.06 * Math.exp(-6 * v) : 0.12 - v * 0.043 + 0.055 * Math.exp(-8 * v)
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
  m.part('mouse', m.whiskers.n)
}
