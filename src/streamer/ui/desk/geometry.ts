// The desk's geometry in stage pixels, for the mouse (look.md sections 2 and 5): which cells a dragged window lands
// on, which of the frame's nine zones is under the pointer, how an edge drag resizes in whole cells. Pure, so the
// rules are tested; where things land is always the sim's call (see preview()).
import { dispatch } from '../../sim/core'
import { COLS, ROWS, rectPx } from '../../sim/systems/desk'
import type { DeskAction, DeskState, OnAir, Rect, Zone } from '../../sim/systems/desk/types'
import { GRID_PX } from '../../sim/systems/desk/tuning'
import type { GameState } from '../../sim/types'

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** One cell and its gap: 118 x 104 px. */
export const PITCH = { x: GRID_PX.cellW + GRID_PX.gap, y: GRID_PX.cellH + GRID_PX.gap }

export const inBox = (b: Box, x: number, y: number): boolean =>
  x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height

/** Two boxes overlap. */
export const meets = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/** The cells a w x h window covers with its top-left corner at (x, y): the nearest whole cells, inside the desk. */
export function snapAt(x: number, y: number, w: number, h: number): Rect {
  const c = Math.round((x - GRID_PX.x0) / PITCH.x)
  const r = Math.round((y - GRID_PX.y0) / PITCH.y)
  return { c: Math.max(0, Math.min(COLS - w, c)), r: Math.max(0, Math.min(ROWS - h, r)), w, h }
}

/** The nine zones, laid out 1 : 1.2 : 1 each way (look.md 5): corners, edges and the middle. */
const ZONES: Zone[][] = [
  ['tl', 'top', 'tr'],
  ['left', 'fill', 'right'],
  ['bl', 'bottom', 'br'],
]
const SPLIT = [0, 1 / 3.2, 2.2 / 3.2, 1]
/** The zones' drawing: inset from the frame's edge, and the gap between two zones. */
export const ZONE_INSET = 12
export const ZONE_GAP = 8

const band = (t: number): number => (t < SPLIT[1]! ? 0 : t < SPLIT[2]! ? 1 : 2)

/** The zone of `frame` under the point, or null outside the frame. A point in the gaps belongs to the nearer zone. */
export function zoneAt(frame: Rect, x: number, y: number): Zone | null {
  const f = rectPx(frame)
  if (!inBox(f, x, y)) return null
  return ZONES[band((y - f.y) / f.height)]![band((x - f.x) / f.width)]!
}

/** Where each zone is drawn while a window is carried over the frame. */
export function zoneBoxes(frame: Rect): { zone: Zone; box: Box }[] {
  const f = rectPx(frame)
  const span = (from: number, size: number, i: number): [number, number] => {
    const inner = size - 2 * ZONE_INSET - 2 * ZONE_GAP
    const unit = inner / 3.2
    const sizes = [unit, unit * 1.2, unit]
    const start = from + ZONE_INSET + sizes.slice(0, i).reduce((a, b) => a + b, 0) + i * ZONE_GAP
    return [start, sizes[i]!]
  }
  const out: { zone: Zone; box: Box }[] = []
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++) {
      const [x, width] = span(f.x, f.width, col)
      const [y, height] = span(f.y, f.height, row)
      out.push({ zone: ZONES[row]![col]!, box: { x, y, width, height } })
    }
  return out
}

/** The frame shows dead pixels and nothing but (at most) the facecam: it says "This is streaming." */
export const frameIsEmpty = (air: OnAir): boolean =>
  air.cells.empty > 0 && Object.keys(air.panes).every((p) => p === 'facecam')

/** Height of a title bar. */
export const BAR_PX = 32
/** A title bar's tab target reaches this far past its last tab or its title, and is never narrower than TAB_MIN. */
const TAB_PAD = 16
const TAB_MIN = 120

/**
 * The part of a window's title bar that takes a dropped window as a tab: from its left edge to just past its tabs or
 * title (`tabsEnd`, measured from the window's left), not the whole bar, so carrying a window along the top row of
 * the desk places it instead of tabbing it by accident.
 */
export function tabTarget(win: Box, tabsEnd: number): Box {
  return { x: win.x, y: win.y, width: Math.min(win.width, Math.max(TAB_MIN, tabsEnd + TAB_PAD)), height: BAR_PX }
}

/** Which borders an edge drag moves. */
export interface Edges {
  l?: boolean
  r?: boolean
  t?: boolean
  b?: boolean
}

/**
 * The rect an edge or corner drag gives: whole cells, each border moving once the pointer passes half a cell
 * (look.md 5), never under `min`, never off the desk.
 */
export function resized(start: Rect, edges: Edges, dx: number, dy: number, min: { w: number; h: number }): Rect {
  const dc = Math.round(dx / PITCH.x)
  const dr = Math.round(dy / PITCH.y)
  let { c, r, w, h } = start
  if (edges.r) w = Math.max(min.w, Math.min(COLS - c, start.w + dc))
  if (edges.l) {
    const right = start.c + start.w
    c = Math.max(0, Math.min(right - min.w, start.c + dc))
    w = right - c
  }
  if (edges.b) h = Math.max(min.h, Math.min(ROWS - r, start.h + dr))
  if (edges.t) {
    const bottom = start.r + start.h
    r = Math.max(0, Math.min(bottom - min.h, start.r + dr))
    h = bottom - r
  }
  return { c, r, w, h }
}

/** The frame moved by its tag: the same size, its corner on the nearest cell, inside the desk. */
export function movedFrame(start: Rect, dx: number, dy: number): Rect {
  const c = Math.max(0, Math.min(COLS - start.w, start.c + Math.round(dx / PITCH.x)))
  const r = Math.max(0, Math.min(ROWS - start.h, start.r + Math.round(dy / PITCH.y)))
  return { ...start, c, r }
}

/**
 * What the desk would look like after `action`, and the reason if it would be refused: the real reducer run on a
 * copy of the game. A landing preview drawn from this can never disagree with the drop.
 */
export function preview(s: GameState, action: DeskAction): { desk: DeskState; refused: string | null } {
  const copy = structuredClone(s)
  copy.pending = []
  copy.outbox = []
  dispatch(copy, action)
  const refusal = copy.outbox.find((e) => e.type === 'desk/refused')
  return { desk: copy.desk, refused: refusal && refusal.type === 'desk/refused' ? refusal.why : null }
}

/** Where on the frame a zone puts a window, in words, for the line over the frame while carrying it. */
export const ZONE_WORDS: Record<Zone, string> = {
  fill: 'filling the frame',
  left: 'in the left half',
  right: 'in the right half',
  top: 'in the top half',
  bottom: 'in the bottom half',
  tl: 'in the top-left quarter',
  tr: 'in the top-right quarter',
  bl: 'in the bottom-left quarter',
  br: 'in the bottom-right quarter',
}
