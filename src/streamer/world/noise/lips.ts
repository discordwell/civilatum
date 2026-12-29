import { mtof } from '../../../ui/audio/synth'
import { clamp } from '../../deadwatch/ending/mesh'
import type { Sounds } from '../types'
import { level, RATE, wave, type Wave } from './dsp'
import { mod } from './band'
import { gears, type Gears } from './gears'
import type { Held, Mixer, Voice } from './mixer'
import { say } from './mouth'
import { kept } from './shelf'
import { word, WORDS, type Word } from './words'
import { BAR, held, PARTS } from './tune'

// CAR GAME (1) has no sounds yet, so he makes them all, and he has one mouth: never more than one of them at a time. The
// motor stops for a "bonk" and goes on after it. When a lot happens at once he has to hurry, and then he gasps, and for a
// moment there is nothing. A motor that has nothing to do begins to sing the tune; one that stands still, he hums it.

/** The note a motor is written down at. */
const IDLE = 196

/** "Brrrr", round and round: a whole number of flutters in it, and of swings of his throat. */
export const brr = (): Wave => kept('lips.brr', () => {
  const [sec, seam] = [1, 0.05]
  const w = say('B:1250', { pitch: [[0, IDLE], [1, IDLE]], size: 1.38, tight: 0.55, breath: 0.08, flutter: 24, seed: 4 })
  const out = wave(sec)
  const n = out.length
  const from = Math.round(0.12 * RATE)
  for (let i = 0; i < n; i++) {
    const u = Math.min(1, i / (seam * RATE))
    out[i] = w[from + i] * Math.sqrt(u) + (u < 1 ? w[from + n + i] * Math.sqrt(1 - u) : 0)
  }
  return level(out, -24, 0.5)
})
/** One "doo" of the tune, sung through the nose. */
export const doo = (i: number): Wave => kept(`lips.doo.${i % 3}`, () =>
  level(say(['d u:300', 'd u:240 m:60', 'd a:300'][i % 3], { pitch: [[0, 380], [0.2, 392], [1, 388]], size: 1.38, tight: 0.45, breath: 0.07, shake: [5.8, 30], seed: (i % 3) + 1 }), -28, 0.4))
/** "Bob." Forty boxes are as many of them as he can get out. */
export const bob = (i: number): Wave => kept(`lips.bob.${i % 3}`, () =>
  level(say('b O:46 b:26', { pitch: [[0, 330 + 45 * (i % 3)], [1, 290 + 30 * (i % 3)]], size: 1.38, tight: 0.5, seed: (i % 3) + 3 }), -24, 0.45))

/** What a game's rules say his mouth does (games/carGame/mouth.ts): then the ear says exactly the word that stands beside his head. */
export type Spoken = NonNullable<Sounds['mouth']>
/** Their words, where mine have another name. */
const OTHER: Record<string, Word> = { air: 'gasp', erk: 'eerk', horn: 'meep', beep: 'beeeep', tada: 'tadaa', whistle: 'neeow' }

/** Nothing has happened for a while, so the motor is the tune, every note anew: "brrm, brrm brrm". */
function sings(steady: number): [hz: number, loud: number] | null {
  if (steady < 2.6) return null
  const at = (steady - 2.6) / 0.098
  const [b, i] = [mod(Math.floor(at / BAR), 8), mod(at, BAR)]
  let e = Math.floor(i / 2)
  while (e > 0 && PARTS.A[b].line[e] === null) e--
  const m = PARTS.A[b].line[e]
  return m === null ? null : [mtof(m - 12), i - e * 2 < 0.5 ? 0.25 : 1]
}

export interface Lips {
  /** Every frame, where the rules know what he says: `at` is when a tick of theirs is heard. */
  follow(m: Spoken, t: number, dt: number, v: number, at: (tick: number) => number): void
  hush(t: number): void
}

export function lips(mx: Mixer): Lips {
  const gear: Gears = gears('card')
  let engine: Held | null = null
  let now: Voice | null = null
  /** Until when his mouth is full, and how many boxes have been in it. */
  let busy = 0
  let boxes = 0
  /** For how long nothing has happened, but that he drives and has to breathe. */
  let steady = 0
  /** The last word that was said. */
  let heard = -1
  return {
    follow(m, t, dt, v, at) {
      if (m.kind === 'motor') {
        const g = gear.at(Math.abs(v), 1, 0, dt)
        engine ??= mx.hold(brr(), t, 'mouth')
        const begins = m.tick !== heard
        if (begins) now?.end(t, 0.008)
        heard = m.tick
        // The tune goes on where it would be by now, whatever a breath took out of it.
        steady = g.gear === gear.last ? steady + dt : 0
        const [hz, dip] = sings(steady) ?? [150 + 235 * g.turns, 1]
        engine.rate.setTargetAtTime(hz / IDLE, t, 0.03)
        // A new gear is a new "b".
        engine.gain(begins ? 0 : (0.4 + 0.6 * m.loud) * dip, t, begins ? 0.004 : 0.014)
        return
      }
      steady = m.kind === 'air' && steady ? steady + dt : 0
      if (m.kind !== 'box') engine?.gain(0, t, 0.006)
      if (m.kind === 'box') {
        // One long word, as long as there are boxes in it; the last one a little late.
        if (m.tick !== heard) boxes = 0
        heard = m.tick
        const left = m.till - 14 - (t - at(m.tick)) * 60 - m.tick
        if (t >= busy && (left > 0 || !boxes)) bobs(boxes++, t, 1.05 + Math.min(0.45, boxes * 0.04), 0.7 + 0.3 * m.loud), (busy -= 0.03)
        else if (t >= busy && boxes > 2 && boxes < 99) bobs(boxes, t + 0.09, 0.86), (boxes = 99)
        return
      }
      if (m.tick === heard) return
      heard = m.tick
      if (m.kind === 'hum') {
        // "Dum di dum": four eighths of the tune, further on each time.
        engine?.gain(0, t, 0.01)
        const line = PARTS.A[mod(Math.floor(m.many / 2), 8)].line
        for (let e = 0; e < 4; e++) {
          const key = line[e + (m.many % 2) * 4]
          if (key !== null) mx.play(doo(e), at(m.tick) + e * 0.24, { kind: 'mouth', rate: mtof(key - 12) / 390, gain: 0.7, hold: 0.24 * held(line, e) })
        }
        return
      }
      const id = (OTHER[m.kind] ?? m.kind) as Word
      now?.end(t, 0.008)
      now = id in WORDS ? mx.play(word(id, m.many + m.tick), Math.max(t, at(m.tick)), { kind: 'mouth', gain: 0.6 + 0.4 * m.loud, weight: 5 }) : null
    },
    hush(t) {
      heard = -1
      engine?.end(t)
      engine = null
      now?.end(t, 0.01)
      now = null
      boxes = busy = steady = 0
    },
  }
  function bobs(n: number, t: number, rate: number, gain = 1) {
    const w = bob(n)
    engine?.gain(0, t, 0.006)
    now?.end(t, 0.008)
    now = mx.play(w, t, { kind: 'mouth', rate, weight: 5, gain })
    busy = t + w.length / RATE / rate
  }
}
