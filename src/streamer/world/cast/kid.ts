import { at, tau, type Frame, type Sink } from './paint'
import { doll, type FamilyPose } from './doll'
import { KID } from './figures/doll'

export function kid(s: Sink, f: Frame, p: FamilyPose & { spin?: number } = {}) {
  const pose = doll(s, f, p, KID, { spin: (p.spin ?? 0) * tau, mien: { brow: -0.75, smile: -0.35 } })
  return { ...pose, crown: at(at(pose.head, [0, 0.492, 0], 0, 0.123, 0.083), [0, 0.517, 0]) }
}
