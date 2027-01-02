import type { Out } from '../../../ui/audio/synth'
import type { Sounds } from '../types'
import { air as breaths } from './air'
import { alpEar } from './alp'
import { always } from './always'
import type { Band } from './band'
import type { Beeper } from './beeps'
import { hooves, tyres, type Engine } from './engines'
import type { Lips } from './lips'
import { mixer, type Mixer } from './mixer'
import { rolling } from './rolling'

// The desk of the ear (ear.ts): everybody who can sound, and what all of them go through together on their way out.

export type BandId = NonNullable<Sounds['band']>
/** What brings the whole island to -16 LUFS on the desk's bus. */
const LOUD = 1.5
/** Seconds without a picture after which it falls silent by itself, on the audio clock: a page that stands still cannot say so, and what is held then stood on as one frozen tone. */
const ALONE = 0.35
/** Straight up to a half, and never over three quarters: after the desk's own limiter that is 1 dB under full. */
function ceiling(): Float32Array<ArrayBuffer> {
  const c = new Float32Array(new ArrayBuffer(4096 * 4))
  for (let i = 0; i < c.length; i++) {
    const x = (i / (c.length - 1)) * 2 - 1
    const a = Math.abs(x)
    c[i] = a <= 0.5 ? x : Math.sign(x) * (0.5 + 0.22 * Math.tanh((a - 0.5) / 0.22))
  }
  return c
}

/** Everything that hangs on one place where sound goes in. */
export interface Rig {
  dest: AudioNode
  mx: Mixer
  gain: GainNode
  dull: BiquadFilterNode
  /** Somebody looks in: it goes on sounding. And: nothing moves any more, and nobody is to hear it. */
  awake(now: number): void
  asleep(now: number): void
  /** The hand on all of it, and its top: less of both in a car. */
  hand(car: boolean, t: number): void
  roll: ReturnType<typeof rolling>
  /** The same under a cheese in wax: no edge in it. */
  wax: ReturnType<typeof rolling>
  tyre: ReturnType<typeof rolling>
  skids: ReturnType<typeof tyres>
  walk: ReturnType<typeof hooves>
  always: ReturnType<typeof always>
  air: ReturnType<typeof breaths>
  mouth: Lips | null
  beeper: Beeper | null
  engine: { model: string; it: Engine } | null
  others: Map<string, Engine>
  /** What belongs to the alp, once he is there. */
  alp: ReturnType<typeof alpEar> | null
  band: { id: BandId; it: Band | null }
}
export function rig({ ctx, dest }: Out): Rig {
  const gain = ctx.createGain()
  const dull = ctx.createBiquadFilter()
  dull.frequency.value = 20000
  // All of it once through one pair of hands: what is loud a little less, and then all of it as loud as other games are.
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -26
  glue.knee.value = 12
  glue.ratio.value = 2.2
  glue.attack.value = 0.006
  glue.release.value = 0.2
  const loud = ctx.createGain()
  loud.gain.value = LOUD
  const top = ctx.createWaveShaper()
  top.curve = ceiling()
  top.oversample = '2x'
  // Two thousand little hisses of a tyre are not to be lifted out of the quiet: a car has less of that hand on it (see `car`), and a softer top.
  const air = ctx.createBiquadFilter()
  air.type = 'highshelf'
  air.frequency.value = 2600
  const door = ctx.createGain()
  dull.connect(gain).connect(air).connect(glue).connect(loud).connect(top).connect(door).connect(dest)
  /** From when on it shuts. */
  let shuts = Infinity
  const mx = mixer({ ctx, dest: dull })
  return {
    dest, mx, gain, dull,
    awake(now) {
      // Open with every picture, not only with the first: two of them can come at one and the same time of the audio clock, and the second cancels what the first has said.
      door.gain.cancelScheduledValues(now)
      door.gain.setTargetAtTime(1, now, 0.015)
      door.gain.setTargetAtTime(0, (shuts = now + ALONE), 0.04)
    },
    asleep(now) {
      if (now >= shuts) return
      door.gain.cancelScheduledValues(now)
      door.gain.setTargetAtTime(0, (shuts = now), 0.025)
    },
    hand(car, t) {
      glue.ratio.setTargetAtTime(car ? 1.6 : 2.2, t, 0.1)
      air.gain.setTargetAtTime(car ? -3 : 0, t, 0.1)
      loud.gain.setTargetAtTime(car ? 1.35 * LOUD : LOUD, t, 0.1)
    },
    roll: rolling(mx), wax: rolling(mx, 2600), tyre: rolling(mx, 1500), skids: tyres(mx), walk: hooves(mx), always: always(mx), air: breaths(mx), mouth: null, beeper: null, engine: null,
    others: new Map(), alp: null, band: { id: 'none', it: null },
  }
}
