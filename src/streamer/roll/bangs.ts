import { bell, mallet, mtof, noise, tone, type Out } from '../../ui/audio/synth'
import { T } from './tuning'
import type { Catcher, Moment, State } from './types'

// What one hears once, when it happens: every kind of moment, and what each thing that catches him says to it.

/**
 * Something as heavy as a cheese comes down on its cut edge: the weight, the rind, and the other edge a blink later.
 */
export function thunk(o: Out, t: number, k: number) {
  tone(o, { t, f: 132, to: 44, glide: 0.075, a: 0.001, d: 0.2, peak: 0.36 * k })
  tone(o, { t, f: 330, to: 92, type: 'triangle', a: 0.001, d: 0.055, peak: 0.13 * k })
  noise(o, { t, a: 0.001, d: 0.028, peak: 0.16 * k, lp: 1100 })
  tone(o, { t: t + 0.082, f: 96, to: 42, glide: 0.06, a: 0.002, d: 0.12, peak: 0.13 * k })
}
/** A thing on a spring: up, and shaking. */
export const boing = (o: Out, t: number, f: number, to: number, d: number, peak: number) => {
  tone(o, { t, f, to, glide: d * 0.55, type: 'triangle', a: 0.003, hold: d * 0.2, d: d * 0.8, peak, vib: [17, 190] })
  tone(o, { t: t + 0.02, f: f * 2, to: to * 2, glide: d * 0.5, a: 0.004, d: d * 0.6, peak: peak * 0.3, vib: [23, 150] })
}
const honk = (o: Out, t: number, hold: number, peak: number) => {
  for (const m of [65, 69])
    for (const detune of [-5, 5])
      tone(o, { t, f: mtof(m), type: 'sawtooth', detune, a: 0.012, hold, d: 0.07, peak: peak / 2, lp: 2100, q: 1.2 })
}
export const squeak = (o: Out, t: number, f: number, up = 1.45, peak = 0.05) =>
  void tone(o, { t, f, to: f * up, glide: 0.07, a: 0.005, hold: 0.02, d: 0.06, peak })
const poff = (o: Out, t: number, peak: number, lp = 700) => void noise(o, { t, a: 0.006, d: 0.2, peak, lp, lpTo: 180 })
/** A hollow helmet. */
function bonk(o: Out, t: number, k: number) {
  bell(o, { t, f: 392, ratio: 1.5, index: 1.1, d: 0.2, peak: 0.16 * k })
  tone(o, { t, f: 250, to: 120, a: 0.001, d: 0.09, peak: 0.24 * k })
  noise(o, { t, a: 0.001, d: 0.02, peak: 0.12 * k, bp: 1500, q: 1 })
}

/** What catches him, each in its own voice. */
const CATCH: Partial<Record<Catcher, (o: Out, t: number) => void>> = {
  floor: (o, t) => (thunk(o, t, 0.6), squeak(o, t + 0.09, 1500, 0.7)),
  // It does not stop chewing for that.
  ox: (o, t) => {
    poff(o, t, 0.16)
    tone(o, {
      t: t + 0.05,
      f: 138,
      to: 104,
      glide: 0.5,
      type: 'sawtooth',
      a: 0.07,
      hold: 0.3,
      d: 0.22,
      peak: 0.24,
      bp: 480,
      bpTo: 330,
      q: 1.6,
      vib: [5, 30],
    })
  },
  tyres: (o, t) => {
    poff(o, t, 0.2, 420)
    tone(o, { t, f: 82, to: 205, glide: 0.13, type: 'triangle', a: 0.003, d: 0.36, peak: 0.26, vib: [12, 120] })
  },
  spring: (o, t) => (thunk(o, t, 0.4), boing(o, t + 0.02, 130, 460, 0.55, 0.17)),
  mattress: (o, t) => {
    poff(o, t, 0.3)
    for (const [k, f] of [330, 262, 392].entries())
      tone(o, { t: t + 0.03 + k * 0.045, f, to: f * 1.12, a: 0.002, d: 0.34, peak: 0.05, vib: [14, 90] })
  },
  umbrella: (o, t) => {
    noise(o, { t, a: 0.03, d: 0.1, peak: 0.2, bp: 500, bpTo: 2000, q: 0.9 })
    tone(o, { t: t + 0.13, f: 300, to: 900, glide: 0.04, a: 0.001, d: 0.07, peak: 0.2 })
  },
  // "Hup."
  grandma: (o, t) => {
    for (const [bp, peak] of [
      [720, 0.34],
      [1180, 0.2],
    ])
      tone(o, { t, f: 205, to: 300, glide: 0.14, type: 'sawtooth', a: 0.02, hold: 0.07, d: 0.05, peak, bp, q: 5 })
    noise(o, { t: t + 0.16, a: 0.002, d: 0.03, peak: 0.12, lp: 1500 })
    poff(o, t + 0.02, 0.1)
  },
}

/** Every kind of moment has its sound. */
export function play(o: Out, t: number, s: State, { kind, weight, power }: Moment) {
  const k = 0.45 + 0.55 * power
  switch (kind) {
    case 'thunk':
      if (weight === 1) return thunk(o, t, k)
      // A jump off it: all of that and the spring in it.
      thunk(o, t, 1.35)
      tone(o, { t, f: 170, to: 680, glide: 0.24, type: 'triangle', a: 0.003, d: 0.32, peak: 0.13 })
      for (const [i, m] of [79, 84, 88].entries())
        mallet(o, { t: t + 0.05 + i * 0.05, f: mtof(m), peak: 0.05, d: 0.3, send: 0.2 })
      return
    case 'cocked':
      // A latch that catches, and the light on the helmet.
      noise(o, { t, a: 0.001, d: 0.018, peak: 0.2, bp: 2600, q: 1.4 })
      tone(o, { t, f: 1250, to: 820, glide: 0.02, type: 'square', a: 0.001, d: 0.03, peak: 0.05 })
      return void mallet(o, { t: t + 0.03, f: mtof(96), peak: 0.045, d: 0.22, send: 0.2 })
    case 'land':
      if (s.fall) return (CATCH[s.fall.by] ?? ((o: Out, t: number) => thunk(o, t, 0.8)))(o, t)
      tone(o, { t, f: 150, to: 58, glide: 0.06, a: 0.001, d: 0.14, peak: 0.22 * k })
      noise(o, { t, a: 0.001, d: 0.05, peak: 0.1 * k, lp: 1300 })
      return void noise(o, { t: t + 0.07, a: 0.001, d: 0.03, peak: 0.05 * k, bp: 900, q: 1 })
    case 'save':
      mallet(o, { t, f: mtof(79), peak: 0.13, d: 0.16, send: 0.12 })
      return void mallet(o, { t: t + 0.085, f: mtof(84), peak: 0.15, d: 0.34, send: 0.18 })
    case 'fall': {
      const f = s.fall
      if (!f) return
      squeak(o, t, 1350, 1.9, 0.07)
      const down = Math.max(0.25, f.hit - f.hang)
      if (f.kind === 'slip')
        return void tone(o, {
          t: t + f.hang,
          f: 1150,
          to: 330,
          glide: down,
          a: 0.03,
          hold: down * 0.6,
          d: down * 0.35,
          peak: 0.055,
          vib: [9, 40],
        })
      // The long one: it whistles, and one hears how long.
      return void tone(o, {
        t: t + f.hang,
        f: 2100,
        to: 440,
        glide: down,
        a: down * 0.5,
        hold: down * 0.42,
        d: down * 0.08,
        peak: 0.085,
        vib: [6.5, 34],
        send: 0.1,
      })
    }
    case 'bonk':
      return bonk(o, t, k)
    case 'boing':
      noise(o, { t, a: 0.004, d: 0.09, peak: 0.14, lp: 1500 })
      return s.fall ? boing(o, t, 74, 330, 1, 0.17) : boing(o, t, 98, 392, 0.7, 0.14)
    case 'up':
      boing(o, t, 74, 440, 1, 0.17)
      return void tone(o, {
        t: t + 0.05,
        f: 330,
        to: 1760,
        glide: 1.1,
        a: 0.1,
        hold: 0.7,
        d: 0.3,
        peak: 0.05,
        vib: [7, 40],
      })
    case 'honk':
      if (!s.fall) return honk(o, t, 0.14 + 0.1 * power, 0.13)
      thunk(o, t, 1.2)
      honk(o, t + 0.01, 0.1, 0.17)
      return honk(o, t + 0.22, 0.34, 0.17)
    case 'splash':
      // All of him goes in, and then it comes down again.
      tone(o, { t, f: 150, to: 52, glide: 0.11, a: 0.002, d: 0.2, peak: 0.24 })
      noise(o, { t, a: 0.008, d: 0.6, peak: 0.4, bp: 1300, bpTo: 420, q: 0.6, send: 0.15 })
      for (let i = 0; i < 6; i++)
        tone(o, {
          t: t + 0.12 + i * 0.07,
          f: 500 + ((i * 7) % 5) * 130,
          to: 1100 + ((i * 7) % 5) * 160,
          glide: 0.05,
          a: 0.003,
          d: 0.05,
          peak: 0.05,
        })
      return
    case 'cone':
      tone(o, { t, f: 560, to: 250, type: 'triangle', a: 0.001, d: 0.1, peak: 0.2 })
      noise(o, { t, a: 0.001, d: 0.04, peak: 0.1, bp: 1200, q: 1.4 })
      return void tone(o, { t: t + 0.13, f: 470, to: 300, type: 'triangle', a: 0.001, d: 0.06, peak: 0.07, pan: 0.4 })
    case 'case':
      tone(o, { t, f: 165, to: 62, a: 0.001, d: 0.16, peak: 0.3 })
      noise(o, { t, a: 0.001, d: 0.07, peak: 0.14, bp: 800, q: 0.8 })
      for (const i of [0, 1])
        bell(o, { t: t + 0.06 + i * 0.05, f: 2300 + i * 260, ratio: 1.41, index: 1, d: 0.05, peak: 0.045 })
      return
    case 'gust':
      return void noise(o, {
        t,
        a: 0.12,
        hold: T.gust.blow - 0.45,
        d: 0.4,
        peak: 0.12,
        bp: 380,
        bpTo: 950,
        q: 1.1,
        pan: -0.55 * (s.gust?.side ?? 1),
      })
    case 'rail':
      bell(o, { t, f: 1568, ratio: 1.41, index: 2, d: 0.5, peak: 0.05, send: 0.15 })
      return void noise(o, { t, a: 0.01, d: 0.4, peak: 0.05, hp: 3200 })
    case 'goal':
      // The button goes down: a clunk one feels, and the click under it.
      thunk(o, t, 1.3)
      noise(o, { t: t + 0.01, a: 0.001, d: 0.05, peak: 0.22, bp: 1700, q: 1.2 })
      return void bell(o, { t: t + 0.05, f: 392, ratio: 1.41, index: 1.6, d: 0.24, peak: 0.07 })
    default:
      return odd(o, t, kind, k)
  }
}

/** What only happens with a bug on. */
function odd(o: Out, t: number, kind: Moment['kind'], k: number) {
  switch (kind) {
    // The cheese has its size again: a cork.
    case 'pop':
      tone(o, { t, f: 260, to: 980, glide: 0.045, a: 0.001, d: 0.09, peak: 0.26 })
      return void noise(o, { t, a: 0.001, d: 0.04, peak: 0.12, bp: 1800, q: 1 })
    // A giant comes down, and everything that stands about rattles.
    case 'quake':
      tone(o, { t, f: 88, to: 31, glide: 0.2, a: 0.002, hold: 0.06, d: 0.42, peak: 0.29 * k })
      noise(o, { t, a: 0.002, d: 0.34, peak: 0.26 * k, lp: 420, lpTo: 90 })
      for (const i of [1, 2, 3])
        bell(o, { t: t + 0.05 + i * 0.055, f: 1500 + i * 330, ratio: 1.41, index: 1.2, d: 0.05, peak: 0.022 * k })
      return
    // A cheese on its face.
    case 'flop':
      tone(o, { t, f: 190, to: 74, glide: 0.05, a: 0.001, d: 0.12, peak: 0.26 * k })
      return void noise(o, { t, a: 0.001, d: 0.09, peak: 0.24 * k, bp: 620, bpTo: 260, q: 0.7 })
    // He keels over, slowly and then all at once.
    case 'timber':
      return void tone(o, {
        t: t + 0.08,
        f: 620,
        to: 165,
        glide: 0.62,
        type: 'triangle',
        a: 0.05,
        hold: 0.42,
        d: 0.14,
        peak: 0.08,
        vib: [7, 45],
      })
    // No jump: two notes that shake their heads.
    case 'nope':
      for (const [i, m] of [55, 51].entries())
        tone(o, { t: t + i * 0.13, f: mtof(m), type: 'square', a: 0.004, hold: 0.05, d: 0.05, peak: 0.07, lp: 900 })
      return
    case 'moon':
      return void tone(o, {
        t,
        f: 392,
        to: 1568,
        glide: 1.5,
        a: 0.08,
        hold: 1.1,
        d: 0.7,
        peak: 0.06 * k,
        vib: [6, 45],
        send: 0.25,
      })
    // Pink plastic, not a mouse: lower, and down again as the air goes back in.
    case 'squeak':
      tone(o, { t, f: 780, to: 1320, glide: 0.05, type: 'triangle', a: 0.004, hold: 0.03, d: 0.05, peak: 0.13 })
      return void tone(o, { t: t + 0.11, f: 1120, to: 690, glide: 0.09, type: 'triangle', a: 0.01, d: 0.1, peak: 0.07 })
    case 'whip':
      noise(o, { t, a: 0.13, d: 0.09, peak: 0.2, bp: 420, bpTo: 3400, q: 1.6 })
      return void noise(o, { t: t + 0.2, a: 0.001, d: 0.05, peak: 0.16, hp: 2200 })
    case 'swell':
      tone(o, { t, f: 62, to: 124, glide: 0.42, type: 'triangle', a: 0.2, hold: 0.12, d: 0.24, peak: 0.2 })
      return void noise(o, { t, a: 0.24, d: 0.24, peak: 0.1, lp: 260, lpTo: 900 })
    // The cheese has walked into the back of his knees.
    case 'nudge':
      tone(o, { t, f: 175, to: 96, a: 0.002, d: 0.09, peak: 0.2 * k })
      return squeak(o, t + 0.05, 1250, 1.3, 0.045)
  }
}
