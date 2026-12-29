// The sounds of what an ordinary day has of its own (sim/systems/happening), each said in a second or two: who walks in, the bell of
// the door, a computer that would like a word, and what is made of a sentence overnight.
import { bell, leveled, mallet, mtof, noise, tone } from '../../../ui/audio/synth'
import type { Out } from '../../../ui/audio/synth'
import type { HappeningId } from '../../content/happenings/script'

type Play = (o: Out, t: number) => number

const run = (notes: readonly (readonly [midi: number, at: number])[], f: (m: number, at: number) => void): void => notes.forEach(([m, at]) => f(m, at))

/** Trumpets that are not quite together, one of them late. */
const knights: Play = (o, t) => {
  const horn = (m: number, at: number, len: number, off = 0): void => {
    for (const det of [-9, 8 + off]) tone(o, { t: t + at, f: mtof(m), type: 'sawtooth', detune: det, a: 0.02, hold: len, d: 0.09, peak: 0.03, lp: 2300, send: 0.25, vib: [5.5, 14] })
  }
  run([[67, 0], [67, 0.16], [67, 0.3], [72, 0.46]], (m, at) => horn(m, at, m === 72 ? 0.42 : 0.07))
  horn(71, 1.18, 0.34, 30) // he had lag
  for (let i = 0; i < 9; i++) noise(o, { t: t + 0.3 + i * 0.14 + (i % 2) * 0.05, d: 0.03, peak: 0.05, bp: 780 + (i % 2) * 260, q: 4 })
  return 1.8
}
const sets: Play = (o, t) => {
  tone(o, { t, f: 8200, to: 11400, glide: 0.5, a: 0.3, hold: 0.3, d: 0.3, peak: 0.008 })
  noise(o, { t, a: 0.03, hold: 1.1, d: 0.12, peak: 0.055, bp: 3600, q: 0.4 })
  for (let i = 0; i < 6; i++) noise(o, { t: t + 0.2 + i * 0.19, d: 0.04, peak: 0.06, bp: 900 + ((i * 7) % 4) * 700, q: 1 })
  return 1.5
}
/** On tiptoe; the floor has one board. */
const sleepers: Play = (o, t) => {
  for (let i = 0; i < 4; i++) tone(o, { t: t + i * 0.42, f: 190 - (i % 2) * 24, to: 120, glide: 0.05, d: 0.08, peak: 0.045 })
  tone(o, { t: t + 1.3, f: 340, to: 610, glide: 0.36, type: 'sawtooth', a: 0.05, hold: 0.2, d: 0.14, peak: 0.016, bp: 1100, q: 6 })
  noise(o, { t: t + 1.95, a: 0.06, hold: 0.22, d: 0.2, peak: 0.03, hp: 4200 })
  return 2.4
}
/** A party horn for three. */
const three: Play = (o, t) => {
  tone(o, { t, f: 392, to: 440, glide: 0.1, type: 'sawtooth', a: 0.02, hold: 0.24, d: 0.05, peak: 0.028, bp: 1300, q: 1.6 })
  tone(o, { t: t + 0.32, f: 430, to: 205, glide: 0.5, type: 'sawtooth', a: 0.01, hold: 0.24, d: 0.3, peak: 0.02, bp: 1000, q: 1.6 })
  for (let i = 0; i < 3; i++) noise(o, { t: t + 1.15 + i * 0.3, d: 0.03, peak: 0.05, bp: 500, q: 2 })
  return 2.1
}
const boxes: Play = (o, t) => {
  for (let i = 0; i < 8; i++) tone(o, { t: t + i * 0.11, f: mtof([72, 72, 76, 72, 79, 76, 72, 84][i]!), type: 'square', a: 0.001, hold: 0.045, d: 0.02, peak: 0.024, lp: 3400 })
  run([[76, 0.95], [72, 1.06]], (m, at) => tone(o, { t: t + at, f: mtof(m), type: 'square', a: 0.001, hold: 0.045, d: 0.02, peak: 0.02, lp: 3000 }))
  return 1.3
}
/** Water, where they say there is none. */
const walkersOnLand: Play = (o, t) => {
  noise(o, { t, a: 0.35, hold: 0.3, d: 0.6, peak: 0.055, lp: 700, lpTo: 260, send: 0.3 })
  for (let i = 0; i < 7; i++) tone(o, { t: t + 0.3 + i * 0.13 + (i % 3) * 0.05, f: 260 + ((i * 5) % 7) * 60, to: 620 + ((i * 5) % 7) * 90, glide: 0.06, a: 0.004, d: 0.05, peak: 0.035 })
  return 1.6
}
const coo = (o: Out, at: number, f: number): number => tone(o, { t: at, f, to: f * 0.86, glide: 0.26, a: 0.05, hold: 0.14, d: 0.14, peak: 0.06, vib: [24, 60], lp: 1200 })
const pigeons: Play = (o, t) => {
  run([[59, 0], [62, 0.34], [59, 0.62]], (m, at) => coo(o, t + at, mtof(m)))
  run([[55, 1.2], [58, 1.5]], (m, at) => coo(o, t + at, mtof(m)))
  return 2
}
const doorbell: Play = (o, t) => {
  bell(o, { t, f: mtof(76), ratio: 2, index: 1, d: 1.1, peak: 0.11, send: 0.25 })
  bell(o, { t: t + 0.42, f: mtof(72), ratio: 2, index: 1, d: 1.6, peak: 0.11, send: 0.25 })
  return 2
}

/** By what happens; `kind look` for what comes of it. */
const SOUNDS: Partial<Record<HappeningId | `${HappeningId} ${string}`, Play>> = {
  lagsalot: knights,
  telly: sets,
  slots: sleepers,
  gary: three,
  code: boxes,
  chum: walkersOnLand,
  bigTony: pigeons,
  // DOG.
  'bigTony off': (o, t) => {
    for (const at of [0, 0.24]) tone(o, { t: t + at, f: 330, to: 150, glide: 0.11, type: 'sawtooth', a: 0.004, hold: 0.04, d: 0.08, peak: 0.06, bp: 700, q: 1.4 })
    for (let i = 0; i < 34; i++) noise(o, { t: t + 0.4 + i * 0.045, d: 0.035, peak: 0.07 * (1 - i / 36), bp: 620 + (i % 5) * 140, q: 1.1, pan: ((i * 7) % 11) / 5.5 - 1 })
    return 2
  },
  'door ring': doorbell,
  'door ring again': (o, t) => {
    doorbell(o, t)
    return doorbell(o, t + 0.9)
  },
  'door ring and ring': (o, t) => {
    for (let i = 0; i < 7; i++) bell(o, { t: t + i * 0.17, f: mtof(i % 2 ? 72 : 76), ratio: 2, index: 1, d: 0.5, peak: 0.09, send: 0.2 })
    return 2
  },
  'door pizzas': (o, t) => {
    for (let i = 0; i < 9; i++) noise(o, { t: t + i * 0.08, d: 0.06, peak: 0.08, lp: 900 + i * 50 })
    return 0.9
  },
  'door card': (o, t) => {
    noise(o, { t, a: 0.12, d: 0.18, peak: 0.06, bp: 2600, bpTo: 1500, q: 1 })
    return 0.4
  },
  // It is polite, and a little more often than one likes.
  'restart dialog1': (o, t) => polite(o, t, 0),
  'restart dialog2': (o, t) => polite(o, t, 2),
  'restart dialog3': (o, t) => polite(o, t, 5),
  'restart dialog4': (o, t) => {
    polite(o, t, 0)
    return tone(o, { t: t + 0.4, f: mtof(36), a: 0.02, hold: 0.5, d: 1.2, peak: 0.13, send: 0.4 })
  },
  'restart circle': (o, t) => {
    tone(o, { t, f: 420, to: 46, glide: 0.7, type: 'triangle', a: 0.004, d: 0.8, peak: 0.12 })
    for (let i = 0; i < 4; i++) tone(o, { t: t + 1.6 + i * 2.1, f: mtof(43), a: 0.5, hold: 0.4, d: 0.9, peak: 0.02, lp: 400 })
    return 9
  },
  'restart back': (o, t) => {
    run([[60, 0], [67, 0.14], [72, 0.28], [79, 0.46]], (m, at) => bell(o, { t: t + at, f: mtof(m), ratio: 2, index: 0.6, d: 1.1, peak: 0.06, send: 0.35 }))
    return 1.7
  },
  'restart more': (o, t) => polite(o, t, 0),
  'clip clip': (o, t) => {
    noise(o, { t, d: 0.05, peak: 0.06, hp: 3000 })
    return mallet(o, { t: t + 0.05, f: mtof(84), peak: 0.06, d: 0.3 })
  },
  // Four bars that nobody asked for.
  'clip song': (o, t) => {
    const beat = 0.25
    for (let i = 0; i < 16; i++) {
      const at = t + i * beat
      if (i % 2 === 0) tone(o, { t: at, f: 120, to: 44, glide: 0.08, a: 0.001, d: 0.16, peak: 0.16 })
      else noise(o, { t: at, d: 0.07, peak: 0.07, hp: 2400 })
      noise(o, { t: at + beat / 2, d: 0.025, peak: 0.03, hp: 7000 })
      const m = [72, 72, 75, 72, 79, 77, 75, 70][i % 8]!
      tone(o, { t: at, f: mtof(m), type: 'square', a: 0.002, hold: 0.08, d: 0.05, peak: 0.022, lp: 2600 })
      if (i % 4 === 0) tone(o, { t: at, f: mtof([36, 36, 32, 34][i / 4]!), type: 'sawtooth', a: 0.004, hold: 0.5, d: 0.2, peak: 0.045, lp: 420 })
    }
    return 4.2
  },
  'clip sad': (o, t) => {
    noise(o, { t, a: 0.3, hold: 2.6, d: 0.8, peak: 0.022, bp: 2600, q: 0.4 })
    run([[69, 0], [67, 0.8], [65, 1.6], [64, 2.4]], (m, at) => {
      mallet(o, { t: t + at, f: mtof(m), peak: 0.08, d: 1.3, send: 0.5 })
      mallet(o, { t: t + at + 0.02, f: mtof(m - 12), peak: 0.05, d: 1.3, send: 0.5 })
    })
    return 3.8
  },
  'meeting join': (o, t) => {
    run([[67, 0], [74, 0.13]], (m, at) => bell(o, { t: t + at, f: mtof(m), ratio: 1, index: 0.4, d: 0.5, peak: 0.08 }))
    run([[67, 0.6], [74, 0.73], [67, 0.95], [74, 1.08]], (m, at) => bell(o, { t: t + at, f: mtof(m), ratio: 1, index: 0.4, d: 0.4, peak: 0.05 }))
    return 1.6
  },
  'meeting bye': (o, t) => {
    run([[74, 0], [67, 0.13], [74, 0.3], [67, 0.43]], (m, at) => bell(o, { t: t + at, f: mtof(m), ratio: 1, index: 0.4, d: 0.4, peak: 0.07 }))
    return 1
  },
}

function polite(o: Out, t: number, up: number): number {
  run([[79 + up, 0], [74 + up, 0.16]], (m, at) => bell(o, { t: t + at, f: mtof(m), ratio: 1, index: 0.5, d: 0.7, peak: 0.09, send: 0.2 }))
  return 0.9
}

export const HAPPENING_SOUNDS = Object.keys(SOUNDS)
/** Which of them this is, for the cue that plays it (sounds.ts `happening`), or null: that has no sound. */
export function happeningSound(kind: string, look = ''): number | null {
  const n = HAPPENING_SOUNDS.indexOf(look ? `${kind} ${look}` : kind)
  return n < 0 ? null : n
}
/** What came out soft on the sound bench (`Today: ...`, check.ts), as loud as the rest. */
const LOUDER: Partial<Record<string, number>> = { gary: 3, chum: 2.6, code: 1.6, 'bigTony off': 3, 'door pizzas': 3, 'door card': 2, 'clip clip': 1.6 }
export const playHappening = (o: Out, t: number, n: number): number =>
  SOUNDS[HAPPENING_SOUNDS[n] as HappeningId]?.(leveled(o, LOUDER[HAPPENING_SOUNDS[n]!] ?? 1), t) ?? 0
