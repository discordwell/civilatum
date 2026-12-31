import { clamp } from '../../deadwatch/ending/mesh'
import { rng } from '../../../ui/audio/synth'
import { BOARD, hiss, level, pass, push, RATE, ring, type Wave } from './dsp'
import type { Held, Mixer } from './mixer'
import { note } from './players'
import { kept } from './shelf'

/** What goes on as long as something lasts, and belongs to nobody in particular. */
export function always(mx: Mixer) {
  let [air, slips, groan, spin, water, drop, sea, deep, cat]: (Held | null)[] = [null, null, null, null, null, null, null, null, null]
  const { ctx } = mx
  return {
    /** The air in his ears: from 9 m/s on, and whenever he flies. */
    wind(k: number, t: number, high: number) {
      if (k < 0.01 && !air) return
      air ??= mx.hold(windy(), t, 'ground', undefined, 0.6)
      air.gain(0.9 * k, t, 0.09)
      air.rate.setTargetAtTime(0.75 + 0.9 * high, t, 0.12)
    },
    /**
     * The rind complains, from the side he goes over to, as every creak in the world does: it sticks and slips, first in single ticks, then in a rattle, and
     * from half way to a fall on so often a second that it is a tone, which climbs, and jumps, and cannot make up its mind. `thick` is a heavier one: straps.
     */
    lean(k: number, side: number, t: number, thick = 1) {
      if (k < 0.01 && !slips) return
      const board = (src: AudioNode): AudioNode => {
        const c = ctx.createConvolver()
        c.normalize = false
        c.buffer = boardOf(ctx.sampleRate, thick)
        return src.connect(c)
      }
      slips ??= mx.hold(ticking(), t, 'ground', board)
      groan ??= mx.hold(groaning(), t, 'ground', board)
      const sings = clamp((k - 0.34) / 0.4)
      slips.gain(k ? (0.02 + 0.27 * k) * (1 - 0.7 * sings) : 0, t, 0.03)
      slips.rate.setTargetAtTime((0.4 + 1.9 * k) / thick ** 0.5, t, 0.03)
      groan.gain(sings && 0.03 + 0.15 * sings ** 1.4, t, sings ? 0.03 : 0.05)
      // Where it catches it stays for a moment, and then it is somewhere else.
      const n = Math.floor(t * 7.3), dice = rng(n * 7919)
      const jump = dice() < 0.22 ? 0.5 : 2 ** ((dice() - 0.5) * 0.5)
      groan.rate.setTargetAtTime(((0.75 * 2 ** (2.3 * k)) / thick) * jump * (1 + 0.03 * Math.sin(t * 39)), t, 0.014)
      for (const v of [slips, groan]) v.pan(clamp(side, -1, 1) * 0.65, t)
      if (!k && slips.level === 0) slips.end(t), groan.end(t), (slips = groan = null)
    },
    /** The cheese has fallen over, and its edge runs round and round: `at` is where on the edge it stands, `fast` how fast, `flat` 0 to 1. Twice a round one hears it: it spins for less than a second. */
    coin(at: number, fast: number, flat: number, k: number, t: number) {
      if (!k && !spin) return
      spin ??= mx.hold(rattly(), t, 'ground')
      const wow = (0.5 + 0.5 * Math.cos(2 * at)) ** 1.6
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
    /** A cat, near by: one feels it before one hears it. */
    purr(k: number, side: number, t: number) {
      if (k < 0.01 && !cat) return
      cat ??= mx.hold(purring(), t, 'ground', undefined, 0.7)
      cat.gain(k, t, 0.5)
      cat.pan(side, t)
      if (k < 0.01 && cat.level < 0.01) cat.end(t), (cat = null)
    },
    hush(t: number) {
      for (const v of [air, slips, groan, spin, water, drop, sea, deep, cat]) v?.end(t)
      air = slips = groan = spin = water = drop = sea = deep = cat = null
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
/** It sticks, and slips: twenty times a second, never evenly, now and then twice. */
const ticking = () => kept('always.slips', () => {
  const dice = dicey(11)
  const w: Wave = new Float32Array(Math.round(3.1 * RATE))
  for (let at = 0.01; at < 3.05; at += (0.03 + 0.05 * dice()) * (dice() < 0.2 ? 0.3 : 1)) {
    const p = push(0.12 + 0.12 * dice(), dice, 0.5), g = 0.3 + 0.7 * dice() ** 1.5
    for (let i = 0; i < p.length; i++) w[Math.round(at * RATE) + i]! += p[i]! * g
  }
  return level(w, -26, 0.9)
})
/** The same, so often that it is a tone: it lets go at once and creeps back, 120 times a second, and no two times are quite as long. */
const groaning = () => kept('always.groan', () => {
  const dice = dicey(23)
  const w: Wave = new Float32Array(2 * RATE)
  let [i, slow] = [0, 0]
  while (i < w.length) {
    slow += 0.25 * (dice() - 0.5 - slow)
    const n = Math.round((RATE / 120) * (1 + 0.03 * slow + 0.006 * (dice() - 0.5)))
    const g = 0.85 + 0.2 * dice()
    for (let j = 0; j < n && i + j < w.length; j++) w[i + j] = g * (Math.exp(-j / 4) - (4 / n) * (1 + (0.6 * j) / n)) + 0.012 * (dice() - 0.5)
    i += n
  }
  return level(round(pass(w, 'high', 90), 0.05), -26, 0.9)
})
const boards = new Map<string, AudioBuffer>()
/** What a board says to one slip: a dozen heights at once, gone in a twentieth of a second. */
function boardOf(rate: number, thick: number): AudioBuffer {
  const key = `${rate}.${thick}`
  let b = boards.get(key)
  if (b) return b
  const one: Wave = new Float32Array([1])
  const w = ring(one, BOARD.map(([f, t, g]) => [(f / thick) * (RATE / rate), t, g * 0.1] as const), 0.08)
  w[0]! += 0.25
  boards.set(key, (b = new AudioBuffer({ length: w.length, sampleRate: rate, numberOfChannels: 1 })))
  b.copyToChannel(w, 0)
  return b
}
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
/** Twenty-six times a second something soft lets go, in and out, and out is lower and longer; between the two it stops for a moment. */
const purring = () => kept('always.purr', () => {
  const dice = dicey(41), long = 2.9, w: Wave = new Float32Array(Math.round(long * RATE))
  for (let t = 0.02; t < long - 0.09;) {
    const out = t < 1.62, u = out ? t / 1.62 : (t - 1.74) / 1.12, k = u <= 0 ? 0 : Math.sin(Math.PI * Math.min(1, u)) ** 0.45 * (out ? 1 : 0.6), hz = (out ? 25.5 : 28) + 0.9 * (dice() - 0.5)
    const p = push(3.4 + 2.6 * dice(), dice, 0.35), at = Math.round(t * RATE)
    for (let i = 0; i < p.length; i++) w[at + i]! += p[i]! * k * (0.8 + 0.4 * dice() * dice())
    t += 1 / hz
  }
  // The chest it comes out of: more felt than heard, and a little breath on top.
  const chest = ring(w, [[52, 0.05, 1], [104, 0.04, 0.9], [186, 0.028, 0.55], [330, 0.018, 0.3], [610, 0.01, 0.13]], 0.05).slice(0, w.length)
  return level(round(chest, 0.06), -24, 0.9)
})
/** For whoever makes them beforehand. */
export const ALWAYS = [windy, ticking, groaning, rattly, surge, watery, purring]
