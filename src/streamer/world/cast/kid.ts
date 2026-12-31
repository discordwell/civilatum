import { at, tau, type Frame, type Sink } from './paint'
import { doll, type FamilyPose } from './doll'
import { KID } from './figures/doll'
import { blows } from './habits'

export function kid(s: Sink, f: Frame, p: FamilyPose & { spin?: number; /** 0 to 1: for once. */ glad?: number } = {}) {
  const { glad = 0 } = p
  const puff = p.live && !p.sleep && !p.scream && !p.talk && !glad ? blows(p.live) : null
  const pose = doll(s, f, p, KID, { spin: ((p.spin ?? 0) + (puff?.turns ?? 0)) * tau, mien: { brow: -0.75 + 1.05 * glad, smile: -0.35 + 1.35 * glad, ...(puff && { gaze: [0, puff.much] as const, open: 0.5 * puff.much, smile: -0.35 - 0.65 * puff.much }) } })
  return { ...pose, crown: at(at(pose.head, [0, 0.492, 0], 0, 0.123, 0.083), [0, 0.517, 0]) }
}
