import type { Beat } from '../../../isle/beat'
import type { State, V3 } from '../../../types'

// What the road remembers of whoever rides down it against the clock, and of whoever has sent him a ride. All of it is in the State, so that the film tells it again.

export const RIVAL = 'runner.rival'

/** The other one, on cardboard. */
export interface Other {
  /** His ride as it came in the address (link.ts); and out of it, for whoever asks every tick. */
  code: string
  ticks: number
  hats: readonly string[]
  /** `meets`: a link has just been opened, both stand at the top and nobody has pressed anything. `waits`: he stands there. `rides`. `there`: he is down, and stands beside the line. */
  does: 'meets' | 'waits' | 'rides' | 'there'
  since: number
  /** The tick at which he was on the first thread of the rug. He hurries when all is decided: then it is earlier than it was. */
  run: number
  /** Where the cardboard is: along, beside, over the rug, how it leans to the right. */
  s: number
  u: number
  h: number
  lean: number
  /** So far he is pushed out of the way of whoever rides where he rode, and to which side: -1 the left. */
  aside: number
  side: 1 | -1
  /** Which way his picture looks, and how fast that turns. */
  yaw: number
  yawV: number
  /** How far he is tipped over, 0 upright and 1 flat on the ground; how fast; 1 onto his back, -1 onto his side; and how he still flutters. */
  flat: number
  flatV: number
  falls: 1 | -1
  waves: number
  /** He was in the air a tick ago. */
  flew: boolean
  /** Since when his time hangs on the line, 0: it does not. */
  hung: number
  /** How often in a row he has won. */
  won: number
  /** The tick at which the address was opened, until that ride is over. */
  opened?: number
}
/** What he has taken along off the line: one sock over his eyes, or all of it; which figure of his time, how far to the right of the middle he went through; and once it has come off him, when, where, and how he went. */
export interface Took { tick: number; what: 'sock' | 'line'; i: number; figure: string; right: number; off: { tick: number; at: V3; yaw: number; v: number } | null }
/** Both are down, or one of them is and he is the one who plays. */
export interface Over { tick: number; how: 'won' | 'lost' | 'tied' }

export interface Me {
  /** The tick at which he was on the belt last. */
  belt: number
  /** The tick at which he was on the first thread, below 0 while he does not ride against the clock; five numbers for every sixth tick since; for how long he has been beside the road; and that it does not count any more. */
  from: number
  rows: number[]
  off: number
  none: boolean
  /** The last one: when he was down, how long it took (0: it did not count), what goes into the address (null if there is nothing to send), how often he fell and how many hats that was with. */
  last: { tick: number; ticks: number; code: string | null; falls: number; hats: number } | null
  /** Ticks of his best one, and of the best one before the last; 0: none. */
  best: number
  before: number
  other: Other | null
  over: Over | null
  took?: Took | null
  beat?: Beat
}
/** Null as long as nobody has fetched what belongs to it (index.ts). */
export const meOf = (s: State): Me | null => { const me = s.cast[RIVAL] as Partial<Me> | undefined; return me?.rows ? (me as Me) : null }
