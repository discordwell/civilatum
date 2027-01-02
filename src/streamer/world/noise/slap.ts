import { rng } from '../../../ui/audio/synth'
import { add, hiss, level, make, pass, push, ring, shape, TAU, trimmed, wave, type Mode, type Wave } from './dsp'
import { groundOf, THUNKS, UNDER_IDS, type Under } from './floors'
import { kept } from './shelf'

// Where his cheese is whole and in wax (Wheel.tab) nothing thunks. Once a turn the tab of its strip comes round and slaps the ground, as the sole of a beach shoe does: soft, dry and quick, and its tip a blink after the rest. On the same beat as the thunk, so the tune
// hangs on it as it did on that.

/** `wet`: on ground that stands in water, or as long as it drips itself. */
export const slapOn = (floor: Under, n: number, wet = false): Wave => { const take = ((n % THUNKS) + THUNKS) % THUNKS; return kept(`slap.${floor}.${take}${wet ? '.wet' : ''}`, () => slap(floor, take, wet)) }
function slap(floor: Under, n: number, wet: boolean): Wave {
  const f = groundOf(floor), dice = rng(n * 173 + UNDER_IDS.indexOf(floor) * 29 + 7), out = wave(0.3), soft = 1 - f.hard, tune = 0.94 + 0.12 * dice()
  /** One blow of something flat and limp: air goes out from under it. */
  const blow = (at: number, hz: number, gain: number): void => void add(out, shape(pass(hiss(0.07, dice), 'band', hz * tune, 1.05), (t) => Math.min(1, t * 900) * Math.exp(-t * (62 + 50 * f.hard))), at, gain)
  // What one hears of it through a telephone: higher on stone, a pat in the grass.
  const hz = (wet ? 520 : 620) + 700 * f.hard ** 1.3
  blow(0.001, hz, 1)
  blow(0.014 + 0.006 * dice(), hz * 1.28, 0.42)
  // The cheese behind it, a hand on a full belly.
  let a = 0
  add(out, make(0.12, (t) => ((a += (TAU * tune * (128 + 70 * Math.exp(-t * 60))) / 44100), Math.sin(a) * Math.min(1, t * 700) * Math.exp(-t * 34))), 0.001, 0.3)
  // What the ground says to it: a board is hollow, a flag hardly answers.
  add(out, ring(push(1.1 + 2 * soft, dice), f.struck.map(([h, t, g]) => [h * (0.98 + 0.04 * dice()), t * 0.7, g * 0.35] as Mode), 0.16), 0.001, 0.3 * f.hard + 0.1)
  // And it comes off again.
  add(out, shape(pass(hiss(0.03, dice), 'band', hz * 1.6, 1.3), (t) => Math.sin(Math.PI * Math.min(1, t / 0.03)) ** 2), 0.072 + 0.02 * dice(), 0.1)
  if (wet) for (let i = 0; i < 7; i++) {
    let p = 0
    const from = 700 + 1500 * dice(), sec = 0.018 + 0.02 * dice()
    add(out, make(sec, (t) => ((p += (TAU * from * (1 + 1.1 * (t / sec) ** 2)) / 44100), Math.sin(p) * Math.sin((Math.PI * t) / sec) ** 2)), 0.02 + 0.15 * dice() ** 1.5, 0.1 + 0.2 * dice())
  }
  return trimmed(level(out, -30 - 3 * soft + (f.thunk ?? 0) * 0.5 + (wet ? 1.5 : 0), 0.5))
}
