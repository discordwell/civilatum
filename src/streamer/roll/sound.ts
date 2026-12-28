import type { Moment, State } from './types'

// Short decaying impacts. A falling pitch and the little delayed knock are the heavy end of the cheese.
export function sound() {
  let ctx: AudioContext | undefined
  function wake() {
    if (!window.AudioContext) return
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  }

  function hit(hz: number, end: number, duration: number, level: number, delay = 0, wave: OscillatorType = 'sine') {
    if (!ctx || ctx.state !== 'running') return
    const at = ctx.currentTime + delay
    const note = ctx.createOscillator()
    const volume = ctx.createGain()
    note.type = wave
    note.frequency.setValueAtTime(hz, at)
    note.frequency.exponentialRampToValueAtTime(end, at + duration * 0.79)
    volume.gain.setValueAtTime(0, at)
    volume.gain.linearRampToValueAtTime(level, at + 0.004)
    volume.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    note.connect(volume).connect(ctx.destination)
    note.start(at)
    note.stop(at + duration)
  }

  return {
    wake,
    tick(s: State) {
      const t = s.tick
      for (let i = s.moments.length - 1; i >= 0 && s.moments[i].tick === t; i--) play(s, s.moments[i])
      if (s.launch === t && !s.fall) {
        hit(181, s.boost ? 1262 : 634, s.boost ? 0.48 : 0.28, 0.14, 0, 'triangle')
        if (s.boost) hit(83, 44, 0.24, 0.3)
      }
    },
    /** Where the music goes in. */
    out: () => ctx,
    dispose() { void ctx?.close() },
  }

  function play(s: State, { kind, weight, power }: Moment) {
    const k = 0.4 + 0.6 * power
    if (kind === 'thunk' && weight > 1) return
    if (kind === 'thunk' || kind === 'land') {
      hit(154, 55, 0.23, 0.28 * k)
      hit(328, 78, 0.091, 0.104 * k, 0.004, 'triangle')
      hit(97, 41, 0.135, 0.11 * k, 0.086)
    }
    if (kind === 'save') {
      hit(620, 640, 0.1, 0.081)
      hit(930, 960, 0.16, 0.081, 0.08)
    }
    if (kind === 'fall') hit(652, 89, s.fall ? Math.max(0.5, s.fall.hit) : 0.7, 0.105)
    if (kind === 'boing' || kind === 'up') {
      hit(100, 521, 0.48, 0.23, 0, 'triangle')
      hit(140, 380, 0.7, 0.12, 0.1, 'triangle')
    }
    if (kind === 'honk') for (const hz of [349, 440]) hit(hz, hz * 0.97, 0.36, 0.09, 0, 'sawtooth')
    if (kind === 'bonk') hit(420, 130, 0.13, 0.2 * k, 0, 'triangle')
    if (kind === 'cone') hit(700, 240, 0.09, 0.1, 0, 'triangle')
    if (kind === 'case') hit(190, 60, 0.2, 0.25)
    if (kind === 'rail') hit(880, 1320, 0.25, 0.05)
    if (kind === 'splash') hit(1800, 200, 0.4, 0.06, 0, 'sawtooth')
    if (kind === 'gust') hit(240, 120, 1, 0.07, 0, 'sawtooth')
    if (kind === 'goal') {
      hit(1122, 1118, 0.6, 0.089)
      hit(1904, 1881, 0.43, 0.054)
      hit(2236, 2222, 0.4, 0.06)
    }
  }
}
