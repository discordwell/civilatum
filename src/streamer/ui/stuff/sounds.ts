// What the things sound like, on the bus of the games.
import { bell, mallet, mtof, noise, tone } from '../../../ui/audio/synth'
import type { Out } from '../../../ui/audio/synth'
import type { StuffId } from '../../content/stuff'
import { gameOut } from '../audio/engine'
import { onEvents } from '../store'
import { rawk } from './birdVoice'

export type Play = (o: Out, t: number, k: number) => void

const flaps = (o: Out, t: number, n: number, peak: number): void => {
  for (let i = 0; i < n; i++) noise(o, { t: t + i * 0.085, a: 0.012, d: 0.05, peak: peak * (0.6 + 0.4 * (i / n)), bp: 620 + (i % 2) * 160, q: 1.1 })
}

/** A little bow on a little string: it swells, it shakes, it cannot quite hold the note. */
function bow(o: Out, t: number, m: number, len: number, peak: number): void {
  const f = mtof(m)
  const steps = Math.max(2, Math.round(len / 0.075))
  // The shake of the hand: the pitch goes up and down a little, a stroke of tone for each.
  for (let i = 0; i < steps; i++) {
    const at = t + (i * len) / steps
    const up = i % 2 ? 1.011 : 0.991
    const loud = peak * Math.sin(((i + 0.6) / steps) * Math.PI) ** 0.5
    tone(o, { t: at, f: f * up, to: f * (i % 2 ? 0.991 : 1.011), glide: len / steps, type: 'sawtooth', a: 0.02, hold: len / steps, d: 0.05, peak: loud, bp: f * 2.1, q: 0.9, send: 0.3 })
  }
  noise(o, { t, a: 0.03, d: len, peak: peak * 0.16, bp: 5200, q: 1.5 })
}

/** The saddest tune there is, as much of it as there is time for. */
const LAMENT: readonly [number, number][] = [[88, 0.62], [86, 0.3], [84, 0.62], [83, 0.3], [84, 0.42], [81, 0.9], [84, 0.42], [83, 0.42], [81, 0.42], [80, 0.62], [83, 0.42], [81, 1.1]]

export const SOUNDS: Partial<Record<`${StuffId} ${string}`, Play>> = {
  'parrot came': (o, t) => {
    flaps(o, t, 13, 0.3)
    rawk(o, t + 1.16, 0.45)
  },
  'parrot left': (o, t) => {
    // Cheap. Cheap.
    for (const at of [0, 0.24]) tone(o, { t: t + at, f: 1900, to: 2700, glide: 0.09, a: 0.004, hold: 0.03, d: 0.06, peak: 0.1 })
    flaps(o, t + 0.45, 11, 0.28)
  },
  'hat came': (o, t) => {
    for (let i = 0; i < 9; i++) noise(o, { t: t + i * 0.07, d: 0.03, peak: 0.34, bp: 1400 + i * 60, q: 4 })
  },
  'hat lift': (o, t) => {
    tone(o, { t, f: 58, to: 175, glide: 1.3, type: 'sawtooth', a: 0.12, hold: 1.5, d: 0.9, peak: 0.055, lp: 900 })
    tone(o, { t, f: 90, to: 262, glide: 1.3, type: 'triangle', a: 0.12, hold: 1.5, d: 0.9, peak: 0.07 })
    tone(o, { t: t + 0.1, f: 520, to: 1250, glide: 1, a: 0.1, d: 0.6, peak: 0.028, send: 0.3 })
  },
  'hat drop': (o, t) => {
    tone(o, { t, f: 1300, to: 210, glide: 0.18, a: 0.004, hold: 0.1, d: 0.06, peak: 0.07 })
    tone(o, { t: t + 0.18, f: 130, to: 44, glide: 0.1, a: 0.002, d: 0.24, peak: 0.2 })
    noise(o, { t: t + 0.18, d: 0.07, peak: 0.09, lp: 1400 })
  },
  'violin play': (o, t, k) => {
    let at = t + 0.22
    const until = t + 1.4 + k * 5 - 0.35
    for (const [m, len] of LAMENT) {
      if (at + len * 0.5 > until) break
      const last = k < 0.35 ? 1.1 : len
      bow(o, at, m, last, 0.095)
      at += last
      if (k < 0.35) break
    }
  },
  'fish jump': (o, t) => {
    tone(o, { t, f: 330, to: 1150, glide: 0.14, a: 0.005, hold: 0.06, d: 0.1, peak: 0.09 })
    noise(o, { t: t + 0.98, a: 0.004, d: 0.25, peak: 0.11, bp: 1500, bpTo: 500, q: 0.8 })
    for (const [i, f] of [900, 1250, 760].entries()) tone(o, { t: t + 1.05 + i * 0.07, f, to: f * 1.5, glide: 0.05, a: 0.003, d: 0.06, peak: 0.04 })
  },
  'fish hide': (o, t) => {
    for (let i = 0; i < 5; i++) tone(o, { t: t + i * 0.05, f: 500 + i * 130, to: 800 + i * 160, glide: 0.04, a: 0.003, d: 0.05, peak: 0.1 })
  },
  // The smallest gong there is. It does not know that.
  'gong hit': (o, t, k) => {
    const at = t + 0.22
    noise(o, { t: at, d: 0.04, peak: 0.1, bp: 1900, q: 1 })
    for (const [r, p, d] of [[1, 0.2, 3.4], [1.483, 0.11, 2.6], [2.09, 0.08, 1.9], [2.92, 0.05, 1.3], [0.503, 0.17, 3]] as const)
      tone(o, { t: at, f: 104 * r, to: 100 * r, glide: 1.6, a: 0.004, d: d * (0.5 + k * 0.7), peak: p * (0.5 + 0.6 * k), send: 0.55 })
    bell(o, { t: at, f: 212, ratio: 1.41, index: 5.5 * k + 1.5, d: 1.4 + 1.6 * k, peak: 0.1 * (0.4 + 0.7 * k), send: 0.6 })
    noise(o, { t: at + 0.05, a: 0.35, d: 1.2 + k, peak: 0.05 * k, bp: 2700, q: 0.7, send: 0.5 })
  },
  'sign out': (o, t) => {
    for (let i = 0; i < 6; i++) noise(o, { t: t + i * 0.09 + (i % 2) * 0.03, d: 0.03, peak: 0.07, hp: 3200 })
    tone(o, { t, f: 118, type: 'square', a: 0.005, hold: 0.5, d: 0.05, peak: 0.03, lp: 1300 })
    noise(o, { t: t + 0.55, d: 0.09, peak: 0.13, hp: 2300 })
    tone(o, { t: t + 0.55, f: 2100, to: 320, glide: 0.12, a: 0.002, d: 0.14, peak: 0.06 })
  },
  'fog cough': (o, t) => {
    for (const at of [0, 0.22]) noise(o, { t: t + at, a: 0.01, d: 0.1, peak: 0.26, bp: 900, bpTo: 420, q: 1.1 })
    noise(o, { t: t + 0.5, a: 0.06, d: 0.3, peak: 0.03, hp: 3400 })
  },
  // Ladies and gentlemen.
  'fog blow': (o, t, k) => {
    noise(o, { t, a: 0.18, d: 2.6, peak: 0.06, hp: 2600, send: 0.3 })
    for (const [m, det] of [[29, 0], [36, 5], [41, -5], [48, 4]] as const)
      tone(o, { t: t + 0.1, f: mtof(m), detune: det, type: 'sawtooth', a: 0.05, hold: 0.7, d: 1.3, peak: 0.05 * (0.4 + 0.7 * k), lp: 1900, lpTo: 240, send: 0.4 })
    mallet(o, { t: t + 0.1, f: mtof(29), peak: 0.16 * k, d: 1.1 })
  },
  'cardboard up': (o, t) => {
    noise(o, { t, a: 0.1, d: 0.16, peak: 0.12, bp: 520, bpTo: 900, q: 1 })
    tone(o, { t: t + 0.24, f: 210, to: 120, glide: 0.05, a: 0.002, d: 0.08, peak: 0.16 })
  },
  'cardboard down': (o, t) => {
    noise(o, { t: t + 0.3, a: 0.32, d: 0.06, peak: 0.05, bp: 420, bpTo: 1300, q: 0.8 })
    noise(o, { t: t + 0.74, d: 0.12, peak: 0.6, bp: 1000, q: 0.6 })
    tone(o, { t: t + 0.74, f: 170, to: 70, glide: 0.06, a: 0.001, d: 0.16, peak: 0.3 })
  },
  'lamp glow': (o, t) => {
    for (const [i, m] of [57, 64, 69, 76].entries()) tone(o, { t: t + i * 0.5, f: mtof(m), a: 0.6, hold: 0.7, d: 1.4, peak: 0.028, send: 0.5 })
    for (const at of [0.8, 1.9, 2.7]) tone(o, { t: t + at, f: 190, to: 330, glide: 0.12, a: 0.03, d: 0.12, peak: 0.05 })
  },
  // Four very small feet.
  'horse walk': (o, t) => {
    for (let i = 0; i < 44; i++) {
      const at = i * 0.155 * 2 + (i % 2) * 0.12
      if (at > 13 || (at > 5.4 && at < 8)) continue
      tone(o, { t: t + at, f: i % 2 ? 1180 : 960, to: 700, glide: 0.02, a: 0.001, d: 0.05, peak: 0.16 })
      noise(o, { t: t + at, d: 0.03, peak: 0.12, bp: 2100, q: 3 })
    }
    noise(o, { t: t + 6.4, a: 0.05, d: 0.3, peak: 0.05, bp: 700, q: 1.4 })
  },
}

/** A till, and a stamp. */
export function sold(o: Out, t: number): void {
  noise(o, { t, d: 0.03, peak: 0.12, bp: 2400, q: 1.4 })
  bell(o, { t: t + 0.05, f: 2093, ratio: 3.5, index: 1, d: 0.7, peak: 0.08, send: 0.25 })
  bell(o, { t: t + 0.12, f: 2637, ratio: 3.5, index: 1, d: 0.8, peak: 0.08, send: 0.25 })
  tone(o, { t: t + 0.02, f: 180, to: 62, glide: 0.07, a: 0.001, d: 0.2, peak: 0.17 })
}

const drop = (o: Out, t: number): void => {
  tone(o, { t, f: 170, to: 80, glide: 0.06, a: 0.001, d: 0.14, peak: 0.13 })
  noise(o, { t, d: 0.04, peak: 0.06, lp: 1600 })
}

onEvents((ev) => {
  if (!ev.type.startsWith('stuff/')) return
  const o = gameOut()
  if (!o) return
  const t = o.ctx.currentTime + 0.01
  if (ev.type === 'stuff/bought') sold(o, t)
  else if (ev.type === 'stuff/short') for (const at of [0, 0.14]) tone(o, { t: t + at, f: 150, type: 'square', a: 0.004, hold: 0.07, d: 0.04, peak: 0.05, lp: 700 })
  else if (ev.type === 'stuff/does') (SOUNDS[`${ev.id} ${ev.kind}`] ?? (ev.kind === 'came' ? drop : null))?.(o, t, ev.power)
})
