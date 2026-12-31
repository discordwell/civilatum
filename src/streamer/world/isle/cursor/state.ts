import type { State, V3, World } from '../../types'
import { DOWN } from './arrow'
import type { Deck } from './deck'

// What the arrow remembers: plain JSON in State.cast.cursor. The boxes themselves are in State.cuts, for the painter and for whatever is solid.

export const CURSOR = 'cursor'

/** A box it has drawn. `tick` is when it came to what it is now. */
export interface Box {
  id: string
  is: 'grows' | 'marked' | 'gone' | 'carried' | 'set' | 'back'
  tick: number
  /** Gone or somewhere else: when it is put back. */
  till: number
  /** On its way back: from where. */
  from?: { by: V3; turn: number }
  /** What lay loose in it, by its numbers. */
  loose: number[]
  /** Only what stands on the ground is in it, and not the ground. */
  thing?: boolean
  /** Something narrow over nothing: one sees the line round it, and no ground in its sides. */
  slim?: boolean
  /** Marked in passing: it goes by itself at that tick, for so many seconds. */
  due?: { tick: number; seconds: number }
}
/** Where it goes, and how: it is there after `long` seconds. */
export interface Move { from: V3; to: V3; over: number; turned: number; since: number; long: number; bow: number }
/** Something it has let fall in his way. */
export interface Dropped { kind: number; copy: number; at: V3; yaw: number; size: number; tick: number; is: 'held' | 'falls' | 'lies' | 'home'; v: number; y: number; box: string }
/** What it is doing: which of its plays, since when, and what that needs to know. */
export interface Play { kind: string; since: number; at: V3; yaw: number; n: number; m?: number; spots?: V3[]; id?: string; /** He is on what it carries: from which side one sees that (eye.ts). */ seen?: number }

export interface Cursor {
  /** It is only awake where a game wants it (games/bigCheese). */
  on: boolean
  at: V3
  /** How far it has turned over its point, and how far it leans back. */
  over: number
  /** 0 away, 1 here. */
  here: number
  move: Move | null
  /** The tick of its last press, and whether it still holds. */
  press: number
  holds: boolean
  play: Play | null
  boxes: Box[]
  things: Dropped[]
  /** The tick of each ring that has thrown him already. */
  rang: number[]
  /** He has gone through a hole: since when, through which, and how the hole lies. */
  sunk: { tick: number; at: V3; yaw: number; high: number; out: V3; seen: V3 } | null
  /** A squeak or a bump has startled it: when, and how often of late. */
  shy: number
  pokes: number[]
  glass: Glass | null
  menu: Menu | null
  scroll: { since: number } | null
  /** Since when it has had nothing to do; when it comes by again; and what it has done, the latest last. */
  rest: number
  next: number
  did: string[]
  chase: Chase | null
  /** How often he has got away; whether he has asked for more; and how many he had brought home when that was last looked at. */
  won: number
  again: boolean
  home: number
  /** What is written over him for a while. */
  tag: { text: string; tick: number } | null
  /** The act it has put him into, by its tick, and until when. */
  feels: { tick: number; till: number } | null
  /** The tick at which he was last at the edge of nothing. */
  brink: number
  n: number
  /** Somebody else has it in hand (isle/finale): it does nothing by itself then. So large it is, and with a `deck` it lies on the air like that. */
  hand?: { size: number; deck?: Deck | null } | null
}
export interface Glass { tick: number; at: V3; yaw: number; tilt: number; tiltV: number; v: number; till: number; /** It is not frozen but sulks: everybody else goes on. */ sulks?: true }
export interface Menu { tick: number; at: V3; yaw: number; is: 'opens' | 'lies' | 'shuts'; on: number; done: string[]; what: MenuThing | null }
export interface MenuThing { kind: number; copy: number; at: V3; yaw: number; size: number; is: 'whole' | 'cut' | 'open' | 'gone'; more: { at: V3; tick: number }[]; tick: number; name?: string }
/** He on the ring road, and it behind him, over him, before him. chase.ts */
export interface Chase {
  since: number
  /** Where on the ring he is, which way round, and how many metres he has come: it only counts up. */
  s: number
  way: 1 | -1
  got: number
  /** Which act of it, since which tick, where he was then, and what that counts. */
  i: number
  tick: number
  from: number
  k: number
  /** For how many ticks he has been off the road, or has not got on. */
  off: number
  /** How often he has gone through, and how often he has only fallen. */
  caught: number
  fell: number
  /** When he last got on, and how far he was then. */
  went: number
  reached: number
  /** How often it has looked for him, and set him back on the road. */
  sought: number
  fetched: number
  /** How often he has ridden past the folder. */
  missed: number
  /** How far it has eaten the road behind him, in the same metres; and since which tick one sees him from before (0: from behind, as ever). */
  front: number
  turned: number
  /** How far the eye has gone round him, 0 behind him to 1 before him, and on which side of him it goes. */
  round: number
  side: 1 | -1
  folder: Folder | null
}
export interface Folder {
  at: V3
  yaw: number
  got: number
  /** The tick at which he was in its door, at which it shut, and at which it opened again. */
  in: number
  shut: number
  open: number
  /** From where one sees that, ahead of it, up and to its right; and as he rolls on, for how many metres of that the eye may go back with him (view.ts `backs`): so far nothing is in its way. */
  from: V3
  room?: number
  /** How far its point may come through the flap, for there he is. */
  near?: number
  /** Since when the eye is on its way back to him; `cuts`: there is no way round him, and it is there at once. */
  left?: number
  cuts?: boolean
}

export const AWAY: V3 = [0, 260, 0]
export const begins = (): Cursor => ({
  on: false, at: AWAY, over: 0, here: 0, move: null, press: -999, holds: false, play: null, boxes: [], things: [], rang: [], sunk: null, shy: -999, pokes: [], glass: null, menu: null,
  scroll: null, rest: 0, next: 0, did: [], chase: null, won: 0, again: false, home: 0, tag: null, feels: null, brink: -999, n: 0,
})
/** The folder in which the chase ends, as long as it stands there. */
export const folderOf = (s: State): Folder | null => cursorOf(s)?.chase?.folder ?? null
export const cursorOf = (s: State): Cursor | undefined => s.cast[CURSOR] as Cursor | undefined

export const secs = (s: State, since: number): number => (s.tick - since) / 60
export const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
/** So far ahead of him, and so far to his right, on the ground that is there. */
export function beside(w: World, at: V3, yaw: number, ahead: number, right: number): V3 {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  return grounded(w, [at[0] + c * ahead + n * right, at[1], at[2] - n * ahead + c * right])
}
export function grounded(w: World, [x, y, z]: V3): V3 {
  return [x, w.solid.under(x, y + 9, z)?.y ?? y, z]
}
export { DOWN }
