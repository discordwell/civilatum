// The adaptive score: a 16-step sequencer. It starts as a calm lo-fi groove and adds layers, tempo and
// brightness as the urgency rises; the evening has its own chords; the bedtime clock ticks at the end of the
// day; a tier up lifts the key and the energy. Patterns are pure (stepNotes), voices render on any context.
import { mtof, noise, tone } from './synth'
import type { Out } from './synth'
import type { MusicInputs } from './mix'

export type MusicVoice = 'kick' | 'snare' | 'hat' | 'openhat' | 'clap' | 'bass' | 'keys' | 'arp' | 'tick'

export interface Note {
  v: MusicVoice
  /** MIDI note (pitched voices); for 'tick', 0 = tick and 1 = tock. */
  m: number
  vel: number
  /** Length in steps (sixteenth notes). */
  len: number
}

type Quality = 'maj7' | 'm7' | 'dom7' | 'maj9' | 'm9' | 'add9' | 'maj' | 'm' | 'm6'
const QUALITY: Record<Quality, number[]> = {
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  dom7: [0, 4, 7, 10],
  maj9: [0, 4, 7, 11, 14],
  m9: [0, 3, 7, 10, 14],
  add9: [0, 4, 7, 14],
  maj: [0, 4, 7, 12],
  m: [0, 3, 7, 12],
  m6: [0, 3, 7, 9],
}

export type Progression = 'day' | 'evening' | 'drive'
const PROGRESSIONS: Record<Progression, [number, Quality][]> = {
  day: [[0, 'maj7'], [9, 'm7'], [2, 'm9'], [7, 'dom7']], // I vi ii V: coffee, lo-fi, fine
  evening: [[0, 'maj9'], [4, 'm7'], [5, 'maj7'], [5, 'm6']], // I iii IV iv: the sun going down on the bureau
  drive: [[9, 'm'], [5, 'add9'], [0, 'add9'], [7, 'maj']], // vi IV I V: everything is on fire and it rules
}

export interface MusicParams {
  mode: 'off' | 'calm' | 'groove'
  /** 0..1 energy after smoothing and the tier lift. */
  intensity: number
  /** 0 keys and a soft beat, 1 bass and ghost hats, 2 arpeggio and a busier kick, 3 four on the floor. */
  layers: 0 | 1 | 2 | 3
  bpm: number
  /** Share of a step the off sixteenths lag: lo-fi swing, straightened out as things heat up. */
  swing: number
  prog: Progression
  /** Semitones above F; each tier lifts it a whole step. */
  key: number
  /** 0..1 how open the keys and arpeggio filters are. */
  bright: number
  /** The bedtime clock ticks on the beat. */
  clock: boolean
}

export const LAYER_AT = [0.18, 0.42, 0.68] as const
/** How long a tier up lifts the music, in seconds. */
export const LIFT_SEC = 24

/**
 * Snapshot taken at the start of each bar. `intensity` is already smoothed; `lift` is 0..1 of the tier-up
 * lift still left; `prev` keeps the drive progression from flapping at its threshold.
 */
export function musicParams(m: MusicInputs, intensity: number, lift: number, prev: Progression | null): MusicParams {
  const mode = m.phase === 'day' ? 'groove' : m.phase === 'brief' || m.phase === 'summary' ? 'calm' : 'off'
  const x = Math.min(1, intensity + (lift > 0 ? 0.15 : 0))
  let layers = (LAYER_AT.filter((at) => x >= at).length) as MusicParams['layers']
  if (lift > 0 && layers < 2) layers = 2
  const driving = prev === 'drive' ? x >= 0.45 : x >= 0.55
  const prog: Progression = mode === 'groove' && driving ? 'drive' : m.evening || m.phase === 'summary' ? 'evening' : 'day'
  return {
    mode,
    intensity: x,
    layers: mode === 'calm' ? 0 : layers,
    bpm: mode === 'calm' ? (m.phase === 'summary' ? 70 : 76) : Math.round(80 + 40 * x + (lift > 0 ? 6 : 0)),
    swing: mode === 'calm' ? 0.22 : 0.22 * (1 - x),
    prog,
    key: (m.tier * 2) % 12,
    bright: Math.min(1, (0.35 + 0.65 * x) * (m.evening ? 0.75 : 1) + (lift > 0 ? 0.3 : 0)),
    clock: mode === 'groove' && m.bedtimeIn <= 40,
  }
}

const KEY_ROOT = 53 // F3

/** The chord for a bar, voiced close in one register so changes move by small steps. */
export function chordAt(bar: number, p: MusicParams): { tones: number[]; bass: number } {
  const prog = PROGRESSIONS[p.prog]
  const [deg, q] = prog[((bar % prog.length) + prog.length) % prog.length]!
  const root = KEY_ROOT + p.key + deg
  const fold = (n: number, lo: number, hi: number) => {
    while (n < lo) n += 12
    while (n >= hi) n -= 12
    return n
  }
  const tones = [...new Set(QUALITY[q].map((iv) => fold(root + iv, 55, 72)))].sort((a, b) => a - b)
  return { tones, bass: fold(root, 36, 48) }
}

/** Everything that plays on one sixteenth (`step` 0..15) of bar `bar`. */
export function stepNotes(step: number, bar: number, p: MusicParams): Note[] {
  if (p.mode === 'off') return []
  const out: Note[] = []
  const add = (v: MusicVoice, m: number, vel: number, len = 1) => out.push({ v, m, vel, len })
  const { tones, bass } = chordAt(bar, p)
  const L = p.layers

  // keys: the chord on the one, a lazy push before the next bar, or a second hit when driving
  if (step === 0) for (const m of tones) add('keys', m, 0.8, 14)
  if (step === 11 && p.prog !== 'drive') for (const m of tones.slice(-2)) add('keys', m, 0.4, 5)
  if (step === 8 && p.prog === 'drive') for (const m of tones) add('keys', m, 0.55, 7)

  if (p.mode === 'calm') {
    if (step % 4 === 2) add('hat', 0, 0.3)
    return out
  }

  // drums
  const kicks = L >= 3 ? [0, 4, 8, 12] : L >= 2 ? [0, 7, 10] : [0, 10]
  if (kicks.includes(step)) add('kick', 0, step === 0 ? 1 : 0.85)
  if (L >= 3 && step === 14) add('kick', 0, 0.55)
  if (step === 4 || step === 12) {
    add('snare', 0, L === 0 ? 0.5 : 0.8)
    if (L >= 3) add('clap', 0, 0.8)
  }
  if (step % 2 === 0) add('hat', 0, step % 4 === 2 ? 0.55 : 0.35)
  else if (L >= 3) add('hat', 0, 0.3)
  else if (L >= 1 && (step === 7 || step === 15)) add('hat', 0, 0.18)
  if (L >= 2 && step === 14) add('openhat', 0, 0.6)

  // bass
  if (L >= 3) {
    if (step % 2 === 0) add('bass', step % 4 === 2 ? bass + 12 : bass, step % 4 === 0 ? 1 : 0.7, 1.5)
  } else if (L >= 1) {
    if (step === 0) add('bass', bass, 1, 5)
    if (step === 7) add('bass', L >= 2 ? bass + 7 : bass, 0.7, 2)
    if (step === 10) add('bass', bass, 0.85, 4)
  }

  // arpeggio: chord tones climbing an octave up, eighths then sixteenths
  if (L >= 2 && (L >= 3 || step % 2 === 0)) {
    const i = L >= 3 ? step : step / 2
    const t = tones[i % tones.length]! + 12 + (Math.floor(i / tones.length) % 2) * 12
    add('arp', t, i % 4 === 0 ? 0.9 : 0.6)
  }

  // the bedtime clock
  if (p.clock && step % 4 === 0) add('tick', step % 8 === 0 ? 0 : 1, 1)
  return out
}

/** Play one note at time `t`; `sd` is one step in seconds. */
export function playNote(o: Out, n: Note, t: number, sd: number, p: MusicParams): void {
  let v = n.vel
  switch (n.v) {
    case 'keys': {
      // A soft electric piano: a sine, a chorused twin and a quick tine an octave up.
      const f = mtof(n.m)
      const d = n.len * sd + 0.25
      const lp = 1200 + 2400 * p.bright
      if (p.mode === 'calm') v *= 1.5 // alone on the brief and summary screens: a little more present
      tone(o, { t, f, a: 0.006, d, peak: 0.04 * v, lp })
      tone(o, { t, f, detune: 7, a: 0.006, d, peak: 0.022 * v, type: 'triangle', lp })
      tone(o, { t, f: f * 2, a: 0.003, d: 0.35, peak: 0.012 * v })
      break
    }
    case 'bass': {
      const f = mtof(n.m)
      tone(o, { t, f, a: 0.008, hold: n.len * sd * 0.6, d: 0.16, peak: 0.075 * v, type: 'triangle', lp: 520 })
      tone(o, { t, f, a: 0.008, hold: n.len * sd * 0.6, d: 0.16, peak: 0.055 * v })
      break
    }
    case 'kick':
      tone(o, { t, f: 120, to: 45, glide: 0.08, a: 0.002, d: 0.26, peak: 0.3 * v })
      noise(o, { t, d: 0.006, peak: 0.04 * v, lp: 3000 })
      break
    case 'snare':
      noise(o, { t, d: 0.13, peak: 0.12 * v, bp: 1900, q: 0.7, lp: 5000 })
      tone(o, { t, f: 185, d: 0.06, a: 0.001, peak: 0.07 * v, type: 'triangle' })
      break
    case 'clap':
      for (const dt of [0, 0.011, 0.022]) noise(o, { t: t + dt, d: 0.012, peak: 0.07 * v, bp: 1300, q: 1.2 })
      noise(o, { t: t + 0.03, d: 0.12, peak: 0.05 * v, bp: 1300, q: 1.2 })
      break
    case 'hat':
      noise(o, { t, d: 0.03, peak: 0.05 * v, hp: 7500 })
      break
    case 'openhat':
      noise(o, { t, d: 0.14, peak: 0.04 * v, hp: 7000 })
      break
    case 'arp':
      tone(o, { t, f: mtof(n.m), a: 0.003, d: 0.16, peak: 0.03 * v, type: 'square', lp: 900 + 2500 * p.bright, lpTo: 500 })
      break
    case 'tick':
      tone(o, { t, f: n.m ? 1300 : 1700, a: 0.001, d: 0.03, peak: 0.06 * v })
      noise(o, { t, d: 0.01, peak: 0.025 * v, bp: 2500, q: 2 })
      break
  }
}

/** Seconds in one sixteenth at this tempo. */
export const stepSec = (p: MusicParams): number => 60 / p.bpm / 4
