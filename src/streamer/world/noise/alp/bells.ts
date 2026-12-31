import { mtof, rng } from '../../../../ui/audio/synth'
import { add, ends, hiss, level, make, pass, push, RATE, ring, shape, TAU, trimmed, wave } from '../dsp'
import type { Mode, Wave } from '../dsp'
import { kept } from '../shelf'

// The bells of the alp (alp/bells.ts), cast in brass by somebody who had made cow bells all his life: each has the five tones a bell is known by, the hum an octave under the note one hears, the prime, the tierce, the quint, the nominal an octave over
// it, and a dozen more that are gone at once. None of them lies quite where it should. Each is there twice, a hair apart, because no bell is quite round: that is what beats. And a clapper of iron, which swings on and comes back.

/** `Bell.note` 0 to 11, as the piano has them: a chord of C with a ninth in it, over three octaves, of which any three sound well. */
export const CHORD_OF_BELLS: readonly number[] = [60, 62, 64, 67, 72, 74, 76, 79, 84, 86, 88, 91]
/** And the great one, an octave below the lowest. */
export const GREAT = 48

/** Of each tone: how many times the note it is, seconds until it is gone in a bell of C4, how loud, and how many Hz its two halves lie apart. */
type Tone = readonly [times: number, sec: number, gain: number, beats: number]
/** The third over a bell's note is a small one, and that is why a bell is sad. Where the chord has a large one the founder has made it a little larger. */
const TIERCE: Readonly<Record<number, readonly [times: number, gain: number]>> = { 0: [1.246, 0.6], 2: [1.19, 0.42], 4: [1.193, 0.85], 7: [1.232, 0.5] }
const tones = (m: number): Tone[] => {
  const [third, much] = TIERCE[m % 12] ?? [1.2, 0.6]
  return [
    [0.5, 13, 0.24, 0.31], [1, 6.5, 0.72, 0.72], [third, 8, much, 0.9], [1.5, 3.4, 0.3, 1.3], [2, 5, 1.05, 1.35], [2.52, 2.1, 0.34, 2.1], [2.67, 1.8, 0.28, 1.8], [3.01, 3, 0.86, 2.4],
    [4.09, 2, 0.8, 3.1], [5.26, 1.4, 0.66, 3.7], [6.5, 1, 0.52, 4.6], [7.82, 0.7, 0.42, 5], [9.2, 0.52, 0.34, 6], [10.65, 0.4, 0.28, 7],
  ]
}
/** When the clapper comes back, and how hard: a bell of this size swings to and fro in three quarters of a second, and he hits both of its sides. */
const STROKES = [[0, 1], [0.39, 0.3], [0.76, 0.42], [1.15, 0.15], [1.51, 0.2], [2.26, 0.09]] as const
/** Struck by the wind: it only leans on it, and lets go. */
const BRUSHED = [[0, 1], [0.41, 0.4], [0.8, 0.16]] as const

function cast(m: number, strokes: readonly (readonly [at: number, hard: number])[], ms: number, sec: number, dice: () => number): Wave {
  const f = mtof(m) * 2 ** ((dice() - 0.5) * 9 / 1200), long = (262 / f) ** 0.5, modes: Mode[] = []
  for (const [i, [times, t, gain, beats]] of tones(m).entries()) {
    const own = f * times * 2 ** ((dice() - 0.5) * (i < 5 ? 14 : 34) / 1200), apart = beats * (0.7 + 0.6 * dice()) * (f / 262) ** 0.35, less = 0.45 + 0.4 * dice()
    modes.push([own - apart / 2, t * long, gain * (0.8 + 0.4 * dice())], [own + apart / 2, t * long * (0.86 + 0.2 * dice()), gain * less])
  }
  // What is neither tone nor noise: iron on brass, forty tones at once that nobody hears singly.
  for (let i = 0; i < 26; i++) { const hz = 2600 * 3.4 ** ((i + dice()) / 26); modes.push([hz, (0.16 + 0.3 * dice()) * (3000 / hz) ** 0.8, 0.16 * (0.4 + dice())]) }
  const blows = wave(strokes.at(-1)![0] + 0.02)
  for (const [at, hard] of strokes) add(blows, push(ms * (1.35 - 0.35 * hard), dice, 0.18), at * (0.97 + 0.06 * dice()), hard)
  return shape(ring(blows, modes, sec), (t) => Math.min(1, (sec - t) / (0.35 * sec)))
}

/** The bell with the note `n`, 0 to 11. `soft`: it has only been leant on. */
export const bell = (n: number, soft = false): Wave => {
  const i = Math.max(0, Math.min(CHORD_OF_BELLS.length - 1, Math.round(n))), m = CHORD_OF_BELLS[i]!
  return kept(`alp.bell.${i}${soft ? '.soft' : ''}`, () => {
    const dice = rng(1700 + i * 61), sec = (soft ? 3.6 : 7.2) - 0.18 * i
    return ends(trimmed(level(pass(cast(m, soft ? BRUSHED : STROKES, (soft ? 1.1 : 0.36) * (300 / mtof(m)) ** 0.25, sec, dice), 'high', 90), soft ? -30 : -21, 0.62), 0.0003), 0.0003, 0.05)
  })
}

/** Seconds from when it moves to when it is struck. */
export const HEAVES = 0.34
/** The great one, as high as a house for him. It has to swing first, and one feels the air it pushes before there is a tone; then all of it at once, and then for twenty seconds always less, down to the hum. */
export const great = (): Wave => kept('alp.bell.great', () => {
  const dice = rng(1291), sec = 21, f = mtof(GREAT), out = wave(sec)
  const modes: Mode[] = []
  for (const [i, [times, t, gain, beats]] of tones(GREAT + 4).entries()) {
    const own = f * times * 2 ** ((dice() - 0.5) * (i < 5 ? 8 : 30) / 1200), apart = beats * 0.55
    const long = t * (i === 0 ? 2.3 : i < 5 ? 2.1 : 1.8)
    modes.push([own - apart / 2, long, gain * (i === 0 ? 2.6 : i === 1 ? 1.5 : 1)], [own + apart / 2, long * 0.93, gain * (i < 2 ? 0.75 : 0.6)])
  }
  for (let i = 0; i < 30; i++) { const hz = 1500 * 4 ** ((i + dice()) / 30); modes.push([hz, (0.3 + 0.7 * dice()) * (2000 / hz) ** 0.9, 0.2 * (0.4 + dice())]) }
  const blows = add(add(wave(5.4), push(0.5, dice, 0.2), 0, 1), push(0.8, dice, 0.2), 2.65, 0.32)
  add(blows, push(1.2, dice, 0.2), 5.2, 0.1)
  add(out, ring(blows, modes, sec - HEAVES), HEAVES)
  // The air before it: lower than it is, and gone when it speaks.
  let p = 0
  const swell = make(HEAVES + 0.5, (t) => { p += (TAU * (41 + 24 * Math.min(1, t / HEAVES))) / RATE; const u = t / HEAVES; return Math.sin(p) * (u < 1 ? u ** 2.2 : Math.exp(-(t - HEAVES) * 7)) })
  const peakOf = Math.max(...out.subarray(0, 2 * RATE).map(Math.abs))
  add(out, swell, 0, 0.42 * peakOf)
  add(out, shape(pass(hiss(HEAVES + 0.3, dice), 'low', 150), (t) => { const u = t / HEAVES; return u < 1 ? u ** 3 : Math.exp(-(t - HEAVES) * 16) }), 0, 1.1 * peakOf)
  return ends(level(shape(out, (t) => Math.min(1, (sec - t) / 7)), -18.5, 0.66), 0.01, 0.4)
})

/** Bells of other people's cows, on other alps: small, forged and not cast, so they clank before they ring. `n` from 0 to 4. */
export const clank = (n: number): Wave => kept(`alp.clank.${n}`, () => {
  const dice = rng(880 + n * 7), f = [330, 392, 523.25, 587.33, 659.25][n % 5]! * (0.985 + 0.03 * dice())
  const modes: Mode[] = ([[1, 0.8, 1, 2], [1.47, 0.6, 0.7, 3], [2.09, 0.5, 0.65, 2], [2.56, 0.35, 0.5, 4], [3.39, 0.3, 0.45, 3], [4.6, 0.2, 0.3, 5], [6.2, 0.12, 0.2, 6]] as const)
    .flatMap(([k, t, g, b]) => [[f * k * (0.99 + 0.02 * dice()) - b, t, g], [f * k + b * dice(), t * 0.8, g * 0.6]] as Mode[])
  const out = wave(1.5)
  // She lifts her head: once, and the clapper falls back.
  add(out, ring(push(0.8, dice, 0.4), modes, 1), 0, 1)
  add(out, ring(push(1.1, dice, 0.4), modes, 1), 0.13 + 0.09 * dice(), 0.25 + 0.5 * dice())
  return ends(trimmed(level(out, -31, 0.5)), 0.0005, 0.03)
})

/** The wire of the cableway in the evening wind: three strings a little out of tune, that swell and go (by job `bells`). */
export const hum = (): Wave => kept('alp.hum', () => level(make(5.2, (t) => {
  const swell = Math.sin((Math.PI * t) / 5.2) ** 1.5
  return swell * [[98, 1], [98.7, 0.8], [147.3, 0.5], [196.4, 0.42], [294.8, 0.2], [393.1, 0.1]].reduce((sum, [f, g]) => sum + g! * Math.sin(TAU * f! * t + 0.6 * Math.sin(TAU * 0.7 * t)), 0)
}), -30))
