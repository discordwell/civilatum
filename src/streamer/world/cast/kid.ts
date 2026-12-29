import { at, blue, gold, hex, lathe, line, puff, red, sides, tau, white, type Frame, type Sink } from './paint'
import { doll, type FamilyPose } from './doll'

export function kid(s: Sink, f: Frame, p: FamilyPose & { spin?: number } = {}) {
  const pose = doll(s, f, p, red, hex(0x70332b), true)
  const { head, chest } = pose
  const hat = at(head, [0, 0.492, 0], 0, 0.123, 0.083)
  puff(s, hat, [0.628, 0.362, 0.654], blue, p.far ? 6 : 10)
  if (!p.far) {
    puff(s, at(hat, [0.516, -0.036, 0]), [0.364, 0.059, 0.533], blue, 8)
    const axle = at(hat, [0, 0.457, 0], (p.spin ?? 0) * tau)
    line(s, hat, [0, 0.28, 0], [0, 0.463, 0], 0.051, red)
    for (const k of sides) puff(s, at(axle, [k * 0.259, 0, 0], 0, 0.336 * k), [0.297, 0.052, 0.123], gold, 7)
    lathe(s, chest, [[0.126, 0.434], [0.246, 0.418]], white, 12, 0, 'none')
  }
  return { ...pose, crown: at(hat, [0, 0.517, 0]) }
}
