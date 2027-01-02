import { tallAt } from '../../alp/flora/grows'
import { onwardEye, thereEye } from '../../isle/pair'
import { both } from '../../ride/compose'
import type { Eye, State, V3, World } from '../../types'
import * as evening from './evening'
import type { Rules } from './state'
import * as shots from './shots'
import * as struck from './struck'
import * as wake from './wake'

/** Who has the picture now, the first who wants it; null: he has it himself. */
export function eye(r: Rules, s: State, w: World, own: Eye, shape = 16 / 9): Eye | null {
  // Where he is about to ring one, or has just rung it, one is looking at him already.
  if (r.pause) return struck.eye(r, s, w, own, shape) ?? looksAtYou(s, w, own, shape)
  return (r.first && wake.eye(r.first, s, w, own, shape)) ?? evening.eye(r, s, w, own, shape) ?? struck.eye(r, s, w, own, shape) ?? onwardEye(w, s, own) ?? thereEye(w, s, own) ?? shots.eye(r, s, own, shape) ?? wake.comesOut(r, s, own)
}

/** In the pause: his face, from wherever in front of him nothing stands in between. */
function looksAtYou(s: State, w: World, own: Eye, shape: number): Eye | null {
  if (s.fall || s.rail || s.held) return null
  const { at, yaw } = s.ride, face: V3 = [at[0], at[1] + 3, at[2]]
  for (const [round, off] of [[0.6, 7.4], [-0.6, 7.4], [1.1, 7.4], [-1.1, 7.4], [0.3, 5.4], [1.8, 6], [-1.8, 6]] as const) {
    const x = at[0] + Math.cos(yaw + round) * off, z = at[2] - Math.sin(yaw + round) * off
    // In high grass from above it, and from nearer: else one sees grass.
    const grass = Math.max(...[0.3, 0.65, 1].map((u) => tallAt(w, at[0] + (x - at[0]) * u, at[2] + (z - at[2]) * u))), k = grass > 1.5 ? 0.62 : 1, o: V3 = [at[0] + (x - at[0]) * k, at[1] + Math.max(2.3, Math.min(7, grass + 1)), at[2] + (z - at[2]) * k]
    if (!w.solid.ray(o, face) && !w.solid.touch(o, 0.5).length && (w.solid.under(o[0], o[1] + 2, o[2])?.y ?? -99) < o[1] - 0.5) return { ...both(own, o, [[[at[0], at[1] + 2.2, at[2]], 2.9]], shape), soft: 1.7 }
  }
  return null
}
