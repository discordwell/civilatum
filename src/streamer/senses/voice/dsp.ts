// Microphone samples in, one measurement per 10 ms hop out: loudness, peak and voiced pitch. Pure and deterministic,
// so tests feed it synthesized audio and the browser feeds it the audio worklet's blocks.

/** What one 10 ms hop of audio measured. */
export interface Hop {
  /** RMS level in dB below full scale, after an 80 Hz high-pass (rumble and desk thumps do not count). */
  readonly db: number
  /** Peak absolute sample, 0..1. */
  readonly peak: number
  /** Voiced pitch in Hz, or 0 when the hop is not periodic in the voice's range. */
  readonly f0: number
  /** How periodic the best pitch candidate is, 0..1 (normalized square difference at that lag). */
  readonly clarity: number
  /** Power in the even harmonics (2, 4, 6) of `f0` over the odd ones (1, 3, 5), in dB; 0 when unvoiced. A square or
   *  triangle wave, the sound of chiptune, has no even harmonics (-25 dB and under); a voice has them (around 0). */
  readonly evenOddDb: number
}

export const HOP_MS = 10
const PITCH_RATE = 8000 // pitch is found on the audio low-passed and decimated to about this rate
const PITCH_WINDOW_SEC = 0.04 // two periods of the lowest pitch, and then some
export const PITCH_MIN_HZ = 75
export const PITCH_MAX_HZ = 500
// The period search runs up to here, so a tone above the voice's range is found at its own period and reported as
// unvoiced, instead of at twice its period, where it would read as a voice an octave down.
const SEARCH_MAX_HZ = 1000
const PITCH_GATE_DB = -70 // quieter hops are not worth a pitch search
const VOICED_CLARITY = 0.5 // below this a candidate is not reported at all; the meter sets its own, stricter, bar

/** RBJ biquad low-pass, direct form I. */
class LowPass {
  private b0: number
  private b1: number
  private b2: number
  private a1: number
  private a2: number
  private x1 = 0
  private x2 = 0
  private y1 = 0
  private y2 = 0
  constructor(rate: number, cutoff: number) {
    const w = (2 * Math.PI * cutoff) / rate
    const alpha = Math.sin(w) / (2 * Math.SQRT1_2)
    const cos = Math.cos(w)
    const a0 = 1 + alpha
    this.b0 = (1 - cos) / 2 / a0
    this.b1 = (1 - cos) / a0
    this.b2 = this.b0
    this.a1 = (-2 * cos) / a0
    this.a2 = (1 - alpha) / a0
  }
  step(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

export class HopAnalyser {
  private readonly hopLen: number
  private readonly hpA: number
  private hpX = 0
  private hpY = 0
  private sumSq = 0
  private peak = 0
  private n = 0
  // Pitch path: two low-passes in series (a steep 1 kHz cut), then every `decim`-th sample into a ring.
  private readonly lp1: LowPass
  private readonly lp2: LowPass
  private readonly decim: number
  private phase = 0
  private readonly ring: Float32Array
  private ringPos = 0
  private readonly win: Float32Array
  // The last 40 ms of high-passed audio at the full rate, Hann-windowed when read, for the harmonics.
  private readonly full: Float32Array
  private fullPos = 0
  private readonly hann: Float32Array
  private readonly nsdf: Float32Array
  private readonly minLag: number
  private readonly maxLag: number
  readonly pitchRate: number

  constructor(readonly sampleRate: number) {
    this.hopLen = Math.round((sampleRate * HOP_MS) / 1000)
    const rc = 1 / (2 * Math.PI * 80)
    this.hpA = rc / (rc + 1 / sampleRate)
    this.decim = Math.max(1, Math.floor(sampleRate / PITCH_RATE))
    this.pitchRate = sampleRate / this.decim
    this.lp1 = new LowPass(sampleRate, 1000)
    this.lp2 = new LowPass(sampleRate, 1000)
    const w = Math.round(this.pitchRate * PITCH_WINDOW_SEC)
    this.ring = new Float32Array(w)
    this.win = new Float32Array(w)
    this.minLag = Math.max(2, Math.floor(this.pitchRate / SEARCH_MAX_HZ))
    this.maxLag = Math.ceil(this.pitchRate / PITCH_MIN_HZ)
    this.nsdf = new Float32Array(this.maxLag + 2)
    const fullLen = Math.round(sampleRate * PITCH_WINDOW_SEC)
    this.full = new Float32Array(fullLen)
    this.hann = new Float32Array(fullLen)
    for (let i = 0; i < fullLen; i++) this.hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / fullLen)
  }

  /** Feeds samples (-1..1); calls `onHop` once per completed 10 ms hop, in order. */
  push(samples: ArrayLike<number>, onHop: (hop: Hop) => void): void {
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i]
      // One-pole high-pass: rumble, DC and desk thumps stay out of the level.
      const hp = this.hpA * (this.hpY + x - this.hpX)
      this.hpX = x
      this.hpY = hp
      this.sumSq += hp * hp
      this.full[this.fullPos] = hp
      this.fullPos = (this.fullPos + 1) % this.full.length
      const a = x < 0 ? -x : x
      if (a > this.peak) this.peak = a
      const lp = this.lp2.step(this.lp1.step(hp))
      if (++this.phase === this.decim) {
        this.phase = 0
        this.ring[this.ringPos] = lp
        this.ringPos = (this.ringPos + 1) % this.ring.length
      }
      if (++this.n === this.hopLen) {
        const db = 10 * Math.log10(this.sumSq / this.n + 1e-12)
        const [f0, clarity] = db > PITCH_GATE_DB ? this.pitch() : [0, 0]
        onHop({ db, peak: this.peak, f0, clarity, evenOddDb: f0 > 0 ? this.evenOdd(f0) : 0 })
        this.sumSq = 0
        this.peak = 0
        this.n = 0
      }
    }
  }

  /** Goertzel at the first six harmonics of `f0` over the last 40 ms. */
  private evenOdd(f0: number): number {
    const n = this.full.length
    let even = 1e-12
    let odd = 1e-12
    for (let k = 1; k <= 6; k++) {
      const c = 2 * Math.cos((2 * Math.PI * k * f0) / this.sampleRate)
      let s1 = 0
      let s2 = 0
      for (let i = 0, j = this.fullPos; i < n; i++, j = j + 1 === n ? 0 : j + 1) {
        const s0 = this.full[j] * this.hann[i] + c * s1 - s2
        s2 = s1
        s1 = s0
      }
      const power = s1 * s1 + s2 * s2 - c * s1 * s2
      if (k % 2) odd += power
      else even += power
    }
    return 10 * Math.log10(even / odd)
  }

  /**
   * McLeod's normalized square difference over the last 40 ms: the first peak within 90% of the best one is the
   * period (the shortest lag that fits, so a voice is not read an octave low), refined by a parabola.
   */
  private pitch(): [number, number] {
    const w = this.win
    const len = w.length
    for (let i = 0; i < len; i++) w[i] = this.ring[(this.ringPos + i) % len]
    const d = this.nsdf
    const lo = this.minLag - 1
    const hi = Math.min(this.maxLag + 1, len - 2)
    for (let tau = lo; tau <= hi; tau++) {
      let r = 0
      let m = 0
      for (let i = 0; i + tau < len; i++) {
        const a = w[i]
        const b = w[i + tau]
        r += a * b
        m += a * a + b * b
      }
      d[tau] = m > 0 ? (2 * r) / m : 0
    }
    let best = 0
    for (let tau = lo + 1; tau < hi; tau++) if (d[tau] > best && d[tau] >= d[tau - 1] && d[tau] >= d[tau + 1]) best = d[tau]
    if (best < VOICED_CLARITY) return [0, best > 0 ? best : 0]
    for (let tau = lo + 1; tau < hi; tau++) {
      if (d[tau] >= 0.9 * best && d[tau] >= d[tau - 1] && d[tau] >= d[tau + 1]) {
        const a = d[tau - 1]
        const b = d[tau]
        const c = d[tau + 1]
        const den = a - 2 * b + c
        const shift = den < 0 ? (0.5 * (a - c)) / den : 0
        const f0 = this.pitchRate / (tau + shift)
        return f0 >= PITCH_MIN_HZ && f0 <= PITCH_MAX_HZ ? [f0, b] : [0, b]
      }
    }
    return [0, best]
  }
}
