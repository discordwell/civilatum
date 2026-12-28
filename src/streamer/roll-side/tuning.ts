// Every number that decides how the wheel feels, in one place. Lengths are in wheel radii, times in seconds.
export const TICK = 1 / 60

export const WHEEL = {
  /** Half the missing wedge, in radians. */
  gap: 0.46,
  gravity: 15,
  /** How much of a slope's pull a rolling wheel feels. */
  slope: 0.6,
  drive: 4.1,
  brake: 4.8,
  /** Speed the drive runs out at, and the speed the mouse's legs can follow without sliding back. */
  top: 5.1,
  legs: 3.2,
  /** And how much slower they are uphill, by how steep it is. */
  climb: 3,
  /** How hard a turn holds back whatever is faster than the legs. */
  turn: 5,
  /** Rolling on with no key held. */
  drag: 0.24,
  rub: 0.35,
  /** Nobody trotting on a slope: the mouse holds it back to this. */
  creep: 1.6,
  /** Pushed about in the air, by the keys. */
  air: 2.6,
  /** Speed kept when it runs into a wall; faster than this the mouse goes on without it. */
  bonk: 0.3,
  over: 2.5,
  /** Landing further down than this from where it last stood throws the mouse off. */
  splat: 2.2,
}

/** How long a key held out of a turn goes on meaning the same. */
export const GRIP = 0.7

/** The first seconds of a run the mouse holds on better: the first slope is for learning the keys. */
export const FIRST_HELP = 6

export const JUMP = {
  /** Up speed of a tap and of a full crouch, and how long a full crouch takes. */
  low: 4.4,
  high: 8.2,
  charge: 0.55,
  /** Off the thunk. */
  thunk: 1.34,
  /** Let go this long before the thunk and the jump waits for it; this long after still counts. */
  early: 0.17,
  late: 0.1,
  /** Slower than this and the gap is only a dent to stand in. */
  thunkSpeed: 1.4,
  /** Still allowed this long after rolling off an edge. */
  coyote: 0.16,
  /** Let go this long before landing and it jumps on landing. */
  buffer: 0.12,
  /** The wagon's canvas throws you up by itself, and further if you jump off it. */
  canvas: 7,
  canvasJump: 11.2,
  /** And carries you on at least this fast. */
  canvasOn: 3.9,
}

export const LEAN = {
  /** The mouse's pull back to the top, and how it calms down. */
  hold: 7.6,
  calm: 2,
  /** Past this it cannot get back by itself, and past the end it is off. */
  edge: 0.58,
  end: 1.22,
  /** With no key held it can still be this far out and find its feet. */
  restEdge: 0.76,
  /** Past the edge it slides, slowly enough to be saved: how hard, how much slower it gets, and what a key is worth then,
   * the right one and the wrong one. */
  slip: 6,
  slipCalm: 7,
  slipKey: 12,
  slipWrong: 5.5,
  /** How much of that goes on in the air. */
  hang: 0.12,
  /** The wheel gathers or loses speed under it. */
  jolt: 0.3,
  /** The keys: the wheel is pushed under the side they point to. */
  key: 1.05,
  /** Faster than its legs, a key still held. */
  over: 3.4,
  /** Each thunk, by speed. */
  thunk: 0.2,
  land: 0.2,
  /** Each cone in the way, by speed. */
  cone: 0.22,
  /** Crouched, it holds on better; with no key held it finds its feet by itself. */
  crouch: 1.5,
  rest: 1.8,
  /** Leaning this far and back again is a save. */
  save: 0.66,
  saved: 0.3,
  /** In a turn it finds its feet whatever happens: how hard, against `hold`, and how calmly. */
  bend: 1.2,
  bendCalm: 4,
}

export const FALL = {
  gravity: 21,
  up: 4.8,
  /** Over the top of a wheel that has hit something. */
  over: 6.4,
  out: 3,
  outBySpeed: 0.16,
  bounce: 0.4,
  steer: 5,
  /** A bounce softer than this is the last. */
  rest: 4,
  /** Lying there while the wheel comes; after a long fall it comes by way of the helmet; and climbing back on. */
  dizzy: 0.3,
  head: 0.26,
  headAfter: 3,
  mount: 0.28,
  /** So long the wheel rolls on without it. */
  alone: 0.4,
  /** Everything after this is cut short. */
  longest: 1.4,
}
