import { at, atIn, aqua, block, blue, box, gold, halfPi, hex, ink, lathe, metal, piece, puff, red,
  sides, stroke, tube, white, type Frame, type Sink } from './paint'
import { chassis, rubber, type CarPose } from './car'

const navy = hex(0x173784)
const bodywork = piece((s, f) => {
  const shell = at(f, [0, 0.933, 0])
  tube(s, [[-0.516, 1.93, 0.813], [-0.396, 2.383, 0.991], [-0.15, 2.644, 1.182], [0.18, 2.614, 1.196],
    [0.44, 2.419, 1.109], [0.568, 2.052, 0.981]].map(([y, rx, rz], i) => ({
    o: atIn(shell, [0, y, 0]), x: f.x, z: f.z, rx, rz, c: [navy, blue, blue, blue, blue, blue][i],
  })), { c: blue, segs: 24, square: 3.18, stuff: 1 })
  block(s, at(f, [-0.19, 1.492, 0]), [1.193, 0.081, 0.842], navy, 0.081)
  block(s, at(f, [0.946, 1.595, 0], 0, 0, 0.374), [0.107, 0.289, 0.86], aqua)
  for (const k of sides) {
    block(s, at(f, [0.045, 0.959, k * 1.122]), [0.967, 0.484, 0.157], blue, 0.157)
    const badge = at(f, [0.06, 0.98, k * 1.284], k < 0 ? Math.PI : 0)
    block(s, badge, [0.712, 0.369, 0.062], white, 0.067)
    const n = at(badge, [0, 0, 0.068])
    stroke(s, n, [[-0.46, 0.127], [-0.343, 0.239], [-0.343, -0.217]], 0.089, ink)
    stroke(s, n, [[-0.494, -0.215], [-0.171, -0.215]], 0.081, ink)
    const cross = at(n, [0, 0, 0.009])
    for (const side of sides) stroke(s, cross, [[-0.579, 0.297 * side], [-0.091, -0.277 * side]], 0.064, red)
    stroke(s, n, [[0.087, 0.128], [0.198, 0.233], [0.365, 0.245], [0.474, 0.146], [0.442, 0.045],
      [0.112, -0.221], [0.509, -0.216]], 0.089, ink)
    box(s, at(f, [1.476, 1.501, k * 0.231]), [0.464, 0.012, 0.151], white)
    lathe(s, at(f, [-2.459, 0.777, k * 0.446], 0, 0, halfPi),
      [[-0.219, 0.158], [0.314, 0.168, ink]], metal, 9)
    lathe(s, at(f, [-2.364, 1.156, k * 0.644], 0, 0, halfPi),
      [[-0.177, 0.146], [0.171, 0.151]], red, 9, 1)
  }
  puff(s, at(f, [2.535, 0.849, 0]), [0.146, 0.251, 0.536], ink, 10)
})
const spec = { x: 1.638, z: 1.286, r: 0.636, seat: [-0.28, 1.991, 0] as const, tire: rubber(0.636, 0.324, gold) }

export function racer(s: Sink, f: Frame, p: CarPose = {}) {
  const { far, hit = 0, honk = 0 } = p
  const car = chassis(s, f, p, spec)
  const { body, trim, show } = car
  if (show(5)) {
    if (far) puff(s, at(body, [0, 0.92, 0]), [2.74, 0.718, 1.393], blue, 10, 1, 4)
    else bodywork(s, body)
  }
  if (show(6)) {
    const wing = at(trim, [-2.061, 1.701, 0], 0, hit * 0.641, -0.14 - hit * 0.714)
    box(s, wing, [0.294, 0.071, 1.394], blue)
    if (!far) for (const k of sides) {
      box(s, at(wing, [0, 0, k * 1.368]), [0.331, 0.193, 0.053], gold)
      box(s, at(wing, [0.07, -0.188, k * 0.607]), [0.071, 0.216, 0.041], navy)
      const eye = at(trim, [2.192, 1.156, k * 0.726], -k * 0.39, 0, -1.31)
      lathe(s, eye, [[-0.113, 0.314], [0.264 + honk * 0.362, 0.311, gold],
        [0.326 + honk * 0.362, 0.243, white]], ink, 12, 1)
    }
  }
  return car
}
