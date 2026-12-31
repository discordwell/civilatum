// The desk as data. The stream shows one thing, or two side by side; everything else the run has waits in the work row
// under it, always in the same order; chat has its own column. So nothing ever covers chat, and the stream has no hole.

export type TermId = `term:${1 | 2 | 3 | 4}`
/** One app instance. */
export type PaneId = 'chat' | 'gacha' | 'deadwatch' | 'roblox' | 'inbox' | 'facecam' | /** What people write about his game, once it is out. */ 'shop' | TermId
export type PaneKind = 'chat' | 'gacha' | 'deadwatch' | 'roblox' | 'inbox' | 'facecam' | 'shop' | 'terminal'

/** What the stream shows viewers. 'chat' is just chatting, your face alone; 'empty' is a stream with nothing put on it yet. */
export type Source = 'gacha' | 'deadwatch' | 'chat' | 'roblox' | 'terminal' | 'inbox' | 'shop' | 'empty'

export type LayoutSlot = 0 | 1 | 2 | 3

export interface DeskState {
  panes: PaneId[] // every pane the run has
  air: PaneId[] // on the stream, left to right: none, one or two of them, never chat. 'facecam': your face has that half
  cut: number // the left one's share of the stream when two are on: one of CUTS
  faceFills: boolean // your face fills the stream, over what is on it
  focus: PaneId // where letters go
  back: PaneId | null // what had the keys before the mail was opened
  lent: PaneId | null // the game that had them until this moment, if it was one
}

/** A part of the stream: all of it, or a side. */
export type Zone = 'fill' | 'left' | 'right'

export type DeskAction =
  | { type: 'desk/focus'; pane: PaneId } // click, Alt+1, 4..7, 9: the keys (5 is the shop's once his game is out). A game has them on the stream only, so it goes on
  | { type: 'desk/cycle'; dir: 1 | -1 } // Tab, Shift+Tab: the next pane that takes keys
  | { type: 'desk/show'; pane: PaneId } // Alt+2, 3, 8: a game on stream, in place of the one there. Alt+0: your face fills it
  | { type: 'desk/air'; pane: PaneId; zone: Zone | 'off' } // a drop on the stream or out of it, Alt+Enter, Alt+arrows
  | { type: 'desk/cut'; pane: PaneId; by: 1 | -1 } // Alt+Up, Alt+Down, the seam dragged: a wider or narrower part for it
  | { type: 'desk/layout'; slot: LayoutSlot } // Alt+Shift+1..4 and the top bar

/** What is on air changed: the frame flashes white with a shutter click. `came`: what was not on it before, the one with the keys of two; null: something only left. */
export type DeskEvent = { type: 'desk/cut'; came: PaneId | null }

/** What the stream shows, from onAir(desk). */
export interface OnAir {
  share: Record<Source, number> // of the stream; sums to 1
  panes: Partial<Record<PaneId, number>> // the share of the stream each pane has
}

export interface DeskTypes {
  slice: DeskState
  action: DeskAction
  event: DeskEvent
}
