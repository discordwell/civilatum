import type { Back, Dome } from '../hero/dome'
import type { V3 } from '../types'

/** What a passenger is at. */
export type Does =
  /** at his stop; in the air on the way up; on top of the hats; thrown off; sitting where he fell; running after the cheese */
  | 'waits' | 'hops' | 'rides' | 'flies' | 'sits' | 'runs'
  /** he has seen that the mouse goes by, and runs after him; whoever draws him sees 'runs', and that he waves */
  | 'comes'
  /** down again where he wanted to be; there, for good; had enough, stamps his foot; walks home */
  | 'leaves' | 'there' | 'cross' | 'walks'

/** All that somebody who draws a passenger needs. He stands in his frame: his foot at its origin, he looks along +x. */
export interface LiftPose {
  does: Does
  /** Seconds since he began that, and seconds of the run, for whatever goes on and on. */
  t: number
  now: number
  /** He waves, 0 to 1: somebody is coming. */
  wave: number
  /** Where he wants to go, in radians to his left of the way he looks; null when he does not point. On top he turns to it as a whole, so it is small. */
  point: number | null
  /** 1: it is the wrong way. He has turned round, sits backwards and looks at the road as it goes away. */
  wrong: number
  /** How near the cheese is to going over, 0 to 1. */
  danger: number
  /** How fast he is carried, and how the tower leans under him to its right, in radians. */
  v: number
  lean: number
  /** In a wall of air: a jump, 0 to 1. */
  high: number
  /** Pressed together from a landing, 1 to 0. */
  squash: number
  /** Which one of his party he is, from the bottom: 0 to 4 for the ducklings. */
  nth: number
  /** How often he has fallen on this ride, and whatever his own `step` keeps in `me.own`. */
  falls: number
  own?: unknown
  /** He has just been brought where he wanted to be: seconds since then, as long as that is a feast (feasts.ts). */
  feast?: number | null
  /** It is night, and he sleeps where he stands: 0 to 1. */
  asleep?: number
  /** His head whom he is waiting for or runs after, as a point in this one's own frame; and something that is his alone from picture to picture (cast/craft/alive.ts). */
  him?: V3 | null
  /** And where the lens is, as a point in his own frame: up there somebody may turn his face to it. By alp/folk/settle.ts. */
  eye?: V3
  /** Up there: what he sits on, in his own frame, the helmet, a hat or somebody's back. Whoever is soft lies round it (hero/dome.ts). */
  dome?: Dome
  /** And what the next one sits on, in his own frame: whoever turns him about writes it here (alp/folk/settle.ts). */
  back?: Dome
  /** Up there: which way the mouse's face looks in the picture, in radians to his left of the way he looks himself, for he leans past an ear and never before an eye; and metres to where he wants to be. */
  face?: number
  left?: number
  me?: object
  /** Which of all of his kind he is. */
  seed?: number
  /** Metres to the eye. Farther than 45 he may be drawn plain. */
  far: number
}
/** How high somebody is on the hats, in metres: for the tower, and for the eye that makes room for it. */
export const tallUp = (l: { tall: number; small?: number }): number => l.tall * (l.small ?? 1)
/** And how much higher than he the next one sits, who sits on his back and not on his head. */
export const stepUp = (l: { tall: number; small?: number; back?: Back }): number => (l.back ? l.back.at[1] + l.back.r[1] : l.tall) * (l.small ?? 1)
