import { at, block, box, gold, hex, ink, metal, piece, sides, tau, white, type Frame, type Sink } from './paint'
import { race, type RacePose } from './race'

const enamel = hex(0x51b79f)
const drawer = piece((s, f) => {
  box(s, at(f, [-0.726, -0.212, 0]), [0.774, 0.044, 0.733], ink)
  block(s, f, [0.083, 0.286, 0.778], enamel, 0.053)
  box(s, at(f, [0.092, 0.092, 0]), [0.017, 0.112, 0.289], metal)
  box(s, at(f, [0.112, 0.092, 0]), [0.01, 0.074, 0.237], white)
  box(s, at(f, [0.125, 0.1, 0.029]), [0.011, 0.018, 0.146], ink)
  for (const k of sides) box(s, at(f, [0.134, -0.12, k * 0.215]), [0.086, 0.043, 0.04], ink)
  block(s, at(f, [0.218, -0.12, 0]), [0.044, 0.047, 0.286], metal)
  for (let i = 0; i < 4; i++) {
    box(s, at(f, [-0.25 - i * 0.19, 0, 0], 0, 0, 0.19), [0.073, 0.211, 0.687], gold)
    box(s, at(f, [-0.271 - i * 0.19, 0.196, i % 2 ? -0.32 : 0.32]), [0.057, 0.06, 0.18], white)
  }
})

export function cabinetDuck(s: Sink, f: Frame, p: RacePose = {}) {
  return race(s, f, p, 4, [0.768, 0.763, 0.253, 2.033], (s, g, { far, drive = 0, lose = 0, air = 0 }) => {
    if (far) box(s, at(g, [0, 1.326, 0]), [1, 1.026, 0.888], enamel)
    else {
      block(s, at(g, [0, 1.326, 0]), [1, 1.026, 0.888], enamel)
      box(s, at(g, [0.946, 1.354, 0]), [0.055, 0.947, 0.823], ink)
      box(s, at(g, [0, 2.364, 0]), [0.889, 0.022, 0.774], ink)
    }
    for (let i = 0; i < 3; i++) {
      const shove = Math.max(0, Math.sin(tau * drive * 0.625 + i * 2.1))
      const x = 1.03 + Math.max(0.863 * shove ** 4 + lose * 0.32, air * (1.42 - 0.13 * i))
      const slot = at(g, [x, 0.721 + i * 0.625, 0])
      if (far) box(s, slot, [0.082, 0.226, 0.766], metal)
      else drawer(s, slot)
      if (air && !far) {
        const sheet = at(g, [0.98 - air * (2.53 + i * 0.79), 1.04 + i * 0.591 + air * 1.45,
          air * Math.sin(i * 4)], i * 0.53, drive * 2 + i, i + drive * 4)
        box(s, sheet, [0.408, 0.014, 0.29], white)
        for (let j = 0; j < 3; j++)
          box(s, at(sheet, [0.202 - j * 0.116, 0.016, 0]), [0.022, 0.008, 0.195], ink)
      }
    }
  })
}
