// What of a window's body your face lies over, in the body's own pixels, so that the window plays and writes round it.
// Null where the body is drawn beside your face already.
import type { CSSProperties } from 'react'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { faceBig, faceHome, faceOver, roomIn, slots } from '../desk/stream'
import type { Box, Room } from '../desk/stream'

export type Cover = Box

/** All of what a thing on the stream gives up for your face. */
export function roomOf(s: GameState, pane: PaneId): Room | null {
  const slot = slots(s).find((x) => x.pane === pane)
  return slot ? roomIn(s, slot) : null
}

/**
 * How far what stands at a body's foot keeps from its sides, and from its foot, to be clear of your face, a grown one too:
 * beside it, or over it where that leaves less than `least` pixels. For its style sheet: --face-l, --face-r and --face-up,
 * and how high it is on the right, --face-rh, for what stands over it there.
 */
export function clearFoot(s: GameState, pane: PaneId, least: number): CSSProperties {
  const slot = slots(s).find((x) => x.pane === pane)
  const cover = slot && (faceOver(s, slot) ?? camCover(s, pane))
  if (!cover) return {}
  const { x, w, h } = cover
  const room: Record<string, string> =
    slot.w - w < least
      ? { '--face-up': `calc(${Math.round(h * 0.92)}px + 4.6 * var(--t14))` } // over it stands what you say, and the keys that help
      : x > 8
        ? { '--face-r': `${w}px`, '--face-rh': `${h}px` }
        : { '--face-l': `${w}px` }
  return room
}

/** What your face covers of a body as it stands now, grown under a light or not. Null where the body stands beside it. */
export function faceNow(s: GameState, pane: PaneId): Cover | null {
  const slot = slots(s).find((x) => x.pane === pane)
  if (!slot) return null
  const { left, right } = roomIn(s, slot)
  return left + right === 0 ? faceOver(s, slot) : null
}

/** The corner of a body that your face has, also with nobody in the chair: what is laid out round it stays as it is. */
export function faceCorner(s: GameState, pane: PaneId): Cover | null {
  const slot = slots(s).find((x) => x.pane === pane)
  return slot ? faceHome(s, slot) : null
}

/** Your face has grown over this for a light: nobody needs it now. */
export function grownOver(s: GameState, pane: PaneId): boolean {
  const slot = slots(s).find((x) => x.pane === pane)
  return slot !== undefined && faceBig(s) && faceOver(s, slot) !== null
}

export function camCover(s: GameState, pane: PaneId): Cover | null {
  const room = roomOf(s, pane)
  return room && room.left + room.right === 0 ? room.cover : null
}
