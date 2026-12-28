// What of a window's body your face lies over, in the body's own pixels, so that the window plays and writes round it.
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { slots, underFace } from '../desk/stream'
import type { Box } from '../desk/stream'

export type Cover = Box

export function camCover(s: GameState, pane: PaneId): Cover | null {
  const slot = slots(s).find((x) => x.pane === pane)
  return slot ? underFace(s, slot) : null
}
