import { at, box, halfPi, aqua, along, atIn, hex, ink, lathe, metal, piece, puff, red, sides, tube, white,
  type Frame, type Sink } from './paint'
import { race, type RacePose } from './race'

const porcelain = piece((s, f) => {
  const china = hex(0xc8f4fa)
  const rows = [[0.33, 1.24, 0.7], [0.417, 1.42, 0.78], [1.25, 1.68, 0.937], [1.32, 1.76, 1.02],
    [1.44, 1.76, 1.02], [1.466, 1.63, 0.913], [1.34, 1.566, 0.829], [0.52, 1.257, 0.645]]
  tube(s, rows.map(([y, rx, rz], i) => ({ x: f.x, z: f.z, o: atIn(f, [0, y, 0]), rx, rz,
    c: [china, china, white, white, white, white, china, white][i] })), { c: china, segs: 20, square: 3.6, stuff: 1 })
  tube(s, along([[1.6, 1.41, 0], [1.6, 1.85, 0], [1.53, 1.961, 0], [1.29, 1.96, 0],
    [1.268, 1.806, 0]], () => 0.08, f.z), { c: metal, stuff: 1, segs: 8 })
  lathe(s, at(f, [1.6, 1.46, 0]), [[0, 0.16], [0.106, 0.116]], ink, 10)
  for (const k of sides) {
    const tap = at(f, [1.61, 1.46, k * 0.45])
    lathe(s, tap, [[0, 0.087], [0.181, 0.087]], metal, 8)
    for (const a of [0, halfPi]) box(s, at(tap, [0, 0.18, 0], a), [0.061, 0.053, 0.165], k > 0 ? red : aqua)
  }
})
const water = piece((s, f) => {
  tube(s, [[0.48, 1.08, 0.51], [0.57, 1.28, 0.64], [1.18, 1.52, 0.804], [1.35, 1.49, 0.78],
    [1.41, 1.29, 0.64]].map(([y, rx, rz]) => ({ x: f.x, z: f.z, o: atIn(f, [0, y, 0]), rx, rz })),
    { c: aqua, segs: 16, square: 3.5, stuff: 1 })
  for (const k of sides) {
    for (const [x, z, r] of [[-1.14, 0.365, 0.247], [-0.96, 0.635, 0.16], [0.616, 0.632, 0.19],
      [0.936, 0.502, 0.256], [1.165, 0.216, 0.194]])
      puff(s, at(f, [x, 1.399, z * k]), [r, r, r], white, 7, 1)
  }
})
export function bathDuck(s: Sink, f: Frame, p: RacePose = {}) {
  const waterline = p.sea ? at(f, [0, -0.639, 0], 0, 0, 0.135) : f
  return race(s, waterline, p, 1, [1.06, 0.69, 0.336, 1.016], (s, g, { drive = 0, air = 0, far }) => {
    const bath = at(g, [-0.37 * air, 0.92 * air, 2.3 * air], 0, -0.14 * air)
    if (p.sea) for (const k of sides) for (let i = 0; i < 4; i++) {
      const t = ((drive + i / 4) % 1 + 1) % 1
      const r = 0.327 - t * 0.212
      puff(s, at(g, [-0.84 - t * 2.83, 0.801 + t * 0.38, k * (0.738 + t * 0.593)]),
        [0.641, r, r], white, 6)
    }
    if (far) {
      box(s, at(g, [0, 0.85, 0]), [1.57, 0.496, 0.872], white)
      box(s, at(bath, [0, 1.13, 0]), [1.52, 0.31, 0.79], aqua)
      return
    }
    porcelain(s, g)
    water(s, bath)
    for (let i = 0; i < 3; i++) {
      const u = (drive + i / 3) % 1
      const r = 0.061 + 0.115 * Math.sin(Math.PI * u)
      puff(s, at(bath, [-1.15 - u * 0.88, 1.53 + u * 1.73, 0.22 * Math.sin(10 * u)]), [r, r, r], aqua, 8, 1)
    }
  })
}
