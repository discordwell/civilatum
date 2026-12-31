import { rng } from '../../../../ui/audio/synth'
import { add, hiss, hump, joined, level, make, pass, push, RATE, ring, shape, TAU, wave } from '../dsp'
import type { Wave } from '../dsp'
import { kept } from '../shelf'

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

/** A bubble in the water: it rings for a few hundredths of a second, the smaller the higher, and rises as it comes up. That is all that one hears of a brook. */
function bubble(out: Wave, at: number, hz: number, gain: number, rises: number): void {
  const d = 0.043 * hz + 0.0014 * hz ** 1.5, n = Math.min(out.length, Math.round((6 / d) * RATE)), from = Math.round(at * RATE)
  let p = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    p += (TAU * hz * (1 + rises * d * t)) / RATE
    out[(from + i) % out.length]! += gain * Math.sin(p) * Math.exp(-d * t) * Math.min(1, i / 12)
  }
}
/** `many` a second, from `low` to `high` Hz: many small ones and a few large ones, and the large ones are the loud ones. */
function bubbles(dice: Dice, sec: number, many: number, low: number, high: number, comes: (t: number) => number = () => 1): Wave {
  const out = wave(sec)
  for (let i = 0; i < sec * many; i++) {
    const t = dice() * sec
    if (dice() > comes(t)) continue
    const hz = low * (high / low) ** dice() ** 0.8
    bubble(out, t, hz, (low / hz) ** 0.7 * dice() ** 2.2, dice() < 0.4 ? 0.05 + 0.16 * dice() : 0)
  }
  return out
}

const chirp = (hz: number, pulses: number, each: number, on: number): Wave => {
  let p = 0
  return make(pulses * each, (t) => {
    const n = Math.floor(t / each), u = (t - n * each) / on
    p += (TAU * hz * (1.015 - 0.03 * Math.min(1, u))) / RATE
    // Each stroke of the wing begins softly and is cut off, and the first of them is the weakest.
    return u < 1 ? (Math.sin(p) + 0.1 * Math.sin(2 * p)) * hump(u ** 0.7) * Math.min(1, 0.5 + 0.25 * n) : 0
  })
}

const BEDS = {
  /** Forty thousand blades that lean on one another: a rustle of single touches, and what lies under them all. */
  grass: { loud: -34, make: (d) => {
    const sec = 7, out = band(d, sec, 1500, 5600), flutter = hills(d, sec, 31)
    for (let i = 0; i < out.length; i++) out[i]! *= 0.1 * (0.55 + 0.75 * flutter(i / RATE))
    for (let i = 0; i < 3800; i++) {
      const t = d() * sec, hz = 1500 + 4600 * d() ** 1.4
      if (d() > 0.25 + 0.95 * flutter(t)) continue
      add(out, ring(push(0.12 + 0.35 * d(), d, 0.9), [[hz, 0.004 + 0.01 * d(), 1]], 0.012), t, 1.5 * d() ** 3, true)
    }
    return through(out, 'low', 8200)
  } },
  /** Air that goes over the land and round his helmet. */
  wind: { loud: -36, make: (d) => {
    const sec = 12, slow = hills(d, sec, 5), quick = hills(d, sec, 17), w = pass(hiss(sec + 1, d), 'band', (t) => 210 + 170 * slow(t) + 90 * quick(t), 0.9), high = pass(hiss(sec + 1, d), 'band', (t) => 560 + 380 * slow(t + 0.7), 1.1)
    for (let i = 0; i < w.length; i++) { const t = i / RATE, k = 0.4 + 0.45 * slow(t) + 0.25 * quick(t); w[i] = w[i]! * k + high[i]! * 0.3 * k * k }
    return round(w, 1)
  } },
  /** Where the land ends: the same air with nothing under it for a kilometre. It is lower, it comes from farther off, and now and then it finds an edge to sing on. */
  room: { loud: -33, make: (d) => {
    const sec = 15, slow = hills(d, sec, 4), quick = hills(d, sec, 13), deep = pass(pass(hiss(sec + 1.5, d), 'low', (t) => 130 + 190 * slow(t)), 'high', 55), body = pass(hiss(sec + 1.5, d), 'band', (t) => 300 + 240 * slow(t + 0.4) + 60 * quick(t), 1.6), sings = pass(hiss(sec + 1.5, d), 'band', (t) => 690 + 260 * slow(t + 1.1), 14)
    for (let i = 0; i < deep.length; i++) { const t = i / RATE, k = 0.45 + 0.55 * slow(t); deep[i] = deep[i]! * 0.9 * k + body[i]! * 0.6 * k * (0.7 + 0.3 * quick(t)) + sings[i]! * 0.55 * Math.max(0, slow(t) - 0.5) ** 1.5 }
    return round(deep, 1.5)
  } },
  /** Needles, a hundred metres up: the sound of the sea, and one cannot say where it is. */
  spruces: { loud: -39, make: (d) => {
    const sec = 14, swell = hills(d, sec, 3), w = pass(hiss(sec + 1.5, d), 'band', (t) => 620 + 420 * swell(t), 0.8), fine = pass(hiss(sec + 1.5, d), 'band', 2100, 0.8)
    for (let i = 0; i < w.length; i++) { const k = 0.22 + 0.78 * swell(i / RATE) ** 1.3; w[i] = w[i]! * k + fine[i]! * 0.14 * k * k }
    return round(w, 1.5)
  } },
  /** A pool: it hardly moves, and it talks. */
  pool: { loud: -36, make: (d) => {
    const sec = 9, talks = hills(d, sec, 22), out = bubbles(d, sec, 260, 340, 2900, (t) => 0.12 + 0.88 * talks(t) ** 1.6)
    return add(out, band(d, sec, 300, 1300), 0, 0.022)
  } },
  /** Down over stones: ten times as many, and white water between them. */
  step: { loud: -33, make: (d) => {
    const sec = 8, lap = hills(d, sec, 37), out = bubbles(d, sec, 1100, 300, 5600, (t) => 0.45 + 0.55 * lap(t)), white = band(d, sec, 900, 6500), low = band(d, sec, 140, 520)
    for (let i = 0; i < out.length; i++) { const k = 0.7 + 0.5 * lap(i / RATE); out[i] = out[i]! * 0.8 + white[i]! * 0.085 * k + low[i]! * 0.16 * k }
    return through(out, 'low', 7800)
  } },
  /** Twenty-four metres down into a round pool: thunder one feels in the wheel, a roar, and spray that hangs over both. */
  fall: { loud: -29, make: (d) => {
    const sec = 10, beat = hills(d, sec, 47), slow = hills(d, sec, 9), deep = band(d, sec, 42, 150), roar = band(d, sec, 170, 1200), spray = band(d, sec, 1800, 7500), out = bubbles(d, sec, 700, 160, 2400)
    for (let i = 0; i < out.length; i++) { const t = i / RATE, b = beat(t), s = slow(t); out[i] = out[i]! * 0.5 + deep[i]! * 2.6 * (0.45 + 0.9 * b * b) + roar[i]! * 0.42 * (0.8 + 0.35 * s) + spray[i]! * 0.12 * (0.75 + 0.5 * s) }
    return out
  } },
  /** A wooden pipe pours into a trough that is full to the rim: one stream, as thick as an arm, and under it a hollow. */
  trickle: { loud: -36, make: (d) => {
    const sec = 7, lap = hills(d, sec, 40), out = bubbles(d, sec, 380, 420, 2300, (t) => 0.35 + 0.65 * lap(t))
    for (let t = 0; t < sec - 0.05; t += 0.16 + 0.2 * d()) bubble(out, t, 330 + 260 * d(), 1.1 * (0.5 + 0.5 * d()), 0.12 + 0.1 * d())
    return add(out, band(d, sec, 1200, 5000), 0, 0.022)
  } },
  /** A summer's day: seven who sit before their holes and call, each at his own pace, and somebody in the high grass who rasps. */
  crickets: { loud: -41, make: (d) => {
    const sec = 11, out = wave(sec)
    for (let c = 0; c < 8; c++) {
      const hz = 4350 + 650 * d(), each = 0.31 + 0.22 * d(), far = 0.16 + 0.84 * d() ** 2.4, one = [3, 4, 4].map((n) => chirp(hz * (0.995 + 0.01 * d()), n, 0.034 + 0.006 * d(), 0.021)), rest = hills(d, sec, 4)
      for (let t = d() * each, i = 0; t < sec - 0.02; t += each * (0.94 + 0.12 * d()), i++) if (rest(t) > 0.3) add(out, one[i % 3]!, t, far * (0.8 + 0.4 * d()), true)
    }
    for (let g = 0; g < 5; g++) {
      const from = d() * sec, n = 9 + Math.floor(d() * 12), hz = 6800 + 2600 * d(), far = 0.05 + 0.1 * d(), leg = pass(shape(hiss(0.06, d), (t) => hump(t / 0.06)), 'band', hz, 1.6)
      for (let i = 0; i < n; i++) add(out, leg, (from + i * 0.082) % sec, far * Math.min(1, 0.2 + i / 8), true)
    }
    return out
  } },
  /** By night they are others: they do not chirp but purr, long and round, each on his own note, and they have more time. */
  night: { loud: -39, make: (d) => {
    const sec = 13, out = wave(sec)
    for (let c = 0; c < 6; c++) {
      const hz = 2250 + 800 * d(), far = 0.15 + 0.85 * d() ** 2.4, long = 0.6 + 0.9 * d(), beat = 44 + 9 * d()
      let p = 0
      const one = make(long, (t) => { p += (TAU * hz) / RATE; return Math.sin(p) * (0.5 - 0.5 * Math.cos(TAU * beat * t)) ** 0.7 * hump(Math.min(1, t / long)) ** 0.35 })
      for (let t = d() * 2; t < sec - 0.05; t += long + 0.6 + 1.9 * d()) add(out, one, t, far * (0.85 + 0.3 * d()), true)
    }
    for (let c = 0; c < 4; c++) { const one = chirp(4200 + 500 * d(), 4, 0.036, 0.022), each = 0.55 + 0.5 * d(), far = 0.1 + 0.35 * d(); for (let t = d() * each; t < sec - 0.02; t += each) if (d() < 0.86) add(out, one, t, far, true) }
    return out
  } },
  /** Four hives in the sun: twenty thousand of them, and each says the same. */
  hives: { loud: -35, make: (d) => {
    const sec = 9, out = wave(sec)
    for (let b = 0; b < 46; b++) {
      const hz = 205 + 60 * d() + (b % 5 ? 0 : 170), wild = hills(d, sec, 6 + Math.floor(12 * d())), near = d() ** 3, comes = hills(d, sec, 9)
      let p = d() * 9
      // Whole turns at the end, or one hears the seam: how far it goes wrong is made good over all of it.
      const f = (t: number) => hz * (0.97 + 0.06 * wild(t))
      let turns = 0
      for (let i = 0; i < out.length; i += 64) turns += (f(i / RATE) * Math.min(64, out.length - i)) / RATE
      const mend = Math.round(turns) / turns
      let [v, a] = [0, 0]
      for (let i = 0; i < out.length; i++) {
        if (i % 64 === 0) v = f(i / RATE) * mend, a = (0.12 + near) * (0.25 + 0.75 * comes(i / RATE) ** 2)
        p += v / RATE
        const x = p % 1
        // A wing beats: up is not as down.
        out[i]! += a * (x < 0.32 ? Math.sin((Math.PI * x) / 0.32) : -0.47 * Math.sin((Math.PI * (x - 0.32)) / 0.68))
      }
    }
    return add(through(out, 'low', 2600), band(d, sec, 250, 900), 0, 0.25)
  } },
} satisfies Record<string, { loud: number; make(dice: Dice): Wave }>
export type AlpBed = keyof typeof BEDS
export const BED_IDS = Object.keys(BEDS) as AlpBed[]
export const bed = (id: AlpBed): Wave => kept(`alp.bed.${id}`, () => level(BEDS[id].make(rng(501 + 37 * BED_IDS.indexOf(id))), BEDS[id].loud, 0.8))
