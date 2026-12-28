// Big Cheese's sounds, made on the spot: a soft rumble that rises with speed, a wooden thunk once a turn, a boing, a
// splash, a clank, and one small squeak of a mouse that has seen worse.
import { bell, mallet, mtof, noise, noiseBuffer, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import type { RollEvent, RollState } from './types'

export interface RollSound {
  /** Browsers allow sound only from a key or a click, so the view calls this from one. */
  unlock(): void
  play(s: RollState): void
  dispose(): void
}

/** Into the desk's games bus when it hands one over, and otherwise into an audio context of its own. */
export function createSound(shared?: () => Out | null, volume = 0.5): RollSound {
  let own: AudioContext | null = null
  let ownOut: Out | null = null
  let seen = 0
  let rumble: { at: AudioNode; gain: GainNode; low: BiquadFilterNode; src: AudioBufferSourceNode } | null = null
  const outNow = (): Out | null => (shared ? shared() : own?.state === 'running' ? ownOut : null)

  const rolling = (o: Out, s: RollState): void => {
    if (rumble?.at !== o.dest) {
      rumble?.src.stop()
      const src = o.ctx.createBufferSource()
      src.buffer = noiseBuffer(o.ctx)
      src.loop = true
      const low = o.ctx.createBiquadFilter()
      low.type = 'lowpass'
      const gain = o.ctx.createGain()
      gain.gain.value = 0
      src.connect(low).connect(gain).connect(o.dest)
      src.start()
      rumble = { at: o.dest, gain, low, src }
    }
    const on = s.mode === 'roll' || s.mode === 'goal' ? Math.min(1, Math.abs(s.v) / 6) : 0
    const t = o.ctx.currentTime
    rumble!.gain.gain.setTargetAtTime(0.16 * on * volume, t, 0.06)
    rumble!.low.frequency.setTargetAtTime(110 + 260 * on, t, 0.08)
  }

  const one = (o: Out, e: RollEvent): void => {
    const t = o.ctx.currentTime + 0.004
    const v = volume
    const squeak = (at: number, f: number, k = 1): number => tone(o,
      { t: at, f, to: f * 1.5, glide: 0.05, a: 0.004, d: 0.08, peak: 0.07 * k * v, type: 'triangle' })
    switch (e.kind) {
      case 'thunk':
        if (e.k > 0.9) {
          mallet(o, { t, f: 175, peak: 0.6 * v, d: 0.25 })
          noise(o, { t, d: 0.07, peak: 0.4 * v, lp: 900 })
          ;[67, 74, 79].forEach((m, i) => mallet(o, { t: t + 0.03 + i * 0.05, f: mtof(m), peak: 0.2 * v, send: 0.25 }))
        } else {
          mallet(o, { t, f: 118, peak: 0.42 * v * (0.4 + e.k * 2), d: 0.12 })
          noise(o, { t, d: 0.04, peak: 0.16 * v, lp: 500 })
        }
        break
      case 'jump':
        tone(o, { t, f: 170 + 60 * e.k, to: 360 + 190 * e.k, glide: 0.14, a: 0.004, d: 0.16, peak: 0.16 * v,
          type: 'triangle' })
        break
      case 'land':
        noise(o, { t, d: 0.09, peak: (0.15 + 0.4 * e.k) * v, lp: 700, lpTo: 200 })
        tone(o, { t, f: 105, to: 52, glide: 0.08, d: 0.13, peak: (0.2 + 0.4 * e.k) * v })
        break
      case 'bump':
        tone(o, { t, f: 150, to: 80, glide: 0.06, d: 0.09, peak: 0.34 * v * (0.4 + e.k), type: 'triangle' })
        break
      case 'cone':
        tone(o, { t, f: 520, to: 260, glide: 0.09, d: 0.12, peak: 0.15 * v, type: 'square', lp: 1500 })
        break
      case 'boing':
      case 'bounce':
        tone(o, { t, f: 150, to: 420, glide: 0.2, a: 0.004, d: 0.4, peak: 0.32 * v, type: 'triangle', vib: [17, 1.3] })
        squeak(t + 0.12, 1250)
        break
      case 'splash':
        noise(o, { t, a: 0.01, d: 0.6, peak: 0.5 * v, bp: 1500, bpTo: 420, q: 0.7, send: 0.3 })
        break
      case 'fall':
        // One small squeak, and then the long way down.
        squeak(t, 1500, 1.5)
        if (e.k > 0.05) tone(o, { t: t + 0.12, f: 900, to: 230, glide: 0.75, a: 0.03, d: 0.8, peak: 0.09 * v,
          type: 'sine' })
        break
      case 'clank':
        ;[0, 0.09, 0.16, 0.21, 0.245, 0.27].forEach((d, i) => bell(o,
          { t: t + d, f: 410 + 25 * i, ratio: 1.41, index: 1.2, d: 0.09, peak: 0.17 * v * (1 - i * 0.12) }))
        break
      case 'up':
        squeak(t, 1700)
        break
      case 'save':
        ;[72, 76].forEach((m, i) => mallet(o, { t: t + i * 0.07, f: mtof(m), peak: 0.2 * v, send: 0.2 }))
        break
      case 'goal':
        ;[60, 64, 67, 72, 76, 79, 84].forEach((m, i) => mallet(o, { t: t + i * 0.09, f: mtof(m), peak: 0.32 * v, d: 0.5,
          send: 0.35 }))
    }
  }

  return {
    unlock() {
      if (shared) return
      if (!own) {
        own = new AudioContext()
        ownOut = { ctx: own, dest: own.destination }
      }
      if (own.state === 'suspended') void own.resume().catch(() => {})
    },
    play(s) {
      const o = outNow()
      if (!o) {
        seen = s.eventCount
        return
      }
      rolling(o, s)
      for (const e of s.events) if (e.n > seen) one(o, e)
      seen = s.eventCount
    },
    dispose() {
      rumble?.src.stop()
      rumble = null
      void own?.close().catch(() => {})
    },
  }
}
