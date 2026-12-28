// What of a window's body your face lies over, in the body's own pixels, so that the window plays and writes round it.
// Null where the body is drawn beside your face already.
import type { CSSProperties } from 'react'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { roomIn, slots } from '../desk/stream'
import type { Box, Room } from '../desk/stream'

export type Cover = Box

/** All of what a thing on the stream gives up for your face. */
export function roomOf(s: GameState, pane: PaneId): Room | null {
  const slot = slots(s).find((x) => x.pane === pane)
  return slot ? roomIn(s, slot) : null
}

export function camCover(s: GameState, pane: PaneId): Cover | null {
  const room = roomOf(s, pane)
  return room && room.left + room.right === 0 ? room.cover : null
}

/** The same for a style sheet: how far in from the left or the right the bottom of the body is free, and how high the face is. */
export const faceRoom = (c: Cover | null): CSSProperties =>
  (c === null ? {} : c.x === 0 ? { '--face-l': `${c.w}px` } : { '--face-r': `${c.w}px`, '--face-rh': `${c.h}px` }) as CSSProperties
