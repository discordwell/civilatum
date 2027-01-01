import type { Told } from '../../alp/now'
import type { Mark } from '../../isle/halt'
import type { V3 } from '../../types'
import type { Auto, Row, Shot } from './shots'
import type { View } from './views'

// What the game on the alp keeps of its own in State.game: plain JSON.

/** The first minute (wake.ts): asleep in the cellar until somebody touches a key; then he stands in the aisle; then he rolls; `out` in the sun, since the tick at which he came through the door, and the title stands there. */
export interface First { is: 'sleeps' | 'stands' | 'rolls' | 'out'; since: number; /** Somebody has touched a key while he slept. */ called?: true; /** The keys he has used. */ went?: true; leaned?: true; jumped?: true; /** Whether there is a cellar at all. */ cellar: boolean }

/** He is about to ring one for the first time, and the lens is on its way to where it will stand: since when, and when he was last on his way there. */
export interface Comes { id: string; tick: number; seen: number; view: View }
/** A bell has just rung, and one looks at it: the view one has of it, or else where the eye stands, and neither if it stays behind him; he holds still as long as `held`. */
export interface Struck { id: string; tick: number; held: boolean; /** Something else had him just then. */ taken: boolean; view: View | null; eye: V3 | null; /** The first time ever. */ first: boolean }

/** After all the others (evening.ts). `is`: what it is at; `tick`: since when. */
export interface Eve {
  is: 'calls' | 'rings' | 'back' | 'feast' | 'night'
  tick: number
  /** One has been shown the lamp over there, since that tick; 0: not yet. */
  shown: number
  /** Where one looks from, where that was worked out once; and the way he rolls up to the lantern at home. */
  eye?: V3 | null
  mark?: Mark | null
  /** Where he stands while the alp answers, and from where one sees him and it. */
  to?: V3
  over?: V3
  /** He has come off the wire, at that tick; 0: not. */
  off?: number
  /** In the yard: the way one looks out over all of them at the end, where nothing is in between. */
  out?: readonly [x: number, z: number]
}

/** The same thing again and again (help.ts): the bell he goes for, how often he has fallen beside it, and the tick of the last fall. */
export interface Tries { id: string; n: number; tick: number }

export interface Rules extends Told {
  bells: string[]
  hour: number
  /** The hour as day.ts has written it last; since when it has been night, and since when his eyes are shut: 0 not. */
  told?: number
  night: number
  dawn: number
  first: First | null
  comes?: Comes | null
  /** The one he has turned away from, and when. */
  away?: { id: string; tick: number }
  struck: Struck | null
  eve: Eve | null
  tries: Tries | null
  help: { id: string; more: number } | null
  /** Ticks he has stood still, and the tick at which the wind struck a bell last. */
  stood: number
  wind: number
  /** Since when the bells on their strap are to be seen; 0: they are not. */
  strap: number
  /** The tick at which a bell has rung last; and how far it is for him to each of the others, in metres, while the jackdaw looks for the nearest (guide.ts). */
  rung?: number
  dears?: Record<string, number>
  /** And how far it turned out to be, from there. */
  found?: Record<string, { at: V3; metres: number }>
  /** The world stands still, he looks at you, and the twelve hang there; `n`: for so many steps already. */
  pause: { n: number } | null
  /** While nobody plays (shots.ts): who has the keys, from where one sees him just now, and how long already as always. */
  auto?: Auto
  shot?: Shot | null
  row?: Row
  /** The title is over the picture, since that tick; 0: it is not. */
  title: number
}

/** What the next playtest gets again. */
export interface Kept { bells?: string[]; hats?: string[]; home?: string[]; hour?: number; /** The great bell has rung, and he is on his way home; or all of that is over. */ eve?: 'back' | 'night'; at?: readonly [x: number, y: number, z: number, yaw: number] }
