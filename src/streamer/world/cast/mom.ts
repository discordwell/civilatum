import { at, gold, hex, puff, red, sides, teal, white, type Frame, type Sink } from './paint'
import { doll, type FamilyPose } from './doll'

const hair = hex(0x75312c)
export function mom(s: Sink, f: Frame, p: FamilyPose = {}) {
  const { head, chest } = doll(s, f, p, teal, hair)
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
}
