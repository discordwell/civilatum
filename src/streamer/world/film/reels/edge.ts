import type { State } from '../../types'
import { at3 } from '../track'
import { ease, eye, goes, mix, off, upright, wayOf } from './eyes'
import { evening, withOx } from './ox'
import type { Directed } from './told'

// He swims to the end of his game.

/** The ticks at which he is over the edge, in the sky, and down; and for how long he steers up there, to come down on the road. */
const OVER = 686, FALLS = 307, SKY = 454, DOWN = 789, STEERS = 126
const swims = (now: number, night?: boolean) => (s: State): void => {
  evening(s, now, night)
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
      at: [370, -44, 20, -0.4], hats: ['cowboy'], long: 1060, seed: 6, meets: [['sky', SKY], ['land', DOWN]], set: swims(0.75, false),
      keys: withOx([[378, -46.5], [383, -50.5], [390, -55]], 5, 60, (s) => (s.held || s.tick > SKY ? (s.tick < SKY + STEERS ? { drive: 1 } : {}) : s.ride.at[1] < -3 ? {} : null)),
    },
  },
  takes: [
    // Evening on the sea.
    { run: 'sea', from: 268, to: 344, eye: (t, k, shape, w) => { const e = goes(w, k, t, { t: 0, round: mix(-16, -8, ease(t, 0, 76)), far: 9.4, up: 0.1, wide: 0.8, ahead: 0, over: 1.9 }); return { ...e, aim: off(e.aim, wayOf(k, t), 0, upright(shape) ? 3 : 1.7, 0), wide: upright(shape) ? 1.14 : 0.8 } } },
    // It stops. The rest of it: later.
    { run: 'end', from: 502, to: 588, eye: (_t, _k, shape) => (upright(shape) ? eye([364.4, 3, 48], [378.8, 3.6, 52.4], 1.12) : eye([370.8, 2.7, 49.4], [385.6, 2.9, 53.8], 0.9)) },
    // He reads it, and beside him somebody stands on nothing.
    { run: 'end', from: 622, to: OVER, eye: (_t, _k, shape) => (upright(shape) ? eye([392, 4, 37], [383, 2.4, 49], 1.08) : eye([390.4, 3.1, 38.8], [382.6, 2.3, 49], 0.86)) },
    // Sand. Dirt. More dirt.
    { run: 'down', from: FALLS, to: SKY, eye: (t, k, shape) => {
      // He and the word beside him; wide, as whoever plays it sees it (places/coast/edge.ts `OVER`).
      const [x, y, z] = at3(k.foot, t)
      return upright(shape) ? eye([x + 16, y + 3.4, z - 4.4], [x - 6, y + 0.6, z - 4.8], 1.02) : eye([x + 12, y + 3.4, z - 3], [x - 6, y + 0.4, z - 6], 0.95)
    } },
    { run: 'down', from: SKY, to: SKY + 78 },
    { run: 'down', from: DOWN - 12, to: DOWN + 52, eye: (_t, _k, shape) => (upright(shape) ? eye([174.6, 13, -19.6], [167.4, 9.6, -25.4], 0.9) : eye([174.4, 12.4, -20], [167, 9.8, -25.6], 0.82)) },
    { run: 'down', from: DOWN + 150, to: DOWN + 222, eye: (_t, _k, shape) => (upright(shape) ? eye([165, 12.8, -15.8], [167.4, 10.7, -26], 0.86) : eye([164.6, 12.4, -16.8], [167, 10.9, -26], 0.78)) },
  ],
}
