import type { DeskLayout, PaneId, PaneKind, Rect } from './types'

/** Each kind of pane (look.md section 4). */
export const KINDS: Record<
  PaneKind,
  {
    min: { w: number; h: number } // the smallest window it fits in, in cells
    watchMin: number // frame cells it must show to count as its source; fewer is clutter ('other')
    game: boolean // games go on air with one key (Alt+digit); tools come to you
  }
> = {
  chat: { min: { w: 2, h: 3 }, watchMin: 6, game: false },
  gacha: { min: { w: 3, h: 3 }, watchMin: 6, game: true },
  deadwatch: { min: { w: 4, h: 3 }, watchMin: 9, game: true },
  terminal: { min: { w: 3, h: 2 }, watchMin: 6, game: false },
  roblox: { min: { w: 4, h: 3 }, watchMin: 9, game: true },
  // Four columns: there it shows the list or the open mail, one at a time (verify-desk-w3e-r2: needing five, it opened
  // across the 8-column frame's edge in the Wide layout, where four columns are free).
  inbox: { min: { w: 4, h: 4 }, watchMin: 6, game: false },
  facecam: { min: { w: 2, h: 2 }, watchMin: 4, game: false },
}

/** Where a pane goes when it first appears: the default layout's place, or a size to find a free spot for. */
export const PANE_HOME: Record<PaneId, Rect> = {
  chat: { c: 9, r: 0, w: 3, h: 8 },
  gacha: { c: 6, r: 4, w: 3, h: 4 },
  deadwatch: { c: 6, r: 2, w: 5, h: 4 }, // starts minimized; restored here
  roblox: { c: 6, r: 2, w: 4, h: 3 }, // appears with the first build, at the first free spot or minimized
  inbox: { c: 6, r: 1, w: 6, h: 7 }, // starts minimized; opens here
  facecam: { c: 4, r: 0, w: 2, h: 2 }, // pinned in the frame's top-right corner, the one every window can spare
  'term:1': { c: 6, r: 0, w: 3, h: 4 },
  'term:2': { c: 6, r: 0, w: 3, h: 3 },
  'term:3': { c: 6, r: 0, w: 3, h: 3 },
  'term:4': { c: 6, r: 0, w: 3, h: 3 },
}

/** The stream frame starts as the left half of the desk. */
// (user, 2026-12-14) "there's a box that takes up the left-hand side of your screen and that just says, 'This is streaming.'"
export const DEFAULT_FRAME: Rect = { c: 0, r: 0, w: 6, h: 8 }

/**
 * Day 1. (user, 2026-12-22) "You log in and you see a window showing what you're streaming and your chat." You fill the
 * stream until a game goes on; the lesson has the row under it (ui/opening).
 */
export const DAY_ONE: DeskLayout = {
  frame: { c: 0, r: 0, w: 9, h: 7 },
  windows: [
    { tabs: ['facecam'], active: 'facecam', rect: { c: 0, r: 0, w: 9, h: 7 }, minimized: false },
    { tabs: ['chat'], active: 'chat', rect: { c: 9, r: 0, w: 3, h: 8 }, minimized: false },
    { tabs: ['gacha'], active: 'gacha', rect: { c: 6, r: 4, w: 3, h: 4 }, minimized: true },
    { tabs: ['deadwatch'], active: 'deadwatch', rect: { c: 6, r: 2, w: 5, h: 4 }, minimized: true },
    { tabs: ['inbox'], active: 'inbox', rect: { c: 6, r: 1, w: 6, h: 7 }, minimized: true },
  ],
}

/** The frame's size limits, in cells. */
export const FRAME_MIN = { w: 4, h: 4 }

/** The four presets the top bar ships with (look.md section 7). Panes a run does not have yet are skipped. */
export const PRESETS: DeskLayout[] = [
  // 1. Start: the default. Nothing is on air yet, so the frame says "This is streaming."
  {
    frame: DEFAULT_FRAME,
    windows: [
      { tabs: ['facecam'], active: 'facecam', rect: PANE_HOME.facecam, minimized: false },
      { tabs: ['term:1'], active: 'term:1', rect: PANE_HOME['term:1'], minimized: false },
      { tabs: ['gacha'], active: 'gacha', rect: PANE_HOME.gacha, minimized: false },
      { tabs: ['chat'], active: 'chat', rect: PANE_HOME.chat, minimized: false },
      { tabs: ['deadwatch'], active: 'deadwatch', rect: PANE_HOME.deadwatch, minimized: true },
      { tabs: ['inbox'], active: 'inbox', rect: PANE_HOME.inbox, minimized: true },
    ],
  },
  // 2. Split: a terminal in the frame's left half and Gacha Gamblor in its right half.
  // (user, 2026-12-14) "you could do half Vibe Code, half Gacha"
  {
    frame: DEFAULT_FRAME,
    windows: [
      { tabs: ['facecam'], active: 'facecam', rect: { c: 4, r: 0, w: 2, h: 2 }, minimized: false },
      { tabs: ['term:1'], active: 'term:1', rect: { c: 0, r: 0, w: 3, h: 8 }, minimized: false },
      { tabs: ['gacha'], active: 'gacha', rect: { c: 3, r: 0, w: 3, h: 8 }, minimized: false },
      { tabs: ['chat'], active: 'chat', rect: { c: 9, r: 0, w: 3, h: 8 }, minimized: false },
      { tabs: ['deadwatch'], active: 'deadwatch', rect: PANE_HOME.deadwatch, minimized: true },
      { tabs: ['inbox'], active: 'inbox', rect: PANE_HOME.inbox, minimized: true },
    ],
  },
  // 3. Show and build: the game window over most of a 7-wide frame, Gacha and one terminal under it, the other
  // terminals stacked off air.
  {
    frame: { c: 0, r: 0, w: 7, h: 8 },
    windows: [
      { tabs: ['facecam'], active: 'facecam', rect: { c: 5, r: 0, w: 2, h: 2 }, minimized: false },
      { tabs: ['roblox'], active: 'roblox', rect: { c: 0, r: 0, w: 7, h: 5 }, minimized: false },
      { tabs: ['gacha'], active: 'gacha', rect: { c: 0, r: 5, w: 3, h: 3 }, minimized: false },
      { tabs: ['term:1'], active: 'term:1', rect: { c: 3, r: 5, w: 4, h: 3 }, minimized: false },
      { tabs: ['term:2'], active: 'term:2', rect: { c: 7, r: 0, w: 3, h: 3 }, minimized: false },
      { tabs: ['term:3'], active: 'term:3', rect: { c: 7, r: 3, w: 3, h: 3 }, minimized: false },
      { tabs: ['term:4'], active: 'term:4', rect: { c: 7, r: 6, w: 3, h: 2 }, minimized: false },
      { tabs: ['chat'], active: 'chat', rect: { c: 10, r: 0, w: 2, h: 8 }, minimized: false },
      { tabs: ['deadwatch'], active: 'deadwatch', rect: PANE_HOME.deadwatch, minimized: true },
      { tabs: ['inbox'], active: 'inbox', rect: PANE_HOME.inbox, minimized: true },
    ],
  },
  // 4. Wide: an 8-wide frame that one game fills. look.md drew chat and the terminals in 2-column strips, but a
  // terminal needs 3 columns, so the 4 columns left hold two short terminals over chat.
  {
    frame: { c: 0, r: 0, w: 8, h: 8 },
    windows: [
      { tabs: ['facecam'], active: 'facecam', rect: { c: 6, r: 0, w: 2, h: 2 }, minimized: false },
      { tabs: ['gacha'], active: 'gacha', rect: { c: 0, r: 0, w: 8, h: 8 }, minimized: false },
      { tabs: ['term:1'], active: 'term:1', rect: { c: 8, r: 0, w: 4, h: 2 }, minimized: false },
      { tabs: ['term:2'], active: 'term:2', rect: { c: 8, r: 2, w: 4, h: 2 }, minimized: false },
      { tabs: ['chat'], active: 'chat', rect: { c: 8, r: 4, w: 4, h: 4 }, minimized: false },
      { tabs: ['deadwatch'], active: 'deadwatch', rect: PANE_HOME.deadwatch, minimized: true },
      { tabs: ['inbox'], active: 'inbox', rect: PANE_HOME.inbox, minimized: true },
    ],
  },
]

/** The board in pixels on the 1440x900 Stage (look.md section 2): a 44 px top bar, then the grid. */
export const GRID_PX = { x0: 16, y0: 60, cellW: 110, cellH: 96, gap: 8 }
