// What the citizens' office sounds like: flaps that rattle and a bell, forty throats that hope and are disappointed, shutters,
// and somebody on the tips of his toes.
import { bell, mallet, mtof, noise, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import type { DeadwatchEvent, DeadwatchState } from './engine'
import { CLAP_SEC, FLIP_SEC } from './queue'

/** Where a point sounds from: left to right, and how loud over the distance. */
type From = (s: DeadwatchState, x: number, z: number) => { pan: number; near: number }

const dice = (): number => Math.random()

/** Many throats at once: `f` their middle, from one pitch to another. */
function crowd(o: Out, t: number, n: number, f: number, to: number, d: number, peak: number, lp = 620): void {
  for (let i = 0; i < n; i++) {
    const k = 0.72 + 0.62 * dice()
    const at = t + 0.16 * dice()
    tone(o, { t: at, f: f * k, to: to * k, glide: d, a: 0.07 + 0.05 * dice(), d: d * (0.8 + 0.4 * dice()), peak: peak / Math.sqrt(n), type: 'sawtooth', lp: lp * (0.8 + 0.5 * dice()), pan: 1.5 * (dice() - 0.5), vib: [4 + 3 * dice(), 0.3], send: 0.35 })
  }
}

function rattle(o: Out, t: number, sec: number, every: number, peak: number, bp: number, pan = 0): void {
  for (let at = 0; at < sec; at += every * (0.8 + 0.4 * dice())) noise(o, { t: t + at, d: 0.03, peak: peak * (0.6 + 0.4 * dice()), bp: bp * (0.85 + 0.3 * dice()), q: 2.2, pan, send: 0.12 })
}

/** The front desk's bell: struck once, and it takes its time. */
function ding(o: Out, t: number): void {
  bell(o, { t, f: 1318, ratio: 2.41, index: 0.7, d: 1.7, peak: 0.2, send: 0.35 })
  bell(o, { t, f: 2637, ratio: 1.5, index: 0.3, d: 0.7, peak: 0.07, send: 0.35 })
}

export interface OfficeSound {
  play(o: Out, t: number, events: readonly DeadwatchEvent[], s: DeadwatchState): void
}

export function createOfficeSound(from: From): OfficeSound {
  let toe = 0
  let step = 0
  let cough = 0
  return {
    play(o, t, events, s) {
      const q = s.queue
      if (!q) return
      // The shutter goes up in the count-in: the match has no event for a second that is not a step of it.
      if (s.phase === 'intro' && s.t >= q.openAt && s.t - 1 / 60 < q.openAt) shutter(o, t, 0)
      const sly = q.sly && s.ghouls.find((g) => g.id === q.sly!.id)
      if (sly && s.t >= toe) {
        toe = s.t + 0.34
        const { pan, near } = from(s, sly.x, sly.z)
        mallet(o, { t, f: mtof([52, 55, 53, 56, 54, 57, 55, 58][step++ % 8]!), peak: 0.1 + 0.3 * near, d: 0.16, pan, send: 0.2 })
      } else if (!sly) step = 0
      // It is so quiet that one hears who has a cold.
      if (s.t >= cough) {
        if (cough > 0 && s.ghouls.length === 0 && q.waiting.length > 0) {
          const g = q.waiting[Math.floor(dice() * q.waiting.length)]!
          const { pan, near } = from(s, g.x, g.z)
          for (const at of dice() < 0.5 ? [0, 0.19] : [0]) noise(o, { t: t + at, a: 0.006, d: 0.11, peak: 0.2 + 0.4 * near, bp: 520 + 300 * g.look, q: 1.4, pan, send: 0.45 })
        }
        cough = s.t + 3 + 5 * dice()
      } else if (cough - s.t > 9) cough = 0
      for (const e of events)
        switch (e.type) {
          case 'board':
            rattle(o, t, FLIP_SEC * 0.96, 0.028, 0.24, 2300)
            if (!e.ding) break
            ding(o, t + FLIP_SEC)
            // Thirty-nine tickets that say something else.
            noise(o, { t: t + FLIP_SEC + 1.55, a: 0.25, d: 0.75, peak: 0.13, bp: 620, bpTo: 330, q: 0.9, send: 0.4 })
            crowd(o, t + FLIP_SEC + 1.6, 4, 118, 76, 0.7, 0.13)
            break
          case 'filed': {
            const { pan, near } = from(s, e.at.x, e.at.z)
            noise(o, { t: t + 0.02, d: 0.07, peak: 0.8, lp: 900, lpTo: 260, pan })
            // Tut.
            for (const at of [0.42, 0.62]) noise(o, { t: t + at, a: 0.001, d: 0.022, peak: 0.25 + 0.4 * near, bp: 3400, q: 3, pan })
            break
          }
          case 'sly':
            if (e.what === 'seen') {
              crowd(o, t, 9, 165, 235, 0.32, 0.5, 1300)
              crowd(o, t + 0.34, 8, 190, 110, 0.9, 0.34, 1000)
            } else if (e.what === 'caught') {
              crowd(o, t + 0.15, 5, 120, 165, 0.4, 0.22)
              // Hands without much on them.
              for (let i = 0; i < 70; i++) {
                const u = dice()
                noise(o, { t: t + 0.35 + (CLAP_SEC - 0.2) * u, d: 0.028, peak: 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.4 + 0.12)) ** 0.5, bp: 700 + 700 * dice(), q: 1.3, pan: 1.6 * (dice() - 0.5), send: 0.25 })
              }
            }
            break
          case 'lunch':
            for (const pan of [-0.8, -0.4, 0.4, 0.8]) shutter(o, t + 0.08 * dice(), pan)
            for (const at of [0, 0.28, 0.56]) ding(o, t + 0.5 + at)
            crowd(o, t + 0.9, 9, 130, 210, 0.9, 0.42, 1100)
            break
          case 'cleared':
            noise(o, { t: t + 0.3, a: 0.2, d: 0.9, peak: 0.1, bp: 400, q: 0.8, send: 0.3 })
            rattle(o, t + 0.6, 2.6, 0.13, 0.12, 480)
            break
          case 'spawn': {
            const g = s.ghouls.find((x) => x.id === e.id)
            if (!g || e.opening >= 0) break
            const { pan, near } = from(s, g.x, g.z)
            // The bench, and then his knees.
            tone(o, { t: t + 0.25, f: 210, to: 330, glide: 0.3, a: 0.05, d: 0.3, peak: 0.07 + 0.16 * near, type: 'sawtooth', lp: 900, pan, vib: [17, 1.4], send: 0.3 })
            for (const at of [0.55, 0.66, 0.74]) noise(o, { t: t + at, a: 0.001, d: 0.02, peak: 0.12 + 0.3 * near, bp: 1900, q: 2.5, pan, send: 0.2 })
            break
          }
          default:
            break
        }
    },
  }
}

function shutter(o: Out, t: number, pan: number): void {
  rattle(o, t, 0.8, 0.036, 0.3, 1150, pan)
  noise(o, { t, a: 0.05, hold: 0.5, d: 0.3, peak: 0.12, bp: 320, bpTo: 620, q: 0.8, pan, send: 0.3 })
  noise(o, { t: t + 0.8, d: 0.12, peak: 0.45, lp: 500, lpTo: 140, pan, send: 0.3 })
}
