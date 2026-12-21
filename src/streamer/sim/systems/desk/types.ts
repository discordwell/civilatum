// The desk: the one crowded screen as data (look.md sections 2 to 8). Windows sit on a 12x8 grid of cells and the
// stream frame is a region of those cells: whatever is on top inside it is what viewers see.

export const COLS = 12
export const ROWS = 8

/** A rectangle of whole cells: 0 <= c, c + w <= COLS, 0 <= r, r + h <= ROWS, w and h >= 1. */
export interface Rect {
  c: number
  r: number
  w: number
  h: number
}

export type TermId = `term:${1 | 2 | 3 | 4}`
/** One app instance. A pane is in exactly one window. */
export type PaneId = 'chat' | 'gacha' | 'deadwatch' | 'roblox' | 'inbox' | 'facecam' | TermId
export type PaneKind = 'chat' | 'gacha' | 'deadwatch' | 'roblox' | 'inbox' | 'facecam' | 'terminal'

/**
 * What a frame cell shows viewers. The facecam is an overlay, not a source. 'other' is clutter: a pane with fewer
 * cells on air than its kind needs to be watched (a one-cell slot machine entertains nobody). 'empty' is dead pixels.
 */
export type Source = 'gacha' | 'deadwatch' | 'chat' | 'roblox' | 'terminal' | 'inbox' | 'other' | 'empty'

/** A stack of one or more panes shown as tabs. */
export interface DeskWindow {
  id: number // stable for the run
  rect: Rect
  tabs: PaneId[] // 1+
  active: PaneId // one of tabs
  z: number // higher draws on top; the facecam's window is drawn above all regardless
  minimized: boolean
  home: Rect | null // where it goes back to when taken off air; set when a frame action puts it on air
}

/** What a preset saves: the frame and each window's place, not focus or z. */
export interface DeskLayout {
  frame: Rect
  windows: { tabs: PaneId[]; active: PaneId; rect: Rect; minimized: boolean }[]
}

export type PresetSlot = 0 | 1 | 2 | 3

export interface DeskState {
  frame: Rect // 4x4 .. 12x8
  windows: DeskWindow[]
  focus: PaneId // where letters go: the active pane of a window that is not minimized
  presets: (DeskLayout | null)[] // 4 slots
  lastPreset: PresetSlot | null // the bench's Go Live keeps whatever layout is up, so nobody starts live on an empty frame
  nextZ: number
  nextId: number
}

/** A part of the frame a window can be dropped on: the whole of it, a half, or a quarter. */
export type Zone = 'fill' | 'left' | 'right' | 'top' | 'bottom' | 'tl' | 'tr' | 'bl' | 'br'

export type DeskAction =
  | { type: 'desk/focus'; pane: PaneId } // click, Alt+1/4..7/9: focus it where it is (restoring it if minimized)
  | { type: 'desk/cycle'; dir: 1 | -1 } // Tab, Shift+Tab: the next visible pane in reading order
  | { type: 'desk/show'; pane: PaneId } // Alt+2/3/8 on a game: the primary-slot rule. Alt+0: the facecam fills the frame
  | { type: 'desk/air'; pane: PaneId; zone: Zone | 'off' } // a frame drop, Alt+Enter, Alt+arrows, double-click
  | { type: 'desk/place'; window: number; rect: Rect } // a window dropped off the frame by its title bar
  | { type: 'desk/resize'; window: number; rect: Rect } // an edge or corner let go: exactly these cells, no swap
  | { type: 'desk/tab'; pane: PaneId; into: number } // dropped on a window's title bar
  | { type: 'desk/untab'; pane: PaneId; rect: Rect } // a tab dragged out
  | { type: 'desk/minimize'; window: number }
  | { type: 'desk/restore'; pane: PaneId }
  | { type: 'desk/frame'; rect: Rect } // the frame's tag or grip dragged
  | { type: 'desk/preset'; slot: PresetSlot; save?: true }

export type DeskEvent =
  | { type: 'desk/cut' } // what is on air changed: the frame flashes white for 90 ms with a shutter click (look.md 3)
  | { type: 'desk/refused'; why: string } // a landing the rules refuse (a zone under the pane's minimum): it buzzes

/** What the frame shows, from onAir(desk). */
export interface OnAir {
  share: Record<Source, number> // of the frame's cells, the facecam's counted for what is under them; sums to 1
  cells: Record<Source, number>
  panes: Partial<Record<PaneId, number>> // frame cells each pane is on top in (the facecam's included)
  frameCells: number
  faceCells: number
  faceOnAir: boolean // the facecam shows at least 2x2 cells of itself in the frame
}

export interface DeskTypes {
  slice: DeskState
  action: DeskAction
  event: DeskEvent
}
