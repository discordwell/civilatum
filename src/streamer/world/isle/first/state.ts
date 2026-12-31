import type { State, V3 } from '../../types'
import type { Comer } from './comers'

// What the little play of the first minutes remembers. Whoever has a part in it (the window over the mountain, Grandma, the arrow) asks here whether it is his turn.

export const FIRST = 'first'
/** In this order, and one at a time: he is through his title, he nearly falls, somebody gets on (errand.ts), is where he wanted to be, and thanks him with his first hat; Grandma sails down, for whoever has brought
 * somebody home knows at once whom he could take next ("after her nobody says why", a stranger, 2026-12-31); the window comes over the mountain, before or after that; a duck, the arrow. Whatever he does himself before its time counts: then nobody brings it to him. */
export const BEATS = ['title', 'near', 'rider', 'brought', 'hat', 'waves', 'window', 'gift', 'arrow'] as const
export type Beat = (typeof BEATS)[number]

/** He is shoved over just past the edge, this once, and comes back: since when, to which side of him, and how fast that throws him on. */
export interface Near { tick: number; side: 1 | -1; kick: number }
export interface First {
  /** Somebody new, in Big Cheese 1.0. */
  on: boolean
  /** The tick of his first key. */
  woke: number
  /** The ticks at which each was his. */
  had: Partial<Record<Beat, number>>
  /** Whose turn it is, since when: one at a time has the stage, and nobody else comes. */
  stage: Beat | null
  due: number
  near: Near | null
  /** The duck that overtakes him: duck.ts. */
  duck: Runner | null
  /** What has come to him lately because nothing else did, the latest last; and what is on its way now. */
  came: string[]
  comer: Comer | null
  /** Since when nothing has answered him. */
  quiet: number
  /** For so many ticks he has wanted back, on the mountain: comers/scruff.ts. */
  backs?: number
  /** The ticks at which he has fallen back into the sea of late; for how many he has been dry since, how high the sea was, and how far over it he has been: comers/scruff.ts. */
  dips?: { at: number[]; dry: number; sea: number; high: number }
  /** Ticks he has been swimming, and less again on land. */
  swam?: number
}
/** Something on small feet: where it is, how fast, and what it is about. */
export interface Runner { does: 'lies' | 'runs' | 'gone'; at: V3; yaw: number; v: number; since: number; hop: number }
export const lying = (at: V3, yaw = 0): Runner => ({ does: 'lies', at, yaw, v: 0, since: 0, hop: 0 })

export const firstOf = (s: State): First | undefined => s.cast[FIRST] as First | undefined

/** Seconds from the one before it to each. */
const AFTER: Readonly<Record<Beat, number>> = { title: 0, near: 0, rider: 1.2, brought: 0, hat: 1.4, waves: 0.4, window: 1, gift: 0.5, arrow: 12 }
/** So long whoever has the stage may wait for a good moment before the next one is let on; and that long when he is already on his way, the window, and the hat, which comes all the same. */
const GIVES_UP = 14, ON_HIS_WAY = 26, WAITS = 22, COMES = 3.2
/** The window needs a clear view of the mountain and an even road: where there is none within so many seconds the duck goes first. */
const LETS = 2.5
/** By then, in seconds of the run, and so long after his first key, somebody comes who wants something of him, whether he has nearly fallen or not (a stranger: "from that moment on I had something to do and wanted to do it",
 * and it had been after 92 s, 2026-12-31). */
const WANTED = { by: 13, woke: 2 }
/** While he has him on top nobody else comes but the window over the mountain: a breath after he has got on, if so many seconds are left until he is there that it has gone by then (else it comes after that); and in any case
 * so long after, unless he is all but there. */
const BREATH = 3.4, WINDOW = 6.5, LATEST = 19

/** It is on from the first key: the autopilot is nobody new, and neither is a run that was saved before there was a play, which has one that never begins (saved.ts). */
const goesOn = (me?: First): me is First => !!me?.on && !!me.woke
/** Is it its turn? With no play on it is everybody's. */
export function turnOf(s: State, beat: Beat): boolean {
  const me = firstOf(s)
  return !goesOn(me) || me.stage === beat
}
/** The play is on, and this has not been yet. */
export const waitsFor = (s: State, beat: Beat): boolean => {
  const me = firstOf(s)
  return goesOn(me) && me.had[beat] === undefined
}
export function had(s: State, beat: Beat): void {
  const me = firstOf(s)
  if (!me || me.had[beat] !== undefined) return
  me.had[beat] = s.tick
  if (me.stage === beat) me.stage = null
}
/** Straight on from the plate lies the mountain, and once he is there one cannot see what hangs over it. */
const toIt = ({ ride: { at, yaw, v } }: State): boolean => { const far = Math.hypot(at[0], at[2]); return v > 3 && far < 190 && (at[0] * Math.cos(yaw) - at[2] * Math.sin(yaw)) / far < -0.6 }
/** Who has the stage from now on. The title and the shove see to themselves. `left`: seconds until whoever he has on top is there, as he rolls now. */
export function cues(me: First, s: State, left: number): void {
  const since = (b: Beat): number => (s.tick - (me.had[b] ?? s.tick)) / 60
  const goes = (stage: Beat | null): void => void Object.assign(me, { stage, due: s.tick })
  if (me.had.rider === undefined) {
    if (me.stage !== 'rider' && !me.near && (since('near') > AFTER.rider || (s.tick > WANTED.by * 60 && s.tick - me.woke > WANTED.woke * 60))) goes('rider')
    return
  }
  if (me.had.brought === undefined) {
    const shows = me.had.window === undefined && since('rider') > BREATH && (left > WINDOW || (toIt(s) && left > 4) || (since('rider') > LATEST && left > 2.5))
    if (shows !== (me.stage === 'window')) goes(shows ? 'window' : null)
    return
  }
  const open = BEATS.filter((b) => me.had[b] === undefined && b !== 'title' && b !== 'near')
  if (me.stage) {
    const shows = me.stage === 'window' && !!(s.cast.story as { show?: unknown } | undefined)?.show
    if (shows || s.tick - me.due < (me.stage === 'window' ? (open.includes('gift') ? LETS : WAITS) : me.stage === 'hat' ? COMES : me.stage === 'gift' && me.duck ? ON_HIS_WAY : GIVES_UP) * 60 || open.length < 2) return
    // He finds no good moment here: the next one first, and he again after that.
    goes(open[(open.indexOf(me.stage) + 1) % open.length]!)
    return void (me.duck = null)
  }
  const next = toIt(s) && open.includes('window') ? 'window' : open[0]
  if (next && s.tick - Math.max(...BEATS.map((b) => me.had[b] ?? 0)) >= AFTER[next] * 60) goes(next)
}
