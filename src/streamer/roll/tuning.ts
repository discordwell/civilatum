// Seconds, metres (a cheese radius) and radians. One tick is 1/60 second.
export const T = {
  phase: 1.19, wedge: 0.595,
  speed: 3.94, reverse: 2.7, push: 3.45, brake: 6.9, coast: 2.75, railSpeed: 8.8,
  gravity: 15.8, charge: 0.62, hop: 4.25, jump: 8.35, thunk: 3.55, window: 0.16,
  grace: 0.16, lip: 0.29, landing: 0.34,
  lean: 6.6, damping: 4.25, centre: 2.5, runaway: 7, drift: 2.65, sway: 0.55,
  danger: 0.43, saved: 0.18, tip: 1, steer: 1.4, railWidth: 0.64,
  tumble: 1.82, rollback: 9, dent: 3.9,
  // Distance along the coil, take-off to landing.
  gaps: [[37.8, 39.9], [94.35, 97.25], [150.9, 154.45]],
  goal: 174,
  pilot: { aim: 1.32, spread: 1.02, lean: 0.53, start: 5.3 },
  beginner: { delay: 0.35, threshold: 0.5, cadence: 7, hold: 0.33, variation: 0.67, spread: 3.45 },
  average: { delay: 0.22, threshold: 0.4, cadence: 4, hold: 0.54, variation: 0.42, spread: 2.35 },
} as const
