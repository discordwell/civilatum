import { clamp } from '../../deadwatch/ending/mesh'
import { hiss, level, pass, push, RATE, type Wave } from './dsp'
import type { Held, Mixer } from './mixer'
import { note } from './players'
import { kept } from './shelf'

/** What goes on as long as something lasts, and belongs to nobody in particular. */
export function always(mx: Mixer) {
  let [air, creak, spin, water, drop, sea, deep]: (Held | null)[] = [null, null, null, null, null, null, null]
  const { ctx } = mx
  return {
    /** The air in his ears: from 9 m/s on, and whenever he flies. */
    wind(k: number, t: number, high: number) {
      if (k < 0.01 && !air) return
      air ??= mx.hold(windy(), t, 'ground', undefined, 0.6)
      air.gain(0.9 * k, t, 0.09)
      air.rate.setTargetAtTime(0.75 + 0.9 * high, t, 0.12)
    },
    /** The rind complains: slow at first, then higher and faster, from the side he goes over to. `thick` is a heavier one: straps. */
    lean(k: number, side: number, t: number, thick = 1) {
      if (k < 0.01 && !creak) return
      creak ??= mx.hold(creaky(), t, 'ground', (src) => {
        const sum = ctx.createGain()
        for (const [hz, q, g] of [[410, 7, 1.3], [980, 9, 1], [1720, 8, 0.7]] as const) {
          const [b, much] = [ctx.createBiquadFilter(), ctx.createGain()]
          b.type = 'bandpass'
          b.frequency.value = hz / thick
          b.Q.value = q
          much.gain.value = g
          src.connect(b).connect(much).connect(sum)
        }
        return sum
      })
      creak.gain(k ? 0.16 + 0.95 * k ** 1.25 : 0, t, 0.04)
      creak.rate.setTargetAtTime((0.5 + 1.55 * k) * (1 + 0.13 * Math.sin(t * 31) + 0.08 * Math.sin(t * 47)), t, 0.02)
      creak.pan(clamp(side, -1, 1) * 0.65, t)
      if (!k && creak.level === 0) creak.end(t), (creak = null)
    },
    /** The cheese has fallen over, and its edge runs round and round: `at` is where on the edge it stands, `fast` how fast, `flat` 0 to 1. */
    coin(at: number, fast: number, flat: number, k: number, t: number) {
      if (!k && !spin) return
      spin ??= mx.hold(rattly(), t, 'ground')
      const wow = (0.5 + 0.5 * Math.cos(at)) ** 1.6
      spin.gain(k * (0.18 + 0.82 * wow) * (1 - 0.55 * flat), t, 0.012)
      spin.rate.setTargetAtTime(0.5 + fast / 14 + 0.16 * wow, t, 0.02)
      spin.pan(0.5 * Math.sin(at), t)
      if (!k) spin.end(t), (spin = null)
    },
    swim(k: number, t: number) {
      if (k < 0.01 && !water) return
      water ??= mx.hold(watery(), t, 'ground', undefined, 0.7)
      water.gain(k, t, 0.12)
      if (!k && water.level === 0) water.end(t), (water = null)
    },
    /** He falls, and it whistles, lower the faster he falls: that is how one hears how long it is going to be. */
    /** `high`: out of the sky, and how much of that he still has before him, 1 to 0. For six seconds it had stood on one note. */
    falling(down: number, t: number, high?: number) {
      const k = clamp((down - 7) / 6)
      if (!k && !drop) return
      const n = note('whistle', 84)
      drop ??= mx.hold(n.w, t, 'mouth')
      drop.rate.setTargetAtTime(n.rate * (high === undefined ? 1.9 * Math.exp(-down / 24) : 0.6 * 2 ** (1.6 * high)), t, drop.level ? 0.05 : 0.001)
      drop.gain((high === undefined ? 0.9 : 0.55) * k, t, 0.06)
      if (!k) drop.end(t), (drop = null)
    },
    /** The sea: one wave in eight seconds, a breath in and a breath out. */
    shore(k: number, t: number) {
      if (k < 0.02 && !sea) return
      sea ??= mx.hold(surge(), t, 'ground', undefined, 0.5)
      sea.gain(k, t, 0.6)
      if (k < 0.02 && sea.level < 0.02) sea.end(t), (sea = null)
    },
    /** Under the map: one low note, that has always been there. */
    below(on: boolean, t: number) {
      if (!on && !deep) return
      deep ??= mx.hold(humming(), t, 'ground', undefined, 0.6)
      deep.gain(on ? 1 : 0, t, 0.8)
      if (!on && deep.level === 0) deep.end(t), (deep = null)
    },
    hush(t: number) {
      for (const v of [air, creak, spin, water, drop, sea, deep]) v?.end(t)
      air = creak = spin = water = drop = sea = deep = null
    },
  }
}
/** Its end runs into its beginning. */
const round = (w: Wave, seam = 0.08): Wave => {
  const n = Math.round(seam * RATE)
  const out = w.slice(0, w.length - n)
  for (let i = 0; i < n; i++) out[i] = w[i] * Math.sqrt(i / n) + w[out.length + i] * Math.sqrt(1 - i / n)
  return out
}
const dicey = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646
const windy = () => kept('always.wind', () => {
  const w = pass(hiss(3.4, dicey(3)), 'band', (t) => 520 + 170 * Math.sin((2 * Math.PI * t) / 1.66), 0.9)
  return level(round(w), -33)
})
const creaky = () => kept('always.creak', () => {
  // It sticks, and slips, forty times a second and never evenly.
  const dice = dicey(11)
  const w: Wave = new Float32Array(Math.round(1.7 * RATE))
  for (let at = 0; at < 1.69;) {
    const p = push(0.5 + 0.5 * dice(), dice, 0.4)
    const g = 0.45 + 0.75 * dice()
    for (let i = 0; i < p.length; i++) if (Math.round(at * RATE) + i < w.length) w[Math.round(at * RATE) + i] += p[i] * g
    at += 0.017 + 0.019 * dice()
  }
  return level(w, -26, 0.9)
})
const rattly = () => kept('always.coin', () => {
  const dice = dicey(19)
  const w = pass(pass(hiss(1.3, dice), 'low', 900), 'band', 260, 1.2)
  for (let i = 0; i < 46; i++) { const p = push(1.4, dice, 0.4); const at = Math.floor(dice() * (w.length - 400)); for (let j = 0; j < p.length; j++) w[at + j] += p[j] * 0.5 }
  return level(round(w), -24, 0.7)
})
const surge = () => kept('always.sea', () => {
  const dice = dicey(41)
  const breath = (t: number) => 0.5 - 0.5 * Math.cos((2 * Math.PI * Math.min(1, ((t / 8) % 1) * 1.55)) ** 1)
  const w = pass(pass(hiss(8.4, dice), 'low', (t) => 500 + 2600 * breath(t)), 'high', 130)
  for (let i = 0; i < w.length; i++) w[i] *= 0.16 + 0.84 * breath(i / RATE) ** 1.6
  return level(round(w, 0.4), -31)
})
const watery = () => kept('always.water', () => level(round(pass(hiss(3.2, dicey(7)), 'band', (t) => 620 + 280 * Math.sin((2 * Math.PI * t) / 1.56), 0.8)), -36))

const humming = () => kept('always.hum', () => {
  // Two of them, one beat in four seconds; whole swings, so that it has no end.
  const w: Wave = new Float32Array(4 * RATE)
  for (let i = 0; i < w.length; i++) for (const [hz, g] of [[82, 1], [82.25, 0.8], [164, 0.25], [246.5, 0.12]]) w[i] += g * Math.sin((2 * Math.PI * hz * i) / RATE)
  return level(w, -38)
})
/** For whoever makes them beforehand. */
export const ALWAYS = [windy, creaky, rattly, surge, watery]
