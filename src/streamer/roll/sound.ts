import type { State } from './engine'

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
      if (s.thud === t || s.landed === t) {
        hit(154, 55, 0.23, 0.28)
        hit(328, 78, 0.091, 0.104, 0.004, 'triangle')
        hit(97, 41, 0.135, 0.11, 0.086)
      }
      if (s.launch === t) {
        hit(181, s.boost ? 1262 : 634, s.boost ? 0.48 : 0.28, 0.14, 0, 'triangle')
        if (s.boost) hit(83, 44, 0.24, 0.3)
      }
      if (s.save === t) hit(620, 1178, 0.15, 0.081)
      if (s.fall) {
        const age = t - s.falls[s.falls.length - 1].tick
        if (age === 1) hit(652, 89, 0.77, 0.105)
        if (age === 47) {
          hit(100, 521, 0.48, 0.23, 0, 'triangle')
          hit(1149, 692, 0.41, 0.108, 0.05)
          hit(1441, 920, 0.31, 0.064, 0.053)
        }
      }
      if (s.goalTick === t) {
        hit(1122, 1118, 0.6, 0.089)
        hit(1904, 1881, 0.43, 0.054)
        hit(2236, 2222, 0.4, 0.06)
      }
    },
    dispose() { void ctx?.close() },
  }
}
