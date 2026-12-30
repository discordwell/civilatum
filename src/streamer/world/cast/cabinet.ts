import { at, box, ink, tau, white, type Frame, type Sink } from './paint'
import { cabinet, drawer } from './figures/rides'
import { race, type RacePose } from './race'

export function cabinetDuck(s: Sink, f: Frame, p: RacePose = {}) {
  return race(s, f, p, 4, [0.768, 0.763, 0.253, 2.033], (s, g, { far, drive = 0, lose = 0, air = 0 }) => {
    cabinet(s, g)
    for (let i = 0; i < 3; i++) {
      const shove = Math.max(0, Math.sin(tau * drive * 0.625 + i * 2.1))
      const x = 1.03 + Math.max(0.863 * shove ** 4 + lose * 0.32, air * (1.42 - 0.13 * i))
      const slot = at(g, [x, 0.721 + i * 0.625, 0])
      drawer(s, slot)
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
