// Synthesized microphone audio for the meter's tests: a voice (harmonics on a moving pitch, in syllables broken by
// consonant noise), a mechanical keyboard, game music, a room. Seeded, so every run hears the same thing.
import { HopAnalyser } from '../dsp'
import { VoiceMeter } from '../meter'
import type { VoiceEvent, VoiceReading } from '../types'

export const RATE = 48000

function random(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

const rms = (x: Float32Array, from = 0, to = x.length) => {
  let sum = 0
  for (let i = from; i < to; i++) sum += x[i] * x[i]
  return Math.sqrt(sum / Math.max(1, to - from))
}
const toDb = (x: Float32Array, db: number, ref: number) => {
  const k = 10 ** (db / 20) / (ref || 1)
  for (let i = 0; i < x.length; i++) x[i] *= k
  return x
}

export interface VoiceOptions {
  f0?: number // the voice's middle pitch, Hz
  semitones?: number // how far its intonation swings
  db?: number // RMS of the voiced parts, dB below full scale
  seed?: number
  jitter?: number // how much the pitch wanders from hop to hop; 0 is a text-to-speech voice's flat pitch
  /** Every third syllable stressed: this many dB louder and `stressSemitones` higher, as a word said with emphasis. */
  stressDb?: number
  stressSemitones?: number
}

/** Talk: syllables of 160..260 ms on a pitch that glides, wobbles and jitters (a voice never holds one pitch the way
 *  an instrument does), with 30..70 ms of consonant noise between. */
export function voice(sec: number, options: VoiceOptions = {}): Float32Array {
  const { f0 = 120, semitones = 3, db = -26, seed = 1, jitter: jitterSize = 1, stressDb = 0, stressSemitones = 0 } = options
  const rnd = random(seed)
  const n = Math.round(sec * RATE)
  const out = new Float32Array(n)
  const voicedMask = new Uint8Array(n) // 1 voiced, 2 voiced and stressed; the level is set by the plain syllables
  // Jitter: a few tenths of a semitone, new every 10 ms and smoothed between. Without it the voice holds its pitch on
  // a third of its hop pairs, more than any real voice measured (6..25%: bench/README).
  const jitter = new Float32Array(Math.ceil(sec * 100) + 2)
  for (let k = 1; k < jitter.length; k++) jitter[k] = 0.3 * jitter[k - 1] + (rnd() - 0.5) * jitterSize
  let phase = 0
  let i = 0
  let count = 0
  while (i < n) {
    const syl = Math.round((0.16 + rnd() * 0.1) * RATE)
    const stressed = (stressDb !== 0 || stressSemitones !== 0) && ++count % 3 === 0
    const gain = stressed ? 10 ** (stressDb / 20) : 1
    for (let j = 0; j < syl && i < n; j++, i++) {
      const t = i / RATE
      const k = t * 100
      const jit = jitter[Math.floor(k)] + (jitter[Math.floor(k) + 1] - jitter[Math.floor(k)]) * (k - Math.floor(k))
      const wobble = jitterSize > 0 ? 0.3 * Math.sin(2 * Math.PI * 5 * t) : 0
      const accent = stressed ? stressSemitones * Math.sin((Math.PI * j) / syl) : 0
      const hz = f0 * 2 ** ((semitones * Math.sin(2 * Math.PI * 0.7 * t) + wobble + jit + accent) / 12)
      phase += (2 * Math.PI * hz) / RATE
      let s = 0
      for (let k = 1; k <= 15; k++) s += Math.sin(k * phase) / k
      const env = Math.sin((Math.PI * j) / syl) ** 0.5
      out[i] = s * env * gain
      voicedMask[i] = stressed ? 2 : 1
    }
    const cons = Math.round((0.03 + rnd() * 0.04) * RATE)
    for (let j = 0; j < cons && i < n; j++, i++) out[i] = (rnd() * 2 - 1) * 0.08
  }
  let sum = 0
  let voiced = 0
  for (let k = 0; k < n; k++) if (voicedMask[k] === 1) (sum += out[k] * out[k]), voiced++
  return toDb(out, db, Math.sqrt(sum / Math.max(1, voiced)))
}

/** A mechanical keyboard: per key a click, a low damped "thock" (periodic for a few milliseconds) and a release click. */
export function keyboard(sec: number, { perSec = 9, peakDb = -10, seed = 2 } = {}): Float32Array {
  const rnd = random(seed)
  const n = Math.round(sec * RATE)
  const out = new Float32Array(n)
  let t = 0.05
  while (t < sec - 0.2) {
    const at = Math.round(t * RATE)
    const hz = 140 + rnd() * 160
    for (let j = 0; j < 0.045 * RATE && at + j < n; j++) {
      const u = j / RATE
      const click = u < 0.005 ? (rnd() * 2 - 1) * (1 - u / 0.005) : 0
      const thock = 0.6 * Math.sin(2 * Math.PI * hz * u) * Math.exp(-u / 0.012)
      out[at + j] += click + thock
    }
    const rel = at + Math.round((0.07 + rnd() * 0.04) * RATE)
    for (let j = 0; j < 0.004 * RATE && rel + j < n; j++) out[rel + j] += (rnd() * 2 - 1) * 0.3
    t += 1 / perSec + (rnd() - 0.5) * 0.06 + (rnd() < 0.15 ? 0.3 + rnd() * 0.5 : 0)
  }
  let peak = 0
  for (const x of out) peak = Math.max(peak, Math.abs(x))
  return toDb(out, peakDb, peak)
}

/** Game music: a square-wave melody of held quarter-second notes over a triangle bass, or a held chord. */
export function music(sec: number, { kind = 'melody' as 'melody' | 'chord', db = -22 } = {}): Float32Array {
  const n = Math.round(sec * RATE)
  const out = new Float32Array(n)
  const tune = [330, 392, 440, 392, 330, 294, 262, 294]
  const bass = [65.4, 98, 110, 87.3]
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    if (kind === 'melody') {
      const lead = tune[Math.floor(t / 0.25) % tune.length]
      const low = bass[Math.floor(t) % bass.length]
      const sq = Math.sin(2 * Math.PI * lead * t) >= 0 ? 0.5 : -0.5
      const tri = (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * low * t))
      out[i] = sq + 0.6 * tri
    } else {
      const trem = 1 - 0.4 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 5 * t))
      out[i] = trem * [130.8, 164.8, 196, 261.6].reduce((s, hz) => s + Math.sin(2 * Math.PI * hz * t), 0)
    }
  }
  return toDb(out, db, rms(out))
}

/** A room: faint noise, and mains hum if asked. */
export function room(sec: number, { db = -70, humDb = -Infinity, seed = 3 } = {}): Float32Array {
  const rnd = random(seed)
  const n = Math.round(sec * RATE)
  const out = new Float32Array(n)
  const k = 10 ** (db / 20) * Math.sqrt(3)
  const h = 10 ** (humDb / 20) * Math.SQRT2
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    out[i] = (rnd() * 2 - 1) * k + h * (Math.sin(2 * Math.PI * 60 * t) + 0.5 * Math.sin(2 * Math.PI * 120 * t) + 0.3 * Math.sin(2 * Math.PI * 180 * t))
  }
  return out
}

export function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((a, p) => a + p.length, 0))
  let at = 0
  for (const p of parts) out.set(p, (at += p.length) - p.length)
  return out
}

/** Sums the parts; the result is as long as the longest. */
export function mix(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(Math.max(...parts.map((p) => p.length)))
  for (const p of parts) for (let i = 0; i < p.length; i++) out[i] += p[i]
  return out
}

export interface Heard {
  events: VoiceEvent[]
  readings: VoiceReading[]
  /** Readings whose time falls in [fromSec, toSec). */
  between(fromSec: number, toSec: number): VoiceReading[]
  of<K extends VoiceEvent['type']>(type: K): Extract<VoiceEvent, { type: K }>[]
}

/** Plays audio into a fresh meter, as the browser would, and keeps everything it said. A room sits under it all. */
export function listen(audio: Float32Array, { calibrate = false } = {}): Heard {
  const analyser = new HopAnalyser(RATE)
  const meter = new VoiceMeter()
  if (calibrate) meter.calibrate()
  const events: VoiceEvent[] = []
  const withRoom = mix(audio, room(audio.length / RATE))
  for (let i = 0; i < withRoom.length; i += 1024) {
    analyser.push(withRoom.subarray(i, i + 1024), (hop) => meter.push(hop))
    events.push(...meter.drain())
  }
  return heard(events)
}

/** Feeds hops measured from a real recording (a fixture: db, peak, f0, clarity, evenOddDb per hop) into a fresh meter,
 *  calibrating from the first hop when asked (as the part page's &calibrate=1 does). */
export function replay(flat: readonly number[], { calibrate = false } = {}): Heard {
  const meter = new VoiceMeter()
  if (calibrate) meter.calibrate()
  const events: VoiceEvent[] = []
  for (let i = 0; i < flat.length; i += 5) {
    meter.push({ db: flat[i], peak: flat[i + 1], f0: flat[i + 2], clarity: flat[i + 3], evenOddDb: flat[i + 4] })
    events.push(...meter.drain())
  }
  return heard(events)
}

function heard(events: VoiceEvent[]): Heard {
  const readings = events.flatMap((e) => (e.type === 'reading' ? [e.reading] : []))
  return {
    events,
    readings,
    between: (a, b) => readings.filter((r) => r.atMs >= a * 1000 && r.atMs < b * 1000),
    of: (type) => events.filter((e) => e.type === type) as never,
  }
}

export const share = (rs: VoiceReading[], f: (r: VoiceReading) => boolean) => rs.filter(f).length / Math.max(1, rs.length)

/** A synth lead that sings: notes of half a second gliding into each other (40 ms portamento) with a vibrato of a
 *  third of a semitone at 5.5 Hz, over a pad. Its pitch never stops moving, the way a voice's does. */
export function vibratoLead(sec: number, { db = -22 } = {}): Float32Array {
  const notes = [220, 247, 262, 294, 330, 294, 262, 247, 220, 196, 220, 262, 294, 330, 349, 330]
  const n = Math.round(sec * RATE)
  const out = new Float32Array(n)
  let phase = 0
  let f = notes[0]
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const k = Math.floor(t / 0.5) % notes.length
    f += (notes[k] - f) * (1 - Math.exp(-1 / (RATE * 0.04)))
    phase += (2 * Math.PI * f * 2 ** ((0.35 * Math.sin(2 * Math.PI * 5.5 * t)) / 12)) / RATE
    let s = 0
    for (let h = 1; h <= 12; h++) s += Math.sin(h * phase) / h
    const pad = Math.sin(2 * Math.PI * 110 * t) + Math.sin(2 * Math.PI * 164.8 * t)
    out[i] = s + 0.4 * pad
  }
  return toDb(out, db, rms(out))
}

/** Game music whose notes do not start clean: a square-wave lead of two oscillators 20 cents apart, each of its
 *  150 ms notes swept up a semitone into its pitch by the synth's pitch envelope, over a triangle bass. Every attack
 *  moves the pitch the way a syllable does; then the note holds. */
export function slidingNotes(sec: number, { db = -22 } = {}): Float32Array {
  const tune = [330, 392, 440, 392, 330, 294, 262, 294, 349, 440, 523, 440]
  const bass = [65.4, 98, 110, 87.3]
  const n = Math.round(sec * RATE)
  const out = new Float32Array(n)
  const square = (p: number) => (Math.sin(p) >= 0 ? 0.5 : -0.5)
  let p1 = 0
  let p2 = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const into = t % 0.15
    const hz = tune[Math.floor(t / 0.15) % tune.length] * 2 ** (-Math.exp(-into / 0.03) / 12)
    p1 += (2 * Math.PI * hz * 2 ** (20 / 1200)) / RATE
    p2 += (2 * Math.PI * hz * 2 ** (-20 / 1200)) / RATE
    const low = (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * bass[Math.floor(t) % bass.length] * t))
    out[i] = (square(p1) + square(p2)) * Math.min(1, into / 0.005) * (0.6 + 0.4 * Math.exp(-into * 6)) + 0.6 * low
  }
  return toDb(out, db, rms(out))
}

/** A room with a steady hum at an odd pitch (a computer's fan or a transformer), not the mains' 60 Hz. */
export function hum(sec: number, { hz = 140, db = -52 } = {}): Float32Array {
  const n = Math.round(sec * RATE)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    out[i] = Math.sin(2 * Math.PI * hz * t) + 0.4 * Math.sin(2 * Math.PI * 2 * hz * t)
  }
  return toDb(out, db, rms(out))
}

const square = (phase: number) => ((phase / (2 * Math.PI)) % 1 < 0.5 ? 0.5 : -0.5)

/** A chiptune lead that sings: square-wave notes of 0.9 s, each sliding 120 ms into its pitch and then sung with a
 *  vibrato of 0.4 semitones at 5.5 Hz, over a triangle bass. Its pitch glides the way a voice's does. */
export function chiptuneLead(sec: number, { db = -22 } = {}): Float32Array {
  const notes = [294, 330, 392, 349, 330, 294, 262, 294, 330, 440]
  const bass = [73.4, 98, 87.3, 65.4]
  const n = Math.round(sec * RATE)
  const out = new Float32Array(n)
  let phase = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const k = Math.floor(t / 0.9)
    const into = t - k * 0.9
    const to = notes[k % notes.length]
    const from = notes[(k + notes.length - 1) % notes.length]
    const slide = into < 0.12 ? from * (to / from) ** (into / 0.12) : to
    const hz = slide * 2 ** ((into > 0.15 ? 0.4 * Math.sin(2 * Math.PI * 5.5 * (into - 0.15)) : 0) / 12)
    phase += (2 * Math.PI * hz) / RATE
    const low = (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * bass[Math.floor(t / 1.8) % bass.length] * t))
    out[i] = square(phase) * (0.8 + 0.2 * Math.cos(2 * Math.PI * 3 * t)) + 0.5 * low
  }
  return toDb(out, db, rms(out))
}

