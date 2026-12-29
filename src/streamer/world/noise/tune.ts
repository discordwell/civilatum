import { CHORDS, TUNE, UP, type Line } from '../../roll/music'

// The one tune of all eight games, as data: eight bars of the climb (roll/music.ts), and eight more for an island on which
// one is out for an hour. Everybody who lets something play it, a road, a row of flamingos, a duckling, takes it from here.

export { TUNE, UP }
/** Sixteenths in a bar, and in one turn of the cheese: a turn is half a bar, and the thunk is its first and its third beat. */
export const BAR = 16
export const TURN = 8

export interface Bar {
  /** What is sung, by eighths. */
  line: Line
  /** The note of the bass, and the chord over it, by midi number. */
  root: number
  chord: readonly number[]
}
const _ = null
const A: readonly Bar[] = TUNE.map((line, i) => ({ line, root: CHORDS[i].root, chord: CHORDS[i].notes }))
/** Up into the light, and back. */
const B: readonly Bar[] = [
  { line: [81, _, 84, 81, _, 77, _, _], root: 41, chord: [65, 69, 72] },
  { line: [81, _, 84, 86, _, 84, _, _], root: 41, chord: [65, 69, 72] },
  { line: [79, _, 84, 79, _, 76, _, _], root: 48, chord: [64, 67, 72] },
  { line: [79, _, 84, 88, _, _, 86, 84], root: 48, chord: [64, 67, 72] },
  { line: [86, _, 84, 81, _, 78, _, _], root: 38, chord: [66, 69, 72] },
  { line: [81, _, 84, 86, _, 84, _, 81], root: 38, chord: [66, 69, 72] },
  { line: [83, _, 79, 83, _, 86, _, _], root: 43, chord: [62, 67, 71] },
  { line: [83, _, 81, 79, _, 77, _, 74], root: 43, chord: [65, 67, 71] },
]
export const PARTS = { A, B }

/** How many eighths a note is held: until the next one, or the end of its bar. */
export function held(line: Line, eighth: number): number {
  let n = 1
  while (eighth + n < 8 && line[eighth + n] === null) n++
  return n
}
/** The tune without its rests, one note after another: for whoever sets things in a row. */
export const NOTES: readonly number[] = [...TUNE, ...TUNE.slice(0, 7), UP].flat().filter((m): m is number => m !== null)

/** The nearest note of a chord: where somebody lands who is lost. */
export const inChord = (m: number, chord: readonly number[]): number =>
  [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((d) => m + d).filter((k) => chord.some((c) => (c - k) % 12 === 0)).sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0] ?? m
/** The same line three steps down: in A minor, with the sharp seventh that surf is made of. */
export function minor(m: number): number {
  const step = [0, 2, 4, 5, 7, 9, 11].indexOf(((m % 12) + 12) % 12)
  if (step < 0) return m - 3
  const octave = Math.floor(m / 12) * 12
  return octave + [-3, -1, 0, 2, 4, 5, 8][step]
}
