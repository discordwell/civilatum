import { expect, it, vi } from 'vitest'
import { bufferOf, housed, mixer } from './mixer'

// The first key starts the clock at nought. A note of the band that was due a moment before that was refused by the browser, the game broke, and he stood at the beginning with W held down: so in
// two of five first visits (2026-12-30).
it('plays at once what was due before the clock began, and lets it end', () => {
  const started: number[] = []
  const strict = (t = 0): void => { if (!(t >= 0)) throw new RangeError(`The time (${t}) is less than the minimum bound (0).`) }
  const param = () => ({ value: 1, setValueAtTime: (_: number, t: number) => strict(t), linearRampToValueAtTime: (_: number, t: number) => strict(t), setTargetAtTime: (_: number, t: number) => strict(t) })
  const node = () => ({ gain: param(), frequency: param(), playbackRate: param(), detune: param(), pan: param(), Q: param(), connect: (to: unknown) => to, start: (t = 0) => { strict(t); started.push(t) }, stop: strict })
  const buffer = (_: number, n: number) => ({ length: n, duration: n / 48000, getChannelData: () => new Float32Array(n), copyToChannel: () => {} })
  vi.stubGlobal('AudioBuffer', class { constructor({ length }: { length: number }) { return buffer(1, length) } })
  const ctx = new Proxy({ sampleRate: 48000, currentTime: 0, createBuffer: buffer } as Record<string, unknown>, { get: (o, k: string) => o[k] ?? node }) as unknown as BaseAudioContext
  const m = mixer({ ctx: ctx as AudioContext, dest: ctx.createGain() })
  m.play(new Float32Array(4800), -0.05, { slide: 100, hold: 0.02 })!.end(-0.01)
  const round = m.hold(new Float32Array(4800), -0.05, 'ground')
  round.gain(0.5, -0.05)
  round.end(-0.04)
  vi.unstubAllGlobals()
  expect(started).toEqual([0, 0])
})

// As the rules for sound have it, and as Firefox does it: once a buffer is played, whoever has asked for its numbers holds an empty array. Every sound was kept as that array, and after the first note Big Cheese was
// silent for good, with "Argument 2 is not a finite floating-point value" (found 2026-12-31).
it('a wave that has been played is still there for the next time, also where the browser takes its numbers away', () => {
  class Buffer {
    data: Float32Array<ArrayBuffer>
    length: number
    constructor({ length }: { length: number }) { this.data = new Float32Array(length); this.length = length }
    copyToChannel(w: Float32Array): void { this.data.set(w) }
    getChannelData(): Float32Array { return this.data }
  }
  const source = () => ({ buffer: null as Buffer | null, start() { structuredClone(this.buffer!.data.buffer, { transfer: [this.buffer!.data.buffer] }) } })
  vi.stubGlobal('AudioBuffer', Buffer)
  vi.stubGlobal('OfflineAudioContext', class { createBufferSource = source })
  const w = housed(Float32Array.from({ length: 4800 }, (_, i) => Math.sin(i))), first = source()
  first.buffer = bufferOf(w) as unknown as Buffer
  first.start()
  vi.unstubAllGlobals()
  expect(w.length).toBe(4800)
  expect(w[1]).toBeCloseTo(Math.sin(1))
})
