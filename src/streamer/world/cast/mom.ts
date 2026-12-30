import { write } from '../signs'
import { doll, type FamilyPose } from './doll'
import { MOM } from './figures/doll'
import { sighs } from './habits'
import { at, box, halfPi, piece, red, sides, stroke, teal, white, type Frame, type Sink } from './paint'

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
export function mom(s: Sink, f: Frame, p: FamilyPose & { map?: number } = {}) {
  const sigh = p.live && !p.sleep && !p.scream && !p.talk ? sighs(p.live) : null
  const pose = doll(s, f, p.map != null ? { ...p, point: 0.766 } : p, MOM, { pony: (head) => at(head, [-0.58, 0.387, 0], 0, (p.lean ?? 0) * -0.781, -0.56 + (p.talk ?? 0) * 0.487), ...(sigh && { mien: { gaze: sigh.gaze, shut: 0.4 * sigh.much, smile: 0.6 - 0.8 * sigh.much } }) })
  if (p.map != null) map(s, at(pose.chest, [0.89, 0.481, -0.013], halfPi, -0.216, p.map * Math.PI))
  return pose
}
