/** What a press in the window called Trash means, for a game's `key`. */
export const PRESS = { resume: 'trash:resume', leave: 'trash:leave', sound: 'trash:sound', empty: 'trash:empty', go: 'trash:go:', wear: 'trash:wear:',
  /** The button of the window that hangs over the mountain (isle/story), and not of the pause. */
  ok: 'trash:ok' } as const
/** A part of the picture: from its left upper corner, all of it is 1 wide and 1 high. */
export interface Room { x: number; y: number; w: number; h: number
  /** He never holds up his sign there: nobody can ask him to empty the trash. */
  bare?: boolean
  /** The picture is no larger than a tile: there he may fill it, or nobody sees who looks. */
  tile?: boolean }
export interface Paused {
  /** How many of them lie on each other: more than one is the bug pauseSoftlock. */
  windows: number
  /** Empty Trash: 0 not asked, 1 "Are you sure?", 2 he holds up his sign. */
  sure: 0 | 1 | 2
  /** What the window and the streamer's face leave free: there he stands (isle/eyes.ts). Written by isle/Trash.tsx, which knows how large it is. */
  room?: Room
}
