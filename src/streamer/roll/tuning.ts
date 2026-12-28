import type { Feel } from './types'

/** What the owner decides by hand (the Feel panel of part.tsx): the values the climb has until then. */
export const FEEL: Feel = {
  speed: 3.94, weight: 1, warn: 1.2, pull: 6.6, crouch: 0.62, jump: 2.2, rolls: false, size: 9.1, cost: 1, crank: true,
}

// Seconds, metres (a cheese radius) and radians. One tick is 1/60 second.
export const T = {
  phase: 1.19, wedge: 0.595,
  // Rolling: `run` is the top speed where the way runs down, `fade` how slowly what it gathered there goes, and `settle`
  // what the rail gave.
  reverse: 2.7, push: 3.45, brake: 6.9, coast: 2.75, railSpeed: 8.8, run: 5.2, fade: 0.35, settle: 2.2, steep: -0.12, slide: 0.35,
  // Jumping. `early` before a thunk Space waits for it, `window` after it the jump still flies.
  gravity: 15.8, hop: 4.25, full: 8.35, thunk: 3.55, window: 0.16, early: 0.17, grace: 0.16, lip: 0.29, mercy: 0.9,
  carry: { from: 2, push: 8, to: 3.4 },
  // A wheel rolls up `climb`; what is higher stops it, `front` before its middle is there, and it bounces back this fast.
  climb: 0.32, front: 0.6, bump: 0.12, bonk: 3.1,
  damping: 4.25, centre: 2.5, runaway: 7, drift: 2.65,
  danger: 0.43, saved: 0.18, tip: 1, steer: 1.4, shake: 0.36,
  canvas: 4.4, touch: 0.12,
  cone: 1.5, hat: 0.12,
  cases: { every: 4.1, speed: 2.7, from: 182.5, shove: 3.6, graze: 1.7 },
  gust: { warn: 0.6, blow: 1.05, push: 2.5 },
  slip: { back: 8, more: 2 },
  /** Where the canvas throws him, and where the parked car does; and the end of the tower, where Grandma misses. */
  well: 139, drop: 93.6, long: 251.6,
} as const

/** The two people of roll.check.ts: seconds to react, how far it leans before they answer, how they time a jump. */
export const PEOPLE = {
  beginner: { delay: 0.35, threshold: 0.5, cadence: 7, hold: 0.33, variation: 0.67, spread: 3.45 },
  average: { delay: 0.22, threshold: 0.4, cadence: 4, hold: 0.54, variation: 0.42, spread: 2.35 },
} as const
