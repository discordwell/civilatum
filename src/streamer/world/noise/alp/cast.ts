import { rng } from '../../../../ui/audio/synth'
import { add, ends, hiss, hump, level, make, pass, push, RATE, ring, shape, slips, TAU, trimmed, wave } from '../dsp'
import type { Mode, Wave } from '../dsp'
import { say } from '../mouth'
import { kept } from '../shelf'

// Everybody on the alp who has a voice, and a few things that have one. He is as high as a hand is long, and hears it: whoever is large is low and slow, a hen has the chest of a dragon, and an ox is weather.
// Whoever makes one of them says it as a moment: `say(s, 'cluck', 2, at)` (../moments.ts).

type Dice = () => number
/** A tone that goes where `f` says, with a few of its overtones. */
const tone = (sec: number, f: (t: number) => number, a: (t: number) => number, over: readonly number[] = [1]): Wave => {
  let p = 0
  return make(sec, (t) => { p += (TAU * f(t)) / RATE; let v = 0; for (let i = 0; i < over.length; i++) v += over[i]! * Math.sin(p * (i + 1)); return v * a(t) })
}
const row = (sec: number, n: number, at: (i: number) => number, one: (i: number) => Wave, gain: (i: number) => number = () => 1): Wave => {
  const out = wave(sec)
  for (let i = 0; i < n; i++) add(out, one(i), at(i), gain(i))
  return out
}
const puff = (d: Dice, sec: number, hz: number | ((t: number) => number), q: number, by = 1): Wave => shape(pass(hiss(sec, d), 'band', hz, q), (t) => hump(t / sec) ** by)
const bent = (points: readonly (readonly [u: number, hz: number])[]) => (u: number): number => {
  let i = 0
  while (i < points.length - 2 && points[i + 1]![0] < u) i++
  const [a, b] = [points[i]!, points[i + 1]!], k = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0] || 1))), s = k * k * (3 - 2 * k)
  return a[1] * (b[1] / a[1]) ** s
}
/** The chest it comes out of. */
const chest = (w: Wave, modes: readonly Mode[], much: number): Wave => add(ring(w, modes.map(([f, t, g]) => [f, t, g * much] as Mode)), w)
const HEN: readonly Mode[] = [[96, 0.05, 0.03], [170, 0.045, 0.03], [330, 0.03, 0.02]]

/** One turn of a lark's song: she has a hundred, says each a few times, and goes on to the next without drawing breath. */
function turn(d: Dice, kind: number): Wave {
  const hi = 3300 + 1700 * d(), lo = 2100 + 700 * d()
  switch (kind % 6) {
    // A row of drops.
    case 0: { const n = 4 + Math.floor(5 * d()), each = 0.052 + 0.03 * d(), one = tone(each * 0.8, (t) => hi - (hi - lo) * (t / each) ** 0.7, (t) => hump(t / (each * 0.8)) ** 0.7); return row(n * each + 0.02, n, (i) => i * each, () => one, (i) => 0.75 + 0.25 * hump((i + 1) / (n + 1))) }
    // Up and down so fast that it buzzes.
    case 1: { const sec = 0.16 + 0.16 * d(), beat = 68 + 40 * d(), c = (hi + lo) / 2; return tone(sec, (t) => c * (1 + 0.13 * Math.sin(TAU * beat * t)), (t) => hump(t / sec) ** 0.5) }
    // A whistle that asks.
    case 2: { const sec = 0.11 + 0.1 * d(); return tone(sec, (t) => lo + (hi - lo) * (t / sec) ** 1.6, (t) => hump(t / sec) ** 0.6, [1, 0.05]) }
    // Two that take turns.
    case 3: { const n = 3 + Math.floor(3 * d()), a = tone(0.042, (t) => hi * (1 - 1.6 * t), (t) => hump(t / 0.042)), b = tone(0.05, (t) => lo * (1 + 2.4 * t), (t) => hump(t / 0.05)); return row(n * 0.112 + 0.05, n * 2, (i) => i * 0.056, (i) => (i % 2 ? b : a)) }
    // A bow over the sky.
    case 4: { const sec = 0.17 + 0.12 * d(); return tone(sec, (t) => lo + (hi - lo) * hump(t / sec) ** 0.8, (t) => hump(t / sec) ** 0.5, [1, 0.04]) }
    default: { const n = 6 + Math.floor(6 * d()), one = tone(0.019, () => hi * 0.96, (t) => hump(t / 0.019)); return row(n * 0.034 + 0.02, n, (i) => i * 0.034, () => one, (i) => 0.6 + (0.4 * i) / n) }
  }
}
/** Wings, so many times a second, that come past: nearer, and lower as soon as they are by. */
function wings(d: Dice, hz: number, sec: number, uneven: number): Wave {
  const a = d() * 6, b = d() * 6, near = 0.42 + 0.12 * d()
  let p = 0
  const w = make(sec, (t) => {
    const u = t / sec, x = (u - near) / 0.2, by = 1 - 0.055 * (x / Math.sqrt(1 + x * x)), f = hz * by * (1 + uneven * (Math.sin(TAU * 2.3 * t + a) + 0.6 * Math.sin(TAU * 5.1 * t + b)))
    p = (p + f / RATE) % 1
    const beat = p < 0.3 ? Math.sin((Math.PI * p) / 0.3) : -0.43 * Math.sin((Math.PI * (p - 0.3)) / 0.7)
    return (beat * hump(u) ** 1.5) / (1 + 3.4 * x * x * 0.3)
  })
  return add(pass(w, 'low', 3400), pass(w, 'band', 720, 1), 0, 0.5)
}
/** Air through two holes as wide as he is. */
const nostrils = (d: Dice, sec: number, out: boolean): Wave => {
  const w = pass(hiss(sec, d), 'band', (t) => (out ? 340 - 130 * (t / sec) : 420 + 260 * (t / sec)), 0.8), low = pass(hiss(sec, d), 'low', 150)
  return shape(add(w, low, 0, out ? 1.5 : 0.7), (t) => hump((t / sec) ** (out ? 0.55 : 1.2)) ** 1.2 * (1 + (out ? 0.22 : 0.05) * Math.sin(TAU * 17 * t)))
}

export const VOICES = {
  // ---- in the air
  lark: { loud: -36, far: 0.7, takes: 18, make: (d, n) => turn(d, n) },
  /** The two notes everybody knows. */
  cuckoo: { loud: -36, far: 1.6, takes: 2, make: () => { const call = (f: number, sec: number) => tone(sec, (t) => f * (1 - 0.05 * Math.exp(-t * 60) + 0.006 * Math.sin(TAU * 6 * t)), (t) => Math.min(1, t / 0.028) * Math.min(1, (sec - t) / 0.06), [1, 0.1, 0.025]); return add(add(wave(0.62), call(662, 0.15)), call(524, 0.24), 0.32, 0.9) } },
  swallow: { loud: -41, far: 0.2, takes: 4, make: (d) => {
    const n = 7 + Math.floor(5 * d()), out = wave(1.6)
    let at = 0.01
    for (let i = 0; i < n; i++) { const [a, b, s] = [3100 + 1900 * d(), 3200 + 2300 * d(), 0.035 + 0.05 * d()]; add(out, tone(s, (t) => a + (b - a) * (t / s), (t) => hump(t / s) ** 0.8, [1, 0.12]), at, 0.5 + 0.5 * d()); at += s + 0.015 + 0.045 * d() }
    // And at the end she grinds a very small coffee mill.
    return d() < 0.6 ? add(out, row(0.3, 11, (i) => i * 0.022, () => tone(0.014, () => 3900, (t) => hump(t / 0.014), [1, 0.3])), at + 0.02, 0.5) : out
  } },
  /** Black, with a grey neck, and she has seen everything. */
  jackdaw: { loud: -30, far: 0.5, takes: 4, make: (d, n) => {
    const one = (k: number) => { const f = bent([[0, 820 * k], [0.18, 1180 * k], [1, 640 * k]]), sec = 0.13; return pass(tone(sec, (t) => f(t / sec) * (1 + 0.03 * (d() - 0.5)), (t) => Math.min(1, t / 0.004) * Math.exp(-t * 13) * Math.min(1, (sec - t) / 0.03), [0.5, 1, 0.85, 0.5, 0.3, 0.16]), 'low', 5200) }
    return n % 2 ? add(add(wave(0.45), one(1)), one(0.94), 0.21, 0.8) : one(1.02)
  } },
  crow: { loud: -29, far: 0.6, takes: 3, make: (d) => say('k R:60 a:240 h:40', { pitch: [[0, 330 + 30 * d()], [0.3, 400], [1, 300]], size: 0.95, rough: 0.85, tight: 1, breath: 0.5, seed: 1 + Math.floor(d() * 99) }) },
  owl: { loud: -35, far: 1.1, takes: 2, make: (d) => {
    const hoo = (sec: number, f: number, quavers = 0) => add(tone(sec, (t) => f * (1 + 0.035 * hump(t / sec) - 0.03 * (t / sec)), (t) => hump(Math.min(1, t / sec)) ** 0.6 * (quavers ? 0.55 + 0.45 * Math.sin(TAU * quavers * t - 1.5) * Math.max(0, 1 - (t / sec) * 1.4) : 1), [1, 0.14, 0.05]), puff(d, sec, f, 3), 0, 0.12)
    return add(add(add(wave(5.6), hoo(0.85, 588)), hoo(0.14, 560), 3.3, 0.5), hoo(1.5, 594, 8.5), 3.75, 0.95)
  } },
  /** Fourteen in half a second, on a dead branch that he has chosen for its sound. */
  woodpecker: { loud: -33, far: 1.2, takes: 3, make: (d) => {
    const k = 0.92 + 0.2 * d(), at = (i: number) => 0.0445 * i - 0.00055 * i * i
    return row(0.85, 14, at, () => ring(push(0.9, d, 0.2), [[415 * k, 0.05, 0.8], [760 * k, 0.045, 0.8], [1280 * k, 0.025, 0.4], [2350 * k, 0.012, 0.2]], 0.09), (i) => Math.min(1, 0.55 + 0.12 * i) * (1 - 0.045 * Math.max(0, i - 6)))
  } },
  bee: { loud: -38, far: 0, takes: 4, make: (d) => wings(d, 222 + 26 * d(), 2.3 + 1.2 * d(), 0.012) },
  /** She has no plan. */
  fly: { loud: -40, far: 0, takes: 3, make: (d) => wings(d, 172 + 14 * d(), 1.7 + 0.8 * d(), 0.05) },
  grasshopper: { loud: -36, far: 0, takes: 3, make: (d) => add(add(wave(0.4), ring(push(0.4, d), [[2600, 0.012, 1], [900, 0.02, 0.5]], 0.03)), shape(pass(hiss(0.3, d), 'high', 3800), (t) => hump(t / 0.3) * (0.5 + 0.5 * Math.sign(Math.sin(TAU * 58 * t)))), 0.02, 0.3) },
  // ---- on two legs, and as high as a house
  /** One eye, and she does not know what he is. */
  cluck: { loud: -28, far: 0.12, takes: 5, make: (d, n) => {
    const k = 0.92 + 0.16 * d()
    return chest(say(['b O:75 k', 'b o:60 k', 'g O:55 k', 'b O:70 k', 'b o:85 y:30'][n % 5]!, { pitch: [[0, 215 * k], [0.4, 262 * k], [1, (n % 5 === 4 ? 330 : 176) * k]], size: 0.92, tight: 0.95, rough: 0.25, breath: 0.12, seed: n + 1 }), HEN, 1)
  } },
  /** Now she knows. */
  bucks: { loud: -26, far: 0.25, takes: 3, make: (d) => {
    const k = 0.95 + 0.1 * d(), out = wave(2.1), one = (long: number, f: number, up: number) => say(`b O:${long} k`, { pitch: [[0, f * k], [0.35, f * 1.2 * k], [1, f * up * k]], size: 0.9, tight: 1, rough: 0.3, breath: 0.1, seed: Math.floor(d() * 99) })
    let at = 0
    for (let i = 0; i < 4; i++) add(out, one(55, 232, 0.8), at, 0.6 + 0.08 * i), (at += 0.2 + 0.05 * d())
    // Buck, buck, buck, bu-GAWK.
    add(out, one(50, 250, 1.1), at, 0.8)
    return chest(add(out, say('g a:330 k', { pitch: [[0, 300 * k], [0.2, 560 * k], [0.6, 520 * k], [1, 330 * k]], size: 0.98, tight: 1, rough: 0.35, breath: 0.15, seed: 7 }), at + 0.13, 1.1), HEN, 1)
  } },
  /** To herself, in the sun. */
  croons: { loud: -34, far: 0, takes: 3, make: (d) => chest(say(`k R:${520 + 300 * d()} o:180`, { pitch: [[0, 178], [0.5, 205], [1, 160]], size: 0.88, tight: 0.7, breath: 0.25, flutter: 21, seed: 3 }), HEN, 0.8) },
  cock: { loud: -25, far: 1.4, takes: 2, make: (d) => {
    const k = 0.97 + 0.06 * d()
    const w = say('k i:150 k e:190 r i:210 k i:760 a:520 h:60', { pitch: [[0, 330 * k], [0.08, 400 * k], [0.12, 470 * k], [0.22, 520 * k], [0.27, 500 * k], [0.36, 560 * k], [0.42, 620 * k], [0.68, 655 * k], [0.84, 560 * k], [1, 330 * k]], size: 1.02, tight: 1, rough: 0.22, breath: 0.12, shake: [6.5, 14], slow: 1.2, seed: 5 })
    return chest(w, [[210, 0.04, 0.02], [480, 0.03, 0.02], [1180, 0.02, 0.012]], 1)
  } },
  chick: { loud: -35, far: 0.15, takes: 5, make: (d, n) => row(0.6, 1 + (n % 3), (i) => i * (0.15 + 0.03 * (n % 2)), () => { const f = 2350 + 500 * d(), sec = 0.085 + 0.03 * d(); return tone(sec, (t) => f * (1.18 - 0.36 * (t / sec) + 0.12 * hump(t / sec)), (t) => hump(t / sec) ** 0.6, [1, 0.3, 0.08]) }) },
  // ---- on four
  /** In, and out: grass moves with it. */
  breathes: { loud: -33, far: 0.2, takes: 3, make: (d) => add(add(wave(5.4), nostrils(d, 1.9, false), 0, 0.5), nostrils(d, 2.8, true), 2.25, 1) },
  /** From one side to the other, wet, and with all the time in the world. */
  chews: { loud: -36, far: 0.1, takes: 4, make: (d) => {
    const out = wave(0.95)
    for (let i = 0; i < 90; i++) { const u = d() ** 0.8; add(out, ring(push(0.4 + d(), d, 0.8), [[260 + 900 * d(), 0.012, 0.8], [1500 + 1200 * d(), 0.005, 0.3]], 0.02), 0.05 + 0.5 * u, hump(0.05 + 0.9 * u) * d() ** 2) }
    add(out, tone(0.09, (t) => 160 + 900 * t, (t) => hump(t / 0.09)), 0.6, 0.35)
    return pass(add(out, ring(push(12, d, 0.3), [[62, 0.1, 1], [118, 0.06, 0.5]], 0.14), 0.02, 0.9), 'low', 3200)
  } },
  /** Everything is as it should be. */
  groans: { loud: -29, far: 0.35, takes: 2, make: (d) => add(say('m:420 O:380 m:900 h:300', { pitch: [[0, 62], [0.25, 74 + 6 * d()], [0.6, 66], [1, 48]], size: 0.6, tight: 0.55, breath: 0.35, rough: 0.12, slow: 4, seed: 2 }), nostrils(d, 1.4, true), 1.9, 0.12) },
  /** On its hind legs, and everybody in the rocks is gone. */
  marmot: { loud: -27, far: 1.1, takes: 3, make: (d) => { const sec = 0.2 + 0.04 * d(), f = 2750 * (0.97 + 0.06 * d()); return tone(sec, (t) => f * (1.06 - 0.02 * Math.exp(-t * 90) - 0.22 * (t / sec) ** 2.2), (t) => Math.min(1, t / 0.006) * Math.min(1, (sec - t) / 0.05) * (0.8 + 0.2 * hump(t / sec)), [1, 0.16, 0.05]) } },
  frog: { loud: -31, far: 0.15, takes: 3, make: (d) => {
    const n = 15 + Math.floor(5 * d()), k = 0.94 + 0.12 * d()
    return row(0.8, n, (i) => 0.034 * i + 0.0003 * i * i, () => ring(push(0.7, d, 0.3), [[560 * k, 0.018, 0.7], [1180 * k, 0.014, 1], [2050 * k, 0.008, 0.35]], 0.03), (i) => hump(0.12 + (0.8 * i) / n) ** 0.7)
  } },
  /** He has never been so fast. */
  wheee: { loud: -38, far: 0, takes: 3, make: (d, n) => say('w i:780 h:80', { pitch: [[0, 720], [0.25, 1180 + 90 * n], [0.8, 1260], [1, 900]], size: 2.2, tight: 0.3, breath: 0.45, shake: [7.5, 45], seed: n + 2 + Math.floor(d() * 9) }) },
  /** A very small saw, and at the end of it a whistle. */
  dozes: { loud: -40, far: 0, takes: 2, make: (d) => add(add(wave(2.3), pass(say('n:90 R:520', { pitch: [[0, 260], [1, 330]], size: 1.7, breath: 0.6, flutter: 26, seed: 4 }), 'low', 2600), 0, 0.6), add(puff(d, 0.75, (t) => 1500 - 500 * t, 5, 0.8), tone(0.7, (t) => 1240 - 260 * t, (t) => 0.3 * hump(t / 0.7))), 1.1, 0.7) },
  /** A nose, and all the rest comes after it. */
  snuffles: { loud: -38, far: 0, takes: 3, make: (d) => { const n = 5 + Math.floor(4 * d()); return row(1, n, (i) => i * (0.1 + 0.02 * (i % 2)), (i) => puff(d, 0.07 + 0.03 * d(), (i % 2 ? 1900 : 1250) + 400 * d(), 1.4, 0.9), () => 0.5 + 0.5 * d()) } },
  // ---- and what is of wood, iron and water
  /** The cellar door: two hinges of iron as long as he, and three hundredweight of larch that lean on them. */
  hinge: { loud: -29, far: 0.2, takes: 2, make: (d) => {
    const sec = 1.9, way = bent([[0, 34], [0.18, 118], [0.4, 92], [0.62, 168], [0.85, 120], [1, 46]])
    const w = slips(sec, (t) => way(t / sec) * (1 + 0.05 * Math.sin(TAU * 7 * t)), d, 0.05)
    return shape(add(ring(w, [[236, 0.07, 0.6], [418, 0.08, 0.9], [705, 0.06, 0.8], [1130, 0.05, 0.6], [1890, 0.035, 0.45], [2740, 0.02, 0.25]], 0.1), ring(w, [[88, 0.09, 1.2]], 0.1), 0, 0.5), (t) => Math.min(1, t / 0.05) * Math.min(1, Math.max(0, sec + 0.05 - t) / 0.2))
  } },
  /** The hammer in the mill comes down. */
  stamp: { loud: -32, far: 0.15, takes: 3, make: (d) => add(add(wave(0.5), ring(push(5, d, 0.2), [[74, 0.2, 1], [131, 0.13, 0.7], [248, 0.08, 0.5], [510, 0.05, 0.3], [1020, 0.03, 0.12]], 0.3)), ring(push(1.4, d, 0.3), [[340, 0.06, 0.6], [780, 0.04, 0.3]], 0.08), 0.33, 0.22) },
  /** A milk can as high as a tree is hit: it has a neck, and speaks through it. */
  churn: { loud: -26, far: 0.25, takes: 3, make: (d) => { const k = 0.97 + 0.06 * d(); return ring(push(1.6, d, 0.3), [[118 * k, 0.9, 0.9], [196 * k, 1.1, 0.8], [311 * k, 0.9, 0.55], [467 * k, 0.8, 0.45], [702 * k, 0.6, 0.3], [1190 * k, 0.45, 0.2], [1960 * k, 0.3, 0.12], [3150 * k, 0.16, 0.06]], 1.3) } },
  apple: { loud: -31, far: 0.1, takes: 3, make: (d) => add(add(wave(0.45), ring(push(7, d, 0.3), [[92, 0.09, 1], [176, 0.05, 0.5]], 0.14)), row(0.35, 9, () => 0.02 + 0.2 * d() ** 1.5, () => puff(d, 0.05, 2200 + 1500 * d(), 1)), 0, 0.3) },
  /** All the leaves of a branch, one after the other. */
  leaves: { loud: -36, far: 0.15, takes: 3, make: (d) => { const sec = 1.2, out = shape(pass(pass(hiss(sec, d), 'high', 1100), 'low', 4300), (t) => 0.09 * hump((t / sec) ** 0.55) ** 1.5); for (let i = 0; i < 240; i++) { const u = d() ** 1.3; add(out, ring(push(0.2 + 0.3 * d(), d, 0.9), [[1400 + 3000 * d(), 0.008, 1]], 0.014), 0.02 + 1.1 * u, 1.3 * hump(0.08 + 0.9 * u) * d() ** 2.4) } return out } },
  /** A dandelion clock, when he rolls through it: a breath, and then all of them go up into the light, and one nearly hears each. */
  parachutes: { loud: -37, far: 0.1, takes: 4, make: (d) => {
    const out = add(wave(1.9), puff(d, 0.34, (t) => 1500 + 2600 * t, 0.7, 1.4), 0, 0.5), chord = [2093, 2349, 2637, 3136, 4186, 4699]
    for (let i = 0; i < 46; i++) { const u = d() ** 0.9, f = chord[Math.min(5, Math.floor(6 * (0.25 * d() + 0.75 * u)))]! * (0.997 + 0.006 * d()); add(out, ring(push(0.3, d, 0.3), [[f, 0.09 + 0.12 * d(), 1]], 0.2), 0.03 + 1.35 * u, 0.5 * (1 - 0.7 * u) * d() ** 1.4) }
    return out
  } },
  /** Each a glass, and somebody has filled them to a chord. */
  icicle: { loud: -34, far: 0.1, takes: 5, make: (d, n) => { const f = [1568, 1760, 2093, 2349, 2637][n % 5]!; return ring(push(0.25, d, 0.1), [[f, 0.7, 1], [f * 1.002, 0.55, 0.4], [f * 2.74, 0.22, 0.3], [f * 5.2, 0.07, 0.1]], 0.8) } },
} satisfies Record<string, { loud: number; /** 0 near by, 1 all over the alp. */ far: number; /** How many of each. */ takes: number; make(dice: Dice, take: number): Wave }>
export type AlpVoice = keyof typeof VOICES
export const VOICE_IDS = Object.keys(VOICES) as AlpVoice[]
export const voice = (id: AlpVoice, take = 0): Wave => {
  const v = VOICES[id], n = ((take % v.takes) + v.takes) % v.takes
  return kept(`alp.voice.${id}.${n}`, () => ends(trimmed(level((v.make as (d: Dice, n: number) => Wave)(rng(VOICE_IDS.indexOf(id) * 53 + n * 7 + 900), n), v.loud, 0.6)), 0.001, 0.015))
}
