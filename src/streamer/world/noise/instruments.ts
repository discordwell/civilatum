import { add, drive, env, hiss, make, pass, pluck, push, RATE, ring, shape, TAU, wave } from './dsp'
import type { Mode, Wave } from './dsp'

// The small band that plays on the island: what one would find in a van, and nobody in it is a machine. Strings are strings that
// run round and get duller, bars are struck and ring at what bars ring at, reeds and pipes get a breath before they get a tone,
// and all of it stands in a box of wood, or it sounds like a telephone. players.ts keeps their notes and says how loud they are.

type Dice = () => number
const sine = (sec: number, f: (t: number) => number, a: (t: number) => number): Wave => {
  let p = 0
  return make(sec, (t) => ((p += (TAU * f(t)) / RATE), Math.sin(p) * a(t)))
}
/** What the box it stands in says to it. */
export const boxed = (w: Wave, modes: readonly Mode[], much: number): Wave => add(ring(w, modes.map(([f, t, g]) => [f, t, g * much] as Mode)), w)
/** Two of the same, a hair apart in time and pitch: nobody plays alone. */
const pair = (a: Wave, b: Wave, late: number, less = 0.8): Wave => add(a, b, late, less)

// ---- plucked

/** Four strings of nylon on a box as big as a loaf, a thumb across them. The strings are tuned as a real one is: the lowest is not the first. */
export function strum(notes: readonly number[], up: boolean, sec: number, dice: Dice, mtof: (m: number) => number): Wave {
  const out = wave(sec)
  const order = up ? [...notes].reverse().slice(0, 3) : notes
  const each = up ? 0.008 : 0.013
  for (const [i, m] of order.entries()) {
    const f = mtof(m) * 2 ** ((dice() - 0.5) * 7 / 1200)
    const s = pluck(f, sec - i * each, dice, { t: 1.15, at: 0.2 + 0.05 * dice(), hard: up ? 0.6 : 0.5, dull: 0.42, sharp: 7 })
    add(out, s, i * each * (0.85 + 0.3 * dice()), (up ? 0.62 : 0.8) * (0.85 + 0.3 * dice()))
  }
  const nail = shape(pass(hiss(0.03, dice), 'band', 2600, 0.8), (t) => Math.exp(-t * 160))
  return add(boxed(pass(out, 'high', 160), [[232, 0.05, 0.02], [418, 0.045, 0.02], [690, 0.03, 0.015], [1130, 0.02, 0.01]], 1), nail, 0, up ? 0.1 : 0.16)
}
/** The hand lies on the strings: only the rhythm is left of them. */
export const chuck = (dice: Dice): Wave => {
  const out = wave(0.09)
  for (let i = 0; i < 4; i++) add(out, shape(pass(hiss(0.05, dice), 'band', 900 + 420 * i + 200 * dice(), 2.4), (t) => Math.exp(-t * 95)), i * 0.006, 0.5)
  return boxed(out, [[232, 0.03, 0.05], [418, 0.02, 0.04]], 1)
}
/** One string of it, for a tune. */
export const nylon = (hz: number, dice: Dice): Wave => {
  const s = pluck(hz, 1.2, dice, { t: 1.6, at: 0.17, hard: 0.62, dull: 0.36, sharp: 9 })
  return shape(boxed(s, [[205, 0.06, 0.02], [410, 0.05, 0.02], [830, 0.03, 0.014]], 1), env(0.001, 0.75, 0.4))
}
/** A big man's fiddle, and one finger. The string slaps the wood a little, and that is what a telephone hears of it. */
export const upright = (hz: number, dice: Dice): Wave => {
  const s = pluck(hz, 1.05, dice, { t: 1.7, at: 0.21, hard: 0.42, dull: 0.62, sharp: 16 })
  const wood = boxed(pass(s, 'low', 1900), [[58, 0.12, 0.012], [103, 0.1, 0.018], [196, 0.07, 0.02], [340, 0.04, 0.012]], 1)
  const thumb = add(shape(pass(hiss(0.05, dice), 'band', 820, 1.1), (t) => Math.exp(-t * 95)), ring(push(3, dice), [[142, 0.05, 0.8]], 0.05), 0, 0.5)
  const bow = sine(1.05, () => hz, (t) => Math.min(1, t * 90) * Math.exp(-t * 3.4))
  return shape(drive(add(add(wood, bow, 0, 0.32), thumb, 0, 0.18).map((v) => v * 0.9), 1.5), env(0.002, 0.62, 0.36))
}
/** Eight people with a finger each. */
export const pizz = (hz: number, dice: Dice): Wave => {
  const one = (d: number, at: number) => pluck(hz * 2 ** (d / 1200), 0.55, dice, { t: 0.42, at, hard: 0.55, dull: 0.5, sharp: 18 })
  const w = pair(pair(one(-6, 0.11), one(5, 0.16), 0.007), one(1, 0.2), 0.013, 0.7)
  return shape(boxed(pass(w, 'high', 150), [[277, 0.05, 0.03], [465, 0.045, 0.03], [905, 0.03, 0.02], [1480, 0.02, 0.012]], 1), env(0.001, 0.3, 0.22))
}

// ---- struck

/** Rosewood over a tube, a ball of yarn. */
export const marimba = (hz: number, dice: Dice): Wave => {
  const long = Math.min(1.5, 0.3 + 190 / hz)
  const ball = push(0.75 + 420 / hz, dice, 0.12)
  const bar = ring(ball, [[hz, long, 1], [hz * 3.93, long * 0.22, 0.3], [hz * 9.24, 0.05, 0.1], [hz * 1.004, long * 0.8, 0.22]], Math.min(1.5, long * 1.1))
  const tube = sine(bar.length / RATE, () => hz, (t) => Math.min(1, t / 0.018) * Math.exp((-5.5 * t) / long))
  const knock = add(ring(push(1.8, dice), [[310, 0.02, 0.5], [760, 0.014, 0.4]], 0.05), shape(pass(hiss(0.02, dice), 'band', 1700, 0.8), (t) => Math.exp(-t * 260)), 0, 0.2)
  return add(add(bar, tube, 0, 0.012 / 0.05 * 0.16), knock, 0, 0.3)
}
/** Steel, a beater of wood, and far less of it than one thinks. */
export const glock = (hz: number, dice: Dice): Wave => {
  const w = ring(push(0.32, dice, 0.1), [[hz, 1.5, 1], [hz * 1.0015, 1.2, 0.3], [hz * 2.756, 0.5, 0.26], [hz * 5.404, 0.18, 0.12]], 1.5)
  return add(w, shape(pass(hiss(0.012, dice), 'high', 5200), (t) => Math.exp(-t * 420)), 0, 0.03)
}
/** A box with a comb of steel in it, wound up. */
export const celesta = (hz: number, dice: Dice): Wave => {
  const w = ring(push(0.6, dice, 0.05), [[hz, 1.3, 1], [hz * 2.0, 0.7, 0.24], [hz * 4.02, 0.3, 0.16], [hz * 6.3, 0.1, 0.05]], 1.4)
  return add(w, ring(push(1, dice), [[610, 0.02, 0.4], [1300, 0.012, 0.3]], 0.03), 0, 0.12)
}

// ---- blown

/** A tone made of its tones, each with a loudness that may change; `cents` bends all of them. */
export function tones(sec: number, hz: number, n: number, loud: (k: number, t: number) => number, cents: (t: number) => number): Wave {
  const out = wave(sec)
  const most = Math.min(n, Math.floor(13500 / hz))
  const amp = new Float32Array(most)
  let p = 0
  let bend = 1
  for (let i = 0; i < out.length; i++) {
    if (i % 64 === 0) {
      const t = i / RATE
      bend = 2 ** (cents(t) / 1200)
      for (let k = 1; k <= most; k++) amp[k - 1] = loud(k, t)
    }
    p += (TAU * hz * bend) / RATE
    if (p > TAU * 1000) p -= TAU * 1000
    // sin kx from the two before it: no sine for each tone.
    const [s, c2] = [Math.sin(p), 2 * Math.cos(p)]
    let [a, b, v] = [0, s, 0]
    for (let k = 0; k < most; k++) {
      v += amp[k]! * b
      const next = c2 * b - a
      a = b
      b = next
    }
    out[i] = v
  }
  return out
}
/** Slow at first, and never quite even. */
export const shaken = (t: number, hz: number, cents: number, from: number, off = 0): number => cents * Math.min(1, Math.max(0, t - from) / 0.25) * Math.sin(TAU * hz * t + off + 0.6 * Math.sin(TAU * 0.9 * t))
export const breath = (sec: number, hz: number, q: number, dice: Dice): Wave => pass(hiss(sec, dice), 'band', Math.min(9000, hz), q)

/** Hollow at the bottom, a little rude at the top. */
export const clarinet = (hz: number, dice: Dice): Wave => {
  const [sec, wild] = [1.25, dice() * 6]
  const top = 1500 + 1.9 * hz
  const w = tones(sec, hz, 24, (k, t) => {
    const open = Math.min(1, t / 0.05) * (0.86 + 0.14 * Math.exp(-t * 5))
    const even = k % 2 ? 1 : 0.1 + 0.05 * k
    return (even / k ** 0.75) * Math.exp(-(((k * hz) / (top * (0.45 + 0.55 * open))) ** 1.6))
  }, (t) => -38 * Math.exp(-t * 48) + shaken(t, 5.1, 7, 0.22, wild))
  const air = breath(sec, hz * 2.6, 0.9, dice)
  return shape(add(w, air, 0, 0.035), (t) => env(0.026, 1, 0.12)(t) * (1 + 0.06 * Math.sin(TAU * 5.1 * t + wild) * Math.min(1, t * 2)))
}
/** Somebody in a very good mood, hands in his pockets. */
export const whistler = (hz: number, dice: Dice): Wave => {
  const [sec, wild] = [1.25, dice() * 6]
  const w = tones(sec, hz, 3, (k) => [1, 0.035, 0.012][k - 1]!, (t) => -95 * Math.exp(-t * 34) + shaken(t, 5.7, 20, 0.16, wild))
  const lips = add(breath(sec, hz, 14, dice), breath(sec, hz * 2.1, 1.2, dice), 0, 0.18)
  return shape(add(w, lips, 0, 0.16), (t) => env(0.045, 0.98, 0.1)(t) * (1 + 0.1 * Math.sin(TAU * 5.7 * t + wild + 1) * Math.min(1, t * 2.5)))
}
/** The crank organ: three rows of pipes that nobody has tuned since spring, a tongue of air before each, and a hand that turns. */
export const pipes = (hz: number, dice: Dice): Wave => {
  const sec = 1.25
  const row = (at: number, k: number, cents: number, bright: number, wild: number) =>
    tones(sec, hz * at, 9, (n, t) => (k * (n % 2 ? 1 : 0.34) * Math.min(1, t / (0.012 + 0.008 * n))) / n ** bright, (t) => cents + 24 * Math.exp(-t * 55) + 3.2 * Math.sin(TAU * 6.1 * t + wild))
  const w = add(add(row(1, 1, -4, 1.9, 0), row(1, 0.8, 7, 1.7, 2)), row(2, 0.42, 2, 2, 4))
  const chiff = shape(pass(hiss(0.09, dice), 'band', hz * 3.1, 3), (t) => Math.min(1, t * 300) * Math.exp(-t * 48))
  return shape(add(add(w, chiff, 0, 1.6), breath(sec, hz * 2, 1, dice), 0, 0.03), (t) => env(0.011, 1.05, 0.07)(t) * (1 + 0.035 * Math.sin(TAU * 6.1 * t)))
}
/** Two tongues of steel a little apart, and a bellows. */
export const accordion = (hz: number, dice: Dice): Wave => {
  const [sec, wild] = [1.25, dice() * 6]
  const reed = (cents: number, off: number) => tones(sec, hz * 2 ** (cents / 1200), 22, (k, t) => (Math.exp(-(((k * hz) / 4200) ** 1.5)) / k ** 0.82) * (0.8 + 0.2 * Math.min(1, t / 0.08)), (t) => 1.5 * Math.sin(TAU * 0.7 * t + off))
  const w = add(reed(-7, wild), reed(8, wild + 2), 0, 0.9)
  const box = add(pass(w, 'low', 3200), pass(w, 'band', 1150, 1.1), 0, 0.5)
  return shape(add(box, breath(sec, 1800, 0.6, dice), 0, 0.02), env(0.032, 1.05, 0.09))
}
/** A trombone who has to be careful in here, with half a hat in front of it. */
export const trombone = (hz: number, dice: Dice): Wave => {
  const [sec, wild] = [1.05, dice() * 6]
  const w = tones(sec, hz, 26, (k, t) => {
    const blow = Math.min(1, t / 0.055) * (0.7 + 0.3 * Math.exp(-t * 7))
    return (Math.exp(-(((k * hz) / (520 + 1500 * blow)) ** 1.25)) * Math.min(1, 0.35 + 0.2 * k)) / k ** 0.35
  }, (t) => -120 * Math.exp(-t * 30) + shaken(t, 4.9, 9, 0.2, wild))
  const hat = add(pass(w, 'band', 620, 0.8), pass(w, 'band', 1500, 1.4), 0, 0.5)
  return shape(add(add(hat, w, 0, 0.3), breath(sec, 700, 0.8, dice), 0, 0.02), env(0.03, 0.82, 0.13))
}
/** Brass, and somebody who means it. `crack`: the note breaks and falls to where it should have been; `tired`: he runs out of air on it. */
export const horn = (hz: number, dice: Dice, crack = 0, tired = 0): Wave => {
  const [sec, wild] = [0.95, dice() * 6]
  const w = tones(sec, hz, 28, (k, t) => {
    const blow = Math.min(1, t / 0.032) * (0.7 + 0.3 * Math.exp(-t * 9)) * (1 - 0.6 * tired * Math.min(1, t * 2.2))
    return (Math.exp(-(((k * hz) / (650 + 2300 * blow)) ** 1.35)) * Math.min(1, 0.42 + 0.2 * k)) / k ** 0.25
  }, (t) => -60 * Math.exp(-t * 42) + shaken(t, 5.3, 10, 0.2, wild) + (crack && t < 0.075 ? 498 : 0) - 150 * tired * Math.max(0, (t - 0.12) / 0.4) ** 1.6)
  const bell = add(add(w, pass(w, 'band', 1180, 1.1), 0, 0.55), pass(w, 'band', 2350, 1.8), 0, 0.22)
  return shape(add(bell, breath(sec, 1500, 0.8, dice), 0, 0.015 + 0.2 * tired), (t) =>
    env(0.016, 0.74 - 0.3 * tired, 0.16)(t) * (tired ? 1 - 0.35 * Math.sin(TAU * 9 * t) * t : 1) * (crack && t > 0.068 && t < 0.085 ? 0.3 : 1))
}
/** Low brass in a round man who dances. */
export const tuba = (hz: number, dice: Dice): Wave => {
  const sec = 0.8
  const w = tones(sec, hz, 22, (k, t) => {
    const blow = Math.min(1, t / 0.04) * (0.45 + 0.55 * Math.exp(-t * 7))
    return (Math.exp(-(((k * hz) / (170 + 520 * blow)) ** 1.25)) * Math.min(1, 0.8 + 0.1 * k)) / k ** 0.5
  }, (t) => -70 * Math.exp(-t * 38))
  return shape(add(drive(w.map((v) => v * 0.55), 1.2), breath(sec, 340, 0.9, dice), 0, 0.03), env(0.022, 0.36, 0.3))
}
/** Twenty people with a bow each, far back in the room. */
export const bows = (hz: number, dice: Dice): Wave => {
  const sec = 2.6
  const out = wave(sec)
  for (let i = 0; i < 6; i++) {
    const [d, rate, wild] = [(dice() - 0.5) * 22, 4.8 + 1.3 * dice(), dice() * 6]
    add(out, tones(sec, hz * 2 ** (d / 1200), 18, (k) => Math.exp(-(((k * hz) / 2600) ** 1.2)) / k ** 0.9, (t) => shaken(t, rate, 13, 0.2, wild)), 0, 0.4)
  }
  const body = add(pass(out, 'low', 2600), pass(out, 'band', 480, 1.2), 0, 0.35)
  return shape(body, env(0.2, 1.7, 0.65))
}
/** He sings along, with his mouth shut. */
export const hum = (hz: number, dice: Dice): Wave => {
  const [sec, wild] = [1.2, dice() * 6]
  const w = tones(sec, hz, 14, (k) => (1 / k ** 1.25) * (1 + 1.4 * Math.exp(-(((k * hz - 420) / 190) ** 2)) + 0.7 * Math.exp(-(((k * hz - 1150) / 260) ** 2))), (t) => -110 * Math.exp(-t * 26) + shaken(t, 5.3, 16, 0.18, wild))
  return shape(add(pass(w, 'low', 1700), breath(sec, 900, 0.7, dice), 0, 0.02), env(0.05, 0.9, 0.14))
}
