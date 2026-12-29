import { at, box, gold, halfPi, hex, piece, puff, red, sides, stroke, teal, white, type Frame, type Sink } from './paint'
import { doll, type FamilyPose } from './doll'

import { write } from '../signs'

const map = piece((s, f) => {
  for (const k of sides) {
    const fold = at(f, [0, 0, 0], k * 0.192)
    box(s, at(fold, [k * 0.323, 0, 0]), [0.324, 0.429, 0.016], white)
    const sheet = at(fold, [0, 0, 0.021])
    stroke(s, sheet, [[0.052 * k, 0.309], [0.387 * k, 0.348], [0.317 * k, -0.058], [0.582 * k, -0.243]],
      0.059, teal)
    stroke(s, sheet, [[0, 0.01], [0.21 * k, 0.154], [0.557 * k, 0.124]], 0.048, red)
  }
  write(s, at(f, [0.316, -0.295, -0.024], 0.192), 'page 2 of 2', { high: 0.076, wide: 0.56, lines: 1 })
})
const hair = hex(0x75312c)
export function mom(s: Sink, f: Frame, p: FamilyPose & { map?: number } = {}) {
  const pose = doll(s, f, p.map != null ? { ...p, point: 0.766 } : p, teal, hair)
  const { head, chest } = pose
  if (p.map != null) {
    const sheet = at(chest, [0.89, 0.481, -0.013], halfPi, -0.216, p.map * Math.PI)
    map(s, sheet)
  }
  const pony = at(head, [-0.58, 0.387, 0], 0, (p.lean ?? 0) * -0.781, -0.56 + (p.talk ?? 0) * 0.487)
  puff(s, at(pony, [-0.033, -0.283, 0]), [0.265, 0.471, 0.33], hair, p.far ? 5 : 9)
  if (!p.far) {
    for (const k of sides) {
      puff(s, at(pony, [0.012, 0.08, 0.218 * k], 0, -0.477 * k), [0.138, 0.156, 0.281], red)
      puff(s, at(head, [0.087, -0.242, k * 0.606]), [0.064, 0.102, 0.066], gold, 6, 1)
      puff(s, at(chest, [0.343, 0.469, k * 0.104], 0, 0.619 * k), [0.049, 0.174, 0.081], white, 6)
    }
    for (const h of [0.113, 0.261]) puff(s, at(chest, [0.417, h, 0]), [0.038, 0.049, 0.048], gold, 6)
  }
  return pose
}
