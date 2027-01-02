import type { CHANNELS } from '../../content/login'

// How many pictures each of the seven has, and which of them is on the page now. Nothing of the world is in here, for the page has this too.

export type Feed = keyof typeof CHANNELS
/** Pictures in a row, in one file. */
export const FRAMES: Readonly<Record<Feed, number>> = { gary: 16, lagsalot: 16, chum: 16, slots: 16, bigTony: 16, code: 8, telly: 16 }
/** One of them after the other, so many a second: as often as the page moves (AllPlaying.tsx). */
export const PACE = 12

interface Reel {
  /** They go round and round, and begin with the first when it is his turn. */
  goes: readonly number[]
  /** On his turn, once; and what goes round after that. */
  turn?: readonly number[]
  ends?: readonly number[]
  /** The one that tells it alone, where nothing moves. */
  still: number
}
const all = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const REELS: Readonly<Record<Feed, Reel>> = {
  gary: { goes: all(0, 15), still: 6 },
  // He only falls when somebody looks; and he is down when it says so.
  lagsalot: { goes: all(0, 4), turn: [...all(0, 4), ...all(0, 3), ...all(5, 11)], ends: all(12, 15), still: 2 },
  chum: { goes: all(0, 15), still: 11 },
  slots: { goes: all(0, 15), still: 6 },
  bigTony: { goes: all(0, 15), still: 12 },
  // The box comes with the answer.
  code: { goes: all(0, 3), turn: [...all(0, 3), ...all(0, 3), 0], ends: all(4, 7), still: 5 },
  // Ten hours are long: twice each, and a cloud between.
  telly: { goes: [...all(1, 6), ...all(1, 6), 7, 8, ...all(9, 14), ...all(9, 14), 15, 0], still: 11 },
}

/** `at`: seconds that go on and on; `turn`: seconds since it is his turn, or less than 0. */
export function pictureOf(feed: Feed, at: number, turn: number, still = false): number {
  const { goes, turn: once = [], ends = goes, still: one } = REELS[feed]
  if (still) return one
  const tick = Math.floor((turn >= 0 ? turn : at) * PACE + 1e-6)
  if (turn < 0) return goes[tick % goes.length]!
  return once[tick] ?? ends[(tick - once.length) % ends.length]!
}
