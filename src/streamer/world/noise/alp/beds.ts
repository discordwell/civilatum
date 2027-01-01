import { rng } from '../../../../ui/audio/synth'
import { add, hiss, hump, joined, level, make, pass, push, RATE, ring, shape, TAU, wave } from '../dsp'
import type { Wave } from '../dsp'
import { kept } from '../shelf'
import { wings } from './cast'

// What goes on for ever somewhere on the alp: wind, water, whatever sings in the grass. Each is a loop of some seconds whose end runs into its beginning; how loud, from where and how bright it is heard is said anew in every picture (air.ts).

type Dice = () => number
/** Its end runs into its beginning. */
const round = (w: Wave, seam: number): Wave => {
  const n = Math.round(seam * RATE), out = w.slice(0, w.length - n)
  for (let i = 0; i < n; i++) out[i] = w[i]! * Math.sqrt(i / n) + w[out.length + i]! * Math.sqrt(1 - i / n)
  return out
}
/** Slow hills from 0 to 1, `n` of them in `sec` seconds, none like the other, that fit at the ends. */
const hills = (dice: Dice, sec: number, n: number): ((t: number) => number) => {
  const at = Array.from({ length: n }, dice)
  return (t) => { const u = (((t / sec) % 1) + 1) % 1 * n, i = Math.floor(u), v = u - i, s = v * v * (3 - 2 * v); return at[i % n]! * (1 - s) + at[(i + 1) % n]! * s }
}
/** A loop through a filter: once round before it counts, or it begins with the filter still empty, and that ticks. */
const through = (w: Wave, kind: 'low' | 'high', hz: number): Wave => pass(joined(w, w), kind, hz).slice(w.length)
/** Noise between two pitches that fits at its ends. */
const band = (dice: Dice, sec: number, low: number, high: number): Wave => round(pass(pass(hiss(sec + 0.5, dice), 'high', low), 'low', high), 0.5)

/** A bubble in the water: it rings for a hundredth of a second or two, the smaller the higher, and rises as it comes up. */
function bubble(out: Wave, at: number, hz: number, gain: number, rises: number): void {
  const d = 0.11 * hz + 0.0022 * hz ** 1.5, n = Math.min(out.length, Math.round((6 / d) * RATE)), from = Math.round(at * RATE)
  let p = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    p += (TAU * hz * (1 + rises * d * t)) / RATE
    out[(from + i) % out.length]! += gain * Math.sin(p) * Math.exp(-d * t) * Math.min(1, i / 9)
  }
}
/** `many` a second, from `low` to `high` Hz: many small ones and a few large ones, and the large ones are the loud ones, but not by much. */
function bubbles(dice: Dice, sec: number, many: number, low: number, high: number, comes: (t: number) => number = () => 1): Wave {
  const out = wave(sec)
  for (let i = 0; i < sec * many; i++) {
    const t = dice() * sec
    if (dice() > comes(t)) continue
    const hz = low * (high / low) ** dice() ** 0.7
    bubble(out, t, hz, (low / hz) ** 0.35 * dice() ** 2.6, dice() < 0.35 ? 0.04 + 0.12 * dice() : 0)
  }
  return out
}
/** White water: no even hiss but drops, each of them a grain, thicker and thinner from one moment to the next. */
function spatter(dice: Dice, sec: number, low: number, high: number, many: number): Wave {
  const w = band(dice, sec, low, high), grains = new Float32Array(w.length)
  for (let i = 0; i < sec * many; i++) { const from = Math.floor(dice() * w.length), n = Math.round((0.001 + 0.005 * dice()) * RATE), g = dice() ** 2.5; for (let k = 0; k < n; k++) grains[(from + k) % w.length]! += g * (1 - k / n) }
  for (let i = 0; i < w.length; i++) w[i]! *= 0.1 + grains[i]!
  return w
}

const chirp = (dice: Dice, hz: number, pulses: number, each: number, on: number): Wave => {
  let p = 0
  return make(pulses * each, (t) => {
    const n = Math.floor(t / each), u = (t - n * each) / on
    p += (TAU * hz * (1.015 - 0.03 * Math.min(1, u))) / RATE
    // Two rough edges, and never the same tooth twice.
    p += 0.09 * (dice() - 0.5)
    // Each stroke of the wing begins softly and is cut off, and the first of them is the weakest.
    return u < 1 ? (Math.sin(p) + 0.1 * Math.sin(2 * p)) * hump(u ** 0.7) * Math.min(1, 0.5 + 0.25 * n) : 0
  })
}

const BEDS = {
  /** Forty thousand blades that lean on one another: they do not click, they brush, each patch in its own time, now this one and now that, and only here and there something dry touches. */
  grass: { loud: -34, make: (d) => {
    const sec = 9, out = wave(sec)
    for (const [low, high, much, n] of [[500, 1500, 0.5, 34], [1100, 2900, 1, 52], [2200, 5200, 0.7, 71], [4200, 7600, 0.28, 97]] as const) {
      const w = band(d, sec, low, high), brush = hills(d, sec, n), wide = hills(d, sec, Math.round(n / 7))
      for (let i = 0; i < out.length; i++) { const t = i / RATE; out[i]! += w[i]! * much * (0.12 + 0.88 * brush(t) ** 2.2) * (0.35 + 0.65 * wide(t)) }
    }
    for (let i = 0; i < 260; i++) add(out, ring(push(0.5 + 0.6 * d(), d, 0.9), [[1300 + 2200 * d(), 0.006, 1], [700 + 500 * d(), 0.008, 0.4]], 0.02), d() * sec, 2.2 * d() ** 3, true)
    return out
  } },
  /** Air that goes over the land and round his helmet. */
  wind: { loud: -36, make: (d) => {
    const sec = 12, slow = hills(d, sec, 5), quick = hills(d, sec, 17), w = pass(hiss(sec + 1, d), 'band', (t) => 210 + 170 * slow(t) + 90 * quick(t), 0.9), high = pass(hiss(sec + 1, d), 'band', (t) => 560 + 380 * slow(t + 0.7), 1.1)
    for (let i = 0; i < w.length; i++) { const t = i / RATE, k = 0.4 + 0.45 * slow(t) + 0.25 * quick(t); w[i] = w[i]! * k + high[i]! * 0.3 * k * k }
    return round(w, 1)
  } },
  /** Where the land ends: the same air with nothing under it for a kilometre. It comes from far down, in long breaths, finds an edge to sing on, and between two of them one hears how much room there is. */
  room: { loud: -33, make: (d) => {
    const sec = 17, out = wave(sec), under = band(d, sec, 48, 170)
    for (let g = 0; g < 8; g++) {
      const long = 3.4 + 3.4 * d(), hz = 250 + 190 * d(), far = 0.3 + 0.7 * d(), quick = hills(d, long, 19), up = (t: number) => hump(Math.min(1, t / long) ** 0.85), a = pass(hiss(long, d), 'band', (t) => hz * (0.7 + 0.75 * up(t)), 1.5), sings = pass(hiss(long, d), 'band', (t) => hz * 2.2 * (0.8 + 0.42 * up(t)) * (1 + 0.03 * (quick(t) - 0.5)), 16)
      add(out, make(long, (t, k) => up(t) ** 1.7 * (0.65 + 0.7 * quick(t) ** 1.5) * (a[k]! + 0.85 * sings[k]! * up(t))), (g + 0.5 * d()) * (sec / 8), far, true)
    }
    return add(out, under, 0, 0.35)
  } },
  /** Needles, a hundred metres up: a breath that goes from one tree to the next, and between two of them there is nothing. One cannot say where it is. */
  spruces: { loud: -46, make: (d) => {
    const sec = 16, out = wave(sec)
    for (let g = 0; g < 7; g++) {
      const long = 3.2 + 3 * d(), hz = 520 + 420 * d(), far = 0.35 + 0.65 * d(), a = pass(pass(hiss(long, d), 'band', (t) => hz * (0.8 + 0.5 * hump(t / long)), 1.1), 'low', 2600), quick = hills(d, long, 26)
      add(out, shape(a, (t) => hump(t / long) ** 1.8 * (0.6 + 0.6 * quick(t))), (g + 0.6 * d()) * (sec / 7), far, true)
    }
    return out
  } },
  /** A pool: it hardly moves, and it talks. */
  pool: { loud: -37, make: (d) => {
    const sec = 9, talks = hills(d, sec, 22), out = bubbles(d, sec, 420, 380, 2500, (t) => 0.12 + 0.88 * talks(t) ** 1.6)
    return add(add(out, spatter(d, sec, 600, 3000, 500), 0, 0.22), band(d, sec, 250, 1100), 0, 0.03)
  } },
  /** Down over stones: ten times as many, and white water between them. */
  step: { loud: -33, make: (d) => {
    const sec = 8, lap = hills(d, sec, 37), out = bubbles(d, sec, 1500, 420, 7000, (t) => 0.45 + 0.55 * lap(t)), white = spatter(d, sec, 700, 8200, 1100), low = band(d, sec, 160, 700)
    for (let i = 0; i < out.length; i++) { const k = 0.7 + 0.5 * lap(i / RATE); out[i] = out[i]! * 0.85 + white[i]! * 0.26 * k + low[i]! * 0.07 * k }
    return through(out, 'low', 6500)
  } },
  /** Twenty-four metres down into a round pool: thunder one feels in the wheel, a roar, and spray that hangs over both. */
  fall: { loud: -29, make: (d) => {
    const sec = 10, beat = hills(d, sec, 47), slow = hills(d, sec, 9), veil = hills(d, sec, 4), deep = band(d, sec, 42, 150), roar = band(d, sec, 170, 1500), spray = spatter(d, sec, 700, 6500, 9000), out = bubbles(d, sec, 900, 300, 1900)
    for (let i = 0; i < out.length; i++) { const t = i / RATE, b = beat(t), s = slow(t), v = 0.5 + 0.8 * veil(t); out[i] = (out[i]! * 0.3 + roar[i]! * 0.7 * (0.55 + 0.45 * s + 0.35 * b) + spray[i]! * 0.02 * (0.6 + 0.8 * s)) * v + deep[i]! * 2.2 * (0.25 + b * b) * (0.6 + 0.5 * v) }
    return out
  } },
  /** A wooden pipe pours into a trough that is full to the rim: one stream, as thick as an arm, and under it a hollow. */
  trickle: { loud: -36, make: (d) => {
    const sec = 7, lap = hills(d, sec, 40), out = bubbles(d, sec, 700, 480, 4600, (t) => 0.35 + 0.65 * lap(t))
    for (let t = 0; t < sec - 0.05; t += 0.1 + 0.16 * d()) bubble(out, t, 400 + 420 * d(), 0.8 * (0.4 + 0.6 * d()), 0.1 + 0.1 * d())
    return add(out, spatter(d, sec, 1300, 8000, 900), 0, 0.42)
  } },
  /** A summer's day: seven who sit before their holes and call, each at his own pace, and somebody in the high grass who rasps. */
  crickets: { loud: -41, make: (d) => {
    const sec = 11, out = wave(sec)
    for (let c = 0; c < 8; c++) {
      const hz = 4350 + 650 * d(), each = 0.31 + 0.22 * d(), far = 0.16 + 0.84 * d() ** 2.4, one = [3, 4, 4].map((n) => chirp(d, hz * (0.995 + 0.01 * d()), n, 0.034 + 0.006 * d(), 0.021)), rest = hills(d, sec, 4)
      for (let t = d() * each, i = 0; t < sec - 0.02; t += each * (0.94 + 0.12 * d()), i++) if (rest(t) > 0.3) add(out, one[i % 3]!, t, far * (0.8 + 0.4 * d()), true)
    }
    for (let g = 0; g < 5; g++) {
      const from = d() * sec, n = 9 + Math.floor(d() * 12), hz = 6800 + 2600 * d(), far = 0.05 + 0.1 * d(), leg = pass(shape(hiss(0.06, d), (t) => hump(t / 0.06)), 'band', hz, 1.6)
      for (let i = 0; i < n; i++) add(out, leg, (from + i * 0.082) % sec, far * Math.min(1, 0.2 + i / 8), true)
    }
    return out
  } },
  /** By night they are others: slower, lower, each on his own note. */
  night: { loud: -37, make: (d) => {
    const sec = 13, out = wave(sec)
    for (let c = 0; c < 9; c++) {
      const hz = 3500 + 900 * d(), each = 0.62 + 0.6 * d(), far = 0.12 + 0.88 * d() ** 2.6, one = [4, 5, 4].map((n) => chirp(d, hz * (0.995 + 0.01 * d()), n, 0.042 + 0.006 * d(), 0.026)), rest = hills(d, sec, 5)
      for (let t = d() * each, i = 0; t < sec - 0.02; t += each * (0.95 + 0.1 * d()), i++) if (rest(t) > 0.22) add(out, one[i % 3]!, t, far * (0.8 + 0.4 * d()), true)
    }
    return out
  } },
  /** And those who do not chirp but purr. They have a loop of their own, of another length: two that go round together never meet the same way twice in a night. */
  trills: { loud: -42, make: (d) => {
    const sec = 9.1, out = wave(sec)
    for (let c = 0; c < 4; c++) {
      const hz = 2350 + 700 * d(), far = 0.06 + 0.2 * d() ** 2, long = 0.8 + 1.4 * d(), beat = 41 + 9 * d(), w = pass(hiss(long, d), 'band', hz, 34)
      for (let i = 0; i < w.length; i++) { const t = i / RATE; w[i]! *= 5 * (0.5 - 0.5 * Math.cos(TAU * beat * t)) * hump(t / long) ** 0.35 }
      for (let t = d() * 2; t < sec - 0.05; t += long + 0.5 + 1.8 * d()) add(out, w, t, far * (0.85 + 0.3 * d()), true)
    }
    return out
  } },
  /** Four hives in the sun: whoever listens hears one after the other come and go, and behind them twenty thousand who stay. */
  hives: { loud: -35, make: (d) => {
    const sec = 9, out = wave(sec)
    for (let b = 0; b < 46; b++) add(out, wings(d, 190 + 66 * d(), 1.4 + 2.4 * d(), 0.012 + 0.02 * d()), d() * sec, 0.12 + 0.88 * d() ** 2.4, true)
    return out
  } },
} satisfies Record<string, { loud: number; make(dice: Dice): Wave }>
export type AlpBed = keyof typeof BEDS
export const BED_IDS = Object.keys(BEDS) as AlpBed[]
export const bed = (id: AlpBed): Wave => kept(`alp.bed.${id}`, () => level(BEDS[id].make(rng(501 + 37 * BED_IDS.indexOf(id))), BEDS[id].loud, 0.8))
