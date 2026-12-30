import { along, brake } from './hands'
import { eye, upright } from './eyes'
import type { Directed } from './told'

/** Everybody is home, and it is night. */
const HOME = { beta: false, seen: ['plate', 'trail', 'rally', 'coast'], brought: ['grandma', 'cake', 'dummy', 'green', 'pigeon', 'ox0', 'duck-one', 'stowaway-1', 'duckling-plate', 'duckling-trail', 'duckling-exit', 'duckling-coast', 'duckling-flips'], day: { now: 0.84, been: ['trail', 'rally'] } }
/** They hop into their chairs one after the other when somebody comes: he waits down the road until all of them sit. */
const WAITS = 240
/** The tick at which he gets down from his cheese. A thousand later they look at it, for four seconds, and then he looks up (isle/home/guests.ts `temptation`). */
const SITS = 555

/** All of them round the long table, and one small chair. */
export const table: Directed = {
  name: 'table',
  runs: {
    night: {
      at: [18, -169, 0, 12], kept: HOME, long: 1960, meets: [['plop', SITS + 46]],
      keys: () => {
        const go = along([[24, -170], [29, -172], [32.6, -173.4]], 5)
        let there = 0
        return (s, i) => {
          if (!there && Math.hypot(s.ride.at[0] - 32, s.ride.at[2] + 173.4) < 2.6) there = i
          return i < WAITS ? {} : !there ? go(s, i) : i < there + 90 ? brake(s) : {}
        }
      },
    },
  },
  takes: [
    // Night, and all of them.
    { run: 'night', from: 392, to: 484, eye: (_t, _k, shape) => (upright(shape) ? eye([31, 8.6, -162], [31.2, 7.2, -178], 0.86) : eye([32, 8.6, -164.5], [32, 6.8, -180], 0.8)) },
    // The small chair on the four books is his.
    { run: 'night', from: SITS - 7, to: SITS + 80, eye: (_t, _k, shape) => (upright(shape) ? eye([27.6, 7.6, -168], [32.2, 7.1, -177.6], 0.8) : eye([27.4, 7.4, -168.6], [32.2, 6.9, -177.8], 0.72)) },
    // The cheese in front, and nobody with his back to us but he: one after the other they look at it.
    { run: 'night', from: SITS + 996, to: SITS + 1076, eye: (_t, _k, shape) => (upright(shape) ? eye([31.6, 7.9, -169], [32.4, 6.7, -179.6], 0.92) : eye([31.4, 7.9, -172.6], [33, 6.2, -179.6], 0.95)) },
    // It in the middle, and all of them round it. He looks up, and nobody has looked at anything: in one picture.
    { run: 'night', from: SITS + 1170, to: SITS + 1339, eye: (_t, _k, shape) => (upright(shape) ? eye([34.6, 9.6, -173], [32.6, 6.4, -178.9], 0.98) : eye([34.6, 9.2, -173.8], [32.5, 6.35, -179.3], 0.84)) },
  ],
}
