// What of a window's body your face lies over, in the body's own pixels, so that the window plays and writes round it.
import type { CSSProperties } from 'react'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { slots, underFace } from '../desk/stream'
import type { Box } from '../desk/stream'

export type Cover = Box

export function camCover(s: GameState, pane: PaneId): Cover | null {
  const slot = slots(s).find((x) => x.pane === pane)
  return slot ? underFace(s, slot) : null
}

/** The same for a style sheet: how far in from the left or the right the bottom of the body is free, and how high the face is. */
export const faceRoom = (c: Cover | null): CSSProperties =>
  (c === null ? {} : c.x === 0 ? { '--face-l': `${c.w}px` } : { '--face-r': `${c.w}px`, '--face-rh': `${c.h}px` }) as CSSProperties
