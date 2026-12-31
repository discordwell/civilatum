import { onwardEye, thereEye } from '../../isle/pair'
import type { Eye, State, World } from '../../types'
import * as evening from './evening'
import type { Rules } from './state'
import * as struck from './struck'
import * as wake from './wake'

/** Who has the picture now, the first who wants it; null: he has it himself. */
export function eye(r: Rules, s: State, w: World, own: Eye, shape = 16 / 9): Eye | null {
  return (r.first && wake.eye(r.first, s, w, own, shape)) ?? evening.eye(r, s, w, own, shape) ?? (r.struck && struck.eye(r.struck, s, w, own, shape)) ?? onwardEye(w, s, own) ?? thereEye(w, s, own) ?? wake.comesOut(r, s, own)
}
