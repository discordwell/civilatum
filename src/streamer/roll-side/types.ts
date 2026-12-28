// The mouse on the cheese wheel: what a run is. Plain JSON, so a run can be saved, replayed and read by the stream.
import type { BreakId } from './breaks'

/** A frame of the player: left (-1) or right (1) on the screen, and Space held or not. */
export interface RollInput {
  move: number
  jump: boolean
}

export type MomentKind =
  | 'fall' | 'save' | 'thunk' | 'goal'
  // Small things, for the ear and the eye.
  | 'gap' | 'jump' | 'land' | 'bonk' | 'boing' | 'honk' | 'splash' | 'bounce' | 'cone' | 'wobble' | 'mount'

/** Something that just happened. Weight 1 is a detail, 5 is a clip. */
export interface Moment {
  kind: MomentKind
  t: number
  weight: 1 | 2 | 3 | 4 | 5
  x: number
  y: number
  z: number
  /** How hard, how far or how high, by kind: a fall says how far down it went. */
  size: number
}

export interface Body {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Turned, and turning, about the axis that points at the viewer. */
  a: number
  va: number
}

export interface Fall {
  t: number
  /** Tumbling, then lying there, then climbing back on. */
  stage: 'tumble' | 'dizzy' | 'mount'
  since: number
  mouse: Body
  wheel: Body
  /** Where on the path it goes on. */
  to: number
  /** Where the wheel comes from, and whether it comes by way of the helmet. */
  wheelFrom: { x: number; y: number; z: number }
  onHead: boolean
  bounces: number
  wet: boolean
}

export interface Cone extends Body {
  /** Not touched yet. */
  up: boolean
}

export interface RollState {
  seed: number
  rng: number
  tick: number
  t: number
  breaks: BreakId[]
  phase: 'ride' | 'fall' | 'goal'
  /** Along the unrolled path, and the height of the wheel's middle. */
  s: number
  y: number
  /** Along the path (on the ground, along its slope) and up. */
  u: number
  vy: number
  ground: boolean
  /** How far from the path the wheel still is, back into the picture, after changing shelves. */
  off: number
  /** The wheel turned in all, positive the way the path goes, and how fast. */
  turn: number
  turnV: number
  /** The mouse from the top of the wheel, positive the way the path goes, and how fast. */
  lean: number
  leanV: number
  /** The furthest it leaned since it last stood well. */
  worst: number
  /** The way the mouse looks along the path: 1 on, -1 back. */
  look: 1 | -1
  /** The key held since a turn, and how long it goes on leading on. */
  grip: { move: number; left: number } | null
  /** How long Space has been held, or null. */
  held: number | null
  /** A jump that waits for the thunk or for the ground: how strong, and how long it still waits. */
  waiting: { power: number; left: number } | null
  /** Since it last had ground under it, and since the last thunk. */
  aired: number
  thunked: number
  /** A little help at the start and after getting back on: seconds left. */
  helped: number
  /** Getting up over an edge it only just reached: seconds left in which nothing stops it. */
  scramble: number
  fall: Fall | null
  cones: Cone[]
  /** For the stream. How high it is, and how high it last had ground under it. */
  height: number
  stood: number
  best: number
  goalAt: number | null
  falls: number
  fell: number
  furthest: number
  saves: number
  /** In the helmet: from the wheel, which comes down after the mouse. */
  dents: number
  thunkJumps: number
  jumps: number
  /** The last few, newest last. */
  moments: Moment[]
}
