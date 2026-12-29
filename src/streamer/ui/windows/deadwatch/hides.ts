// One of the dead stands at him, and his own face on the stream stands before it: the last of a wave ate a stranger there from 85 to 16, and all she saw of him was a
// red sleeve (2026-12-29). His face is thin then.
import { fovFor } from '../../../deadwatch/look'
import type { GameState } from '../../../sim/types'
import { faceBig, faceBox, faceCut, slots } from '../../desk/stream'
import { matchNow } from './now'

/** So near he is a danger, in metres; and so far to the side one still sees him at all, in radians. */
const NEAR = 4.5
const ASIDE = 1.2

export function hidesOne(s: GameState): boolean {
  const m = matchNow()
  if (!m || m.phase !== 'play' || !faceCut(s) || faceBig(s)) return false
  const slot = slots(s).find((x) => x.pane === 'deadwatch')
  if (!slot) return false
  const face = faceBox(s), half = (Math.tan(fovFor(slot.w, slot.h, m.ground) / 2) * slot.w) / slot.h
  return m.ghouls.some((g) => {
    const [dx, dz] = [g.x - m.player.x, g.z - m.player.z]
    const turn = Math.atan2(dx, -dz) - m.player.yaw, aside = Math.atan2(Math.sin(turn), Math.cos(turn))
    if (!g.clear || Math.hypot(dx, dz) > NEAR || Math.abs(aside) > ASIDE) return false
    const x = slot.x + (slot.w / 2) * (1 + Math.tan(aside) / half)
    return x > face.x && x < face.x + face.w
  })
}
