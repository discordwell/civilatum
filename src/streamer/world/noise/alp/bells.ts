import { mtof, rng } from '../../../../ui/audio/synth'
import type { Moment, State } from '../../types'
import { add, grain, level, make, push, ring, TAU, type Mode, type Wave } from '../dsp'
import type { Heard } from '../moments'
import { kept } from '../shelf'
import { squeak } from '../words'

// The bells of the alp (alp/bells.ts), until job `sound` has cast better ones. Each is struck as often as its clapper comes over, softer every time; what one hears is hum, prime, tierce, quint and nominal, each of them two a little apart, so that it beats, and each gone at its own pace. The mountains give it back, and the wind strikes it softly.

/** The notes of the twelve, from the deepest: one chord with a ninth in it over four octaves, so that any three of them sound well, and over every chord of the tune (noise/tune.ts). The great one is an octave below the first. */
export const NOTES: readonly number[] = [60, 64, 67, 72, 74, 76, 79, 84, 86, 88, 91, 96], GREAT = 48
/** Cast are five; the others are those, a little faster or slower. */
const CAST = [48, 60, 69, 78, 90] as const

/** Against the note one hears: how high, how long at 262 Hz, how loud. The third is a large one: with a small one, as old bells have it, three at once are sad. */
const PARTS: readonly (readonly [f: number, sec: number, gain: number])[] = [[0.5, 6.4, 0.5], [1, 5, 0.62], [1.252, 3.9, 0.3], [1.502, 2.5, 0.2], [2, 3.4, 0.72], [2.51, 1.5, 0.2], [3.01, 1.7, 0.34], [4.07, 1.1, 0.26], [5.22, 0.7, 0.18], [6.6, 0.45, 0.12], [8.2, 0.3, 0.09]]
const bell = (m: number): Wave => kept(`alp.bell.${m}`, () => {
  const f = mtof(m), dice = rng(m), slow = (262 / f) ** 0.42, great = m === GREAT
  const modes: Mode[] = PARTS.flatMap(([k, sec, gain], i) => { const beats = (0.5 + 0.7 * dice()) / 2 * (i < 5 ? 1 : 2.4), out: Mode[] = [[f * k + beats, sec * slow, gain * 0.6], [f * k - beats, sec * slow * 0.92, gain * 0.4]]; return out })
  const sec = Math.min(great ? 13 : 6.5, 6.4 * slow)
  // Iron on brass: a knock with a dozen short voices of its own.
  return level(add(ring(push(great ? 2.6 : 0.9, dice, 0.2), modes, sec), ring(push(0.4, dice, 0.6), grain(dice, 1500, 9000, 12, 0.05), 0.12), 0, great ? 0.12 : 0.3), great ? -19 : -23)
})
const hum = (): Wave => kept('alp.hum', () => level(make(5.2, (t) => {
  const swell = Math.sin((Math.PI * t) / 5.2) ** 1.5
  return swell * [[98, 1], [98.7, 0.8], [147.3, 0.5], [196.4, 0.42], [294.8, 0.2], [393.1, 0.1]].reduce((sum, [f, g]) => sum + g! * Math.sin(TAU * f! * t + 0.6 * Math.sin(TAU * 0.7 * t)), 0)
}), -30))
/** One stroke of it. */
function stroke(m: number, gain: number, after: number, far: number, more: Partial<Heard> = {}): Heard {
  const near = CAST.reduce<number>((b, c) => (Math.abs(c - m) < Math.abs(b - m) ? c : b), CAST[1])
  return { w: bell(near), kind: 'knock', gain, rate: 2 ** ((m - near) / 12), after, far, weight: 3, send: 0.2, ...more }
}
const noteOf = (m: Moment): number => (m.what === 'great' ? GREAT : NOTES[Math.max(0, Math.min(11, Math.round(m.power)))]!)
/** Seconds between two strokes, and how much softer each is. */
const SWINGS = [[0, 1], [0.41, 0.5], [0.8, 0.4], [1.18, 0.27], [1.55, 0.18], [1.92, 0.1]] as const, SLOWLY = [[0, 1], [1.02, 0.55], [2.0, 0.34], [2.95, 0.18]] as const

/** One after the other they are cast while something else happens: nobody waits for one. */
let next = 0
/** What a moment sounds like here and nowhere else; null: as everywhere. */
export function alpHears(m: Moment, s: State, take: number): Heard[] | null {
  if (s.map !== 'alp') return null
  if (next < CAST.length) bell(CAST[next++]!)
  switch (m.kind) {
    case 'bell': return m.what === 'great' ? SLOWLY.map(([t, k]) => stroke(GREAT, 1.25 * k, t, 1, { weight: 6 })) : SWINGS.map(([t, k]) => stroke(noteOf(m), k, t, 0.8))
    case 'bell-echo': return [stroke(noteOf(m), m.what === 'great' ? 0.34 : 0.2, 0, 1, { send: 1, weight: 1 }), stroke(noteOf(m), m.what === 'great' ? 0.18 : 0.09, 0.44, 1, { send: 1, weight: 0.6 })]
    case 'bell-wind': return [stroke(noteOf(m), 0.62, 0, 1, { send: 0.45 }), stroke(noteOf(m), 0.22, 0.52, 1, { send: 0.45, weight: 1 })]
    case 'bell-answers': return SWINGS.slice(0, 3).map(([t, k]) => stroke(noteOf(m), 0.95 * k, t, 1, { send: 0.5 }))
    // Somebody is home: no fanfare, nobody claps. The chord goes up, softly, and he is glad.
    case 'lift-home': return [...[72, 76, 79, 86].map((n, i) => stroke(n, 0.34 - i * 0.03, 0.1 + i * 0.13, 0, { send: 0.35 })), { w: squeak('happy', take), kind: 'mouth', gain: 0.8, after: 0.75 }]
    // The wire in the evening wind: three strings a little out of tune, that swell and go.
    case 'hums': return [{ w: hum(), kind: 'knock', gain: 0.55 + 0.3 * m.power, far: 0.35, send: 0.4, weight: 1 }]
    case 'lamp': return [stroke(84, 0.16, 0, 1, { send: 0.8 })]
    case 'great': case 'won': case 'out': case 'lift-lost': return []
  }
  return null
}
