// Where things are on the stream, in its own pixels: the one or two that share it, the column a guest and your face have
// beside them during a call, and your face, cut out, in a corner of the rest. What is under the face makes room for it.
import { isGamePane, onAir, shownOn } from '../../sim/systems/desk'
import type { DeskState, PaneId } from '../../sim/systems/desk/types'
import { farewell } from '../../sim/systems/guests'
import type { GameState } from '../../sim/types'
import { FACE_BIG, FACE_HEAD, FACE_WIDE, grid } from './grid'
import type { Grid } from './grid'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** How much of the stream a thing on it has: all, two thirds, half, a third. */
export type Form = 'whole' | 'wide' | 'half' | 'narrow'

export interface Slot extends Box {
  pane: PaneId
  form: Form
}

/** A guest is on call: they and your face have a column of the stream, and the rest makes room. */
export const peopleOn = (s: GameState): boolean => s.guests.visit !== null || farewell(s) !== null

const stickerWide = (tall: number): number => Math.round(tall * FACE_WIDE)

/** The width of the people's column, 0 with nobody on call. */
export const peopleWide = (s: GameState, g: Grid = grid()): number => (peopleOn(s) ? stickerWide(g.face) : 0)

const formOf = (share: number): Form => (share > 0.9 ? 'whole' : share > 0.6 ? 'wide' : share > 0.4 ? 'half' : 'narrow')

export function slotsOf(d: DeskState, wide: number, tall: number): Slot[] {
  const { panes } = onAir(d)
  let x = 0
  return shownOn(d).map((pane, i, all) => {
    const share = panes[pane]!
    const w = i === all.length - 1 ? wide - x : Math.round(wide * share)
    const at = { pane, form: formOf(share), x, y: 0, w, h: tall }
    x += w
    return at
  })
}

/** The slots now. */
export const slots = (s: GameState, g: Grid = grid()): Slot[] => slotsOf(s.desk, g.sw - peopleWide(s, g), g.sh)

/** What cannot write or play round a face: it is drawn beside it instead. */
const stiff = (p: PaneId | undefined): boolean => p === 'gacha' || p === 'inbox'

/**
 * The corner your face stands in: the right one, but where only the thing on the left can make room for it. A game with a
 * third of the stream has no room to give, so the face is on the other two thirds then.
 */
export function faceSide(s: GameState): 'left' | 'right' {
  const [left, right] = shownOn(s.desk)
  if (peopleOn(s) || !left || !right) return 'right'
  // A match's end is a scene, and your face large under its light: they have a half each.
  const cue = s.lights.on?.cue
  if ((cue === 'victory' || cue === 'defeat') && [left, right].includes('deadwatch')) return left === 'deadwatch' ? 'right' : 'left'
  const shares = onAir(s.desk).panes
  const third = (p: PaneId): boolean => isGamePane(p) && formOf(shares[p]!) === 'narrow'
  if (third(left) || third(right)) return third(left) ? 'right' : 'left'
  return stiff(right) && !stiff(left) ? 'left' : 'right'
}

/** Your face is cut out over the stream, unless it has the stream or a half of it to itself. */
export const faceCut = (s: GameState): boolean => !shownOn(s.desk).includes('facecam')

/** A light wants a face: it stands large, unless chat is walking out. */
export const faceBig = (s: GameState): boolean => s.lights.on !== null && s.audience.deadSec === 0

/** Your face as drawn: its foot on the stream's. */
export function faceBox(s: GameState, g: Grid = grid()): Box {
  const h = Math.round(faceBig(s) ? g.sh * FACE_BIG : g.face)
  const w = stickerWide(h)
  return { x: faceSide(s) === 'left' ? 0 : g.sw - w, y: g.sh - h, w, h }
}

/**
 * What your face covers of a slot, in the slot's pixels: the head's part of the sticker, at its everyday size, so
 * nothing jumps when a light makes it grow. Null when it is beside it.
 */
export function underFace(s: GameState, slot: Slot, g: Grid = grid()): Box | null {
  if (!faceCut(s) || peopleOn(s)) return null
  const w = Math.round(g.face * FACE_HEAD)
  const x0 = faceSide(s) === 'left' ? 0 : g.sw - w
  const from = Math.max(x0, slot.x)
  const to = Math.min(x0 + w, slot.x + slot.w)
  return to - from < 8 ? null : { x: from - slot.x, y: g.sh - g.face, w: to - from, h: g.face }
}

/** What a slot's body gives up so that it stands beside your face, for a thing that cannot make room inside (stiff). */
export function besideFace(s: GameState, slot: Slot, g: Grid = grid()): { left: number; right: number } {
  const c = stiff(slot.pane) ? underFace(s, slot, g) : null
  if (!c) return { left: 0, right: 0 }
  return faceSide(s) === 'left' ? { left: c.w, right: 0 } : { left: 0, right: c.w }
}

/** A playtest fills the stream and the row goes dim: hands off the rest. */
export const playing = (s: GameState): boolean => s.build.playtest !== null && isGamePane(s.desk.focus) && shownOn(s.desk).includes('roblox')
