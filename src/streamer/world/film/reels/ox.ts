import type { Rules } from '../../games/bigCheese/rules'
import type { Eye, Input, State } from '../../types'
import type { Track } from '../track'
import { ease, eye, goes, mix, off, through, upright, wayOf } from './eyes'
import { along, brake, taps } from './hands'
import type { Directed, Run } from './told'

// The sign says that oxen do not swim. Nobody has told him.

/** Late in the day. When he has got away from the arrow it goes on from here into the night, and else back to the late afternoon (isle/story/hour.ts). */
export const evening = (s: State, now: number, night = true): void => void Object.assign((s.game as Rules).day!, { now, been: ['trail', 'rally'], night })
/** He squeaks once, with the cowboy hat on top, and an ox comes along (hats/works/voice.ts); and from tick `from` on he rolls along the line. */
export const withOx = (line: Parameters<typeof along>[0], speed: number, from: number, then?: (s: State, i: number) => Input | null): Run['keys'] => () => {
  const go = along(line, speed)
  return (s, i) => ({ ...(i < from ? {} : then?.(s, i) ?? go(s, i)), squeak: taps(i, 10) })
}

/** The ox goes on his right: it looks between the two, or upright there is no room for him. */
const both = (k: Track, t: number, shape: number, e: Eye): Eye => (upright(shape) ? { ...e, aim: off(e.aim, wayOf(k, t), 0, 2.5, 0), wide: e.wide * 1.2 } : { ...e, aim: off(e.aim, wayOf(k, t), 0, 1.4, 0) })
const afloat = (s: State): void => {
  evening(s, 0.42)
  Object.assign(s.ride, { ring: 1, wet: 1 })
}
/** The ticks at which he is in the water; at which the ox comes to the edge of it, and jumps (isle/pocket/shore.ts). */
const IN = 355, EDGE = 315, JUMPS = 465
export const ox: Directed = {
  name: 'ox',
  runs: {
    bank: { at: [-212, 106, 90], hats: ['cowboy'], long: 560, seed: 1, meets: [['splash', IN]], set: (s) => evening(s, 0.42), keys: withOx([[-212, 100], [-212, 89], [-206, 84], [-206, 74], [-205, 64], [-214, 60]], 7, 70) },
    // He has his ring already, and lets the river take him.
    river: { at: [-254, 53, 180, -0.4], hats: ['cowboy'], long: 340, seed: 1, meets: [], set: afloat, keys: withOx([[-262, 51], [-272, 49.6], [-290, 49]], 5, 60) },
    // Where it comes to the sea there is a beach.
    beach: { at: [-242, 53, 205, -0.4], hats: ['cowboy'], long: 520, seed: 1, meets: [], set: afloat, keys: withOx([[-249, 57], [-255, 61], [-262, 65]], 5, 110, (s, i) => (s.ride.at[0] < -252.6 || i > 300 ? brake(s) : null)) },
  },
  takes: [
    // Beside him like a large dog.
    { run: 'bank', from: 166, to: 236, eye: (t, k, shape, w) => both(k, t, shape, goes(w, k, t, through([{ t: 0, round: 6, far: 11.5, up: -0.2, wide: 0.8, ahead: 0.5, over: 1.8 }, { t: 70, round: 14, far: 10.4, up: -0.3, wide: 0.8, ahead: 0.5, over: 1.8 }], t))) },
    // In he goes.
    { run: 'bank', from: 292, to: 366, eye: (_t, _k, shape) => (upright(shape) ? eye([-205, 2.2, 66], [-206, 4.4, 80], 1.1) : eye([-205, 2.4, 67], [-206.4, 4.8, 82], 0.95)) },
    // The water; what is written there; you.
    { run: 'bank', from: 366, to: JUMPS + 54, eye: (t, _k, shape) => {
      const u = ease(t, 0, 140)
      return upright(shape) ? eye([-221, 8.6, 90.6], [mix(-207, -206.4, u), 5.6, 80.6], 0.72) : eye([mix(-219.6, -219, u), 8, mix(88.6, 88.2, u)], [-206, 5.5, 80.4], 0.7)
    } },
    // Into the evening.
    { run: 'river', from: 178, to: 312, eye: (t, k, shape, w) => both(k, t, shape, goes(w, k, t, through([{ t: 0, round: 122, far: 11.6, up: 0.6, wide: 0.86, over: 1.6 }, { t: 134, round: 166, far: 11.8, up: 0.7, wide: 0.86, over: 1.6 }], t))) },
    // He is there already.
    { run: 'beach', from: 212, to: 372, eye: (t, _k, shape) => {
      const u = ease(t, 0, 150)
      return upright(shape) ? eye([mix(-250.4, -250.9, u), 3.6, 67.4], [-258.3, 2.1, 57.4], 1.08) : eye([mix(-252, -252.6, u), 3, 66.2], [-260, 2.1, 57.8], 0.82)
    } },
  ],
}
