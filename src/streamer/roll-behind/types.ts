// Big Cheese's state and its small door to the rest of the game. All of it is plain JSON: a run saves, replays and is
// played by a bot with no screen.

/** The funny ways it breaks, one switch each. */
export type Bug = 'noMouse' | 'cube' | 'walks'
export const BUG_LIST: readonly Bug[] = ['noMouse', 'cube', 'walks']

export interface RollSetup {
  seed: number
  bugs?: readonly Bug[]
}

/** The keys as they are held now. Leaning is to the player's left and right however the wheel rolls. */
export interface RollInput {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
  /** Held to crouch, let go to jump. */
  jump: boolean
}
export const NO_INPUT: RollInput = { up: false, down: false, left: false, right: false, jump: false }

/** What the stream may want to know. A five is a clip. */
export interface Moment {
  /** The tick it happened at. */
  t: number
  kind: 'fall' | 'save' | 'thunk' | 'goal'
  weight: 1 | 2 | 3 | 4 | 5
  /** How far down a fall went. */
  drop?: number
}

/** Small things the picture and the sound follow. The state keeps the last few. */
export interface RollEvent {
  n: number
  t: number
  kind: 'thunk' | 'jump' | 'land' | 'bump' | 'cone' | 'boing' | 'splash' | 'fall' | 'bounce' | 'clank' | 'up' | 'save' | 'goal'
  x: number
  y: number
  z: number
  /** How hard, 0 to 1. */
  k: number
}

/** One bounce of a tumble, in the Heap's own round coordinates, so that it goes round the Heap and not through it. */
export interface Arc {
  /** Seconds from the start of the fall. */
  t0: number
  t1: number
  /** Angle round the Heap, distance from its middle, height: from and to. */
  from: readonly [number, number, number]
  to: readonly [number, number, number]
  /** How far its top is above the straight line between them. */
  rise: number
}

export type FallKind = 'tip' | 'edge' | 'splash'

export interface Fall {
  kind: FallKind
  /** The tick it began, and how many ticks until the mouse rolls again. */
  t: number
  ticks: number
  mouse: Arc[]
  wheel: Arc[]
  /** From when, in seconds, the wheel rolls up behind the sitting mouse and takes it along. */
  scoop: number
  /** Which way it went over: -1 left, 1 right. */
  side: number
  drop: number
  /** Which silly thing it bounces off, or -1. */
  bouncer: number
  /** Where it goes on: along the way, across it, height and heading. */
  to: { s: number; d: number; x: number; y: number; z: number; yaw: number }
}

export type Mode = 'roll' | 'air' | 'fall' | 'goal'

export interface RollState {
  seed: number
  rng: number
  t: number
  bugs: Bug[]
  mode: Mode
  /** Where the wheel touches the ground, or would. */
  x: number
  y: number
  z: number
  /** The way it rolls: 0 is north (-z), more is to the right. */
  yaw: number
  /** Speed along the yaw, and up. */
  v: number
  vy: number
  /** Radians to the right, and how fast. */
  lean: number
  leanV: number
  /** How far the wheel has turned; the missing wedge is at the bottom at 0. */
  turn: number
  /** The mouse's weight, -1 left to 1 right, and which way it faces: 1 forward, -1 turned round to brake. */
  shift: number
  face: number
  /** How far it has crouched, 0 to 1. */
  crouch: number
  /** The strip it is on or left last, how far along the way it is and how far across. */
  strip: number
  s: number
  d: number
  /** The height it last stood at, and the tick it rolled off an edge without jumping, or 0. */
  stood: number
  slipped: number
  fall: Fall | null
  /** Since when it has been about to fall over, and how far it went; 0 when it is not. */
  danger: number
  /** Ticks of help after a landing or a fall. */
  help: number
  /** The tick each cone was knocked over, or 0, and the way it went. */
  cones: { t: number; yaw: number }[]
  dents: number
  height: number
  best: number
  /** The tick it reached the flag. */
  goalAt: number | null
  jumps: number
  thunkJumps: number
  saves: number
  falls: { t: number; s: number; drop: number; kind: FallKind }[]
  moments: Moment[]
  events: RollEvent[]
  eventCount: number
}
