import type { Feel } from './types'

/** The top speed everything on the way is laid out for. */
export const PACE = 3.94
/** What the owner decides by hand (the Feel panel of part.tsx): the values the climb has until then. */
export const FEEL: Feel = {
  speed: PACE, weight: 1, warn: 1.2, pull: 6.6, crouch: 0.62, jump: 2.2, rolls: false, size: 9.1, cost: 1, crank: true,
}

// Seconds, metres (a cheese radius) and radians. One tick is 1/60 second.
export const T = {
  phase: 1.19, wedge: 0.595,
  // Rolling: `run` is the top speed where the way runs down, `fade` how slowly what it gathered there goes, and `settle`
  // what the rail gave.
  reverse: 2.7, push: 3.45, brake: 6.9, coast: 2.75, railSpeed: 8.8, run: 5.2, fade: 0.35, settle: 2.2, steep: -0.12, slide: 0.35,
  // Jumping. `early` before a thunk Space waits for it, `window` after it the jump still flies. A gap he has missed twice helps a
  // jump that begins at most `again` metres before it, and its far side catches him `mercy` further out.
  gravity: 15.8, hop: 4.25, full: 8.35, thunk: 3.55, window: 0.16, early: 0.17, grace: 0.16, lip: 0.29, mercy: 0.9, again: 3,
  carry: { from: 2, push: 8, to: 3.4 },
  // A wheel rolls up `climb`; what is higher stops it, `front` before its middle is there, and it bounces back this fast.
  climb: 0.32, front: 0.6, bump: 0.12, bonk: 3.1,
  // On a rail the wheel comes back to its middle this fast, three times as fast as on the way.
  hold: 1.7,
  damping: 4.25, centre: 2.5, runaway: 7, drift: 2.65,
  danger: 0.43, saved: 0.18, tip: 1, steer: 1.4, shake: 0.36, stale: 1.5,
  // Where he comes in the plate throws him over this hard, so far over he hangs there, and behind it he comes upright this fast, and a key that is still
  // down throws him over so much less: who answers late had swung to and fro until he fell.
  sags: 12, hangs: 0.8, rights: 9, eases: 0.4,
  canvas: 4.4, touch: 0.12,
  cone: 1.5, hat: 0.12,
  /** How far the button at the end of the way gives. */
  button: 0.37,
  cases: { every: 4.1, speed: 2.7, from: 182.5, shove: 2.3, graze: 1.5 },
  gust: { warn: 0.6, blow: 1.05, push: 3.3 },
  slip: { back: 8, more: 2 },
  // The green cube of the test course: where it waits, from its place at the end, how near it lets him come, seconds a hop.
  cube: { at: [-13.4, -6.4, 0], near: 4.9, hop: 0.8 },
  /**
   * The bugs (faults.ts). The cheese shrinks `to` this radius, most of it within `over` metres. The giant takes `weight` times
   * as long to start and stop. Flat on its side the wheel leans `lie`, and it gets there `fall` hard. Standing `wait` seconds
   * it keels over, lies there from `down` to `up` and is on its feet at `last`. On the moon gravity is a `light`-th. The loose
   * car drives at `speed`, throws him up at `toss` and comes again after `every` seconds. The two of the camera begin `first`
   * seconds after Play, last `on` and are away `off`.
   */
  odd: {
    shrink: { to: 0.18, over: 13 },
    giant: { weight: 1.7 },
    flat: { lie: Math.PI / 1.5, fall: 13, flop: 1.3 },
    faint: { wait: 0.8, down: 0.72, up: 1.35, last: 1.75 },
    moon: { light: 3.2, more: 1.25, most: 12.2 },
    walk: 1.5,
    car: { speed: 4.2, long: 4.7, wide: 1.25, toss: 9.6, every: [5, 8] },
    over: { first: 1.7, on: 6, off: 7 },
    inside: { first: 1.4, on: 5, off: 11 },
  },
  /** Where the canvas throws him, and where the parked car does; and the end of the tower, where Grandma misses. */
  well: 142, drop: 93.6, long: 251.6,
} as const

/**
 * The two people of roll.check.ts: seconds to react, how far it leans before they answer and how long they press at least,
 * how they time a jump, how often they misjudge one altogether, and whether they go on pressing while he falls.
 */
export const PEOPLE = {
  beginner: { delay: 0.45, threshold: 0.45, keep: 0.3, hold: 0.33, variation: 0.67, spread: 3.45, lapse: 0.1, fights: true },
  average: { delay: 0.22, threshold: 0.4, keep: 0.1, hold: 0.54, variation: 0.42, spread: 2.35, lapse: 0.08, fights: false },
} as const
