import type { State, V3 } from '../../types'

// What the finale remembers: plain JSON in State.cast.finale. Where the arrow is stands in its own state (isle/cursor, `hand`).

export const FINALE = 'finale'

/**
 * climb   the window is open, and he is on it, by his own wheel: the sill, the top
 * lifts   on the handle of the scroll bar, up
 * slides  he has come off the top, and goes down the glass
 * rodeo   on the arrow, and it wants him off
 * thrown  it has got him off: back onto the window he flies
 * gives   it gives up; he breathes; and then he rolls one turn to the left
 * his     it goes where he rolls, before the window
 * folds   the window goes, and the colours come back
 * flies   over the island, wherever he rolls
 * hops    off it, and onto the button
 * comes, lies   later: he has squeaked for it; it lies at his feet
 * lands   it goes down with him, and out from under him
 */
export type Phase = 'climb' | 'lifts' | 'slides' | 'rodeo' | 'thrown' | 'gives' | 'his' | 'folds' | 'flies' | 'hops' | 'comes' | 'lies' | 'lands'

/** What it does to him on the window, and where: `ring` a click whose wave runs along the frame, `box` a piece of the frame is marked and cut out, `end` it comes from outside and sticks. */
export interface Swat { kind: 'ring' | 'box' | 'end'; u: number; tick: number }

export interface Finale {
  phase: Phase | null
  /** Since when; and since when the window is there, 0 as long as it is not. */
  tick: number
  open: number
  /** Where he is on the window; the piece of its top that is marked, or gone; and how far each knob is pressed. */
  near: V3
  cut: { from: number; to: number; gone: boolean } | null
  down: number[]
  /** What it has done to him so far, what it does now, and the waves that run, each until it has met him. */
  swats: number
  swat: Swat | null
  waves: { u: number; tick: number; met?: boolean }[]
  /** Since when it sticks in the end of the frame; 0: it does not. */
  stuck: number
  /** How often he has been taken up, has come down the glass, and has been thrown off. */
  ups: number
  slid: number
  thrown: number
  /** On his way somewhere through the air or down the glass: from where, to where, for how many seconds. */
  way: { from: V3; to: V3; long: number } | null
  /** On its back: seconds until it gives up, and what throws him about just now, to his right. */
  left: number
  tug: number
  /** The hats that fly behind him, from the bottom up: they are not on his head as long as they do. */
  hats: string[]
  /** How many they were. */
  kept: number
  /** Before the window: where the middle of its back is, to the right and up, and how fast. */
  aim: [number, number]
  aimV: [number, number]
  /** It presses: since when; whether Space is still down; and what it points at. */
  press: number
  held: boolean
  /** Since when Space is down. */
  hold: number
  on: string | null
  /** Since when it points at that; and he has moved it by himself; and a key was down a tick ago. */
  since: number
  moved: boolean
  keyed?: boolean
  /** Since when a small window stands before the large one: "mouse" is still in use. */
  asked: number
  /** What it says, and where it stands: to the right, up, and before the large one. */
  says: string
  answer: V3
  /** Since when the window is folding up. */
  shut: number
  /** So far from the mountain the colours have run by now, and whoever lives there has said something. */
  ran: number
  /** Over the island: where the middle of its back is, the way it goes and how fast, and how fast it goes up, and to its right. */
  fly: { at: V3; yaw: number; v: number; vy: number; side?: number }
  /** What it has in its hand there: the box it draws or carries, from where it was drawn, and how far its middle is from the tip. */
  has: { id: string; from: V3; yaw: number; off: V3; is: 'draws' | 'carries' } | null
  /** The boxes he has set down somewhere, the oldest first. */
  set: string[]
  n: number
  /** When the folder in the sea has swallowed something last. */
  fed: number
  /** The pointer is his, from the moment the window is gone; how long he has squeaked for it; and he has come off it, and has to go away from it once before he can get on again. */
  own: boolean
  /** The button on the top is still to be pressed. Over that the arrow lies still, `docked`, and has its tail up, `nods` 0 to 1; ticks he has steered it away from there, and when it has let go of him;
   * when he has last pressed a key; and since when it lies there. */
  first?: boolean
  docked?: boolean
  nods?: number
  lain?: number
  leans?: number
  let?: number
  used?: number
  calls: number
  /** It has come by itself once, so that he knows of it; and he has called it himself. */
  shown: boolean
  knows: boolean
  /** He has had himself set down with S. */
  sat?: boolean
  off: boolean
  /** The tick at which he has clicked the button on the top of everything twice; the game goes on from there. */
  done: number
  /** Clicks on that button so far; and the tick at which the second one of a double click comes by itself. */
  clicks: number
  twice?: number
}
export const begins = (): Finale => ({
  phase: null, tick: 0, open: 0, near: [0, 0, 0], cut: null, down: [0, 0, 0], swats: 0, swat: null, waves: [], stuck: 0, ups: 0, slid: 0, thrown: 0, way: null, left: 0, tug: 0, hats: [], kept: 0,
  aim: [0, 0], aimV: [0, 0], press: -999, held: false, hold: 0, on: null, since: 0, moved: false, asked: 0, says: '', answer: [0, 0, 0], shut: 0, ran: 0, fly: { at: [0, 0, 0], yaw: 0, v: 0, vy: 0 }, has: null, set: [], n: 0, fed: -999, own: false, calls: 0, shown: false, knows: false, off: false, done: 0, clicks: 0,
})
export const finaleOf = (s: State): Finale | undefined => s.cast[FINALE] as Finale | undefined
/** On to the next of it. */
export function to(me: Finale, s: State, phase: Phase | null): void {
  me.phase = phase
  me.tick = s.tick
}
