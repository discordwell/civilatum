// What the baths sound like: everything twice, because of the tiles. Strokes, splashes, a drip, and a whistle.
import { noise, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import { drowns } from './bodies'
import type { DeadwatchEvent, DeadwatchState } from './engine'

/** Where a point sounds from: left to right, and how loud over the distance. */
type From = (s: DeadwatchState, x: number, z: number) => { pan: number; near: number }

const dice = (): number => Math.random()

export function splash(o: Out, t: number, pan: number, peak: number, big = false): void {
  noise(o, { t, a: 0.012, d: big ? 0.55 : 0.24, peak, bp: big ? 700 : 1100, bpTo: big ? 2400 : 1900, q: 0.7, pan, send: 0.5 })
  if (big) tone(o, { t, f: 150, to: 62, glide: 0.2, d: 0.28, peak: peak * 0.7, pan, send: 0.4 })
}

/** A pea in a whistle. */
export function whistle(o: Out, t: number, sec: number): void {
  for (const f of [2350, 2410]) tone(o, { t, f, a: 0.02, hold: sec, d: 0.08, peak: 0.14, type: 'triangle', vib: [34, 90], send: 0.6 })
  noise(o, { t, a: 0.02, hold: sec, d: 0.08, peak: 0.05, bp: 2400, q: 4, send: 0.4 })
}

export function createBathSound(from: From): { play(o: Out, t: number, events: readonly DeadwatchEvent[], s: DeadwatchState): void } {
  let drip = 0
  /** Each swimmer's strokes heard so far. */
  const heard = new Map<number, number>()
  return {
    play(o, t, events, s) {
      if (!s.pool) return
      if (s.t >= drip || drip - s.t > 6) {
        if (drip > 0) tone(o, { t, f: 900 + 500 * dice(), to: 1700 + 600 * dice(), glide: 0.05, d: 0.09, a: 0.001, peak: 0.07, pan: 1.4 * (dice() - 0.5), send: 0.9 })
        drip = s.t + 1.2 + 2.6 * dice()
      }
      for (const g of s.ghouls) {
        if (g.act !== 'swim') continue
        const n = Math.floor((g.gait * (g.kind === 'runner' ? 3 : 4)) / (2 * Math.PI))
        if (heard.get(g.id) === n) continue
        heard.set(g.id, n)
        const { pan, near } = from(s, g.x, g.z)
        splash(o, t, pan, 0.05 + 0.2 * near)
      }
      if (heard.size > 60) heard.clear()
      for (const e of events)
        switch (e.type) {
          case 'shot': {
            const wet = e.hits.filter((h) => h.kind === 'water')
            if (!wet[0]) break
            const { pan, near } = from(s, wet[0].at.x, wet[0].at.z)
            // Plop, and for a load of shot a whole handful of them.
            splash(o, t + 0.03, pan, 0.16 + 0.4 * near, wet.length > 4)
            wet.slice(0, 4).forEach((_, i) => tone(o, { t: t + 0.04 + 0.035 * i, f: 260 + 70 * i, to: 640 + 120 * i, glide: 0.05, a: 0.003, d: 0.07, peak: 0.12 + 0.2 * near, pan, send: 0.4 }))
            break
          }
          case 'out': {
            const { pan, near } = from(s, e.at.x, e.at.z)
            splash(o, t, pan, 0.25 + 0.4 * near, true)
            break
          }
          case 'kill': {
            // Under, a few bubbles, and up come his legs.
            const g = s.corpses.find((x) => x.id === e.id)
            if (!g || !drowns(g)) break
            const { pan, near } = from(s, g.x, g.z)
            splash(o, t + 0.04, pan, 0.3 + 0.5 * near, true)
            ;[0.42, 0.55, 0.66, 0.74].forEach((at, i) => tone(o, { t: t + at, f: 170 + 60 * i, to: 330 + 90 * i, glide: 0.07, a: 0.004, d: 0.08, peak: 0.12 + 0.22 * near, pan, send: 0.5 }))
            splash(o, t + 0.95, pan, 0.12 + 0.25 * near)
            break
          }
          case 'duck': {
            // Rubber, with a hole in it: in, and out again; and it lands.
            const { pan, near } = from(s, e.at.x, e.at.z), loud = 0.2 + 0.35 * near
            tone(o, { t: t + 0.03, f: 760, to: 1900, glide: 0.07, a: 0.004, d: 0.09, peak: loud, type: 'square', lp: 3400, pan, send: 0.5 })
            tone(o, { t: t + 0.15, f: 1750, to: 620, glide: 0.16, a: 0.006, d: 0.2, peak: loud * 0.8, type: 'square', lp: 2600, pan, send: 0.6 })
            splash(o, t + 0.84, pan, 0.12 + 0.2 * near)
            break
          }
          case 'whistle':
            whistle(o, t, 0.22)
            whistle(o, t + 0.4, 0.75)
            break
          case 'slip':
            tone(o, { t, f: 620, to: 1500, glide: 0.16, a: 0.01, d: 0.2, peak: 0.16, type: 'sawtooth', lp: 2600, send: 0.4 })
            tone(o, { t: t + 0.42, f: 120, to: 44, d: 0.24, peak: 0.5, send: 0.3 })
            noise(o, { t: t + 0.42, d: 0.2, peak: 0.3, lp: 700, send: 0.4 })
            whistle(o, t + 0.55, 0.16)
            break
          default:
            break
        }
    },
  }
}
