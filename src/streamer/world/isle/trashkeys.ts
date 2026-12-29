/** What a press in the window called Trash means, for a game's `key`. */
export const PRESS = { resume: 'trash:resume', sound: 'trash:sound', empty: 'trash:empty', go: 'trash:go:' } as const
export interface Paused {
  /** How many of them lie on each other: more than one is the bug pauseSoftlock. */
  windows: number
  /** Empty Trash: 0 not asked, 1 "Are you sure?", 2 he holds up his sign. */
  sure: 0 | 1 | 2
}
