import { expect, it } from 'vitest'
import { weighed } from '../../ui/audio/weighed'
import { RATE, type Wave } from './dsp'
import { ALP_FLOOR_IDS } from './alp'
import { FLOOR_IDS, groundOf, PACE, rolled, stripOf } from './floors'

const N = 8192
/** How much of each pitch there is, over all of it. */
function pitches(x: Float32Array): Float64Array {
  const out = new Float64Array(N / 2)
  for (let from = 0; from + N <= x.length; from += N / 2) {
    const [re, im] = [new Float64Array(N), new Float64Array(N)]
    for (let i = 0, j = 0; i < N; i++) {
      re[j] = x[from + i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N))
      let bit = N >> 1
      for (; j & bit; bit >>= 1) j ^= bit
      j ^= bit
    }
    for (let size = 2; size <= N; size *= 2) for (let k = 0; k < size / 2; k++) {
      const [c, s] = [Math.cos((2 * Math.PI * k) / size), -Math.sin((2 * Math.PI * k) / size)]
      for (let a = k; a < N; a += size) {
        const b = a + size / 2, r = re[b]! * c - im[b]! * s, i = re[b]! * s + im[b]! * c
        ;[re[b], im[b], re[a], im[a]] = [re[a]! - r, im[a]! - i, re[a]! + r, im[a]! + i]
      }
    }
    for (let i = 0; i < out.length; i++) out[i]! += re[i]! ** 2 + im[i]! ** 2
  }
  return out
}
/** The narrowest thing one hears in it: how much of a third of an octave lies within a quarter of a tone, where that third is a fifth of everything. */
function tone(x: Wave): { hz: number; much: number } {
  const p = pitches(weighed(x, RATE)), step = RATE / N
  const sum = (a: number, b: number): number => p.slice(Math.round(a / step), Math.round(b / step) + 1).reduce((n, v) => n + v, 0)
  const all = sum(60, 12000)
  let most = { hz: 0, much: 0 }
  for (let hz = 150; hz < 5000; hz *= 1.01) {
    const third = sum(hz / 1.12, hz * 1.12), much = sum(hz * 0.986, hz * 1.014) / third
    if (third > 0.2 * all && much > most.much) most = { hz: Math.round(hz), much }
  }
  return most
}
/** The strip as fast as he rolls, for three seconds. */
const at = (strip: Wave, v: number): Wave => new Float32Array(3 * RATE).map((_, i) => { const p = ((i * v) / PACE) % strip.length, k = Math.floor(p); return strip[k]! * (1 - p + k) + strip[(k + 1) % strip.length]! * (p - k) })

// The studs lay five centimetres apart, all of them, and whoever kept his speed heard one tone for as long as he kept it: 210 Hz for eight seconds on the belt of the till (2026-12-30).
it.each([...FLOOR_IDS, ...ALP_FLOOR_IDS])('no tone stands while he rolls over %s at a steady speed', (id) => {
  for (const v of [5, 10.5, 13.7]) expect(tone(rolled(groundOf(id), at(stripOf(id), v), v)).much).toBeLessThan(0.5)
})
