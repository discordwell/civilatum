import { at, gold, halfPi, hex, ink, lathe, pink, puff, sides, violet, white, type Frame, type Sink } from './paint'
import { doll, type FamilyPose } from './doll'

const silver = hex(0xcfd5f1)
export function grandma(s: Sink, f: Frame, p: FamilyPose = {}) {
  const { head, chest } = doll(s, f, p, violet, silver)
  puff(s, at(head, [-0.276, 0.727, 0]), [0.319, 0.299, 0.333], silver, p.far ? 5 : 9)
  if (!p.far) {
    lathe(s, at(head, [-0.276, 0.587, 0]), [[0, 0.326], [0.094, 0.323]], pink, 10)
    for (const k of sides) {
      const frames = at(head, [0.534, -0.012 - 0.089 * (p.talk ?? 0), k * 0.239], -0.387 * k, 0, -halfPi)
      lathe(s, frames, [[0, 0.239], [0.074, 0.239], [0.074, 0.188], [0, 0.188]], ink, 11, 0, 'loop')
      puff(s, at(head, [0.054, -0.253, k * 0.59]), [0.076, 0.11, 0.084], gold, 6, 1)
    }
    for (let j = -2; j <= 2; j++)
      puff(s, at(chest, [0.39 - j * j * 0.029, 0.37 + j * j * 0.033, j * 0.118]),
        [0.075, 0.071, 0.072], white, 5)
  }
}
