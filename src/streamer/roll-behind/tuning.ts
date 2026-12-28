// Every number that decides how it feels, in one place. Lengths are in wheels, more or less: the wheel is 1.2 across.

export const TICK = 1 / 60
export const G = 14

export const WHEEL = {
  r: 0.6,
  /** Half its width. */
  half: 0.36,
  /** The missing wedge, in radians, and how deep the wheel drops into it. */
  gap: 0.72,
  dip: 0.075,
}

export const DRIVE = {
  /** The trot's push, and the speed at which it gives none. On the flat it ends up at about 4.7. */
  push: 4.2,
  top: 6.3,
  back: 2.4,
  brake: 5.2,
  drag: 0.2,
  /** How much of a slope the wheel feels; a steep one less than its due. */
  hill: 0.45,
  ramp: 0.45,
  max: 7.6,
  /** Trotting while crouched. */
  crouched: 0.55,
}

export const LEAN = {
  /** Past this the wheel tips over by itself: standing, and at speed. */
  edge: [0.28, 0.42],
  /** How strongly the mouse rights it below that: standing, and at speed. */
  right: [8.5, 11],
  /** How strongly it tips past it. */
  tip: 3,
  /** How soon a wobble dies: left alone, and while a key is held. */
  damp: [2, 3.5],
  /** The mouse's weight, and how much more it does against a wheel about to go. */
  weight: 2.8,
  rescue: 2,
  /** Its weight takes this long to get across. */
  shift: 0.085,
  /** On its side. */
  down: 1.06,
  /** A little unrest, always. */
  unrest: 0.42,
  /** The speed at which it is as steady as it gets. */
  steadyAt: 3.6,
}

export const TURN = {
  /** Radians a second for a full lean. */
  gain: 3.6,
  /** Leaning further than this turns it no more: a wheel about to fall goes nearly straight on. */
  most: 0.38,
  /** Below this speed it turns less. */
  from: 1.5,
  /** With no key held it follows the way a little; nobody notices. */
  follow: 1.1,
  air: 0.55,
}

export const JUMP = {
  /** Seconds to crouch all the way. */
  charge: 0.5,
  low: 3.3,
  high: 5.7,
  /** On the thunk, and how near to it, in seconds. */
  thunk: 1.34,
  window: 0.12,
  /** W in the air: a little push up to this speed, so that nobody is stuck in front of something. */
  push: 2.4,
  /** Just after an edge it still counts, in seconds. */
  late: 0.17,
}

export const LAND = {
  /** It gets up onto anything this much higher. */
  step: 0.3,
  /** And in the air it is helped over a lip this much too high. */
  lip: 0.5,
  shake: 0.3,
  /** A landing jolts it to one side or the other; so does a cone. */
  jolt: 0.18,
  cone: 1.1,
  calm: 0.72,
  canvas: 6.3,
}

export const FALL = {
  /** A tumble is quicker than gravity: the player waits for it. */
  g: 32,
  /** Below what it last stood on, with nothing under it. */
  after: 0.9,
  /** Seconds the mouse hangs there first, and looks at you. */
  hang: 0.24,
  /** Seconds the wheel comes down after the mouse, and rolls up to it. */
  later: 0.16,
  scoop: 0.36,
  tip: 1.15,
}
