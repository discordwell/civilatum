import { at, tau, type Frame, type Sink } from './paint'
import { doll, type FamilyPose } from './doll'
import { KID } from './figures/doll'
import { blows } from './habits'

export function kid(s: Sink, f: Frame, p: FamilyPose & { spin?: number } = {}) {
  const puff = p.live && !p.sleep && !p.scream && !p.talk ? blows(p.live) : null
  const pose = doll(s, f, p, KID, { spin: ((p.spin ?? 0) + (puff?.turns ?? 0)) * tau, mien: { brow: -0.75, smile: -0.35, ...(puff && { gaze: [0, puff.much] as const, open: 0.5 * puff.much, smile: -0.35 - 0.65 * puff.much }) } })
  return { ...pose, crown: at(at(pose.head, [0, 0.492, 0], 0, 0.123, 0.083), [0, 0.517, 0]) }
}
