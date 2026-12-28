// What it sounds like: a heavy wheel on a hollow heap, a thunk you wait for, and small feet. Synthesised, nothing loaded.
import { mallet, mtof, noise, tone, type Out } from '../../ui/audio/synth'
import { gapAt } from './state'
import type { Moment, RollState } from './types'

export interface RollSound {
  /** Browsers open the audio only from a key or a click. */
  unlock(): void
  play(s: RollState, happened: readonly Moment[]): void
  dispose(): void
}

/** `shared` is the desk's games bus; without one it opens its own. */
export function createSound(shared?: () => Out | null, volume = 0.5): RollSound {
  let own: { ctx: AudioContext; dest: GainNode } | null = null
  let nextRumble = 0
  let nextStep = 0
  let slid = 0
  const out = (): Out | null => (shared ? shared() : own?.ctx.state === 'running' ? own : null)
  const squeak = (o: Out, t: number, f: number, k = 1): number =>
    tone(o, { t, f, to: f * 1.5, glide: 0.05, d: 0.09, a: 0.006, peak: 0.1 * k, type: 'triangle' })
  return {
    unlock() {
      if (shared) return
      if (!own) {
        const ctx = new AudioContext()
        const dest = ctx.createGain()
        dest.gain.value = volume
        const soft = ctx.createDynamicsCompressor()
        dest.connect(soft)
        soft.connect(ctx.destination)
        own = { ctx, dest }
      }
      if (own.ctx.state === 'suspended') void own.ctx.resume().catch(() => {})
    },
    play(s, happened) {
      const o = out()
      if (!o) return
      const t = o.ctx.currentTime + 0.005
      const fast = Math.abs(s.u)
      if (s.t < nextRumble - 1) nextRumble = nextStep = 0
      if (s.ground && fast > 0.4 && s.t >= nextRumble) {
        // The wheel: grains of low noise, closer together as it hurries.
        nextRumble = s.t + 0.07
        noise(o, { t, a: 0.03, d: 0.12, peak: 0.035 + fast * 0.016, lp: 170 + fast * 60 + 60 * Math.cos(gapAt(s)) })
      }
      if (s.ground && fast > 0.6 && s.t >= nextStep) {
        nextStep = s.t + Math.max(0.055, 0.42 / fast)
        noise(o, { t, d: 0.018, peak: 0.05, bp: 2400 + 500 * Math.sin(s.t * 90), q: 3 })
      }
      if (s.ground && Math.abs(s.lean) > 0.55 && s.t > slid) {
        slid = s.t + 0.13
        squeak(o, t, 1500 + 900 * Math.abs(s.lean), 0.6)
      }
      for (const m of happened) {
        const k = Math.min(1, m.size / 10)
        switch (m.kind) {
          case 'gap':
            tone(o, { t, f: 96, to: 52, glide: 0.06, d: 0.13, a: 0.002, peak: 0.16 + 0.05 * m.size })
            noise(o, { t, d: 0.03, peak: 0.14, bp: 620, q: 1.4 })
            break
          case 'jump':
            noise(o, { t, a: 0.01, d: 0.16, peak: 0.12, bp: 500, bpTo: 1500, q: 1 })
            tone(o, { t, f: 170, to: 330, glide: 0.12, d: 0.14, peak: 0.12, type: 'triangle' })
            break
          case 'thunk':
            tone(o, { t, f: 82, to: 40, glide: 0.1, d: 0.34, a: 0.002, peak: 0.7 })
            noise(o, { t, d: 0.06, peak: 0.4, lp: 900 })
            ;[0, 7, 12, 19].forEach((n, i) =>
              mallet(o, { t: t + 0.03 + i * 0.045, f: mtof(67 + n), peak: 0.13, send: 0.25 }),
            )
            break
          case 'land':
            tone(o, { t, f: 120, to: 44, glide: 0.08, d: 0.18, a: 0.002, peak: 0.12 + 0.5 * k })
            noise(o, { t, d: 0.09, peak: 0.1 + 0.25 * k, lp: 700 })
            break
          case 'boing':
            tone(o, { t, f: 130, to: 420, glide: 0.2, d: 0.4, a: 0.005, peak: 0.3, type: 'triangle', vib: [17, 1.6] })
            break
          case 'honk':
            for (const f of [330, 392])
              tone(o, { t, f, d: 0.12, hold: 0.12, a: 0.01, peak: 0.1, type: 'square', lp: 1700 })
            tone(o, { t, f: 100, to: 50, d: 0.2, peak: 0.4 })
            break
          case 'bonk':
          case 'cone':
            mallet(o, { t, f: m.kind === 'cone' ? 420 : 170, d: 0.16, peak: 0.3 })
            break
          case 'splash':
            noise(o, { t, a: 0.01, d: 0.7, peak: 0.45, bp: 1700, bpTo: 420, q: 0.8, send: 0.2 })
            break
          case 'bounce':
            tone(o, { t, f: 210 - 90 * k, to: 80, d: 0.12, peak: 0.12 + 0.35 * k, type: 'triangle' })
            squeak(o, t + 0.02, 1100 + 500 * Math.sin(m.t * 40))
            break
          case 'mount':
            tone(o, { t, f: 300, to: 620, glide: 0.16, d: 0.2, peak: 0.1, type: 'triangle' })
            break
          case 'save':
            ;[72, 76, 79].forEach((n, i) => mallet(o, { t: t + i * 0.06, f: mtof(n), peak: 0.12, send: 0.2 }))
            break
          case 'fall':
            if (m.size > 3)
              tone(o, { t, f: 392, to: 165, glide: 0.5, d: 0.6, peak: 0.12, type: 'triangle', vib: [6, 0.6] })
            break
          case 'goal':
            ;[60, 64, 67, 72, 76, 79, 84].forEach((n, i) =>
              mallet(o, { t: t + i * 0.09, f: mtof(n), d: 0.7, peak: 0.2, send: 0.4 }),
            )
            break
          default:
        }
      }
    },
    dispose() {
      void own?.ctx.close().catch(() => {})
      own = null
    },
  }
}
