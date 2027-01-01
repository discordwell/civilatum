import { rng } from '../../../ui/audio/synth'
import { clamp } from '../../deadwatch/ending/mesh'
import type { Car } from '../types'
import { add, hiss, level, make, pass, push, RATE, TAU, wave, type Wave } from './dsp'
import { FLOORS, groundOf, type Under } from './floors'
import { gears, type Gears } from './gears'
import { knock } from './knocks'
import type { Held, Mixer } from './mixer'
import { kept } from './shelf'

// Motors. In a cylinder it goes bang so many times a turn, no two alike, and a pipe behind it rings at its own pitch: what
// one hears of the turning is the bangs, what one hears of the car is the pipe.

interface Motor {
  /** Bangs a second at full turns, and in which pattern of strength: this is what makes one limp. */
  bangs: number
  beat: readonly number[]
  /** How long a bang takes, in thousandths of a second, and how much of it is noise. */
  ms: number
  dirt: number
  /** How slow it idles, in parts of full turns. */
  idle: number
  pipe: readonly (readonly [hz: number, q: number, gain: number])[]
  /** What one hears of it without gas and with, Hz. */
  shut: number
  open: number
  gain: number
  /** Whatever else is loose in there, once every so many bangs. */
  loose?(dice: () => number, i: number): { w: Wave; gain: number } | null
}
const MOTORS: Record<'racer' | 'stunt' | 'family', Motor> = {
  // As small as its driver and as angry as a wasp in a tin.
  racer: {
    bangs: 232, beat: [1, 0.84], ms: 2.1, dirt: 0.12, idle: 0.24, pipe: [[410, 3, 1.2], [1180, 4, 1], [2450, 3.5, 0.6]], shut: 1500, open: 6500, gain: 1,
  },
  // Eight of them, and none in time with the next.
  stunt: {
    bangs: 236, beat: [1, 0.55, 0.86, 0.4, 0.95, 0.62, 0.5, 0.8], ms: 4.6, dirt: 0.22, idle: 0.15, pipe: [[92, 2.2, 1.6], [240, 2.4, 1.2], [760, 2, 0.6]], shut: 900, open: 4200, gain: 0.85,
  },
  // Four, one of which only comes when it wants to, and a belt that has something to say about it.
  family: {
    bangs: 118, beat: [1, 0.8, 0.92, 0.2], ms: 5.5, dirt: 0.25, idle: 0.24, pipe: [[118, 2.6, 1.5], [335, 3, 0.9], [890, 2.5, 0.4]], shut: 700, open: 2300, gain: 0.95,
    loose: (dice, i) => (i % 8 === 5 ? { w: chirp(2100 + 500 * dice()), gain: 0.07 } : i % 4 === 1 ? { w: push(0.7, dice, 0.6), gain: 2.6 * dice() } : null),
  },
}
function chirp(f: number): Wave {
  let p = 0
  return make(0.05, (t) => ((p += (TAU * f * (1 + 0.25 * (t / 0.05))) / RATE), Math.sin(p) * Math.sin((Math.PI * t) / 0.0502)))
}
/** So many turns of it, written down at half speed. */
const WRITTEN = 0.5
export const loopOf = (model: keyof typeof MOTORS): Wave => kept(`motor.${model}`, () => {
  const k = MOTORS[model]
  const dice = rng(model.length * 17)
  const gap = 1 / (k.bangs * WRITTEN)
  const n = k.beat.length * Math.max(6, Math.round(1.6 / gap / k.beat.length))
  const w = wave(n * gap)
  for (let i = 0; i < n; i++) {
    const g = k.beat[i % k.beat.length] * (0.92 + 0.16 * dice())
    // It pushes, and it sucks back.
    add(w, push(k.ms / WRITTEN, dice, k.dirt * 2), i * gap + gap * 0.025 * dice(), g, true)
    add(w, push((k.ms * 2.4) / WRITTEN, dice, 0.1), i * gap + (k.ms * 0.8) / WRITTEN / 1000, -g, true)
    const extra = k.loose?.(dice, i)
    if (extra) add(w, extra.w, i * gap, extra.gain * 0.05, true)
  }
  return level(w, -30, 0.9)
})

/** A tyre that slides sings: it holds, lets go and holds again, some hundred times a second. */
export const skid = (): Wave => kept('tyre.skid', () => {
  const dice = rng(23)
  const w = wave(2)
  let [p, q, f, g] = [0, 0, 1, 1]
  for (let i = 0; i < w.length; i++) {
    if (i % 220 === 0) (f = 1 + 0.07 * (dice() - 0.5)), (g = 1 + 0.08 * (dice() - 0.5))
    p = (p + (690 * f) / RATE) % 1
    q = (q + (873 * g) / RATE) % 1
    const [a, b] = [p < 0.82 ? p / 0.82 : (1 - p) / 0.18, q < 0.85 ? q / 0.85 : (1 - q) / 0.15]
    w[i] = (a - 0.5) * 0.6 + (b - 0.5) * 0.4 + (dice() - 0.5) * 0.12
  }
  const out = pass(pass(w, 'high', 500), 'band', 1700, 0.8)
  // Where it begins again nothing may jump.
  const seam = 2200
  for (let i = 0; i < seam; i++) out[i] = out[i] * (i / seam) + out[out.length - seam + i] * (1 - i / seam)
  return level(out.slice(0, out.length - seam), -24, 0.5)
})

export interface Engine {
  /** `loud` and `pan` for one that somebody else drives. */
  drive(c: Pick<Car, 'v' | 'air'>, gas: number, t: number, dt: number, loud?: number, pan?: number): void
  hush(t: number): void
}

export function engine(mx: Mixer, model: 'racer' | 'stunt' | 'family'): Engine {
  const k = MOTORS[model]
  const box: Gears = gears(model)
  const { ctx } = mx
  let voice: Held | null = null
  let lp: BiquadFilterNode | null = null
  let gasWas = 0
  let shifted = false
  let pops = 0
  return {
    drive(c, gas, t, dt, far = 1, pan = 0) {
      const g = box.at(Math.abs(c.v), gas, c.air / 60, dt)
      voice ??= mx.hold(loopOf(model), t, 'ground', (src) => {
        const sum = ctx.createGain()
        lp = ctx.createBiquadFilter()
        lp.frequency.value = k.shut
        const bare = ctx.createGain()
        bare.gain.value = 0.35
        src.connect(bare).connect(sum)
        for (const [hz, q, gain] of k.pipe) {
          const [band, much] = [ctx.createBiquadFilter(), ctx.createGain()]
          band.type = 'bandpass'
          band.frequency.value = hz
          band.Q.value = q
          much.gain.value = gain
          src.connect(band).connect(much).connect(sum)
        }
        return sum.connect(lp)
      })
      const turns = k.idle + (1 - k.idle) * g.turns
      // It never runs quite evenly.
      voice.rate.setTargetAtTime((turns / WRITTEN) * (1 + 0.009 * Math.sin(t * 5.3) + 0.007 * Math.sin(t * 13.1)), t, 0.025)
      lp!.frequency.setTargetAtTime(k.shut + (k.open - k.shut) * (gas ? 0.35 + 0.65 * g.turns : 0.25 * g.turns), t, 0.04)
      voice.pan(pan, t)
      voice.gain(1.5 * far * k.gain * (0.42 + 0.4 * g.turns + (gas ? 0.3 : 0)) * (g.shifts ? 0.45 : 1), t, 0.02)
      // What was not burnt goes off in the pipe.
      if (model !== 'racer' && gasWas && !gas && g.turns > 0.55) pops = model === 'stunt' ? 4 : 1
      if (model === 'family' && g.shifts && !shifted && Math.floor(t * 10) % 3 === 0) pops = 1
      if (pops && Math.floor(t * 60) % 5 === 0) {
        mx.play(knock(model === 'stunt' ? 'plank' : 'barrel', 1, pops), t, { kind: 'knock', gain: far * (0.35 + 0.12 * pops), rate: 0.5 + 0.1 * pops, low: 2400, weight: 0.3 })
        pops--
      }
      gasWas = gas
      shifted = g.shifts
    },
    hush(t) {
      voice?.end(t)
      voice = lp = null
    },
  }
}

/** The tyres, as long as they slide: on what is hard they sing, on what is loose they throw it about. */
export function tyres(mx: Mixer) {
  let song: Held | null = null
  let spray: Held | null = null
  return {
    slide(floor: Under, slip: number, v: number, t: number, pan = 0) {
      const k = clamp((Math.abs(slip) - 1.6) / 6) ** 0.7
      const hard = groundOf(floor).hard > 0.5 && floor !== 'ice'
      if (k > 0 && hard) song ??= mx.hold(skid(), t, 'ground')
      if (k > 0 && !hard) spray ??= mx.hold(kept('tyre.spray', () => level(pass(pass(hiss(1.7, rng(9)), 'high', 500), 'low', 5200), -28)), t, 'ground')
      if (song) {
        // The wider it goes the deeper it groans.
        song.rate.setTargetAtTime(1.12 - 0.3 * k + 0.12 * clamp(Math.abs(v) / 25), t, 0.05)
        song.gain(hard ? 0.62 * k : 0, t, 0.03)
        song.pan(pan, t)
        if (!hard || (!k && song.level === 0)) song.end(t), (song = null)
      }
      if (spray) {
        spray.gain(hard ? 0 : 0.8 * k, t, 0.05)
        if (hard || (!k && spray.level === 0)) spray.end(t), (spray = null)
      }
    },
    hush(t: number) {
      song?.end(t)
      spray?.end(t)
      song = spray = null
    },
  }
}

/** An ox and what he pulls: four hooves a stride, wood on wood, and a chain. */
export function hooves(mx: Mixer) {
  let way = 0
  let step = 0
  return {
    walk(c: Car, t: number, dt: number) {
      if (c.air) return 0
      way += Math.abs(c.v) * dt
      // A longer step the faster he goes.
      const each = 1.1 + 0.09 * Math.abs(c.v)
      if (way < each) return 0
      way -= each
      step++
      const hard = FLOORS[c.floor].hard
      mx.play(knock(hard > 0.5 ? 'plank' : 'sack', 0.5, step), t, { kind: 'ground', gain: 0.5, rate: [1.12, 0.94, 1.05, 0.88][step % 4] * (hard > 0.5 ? 1.5 : 1.25), pan: step % 2 ? 0.12 : -0.12, weight: 0.4 })
      if (step % 4 === 0) mx.play(knock('can', 0.1, step), t + 0.06, { kind: 'ground', gain: 0.5, rate: 1.5, weight: 0.2 })
      return step
    },
  }
}
