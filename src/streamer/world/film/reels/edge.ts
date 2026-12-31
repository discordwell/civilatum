import type { State } from '../../types'
import { eye, upright } from './eyes'
import { evening, withOx } from './ox'
import type { Directed } from './told'

// He swims to the end of his game.

/** The ticks at which he is over the edge, in the sky, and down; and for how long he steers up there, to come down on the road. */
const OVER = 686, FALLS = 307, SKY = 454, DOWN = 789, STEERS = 126
const swims = (now: number) => (s: State): void => {
  evening(s, now)
  Object.assign(s.ride, { ring: 1, wet: 1 })
  s.saves = 99
}
export const edge: Directed = {
  name: 'edge',
  runs: {
    sea: { at: [340, 70, 0, -0.4], hats: ['cowboy'], long: 420, seed: 1, meets: [], set: swims(0.36), keys: withOx([[362, 70], [390, 70]], 5, 60) },
    // Along the edge, up to the sign, and then he bends over to it.
    end: { at: [350, 70, 0, -0.4], hats: ['cowboy'], long: 720, seed: 1, meets: [], set: swims(0.1), keys: withOx([[362, 70], [373, 67], [379.6, 58], [381, 50], [382.4, 45.5], [390, 41]], 5, 60) },
    // The same once more a hundred metres on: under that one is the race track, where it is morning at every hour, and here it is evening down there too. In the sky he steers for the road.
    down: {
      at: [370, -44, 20, -0.4], hats: ['cowboy'], long: 900, seed: 1, meets: [['sky', SKY], ['land', DOWN]], set: swims(0.15),
      keys: withOx([[378, -46.5], [383, -50.5], [390, -55]], 5, 60, (s) => (s.held ? (s.tick < SKY + STEERS ? { drive: 1 } : {}) : s.ride.at[1] < -3 ? {} : null)),
    },
  },
  takes: [
    // Evening on the sea.
    { run: 'sea', from: 250, to: 352, eye: (_t, _k, shape) => (upright(shape) ? eye([369, 1.8, 65.5], [352, 2.3, 71], 0.9) : eye([368, 1.5, 65.8], [352, 2.6, 70.6], 0.78)) },
    // It stops. The rest of it: later.
    { run: 'end', from: 500, to: 604, eye: (_t, _k, shape) => (upright(shape) ? eye([369, 2.4, 61], [385, 2.8, 47], 1) : eye([369, 2.2, 60], [385, 2.6, 48], 0.86)) },
    // He reads it, and beside him somebody stands on nothing.
    { run: 'end', from: 604, to: OVER, eye: (_t, _k, shape) => (upright(shape) ? eye([391, 3.6, 38.4], [382.2, 2.6, 49], 1.02) : eye([390.4, 3.1, 38.8], [382.4, 2.3, 49.4], 0.86)) },
    // Sand. Dirt. More dirt.
    { run: 'down', from: FALLS, to: SKY },
    { run: 'down', from: SKY, to: SKY + 122 },
    { run: 'down', from: DOWN - 12, to: DOWN + 124, eye: (_t, _k, shape) => (upright(shape) ? eye([171, 13.6, -14.6], [167.4, 9.5, -25.8], 0.86) : eye([171.4, 13, -16.4], [167.2, 9.7, -25.8], 0.8)) },
  ],
}
