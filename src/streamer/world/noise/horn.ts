import { mtof } from '../../../ui/audio/synth'
import { add, drive, env, level, make, pass, shape, TAU, RATE, wave, type Wave } from './dsp'

const horns = new Map<string, Wave>()
/** A horn: one plate for each note, and all of them a little out. */
export function honk(notes: readonly number[]): Wave {
  const key = notes.join()
  let w = horns.get(key)
  if (w) return w
  w = wave(0.42)
  for (const [i, m] of notes.entries()) {
    let p = 0
    const hz = mtof(m) * (1 + 0.006 * (i - 1))
    add(w, make(0.42, (t) => {
      p = (p + (hz * (1 - 0.05 * Math.exp(-t * 60))) / RATE) % 1
      return (p < 0.36 ? 1 : -0.56) + 0.2 * Math.sin(TAU * p * 7)
    }), 0, 0.5)
  }
  const mouth = add(add(pass(w, 'band', 1050, 1.8), pass(w, 'band', 2300, 2), 0, 0.8), w, 0, 0.12)
  // Beep, and beep.
  w = level(shape(drive(mouth, 1.6), (t) => env(0.008, 0.09, 0.03)(t) + env(0.008, 0.2, 0.05)(Math.max(0, t - 0.16)) * (t > 0.16 ? 1 : 0)), -23, 0.4)
  horns.set(key, w)
  return w
}
