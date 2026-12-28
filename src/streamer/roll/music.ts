import { TAU } from './math'
import type { State } from './types'

// The wheel cranks the music: one turn of the cheese is a bar of four beats, and the thunk is its first. Slower wheel, slower
// tune; standing, silence; in the air it holds its note; in a fall it runs down. Feel.crank off, it plays on at 150 beats a
// minute whatever he does. A plain music box until the real one is written.

/** Two bars to a line, eight steps a bar, as half tones over middle C; null is a rest. */
const TUNE = [
  [12, null, 16, 19, 16, null, 19, null], [17, null, 21, 24, 21, null, 17, null],
  [19, null, 23, 26, 23, null, 19, 17], [16, null, 12, null, 14, 16, 12, null],
]
const BASS = [0, 5, 7, 0]

export function music() {
  let last = -1
  let clock = 0
  let run = 0

  function pluck(ctx: AudioContext, half: number, level: number, long: number, wave: OscillatorType) {
    const at = ctx.currentTime
    const note = ctx.createOscillator()
    const volume = ctx.createGain()
    note.type = wave
    note.frequency.value = 261.63 * 2 ** (half / 12)
    volume.gain.setValueAtTime(0, at)
    volume.gain.linearRampToValueAtTime(level, at + 0.005)
    volume.gain.exponentialRampToValueAtTime(0.0001, at + long)
    note.connect(volume).connect(ctx.destination)
    note.start(at)
    note.stop(at + long)
  }

  return {
    tick(s: State, ctx: AudioContext | undefined) {
      clock++
      // The bar in eighths: by the wheel, or by the clock.
      run = s.fall ? Math.max(0, run - 0.012) : Math.min(1, run + 0.05)
      const bars = s.feel.crank ? s.angle / TAU : clock / 96
      const step = Math.floor(bars * 8 + 0.0001)
      if (step === last || !ctx || ctx.state !== 'running' || s.menu) return
      const on = last >= 0 && step > last
      last = step
      if (!on || s.goal || (s.feel.crank && s.fall)) return
      const bar = ((Math.floor(step / 8) % 4) + 4) % 4
      const i = ((step % 8) + 8) % 8
      const half = TUNE[bar][i]
      const low = s.fall ? -7 * (1 - run) : 0
      // While the wheel is in the air the tune holds: only the box goes on, softly.
      if (half !== null) pluck(ctx, half + low, s.air ? 0.03 : 0.055, 0.42, 'triangle')
      if (!s.air && i % 4 === 0) pluck(ctx, BASS[bar] - 12 + (i ? 7 : 0) + low, 0.075, 0.3, 'sine')
    },
  }
}
