// The desk's geometry in stage pixels, for the mouse (look.md sections 2 and 5): which cells a dragged window lands
// on, which of the frame's nine zones is under the pointer, how an edge drag resizes in whole cells. Pure, so the
// rules are tested; where things land is always the sim's call (see preview()).
import { dispatch } from '../../sim/core'
import { COLS, ROWS, onAir, rectPx } from '../../sim/systems/desk'
import type { DeskAction, DeskState, DeskWindow, OnAir, PaneId, Rect, Zone } from '../../sim/systems/desk/types'
import { GRID_PX } from '../../sim/systems/desk/tuning'
import type { GameState } from '../../sim/types'
import { fitCam } from './camFit'

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/**
 * What a press on window `w` does with the keys: brings it up with them, unless it has them on top already. The facecam
 * takes no keys (the sim's focus passes over it), so a press on it asks for nothing; Win keeps the browser's focus
 * where it was too (verify-screens-w3i-r3: the facecam lies over Deadwatch's top-right corner, and a click there took
 * the keyboard from Deadwatch's game while the desk still said Deadwatch had the keys).
 */
export function pressFocus(d: DeskState, w: DeskWindow): DeskAction | null {
  const face = (o: DeskWindow): boolean => o.tabs[0] === 'facecam'
  if (face(w)) return null
  const top = d.windows.every((o) => o === w || o.minimized || face(o) || o.z < w.z)
  return w.active !== d.focus || !top ? { type: 'desk/focus', pane: w.active } : null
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
/** Between a title bar and the facecam drawn under it. */
const FACE_GAP = 4
/** A terminal's header row under its title bar: ticket, progress, the harness's pips, cost (terminal.css .tm-head). */
export const TERM_HEAD_PX = 28

/**
 * How far the windows on air along the frame's bottom edge end above it, in stage px: the edge's tags and the guest's
 * call strip lie there, measured as drawn. Desk sets it each time it draws, before its windows, so the facecam fits the
 * play of the window under it as that window is drawn (verify-desk-w3k-r1: the cam moved to the bottom of a full-frame
 * Deadwatch lay over its health, which sat 31 px higher than its cells said, above the edge's tags).
 */
let edgeLift = 0
export function setEdgeLift(px: number): void {
  edgeLift = px
}

/** How far window `w` ends above its cells' bottom: the edge's lift for a window on air along the frame's bottom. */
export const liftOf = (d: DeskState, w: DeskWindow, air: OnAir = onAir(d)): number =>
  w.rect.r + w.rect.h === d.frame.r + d.frame.h && (air.panes[w.active] ?? 0) > 0 ? edgeLift : 0

/**
 * Where the facecam is drawn, in stage pixels: its cells, less the strip along its top where the title bar of a window
 * under it lies, so that bar shows whole and takes its clicks (play-w3d: the face covered Gacha Gamblor's title bar and
 * logo, and a click on that bar hit the face). Its cells, and so what is on air, stay the sim's. Filling the frame
 * (just chatting) it covers everything under it anyway. Null when it is minimized.
 */
export function faceBox(d: DeskState): Box | null {
  const face = d.windows.find((w) => w.tabs[0] === 'facecam')
  if (!face || face.minimized) return null
  const b = rectPx(face.rect)
  const F = d.frame
  if (face.rect.c === F.c && face.rect.r === F.r && face.rect.w === F.w && face.rect.h === F.h) return b
  let top = b.y
  let head = 0
  let floor = Infinity
  for (const w of d.windows) {
    if (w === face || w.minimized) continue
    const r = rectPx(w.rect)
    const bar = { ...r, height: BAR_PX }
    if (!(bar.y >= b.y && bar.y < b.y + BAR_PX && meets(bar, b))) continue
    top = Math.max(top, bar.y + BAR_PX + FACE_GAP)
    if (!w.active.startsWith('term:')) continue
    head = TERM_HEAD_PX
    floor = Math.min(floor, r.y + r.height)
  }
  // (verify-tidyui-w3f) Over a terminal it starts under the terminal's header row too, and keeps its height, its
  // bottom moving down into the log, unless that would pass the terminal's foot.
  const height = b.y + b.height - top
  // (play3) Then as big as it can be while it leaves the play of the window under it clear (camFit).
  return fitCam(d, face, { ...b, y: top + head, height: Math.min(height, floor - top - head) }, (w) => liftOf(d, w))
}

/** The overlay column's inset from the frame's edges. */
const COLUMN_GAP = 8

/** Stage pixels two boxes share. */
const areaOf = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))

export interface Column extends Box {
  side: 'left' | 'right'
}

/** How far down the column its contents usually reach: the guest's call with an open line, or two alerts. */
const COLUMN_REACH = { call: 330, alerts: 120 }

/**
 * What the screen as drawn says about the column's neighbours, where it has been measured: the call's height (the
 * tallest it has been this visit, so the column does not jump as lines open and close) and the bottom of each game's
 * header in stage pixels (Gacha Gamblor's logo is far shorter than HEADER once the facecam narrows it).
 */
export interface Drawn {
  callPx?: number
  headers?: Partial<Record<PaneId, number>>
}

/**
 * The frame's overlay column, in stage pixels: where what the stream lays over the frame docks (the guest's call, the
 * stream's alerts), two cells wide, the facecam's width, down a side edge of the frame from under the title bars along
 * its top, or from under the facecam where it sits in that column. It goes on the facecam's side, unless the other
 * covers clearly fewer pixels of the terminals on air (by a tenth of what it holds) within the reach of what it holds
 * (play-w3d: the call tile sat in the middle of the frame over the code the guest's visit asks the player to show).
 */
export function edgeColumn(d: DeskState, call = false, drawn: Drawn = {}): Column {
  const f = rectPx(d.frame)
  const width = columnAt(d, 'left').width
  const panes = onAir(d).panes
  const code = d.windows.filter((w) => !w.minimized && w.active.startsWith('term:') && (panes[w.active] ?? 0) > 0)
  const face = faceBox(d)
  const at = (side: 'left' | 'right'): Column => columnAt(d, side)
  const reach = call ? (drawn.callPx ?? COLUMN_REACH.call) : COLUMN_REACH.alerts
  const covers = (b: Column): number =>
    code.reduce((n, w) => n + areaOf({ ...b, height: Math.min(b.height, reach) }, rectPx(w.rect)), 0)
  const faceLeft = face !== null && face.x + face.width / 2 < f.x + f.width / 2
  const [home, other] = faceLeft ? [at('left'), at('right')] : [at('right'), at('left')]
  const col = covers(other) + 0.1 * width * reach < covers(home) ? other : home
  // (verify-desk-w3e-r1) Under a game's header when that covers no more code: the column lay over Gacha Gamblor's logo.
  const y = underHeaders(d, col, drawn.headers)
  const lower = { ...col, y, height: f.y + f.height - COLUMN_GAP - y }
  return y > col.y && covers(lower) <= covers(col) ? lower : col
}

/**
 * A side edge's column, two cells wide (the facecam's width) inside the frame, from under the title bars along the
 * frame's top, or from under a facecam in its top half there.
 */
function columnAt(d: DeskState, side: 'left' | 'right'): Column {
  const f = rectPx(d.frame)
  const face = faceBox(d)
  const width = Math.min(rectPx({ c: 0, r: 0, w: 2, h: 1 }).width, f.width - 2 * COLUMN_GAP)
  const x = side === 'right' ? f.x + f.width - COLUMN_GAP - width : f.x + COLUMN_GAP
  let y = f.y + BAR_PX + COLUMN_GAP
  // Under a facecam in the column's top half; one filling the frame (just chatting) it lies over.
  const inTop = face && face.height < f.height / 2 && face.y < f.y + f.height / 2
  if (inTop && face.x < x + width && x < face.x + face.width) y = Math.max(y, face.y + face.height + COLUMN_GAP)
  return { side, x, y, width, height: f.y + f.height - COLUMN_GAP - y }
}

/** The games, whose header (logo, HUD) sits at their top left, under the title bar. */
const GAMES = new Set(['gacha', 'deadwatch', 'roblox'])
/** A game's header: Gacha Gamblor's logo at its largest, the build's HUD, Deadwatch's score. */
const HEADER = { width: 330, height: 96 }
/** A game's footer, its HUD row along the bottom: Gacha Gamblor's Spin bar, the build's gauges and family row. */
const FOOTER_PX = 110

/**
 * Where a box whose top edge lies in the header of a game on air would start under it: `b.y` when it lies in none. A
 * header's bottom as drawn (`headers`) stands in for HEADER's height.
 */
function underHeaders(d: DeskState, b: Box, headers: Drawn['headers'] = {}): number {
  const panes = onAir(d).panes
  let y = b.y
  for (const w of d.windows) {
    if (w.minimized || !GAMES.has(w.active) || !(panes[w.active] ?? 0)) continue
    const r = rectPx(w.rect)
    const bottom = headers[w.active]
    const height = bottom === undefined ? BAR_PX + HEADER.height : Math.max(BAR_PX, bottom - r.y)
    const header = { x: r.x, y: r.y, width: Math.min(r.width, HEADER.width), height }
    if (meets(header, { ...b, height: 1 })) y = Math.max(y, header.y + header.height + COLUMN_GAP)
  }
  return y
}

/**
 * How tall the call in the overlay column is, by what it shows (CallLayer): its tile, and its open line (whole, or
 * folded over a game), or its goodbye; and the least the strip along the frame's bottom edge takes (callStrip), the
 * tile beside a folded line of two rows of words.
 */
export const CALL_PX = { tile: 96, line: 330, fold: 190, bye: 170, strip: 88 }

/**
 * A window on air along the frame's bottom edge ends this far above it while the deal tags sit there: the tags' row,
 * 24 px tall, sits 3 px above the edge, inside the frame (call.css), with 4 px clear above it.
 */
export const TAGS_PX = 31

/**
 * Whether the guest's call docks in a strip along the frame's bottom edge instead of in the overlay column `col`: the
 * column, as far down as the call reaches with its line, lies on a terminal on air, so no side edge of the frame is
 * clear of the code the guest's visit asks the player to show. The windows on air along the bottom edge then end
 * above the strip, so the call covers no terminal at all (play-w3f, verify-playfix-w3g-r1: with two terminals filling
 * the frame, the tile and the folded line lay over claude 2's log on either side, the facecam above them).
 */
export function callStrip(d: DeskState, col: Column): boolean {
  const panes = onAir(d).panes
  const reach = { ...col, height: Math.min(col.height, foldsOver(d, col) ? CALL_PX.fold : CALL_PX.line) }
  return d.windows.some(
    (w) => !w.minimized && w.active.startsWith('term:') && (panes[w.active] ?? 0) > 0 && meets(rectPx(w.rect), reach),
  )
}

/**
 * The column, as far down as a call with a whole open line reaches, meets a game on air, or a terminal on air it would
 * hide more than half the width of: there the line folds to the guest's words and one row (verify-tidyui-w3f-r1: its
 * replies and the alerts beside it covered Last Exit's family tags, and Gacha Gamblor's board and its "Click to drop
 * a ball"; play-w3f: with two terminals filling the frame, the whole line card lay over claude 2's log).
 */
export function foldsOver(d: DeskState, col: Column): boolean {
  const panes = onAir(d).panes
  const reach = { ...col, height: Math.min(col.height, CALL_PX.line) }
  const shown = (w: DeskWindow): boolean => !w.minimized && (panes[w.active] ?? 0) > 0
  const hides = (w: DeskWindow): boolean => {
    const r = rectPx(w.rect)
    if (!meets(r, reach)) return false
    if (GAMES.has(w.active)) return true
    const across = Math.min(r.x + r.width, col.x + col.width) - Math.max(r.x, col.x)
    return w.active.startsWith('term:') && across > r.width / 2
  }
  return d.windows.some((w) => shown(w) && hides(w))
}
/** Two stacked alerts (Frame.tsx). */
export const ALERTS_PX = 112

/**
 * Where the stream's alerts stack while the column holds a call `callPx` tall: under it, in the column's flow (null);
 * down the frame's other side edge, under a game's header or the facecam there; or beside the column toward the frame's
 * middle. Each must be inside the frame and clear of every terminal on air (and the last two of the column and the
 * facecam), and the first of them that also leaves every game's footer clear wins, else the first that fits; with
 * none, under the call (verify-desk-w3e-r1: in the Show and build layout two donations stacked under the guest's line
 * lay over claude 1's title bar and header; verify-tidyui-w3f-r1: beside the call they lay over the middle of Gacha
 * Gamblor's board and its "Click to drop a ball", and under it over Last Exit's family row, where an edge left both
 * clear).
 */
export function alertsBeside(d: DeskState, col: Column, callPx: number, headers: Drawn['headers'] = {}): Box | null {
  if (callPx === 0) return null
  const f = rectPx(d.frame)
  const panes = onAir(d).panes
  const shown = (w: DeskWindow): boolean => !w.minimized && (panes[w.active] ?? 0) > 0
  const code = d.windows.filter((w) => shown(w) && w.active.startsWith('term:')).map((w) => rectPx(w.rect))
  const feet = d.windows.filter((w) => shown(w) && GAMES.has(w.active)).map((w) => {
    const r = rectPx(w.rect)
    return { ...r, y: r.y + r.height - FOOTER_PX, height: FOOTER_PX }
  })
  const face = faceBox(d)
  const under = { x: col.x, y: col.y + callPx + COLUMN_GAP, width: col.width, height: ALERTS_PX }
  const edge = columnAt(d, col.side === 'right' ? 'left' : 'right')
  const x = col.side === 'right' ? col.x - COLUMN_GAP - col.width : col.x + col.width + COLUMN_GAP
  const away = [edge, { x, y: col.y, width: col.width, height: 1 }].map((b) => {
    return { x: b.x, y: underHeaders(d, b, headers), width: col.width, height: ALERTS_PX }
  })
  const inside = (b: Box): boolean =>
    b.x >= f.x + COLUMN_GAP && b.x + b.width <= f.x + f.width - COLUMN_GAP && b.y + b.height <= f.y + f.height - COLUMN_GAP
  const apart = (b: Box): boolean => b === under || (!meets(b, { ...col, height: callPx }) && !(face && meets(b, face)))
  const fits = (b: Box): boolean => inside(b) && apart(b) && code.every((c) => !meets(b, c))
  const ok = [under, ...away].filter(fits)
  const at = ok.find((b) => feet.every((g) => !meets(b, g))) ?? ok[0]
  return !at || at === under ? null : at
}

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
