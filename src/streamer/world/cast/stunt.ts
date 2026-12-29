import { along, at, block, box, gold, halfPi, ink, lathe, line, metal, mix3, piece, red, rod, sides,
  stroke, tau, tube, white, type Frame, type Sink, type V3 } from './paint'
import { chassis, rubber, type CarPose } from './car'

function spring(s: Sink, a: V3, b: V3) {
  rod(s, a, b, 0.081, metal, 5)
  const spiral = Array.from({ length: 17 }, (_, j): V3 => {
    const [x, y, z] = mix3(a, b, j / 16)
    const t = tau * 3 * j / 16
    return [x + 0.201 * Math.cos(t), y, z + 0.201 * Math.sin(t)]
  })
  tube(s, along(spiral, () => 0.058, [0, 1, 0]), { c: gold, segs: 4 })
}

const truck = piece((s, f) => {
  block(s, at(f, [0, 1.931, 0]), [2.383, 0.371, 1.081], red, 0.179, 1)
  block(s, at(f, [1.647, 2.387, 0], 0, 0, -0.151), [0.794, 0.207, 1.08], red, 0.14, 1)
  box(s, at(f, [0, 1.542, 0]), [2.019, 0.13, 0.846], ink)
  box(s, at(f, [2.401, 2.053, 0]), [0.06, 0.205, 0.693], ink)
  for (const k of sides) {
    box(s, at(f, [2.47, 2.06 + k * 0.083, 0]), [0.046, 0.027, 0.616], metal)
    lathe(s, at(f, [2.32, 2.219, k * 0.845], 0, 0, -halfPi), [[0, 0.195], [0.163, 0.164, white]], gold, 9)
    const panel = at(f, [0, 1.939, k * 1.093])
    stroke(s, panel, [[-1.91, -0.06], [-0.556, -0.06], [0.047, 0.21],
      [-0.219, -0.18], [0.532, 0.093], [2.11, 0.093]], 0.139, gold)
    line(s, f, [-1.823, 0.727, k * 1.364], [1.823, 0.727, k * 1.364], 0.094, ink, 5)
    box(s, at(f, [-2.333, 1.973, k * 0.742]), [0.093, 0.157, 0.207], gold)
    lathe(s, at(f, [-1.279, 2.146, k * 0.889], 0, 0, 0.306),
      [[0, 0.128], [0.795, 0.133], [0.875, 0.18, ink]], metal, 9)
  }
})
const spec = { x: 1.786, z: 1.817, r: 1.053, seat: [-0.17, 2.935, 0] as const,
  tire: rubber(1.053, 0.427, red), spring }

export function stuntCar(s: Sink, f: Frame, p: CarPose = {}) {
  const { far, honk = 0, hit = 0 } = p
  const car = chassis(s, f, p, spec)
  const { body, trim, show } = car
  if (show(5)) {
    if (far) box(s, at(body, [0, 1.994, 0]), [2.412, 0.406, 1.105], red)
    else truck(s, body)
  }
  if (show(6)) {
    const wing = at(trim, [-2.089, 3.142, 0], 0, 0.426 * hit, -0.152 - 0.936 * honk)
    if (far) box(s, wing, [0.416, 0.131, 1.776], red)
    else {
      block(s, wing, [0.457, 0.091, 1.787], red)
      for (const k of sides) {
        box(s, at(wing, [0, 0, k * 1.772]), [0.472, 0.276, 0.059], ink)
        box(s, at(wing, [0, 0, k * 1.022]), [0.464, 0.096, 0.156], white)
        line(s, trim, [-1.88, 2.132, k * 0.642], [-2.089, 3.142, k * 0.642], 0.086, ink, 5)
      }
    }
  }
  return car
}
