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
/** Seconds of motor in one breath. */
const BREATH = 5.2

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
const horn = (): Wave => kept('lips.horn', () => level(say('b i:1250', { pitch: [[0, 560], [1, 552]], size: 1.38, tight: 0.8 }), -24, 0.4))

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
  /** Something happens that somebody has to say. */
  tell(id: Word, t: number, weight?: number): void
  /** One more box. */
  box(t: number): void
  /** Every frame, where the rules know what he says: `at` is when a tick of theirs is heard. */
  follow(m: Spoken, t: number, dt: number, v: number, at: (tick: number) => number): void
  /** Every frame: how fast, whether he gives it gas, how far it slides, is he in the air. */
  drive(t: number, dt: number, v: number, gas: number, slip: number, air: number, stuck?: boolean): void
  hush(t: number): void
}

export function lips(mx: Mixer): Lips {
  const gear: Gears = gears('card')
  let engine: Held | null = null
  let now: Voice | null = null
  /** Until when his mouth is full, and what is still to be said. */
  let busy = 0
  let weighs = 0
  let queue: { id: Word; weight: number }[] = []
  let boxes = 0
  let said = 0
  let lungs = BREATH
  let steady = 0
  let song = 0
  let still = 0
  let slid = -9
  /** The last word of the rules' that was said. */
  let heard = -1
  let was = 0

  const mouth = (w: Wave, t: number, weight: number, rate = 1, gain = 1) => {
    engine?.gain(0, t, 0.006)
    now?.end(t, 0.008)
    now = mx.play(w, t, { kind: 'mouth', rate, weight: 5, gain })
    busy = t + w.length / RATE / rate
    weighs = weight
  }
  const gasp = (t: number) => {
    mouth(word('gasp', Math.floor(t * 3)), t + 0.02, 9)
    lungs = BREATH
    boxes = 0
    queue = []
  }
  return {
    tell(id, t, weight = 1) {
      if (t >= busy || weight > weighs) return mouth(word(id, Math.floor(t * 5)), t, weight)
      if (queue.length < 3 && !queue.some((q) => q.id === id)) queue.push({ id, weight })
    },
    box(t) {
      boxes = Math.min(14, boxes + 1)
      if (t >= busy) this.drive(t, 0, was, 0, 0, 0)
    },
    drive(t, dt, v, gas, slip, air, stuck = false) {
      was = v
      const speed = Math.abs(v)
      const g = gear.at(speed, gas, air, dt)
      if (t < busy) return
      weighs = 0
      if (boxes > 0) {
        // Faster and faster, and the last one by itself.
        said++
        const last = boxes === 1 && said > 3
        mouth(bob(said), t + (last ? 0.22 : 0), 3, last ? 0.86 : 1.05 + Math.min(0.5, said * 0.05))
        busy -= last ? 0 : 0.03
        lungs -= 0.4
        if (--boxes === 0) {
          if (said > 6) lungs = 0
          said = 0
        }
        return
      }
      const next = queue.shift()
      if (next) return mouth(word(next.id, Math.floor(t * 5)), t, next.weight, 1.18)
      if (lungs <= 0) return gasp(t)
      if (stuck) return tellHorn(t)
      if (slip > 3.5 && t - slid > 0.9) {
        slid = t
        lungs -= 0.6
        return mouth(word(speed > 12 ? 'eerk' : 'skrrt', Math.floor(t * 5)), t, 2)
      }
      if (speed < 0.6 && !gas) {
        engine?.gain(0, t, 0.03)
        still += dt
        steady = 0
        lungs = Math.min(BREATH, lungs + dt * 2)
        // Nobody drives, so he hums what he has in his head.
        if (still > 1.4) {
          const each = 0.24
          const k = Math.floor((still - 1.4) / each)
          if (k !== song) {
            song = k
            const [b, e] = [mod(Math.floor(k / 8), 8), mod(k, 8)]
            const m = PARTS.A[b].line[e]
            if (m !== null) mouth(doo(k), t, 0.5, mtof(m - 12) / 390, 0.55), (busy = t + each * 0.8 * held(PARTS.A[b].line, e))
          }
        }
        return
      }
      still = 0
      // He drives. The voice goes up with the motor; after three seconds in which nothing has happened it is the tune.
      const begins = !engine || engine.level === 0
      engine ??= mx.hold(brr(), t, 'mouth')
      steady = g.gear === gear.last && gas > 0 && !air ? steady + dt : 0
      lungs -= dt * (0.8 + 0.4 * clamp(speed / 18))
      let hz = 150 + 235 * g.turns
      let dip = g.shifts ? 0.25 : 1
      const note = sings(steady)
      if (note) [hz, dip] = note
      if (air > 0.15) hz *= 1.25
      engine.rate.setTargetAtTime(hz / IDLE, t, begins ? 0.001 : 0.03)
      engine.gain((0.55 + 0.45 * clamp(speed / 14)) * (gas ? 1 : 0.6) * dip, t, begins ? 0.025 : 0.014)
      if (g.shifts) lungs -= 0.15
    },
    follow(m, t, dt, v, at) {
      if (m.kind === 'motor') {
        const g = gear.at(Math.abs(v), 1, 0, dt)
        engine ??= mx.hold(brr(), t, 'mouth')
        const begins = m.tick !== heard
        if (begins) now?.end(t, 0.008)
        heard = m.tick
        const [hz, dip] = (g.gear === gear.last && sings(t - at(m.tick))) || [150 + 235 * g.turns, 1]
        engine.rate.setTargetAtTime(hz / IDLE, t, 0.03)
        // A new gear is a new "b".
        engine.gain(begins ? 0 : (0.4 + 0.6 * m.loud) * dip, t, begins ? 0.004 : 0.014)
        return
      }
      if (m.kind !== 'box') engine?.gain(0, t, 0.006)
      if (m.kind === 'box') {
        // One long word, as long as there are boxes in it; the last one a little late.
        if (m.tick !== heard) boxes = 0
        heard = m.tick
        const left = m.till - 14 - (t - at(m.tick)) * 60 - m.tick
        if (t >= busy && (left > 0 || !boxes)) mouth(bob(boxes++), t, 3, 1.05 + Math.min(0.45, boxes * 0.04), 0.7 + 0.3 * m.loud), (busy -= 0.03)
        else if (t >= busy && boxes > 2 && boxes < 99) mouth(bob(boxes), t + 0.09, 3, 0.86), (boxes = 99)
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
      queue = []
      boxes = busy = still = steady = 0
    },
  }
  /** The horn hangs: "beeeeeeep", and so there is nothing else. */
  function tellHorn(t: number) {
    lungs -= 1.3
    mouth(horn(), t, 4)
  }
}
