import type { Line } from '../../roll/music'
import { TUNE } from '../../roll/music'

// What the band on the island plays, on paper: the tune of all eight games (roll/music.ts), what goes up into the light after it,
// a middle part that walks on tiptoe, and a break with a hole in it where the cheese answers. By eighths, `_` holds.

export type ChordId = 'C' | 'G' | 'G7' | 'F' | 'Am' | 'Dm' | 'D7' | 'E7' | 'Em' | 'C7' | 'Fm' | 'A7'
export interface Chord {
  /** The bass's own note, as low as a big fiddle has it. */
  root: number
  /** Third, fifth, and what makes it want to go on, round middle C. */
  tones: readonly number[]
  /** Four strings of a ukulele, as a hand really holds them. */
  uke: readonly number[]
}
export const CHORD: Record<ChordId, Chord> = {
  C: { root: 36, tones: [60, 64, 67], uke: [67, 60, 64, 72] },
  C7: { root: 36, tones: [58, 64, 67], uke: [67, 60, 64, 70] },
  G: { root: 31, tones: [59, 62, 67], uke: [67, 62, 67, 71] },
  G7: { root: 31, tones: [59, 62, 65], uke: [67, 62, 65, 71] },
  F: { root: 29, tones: [60, 65, 69], uke: [69, 60, 65, 69] },
  Fm: { root: 29, tones: [60, 65, 68], uke: [68, 60, 65, 72] },
  Am: { root: 33, tones: [60, 64, 69], uke: [69, 60, 64, 69] },
  A7: { root: 33, tones: [61, 64, 67], uke: [67, 61, 64, 69] },
  Dm: { root: 38, tones: [62, 65, 69], uke: [69, 62, 65, 69] },
  D7: { root: 38, tones: [60, 66, 69], uke: [69, 62, 66, 72] },
  E7: { root: 28, tones: [59, 64, 68], uke: [68, 62, 64, 71] },
  Em: { root: 28, tones: [59, 64, 67], uke: [67, 64, 67, 71] },
}
/** The fifth of a chord, on the side where there is a string for it. */
export const fifthOf = (c: Chord): number => (c.root + 7 > 41 ? c.root - 5 : c.root + 7)

export interface Song {
  /** Who sings, a bar a line. */
  line: readonly Line[]
  /** Two halves of each bar. */
  chords: readonly (readonly [ChordId, ChordId])[]
  /** Long notes under it. */
  under: readonly Line[]
  /** What is said back where the tune takes a breath. */
  back: readonly Line[]
}
const _ = null
const none: Line = [_, _, _, _, _, _, _, _]

const A: Song = {
  line: TUNE,
  chords: [['C', 'C'], ['G', 'G'], ['Am', 'C7'], ['G', 'G7'], ['F', 'F'], ['C', 'A7'], ['Dm', 'G7'], ['C', 'G7']],
  under: [
    [64, _, _, _, 67, _, _, _], [62, _, _, _, 59, _, _, _], [60, _, _, _, 64, _, _, _], [62, _, _, _, 65, _, 64, 62],
    [60, _, _, _, 65, _, _, _], [64, _, _, _, 61, _, _, _], [62, _, 65, _, 65, _, 62, _], [64, _, _, _, 59, _, 62, _],
  ],
  back: [
    [_, _, _, _, _, _, 71, 72], [_, _, _, _, _, _, 74, 71], none, [_, _, _, _, _, 67, 69, 71],
    [_, _, _, _, _, _, 72, 69], [_, _, _, _, _, _, 76, 73], none, [_, _, _, _, _, 67, 69, 71],
  ],
}
/** The same, by somebody who has played it often. */
const A2: Song = {
  ...A,
  line: [
    [76, 77, 79, 81, _, 72, _, 71], [74, 76, 79, 81, _, 71, _, _], [76, _, 79, 81, 82, 84, _, 81], [83, _, 79, 77, 74, _, _, 76],
    [77, _, 81, 84, 86, 84, 80, _], [76, 77, 79, 84, _, 79, _, 76], [74, _, 77, 81, _, 79, 77, 71], [72, _, 76, 79, 84, _, _, _],
  ],
  chords: [['C', 'Em'], ['G', 'G7'], ['Am', 'C7'], ['G', 'G7'], ['F', 'Fm'], ['C', 'A7'], ['Dm', 'G7'], ['C', 'C']],
}
const B: Song = {
  line: [
    [81, _, 84, 81, _, 77, _, _], [81, _, 84, 86, _, 84, _, _], [79, _, 84, 79, _, 76, _, _], [79, _, 84, 88, _, _, 86, 85],
    [86, _, 84, 81, _, 78, _, _], [81, _, 84, 86, _, 84, _, 81], [83, _, 79, 83, _, 86, _, _], [83, _, 81, 79, _, 77, _, 74],
  ],
  chords: [['F', 'F'], ['F', 'Fm'], ['C', 'C'], ['C', 'A7'], ['D7', 'D7'], ['D7', 'D7'], ['G', 'G'], ['G7', 'G7']],
  under: [
    [69, _, _, _, 72, _, _, _], [69, _, _, _, 68, _, _, _], [67, _, _, _, 64, _, _, _], [67, _, _, _, 73, _, _, _],
    [72, _, _, _, 69, _, _, _], [66, _, _, _, 69, _, _, _], [67, _, _, _, 71, _, _, _], [65, _, 67, _, 69, _, 71, _],
  ],
  back: [none, [_, _, _, _, _, _, 80, 79], none, [_, _, _, _, _, _, _, _], none, none, [_, _, _, _, _, _, 86, 83], none],
}
/** On tiptoe, past somebody who is asleep. */
const C: Song = {
  line: [
    [69, _, 72, 76, _, _, 75, 76], [74, _, 71, 68, _, _, _, _], [69, _, 72, 76, _, _, 75, 76], [78, _, 74, 69, _, _, _, _],
    [77, _, 74, 77, _, 81, _, 79], [76, _, 72, 76, _, 79, _, 76], [74, _, 71, 74, _, 77, 76, 74], [68, _, 71, _, 79, _, _, _],
  ],
  chords: [['Am', 'Am'], ['E7', 'E7'], ['Am', 'Am'], ['D7', 'D7'], ['Dm', 'Dm'], ['C', 'Am'], ['E7', 'E7'], ['E7', 'G7']],
  under: [
    [57, _, _, _, 56, _, _, _], [55, _, _, _, 52, _, _, _], [57, _, _, _, 55, _, _, _], [54, _, _, _, 57, _, _, _],
    [62, _, _, _, 65, _, _, _], [64, _, _, _, 60, _, _, _], [59, _, _, _, 56, _, _, _], [59, _, _, _, 59, _, _, _],
  ],
  back: [none, [_, _, _, _, 80, _, 83, _], none, [_, _, _, _, 78, _, 81, _], none, none, none, [_, _, _, _, _, 74, 76, 77]],
}
/** One figure of the left hand, up and down the chords like somebody on stairs; then the oldest joke there is, and the thunk says the end of it. */
const D: Song = {
  line: [
    [72, _, 76, 79, _, 81, 79, _], [72, _, 76, 79, _, 81, 82, 81], [77, _, 81, 84, _, 86, 84, _], [72, _, 76, 79, _, 81, 79, _],
    [74, _, 79, 83, _, 81, 79, 77], [76, _, 74, 72, _, _, _, _], [84, _, 79, 79, 81, _, 79, _], [_, _, 83, _, 84, _, _, _],
  ],
  chords: [['C', 'C'], ['C', 'C'], ['F', 'F'], ['C', 'C'], ['G', 'G7'], ['C', 'C'], ['C', 'C'], ['G7', 'C']],
  under: [none, none, none, none, none, none, none, none],
  back: [
    none, [_, _, _, _, _, _, _, 84], none, [_, _, _, _, _, _, _, 84], none, [_, _, _, _, 79, 81, 79, 76], none, none,
  ],
}
export const SONGS = { A, A2, B, C, D }
export type SongId = keyof typeof SONGS

/** A third or so under a note of the tune, out of the chord it lies on: where somebody stands who sings along. */
export function below(m: number, c: Chord): number {
  const keys = c.tones.map((k) => k % 12)
  for (let d = 3; d < 10; d++) if (keys.includes((((m - d) % 12) + 12) % 12)) return m - d
  return m - 12
}
