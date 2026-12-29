import { at, block, box, gold, halfPi, hex, ink, lathe, oak, piece, sides, stroke, tau, wheat, white,
  type Frame, type Sink } from './paint'
import { chassis, type CarPose } from './car'

const kraft = hex(0xcf8649), tape = hex(0xffcf86), pen = hex(0x37253a)
const doodle = piece((s, f) => {
  lathe(s, at(f, [0, 0, 0], 0, halfPi), [[-0.091, 0.674], [0.09, 0.674, wheat]], kraft, 15)
  const spoke = at(f, [0, 0, 0.098])
  const loop = Array.from({ length: 17 }, (_, i) => {
    const a = i * tau / 16
    return [0.545 * Math.cos(a) + Math.sin(a * 3) * 0.028, 0.559 * Math.sin(a)]
  })
  stroke(s, spoke, loop, 0.109, pen)
  for (let i = 0; i < 5; i++)
    stroke(s, at(spoke, [0, 0, 0.003], 0, 0, i * tau / 5), [[0.02, 0], [0.54, 0.09]], 0.063, pen)
  lathe(s, at(f, [0, 0, 0], 0, halfPi), [[0.089, 0.168], [0.148, 0.137, gold]], ink, 8, 1)
})
const label = piece((s, f) => {
  stroke(s, f, [[-0.397, 0.204], [-0.49, 0.311], [-0.71, 0.259], [-0.84, 0.037],
    [-0.799, -0.199], [-0.656, -0.282], [-0.447, -0.201]], 0.085, pen)
  stroke(s, f, [[-0.298, -0.346], [-0.074, 0.315], [0.199, -0.314]], 0.082, pen)
  stroke(s, f, [[-0.214, -0.111], [0.102, -0.091]], 0.074, pen)
  stroke(s, f, [[0.352, -0.342], [0.364, 0.327], [0.607, 0.336], [0.735, 0.241],
    [0.719, 0.105], [0.413, -0.02], [0.852, -0.268]], 0.087, pen)
})
const spec = { x: 1.994, z: 1.454, r: 0.674, seat: [-0.38, 1.85, 0] as const, tire: doodle, steering: 'plate' as const }

export function cardCar(s: Sink, f: Frame, p: CarPose = {}) {
  const car = chassis(s, f, p, spec)
  const { body, trim, show } = car
  const { far, hit = 0, honk = 0 } = p
  if (show(5)) {
    box(s, at(body, [-0.35, 0.764, 0]), [2.514, 0.321, 1.312], kraft)
    box(s, at(body, [-2.833, 1.039, 0]), [0.053, 0.594, 1.35], kraft)
    for (const k of sides) {
      const side = at(body, [-0.36, 1.116, k * 1.32])
      box(s, side, [2.536, 0.671, 0.057], kraft)
      label(s, at(side, [0.341, 0.114, k * 0.061], k < 0 ? Math.PI : 0, 0, 0.05))
      if (far) continue
      box(s, at(side, [0, 0.664, 0]), [2.537, 0.023, 0.061], wheat)
      for (const x of [-1.653, 1.81]) {
        box(s, at(side, [x, 0, 0]), [0.153, 0.679, 0.065], tape)
        box(s, at(side, [x - 0.062, 0, 0]), [0.009, 0.68, 0.067], white)
      }
      const flap = at(side, [-0.258, 0.63, 0], 0, -k * (0.21 + honk * 0.94))
      box(s, at(flap, [0, 0, -0.324 * k]), [1.955, 0.033, 0.334], wheat)
      box(s, at(body, [-2.738, 1.314, k * 0.818]), [0.184, 0.222, 0.183], oak)
      lathe(s, at(body, [-2.888, 1.316, k * 0.819], 0, 0, halfPi), [[0, 0.172], [0.053, 0.155]],
        hex(0xff433a), 9)
    }
    if (!far) {
      const back = at(body, [-2.899, 1.121, 0], -halfPi)
      box(s, back, [0.416, 0.242, 0.018], white)
      for (let i = 0; i < 10; i++)
        box(s, at(back, [(i - 4.5) * 0.069, 0.017, 0.021]), [i % 3 ? 0.013 : 0.026, 0.146, 0.007], ink)
    }
  }
  if (show(6)) {
    const nose = at(trim, [2.091, 1.027, 0], 0, 0, hit * 1.164)
    box(s, at(nose, [0.37, 0.09, 0]), [0.446, 0.665, 1.361], kraft)
    if (!far) {
      box(s, at(nose, [0.374, 0.101, 0]), [0.451, 0.671, 0.161], tape)
      for (const k of sides) {
        const lamp = at(nose, [0.821 + 0.144 * honk, 0.156, k * 0.871], 0, 0, -halfPi)
        lathe(s, lamp, [[-0.153, 0.304], [0.061, 0.304, white], [0.101, 0.24, gold]], ink, 12)
        box(s, at(nose, [0.854, 0.386, k * 0.938], 0, 0.36 * k), [0.051, 0.048, 0.34], pen)
      }
      block(s, at(nose, [0.832, -0.235, 0]), [0.042, 0.059 + honk * 0.081, 0.416], pen)
    }
  }
  return car
}
