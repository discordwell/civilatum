import { rng } from '../../../../ui/audio/synth'
import { add, ends, hiss, hump, level, make, pass, push, RATE, ring, shape, TAU, trimmed, wave } from '../dsp'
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

/** What is said through a beak: a reed that is never even, breath beside it, and a windpipe that makes three or four of its tones loud. No mouth moves, as it does with people: it is always the same vowel. `rough`: how uneven, 0 to 1 and more; most of it at the beginning, until the reed has found its note. */
function beak(d: Dice, sec: number, f: (u: number) => number, a: (u: number) => number, pipe: readonly (readonly [hz: number, wide: number, gain: number])[], rough: (u: number) => number, breath: number): Wave {
  const out = wave(sec), top = Math.floor(7500 / Math.max(...[0, 0.25, 0.5, 0.75, 1].map(f))), amp = new Float32Array(top)
  let [p, slow, quick, loud, bent] = [0, 0, 0, 1, 1]
  for (let i = 0; i < out.length; i++) {
    const u = i / out.length
    if (i % 32 === 0) {
      slow += 0.022 * (d() - 0.5 - slow)
      quick += 0.4 * (d() - 0.5 - quick)
      const r = rough(u), hz = f(u)
      loud = Math.max(0, 1 + r * 3.4 * quick)
      bent = 1 + 0.13 * slow + 0.2 * r * quick
      // What is high in it goes first: nobody has as much breath at the end as at the beginning.
      for (let k = 1; k <= top; k++) amp[k - 1] = pipe.reduce((n, [at, wide, g]) => n + g * Math.exp(-(((k * hz - at) / wide) ** 2)), 0.003) * (k * hz > 2000 ? 1.15 - 0.85 * u : 1)
    }
    p += (TAU * f(u) * bent) / RATE
    let v = 0
    // A bird has two of them, and until both have found the same note one hears it.
    for (let k = 0; k < top; k++) v += amp[k]! * (Math.sin(p * (k + 1) + k * k * 0.7) + 0.45 * Math.exp(-3 * u) * Math.sin(p * (k + 1) * 1.021 + k))
    out[i] = v * loud * a(u)
  }
  const air = hiss(sec, d)
  for (const [hz, wide, g] of pipe) add(out, shape(pass(pass(air, 'band', hz, Math.max(0.8, hz / wide / 2)), 'low', hz * 2), (t) => a(t / sec) * (0.4 + rough(t / sec))), 0, breath * g)
  return out
}
/** One cluck: the hollow of her throat, here at 640 Hz, in a hen that fits under an arm at 780. It is no knock: it swells for a twentieth of a second and dies as fast as it came, and that is what one knows it by. What the beak adds is over before that. */
const cluck = (d: Dice, k: number, rises = 1): Wave => {
  const [sec, top] = [0.15, 0.05], dies = (t: number, up: number, down: number): number => (t < top ? Math.exp((t - top) * up) : Math.exp((top - t) * down)) * Math.min(1, t / 0.004, (sec - t) / 0.02)
  let [p, slow] = [0, 0]
  const way = (t: number): number => 640 * k * (0.965 + 0.05 * hump(Math.min(1, t / 0.11))) * (1 + (rises - 1) * (t / sec))
  const throat = make(sec, (t) => { slow += 0.04 * (d() - 0.5 - slow); p += (TAU * way(t) * (1 + 2.2 * slow)) / RATE; return (Math.sin(p) + 0.08 * Math.sin(2 * p)) * dies(t, 58, 52) })
  const breath = shape(add(pass(hiss(sec, d), 'band', way, 4.5), pass(hiss(sec, d), 'band', 178 * k, 2.5), 0, 0.5), (t) => dies(t, 52, 46))
  const beak = shape(add(pass(hiss(sec, d), 'band', 2010 * k, 4), pass(hiss(sec, d), 'band', 1330 * k, 4), 0, 0.5), (t) => dies(t + 0.012, 80, 85))
  return add(add(throat, breath, 0, 1.6), beak, 0, 0.5)
}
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
/** Wings, so many times a second, that come past: nearer, and lower as soon as they are by. No two strokes are alike, and there is more air in it than tone. */
export function wings(d: Dice, hz: number, sec: number, uneven: number): Wave {
  const [a, b, near] = [d() * 6, d() * 6, 0.42 + 0.12 * d()]
  let [p, loud, long] = [1, 1, 1]
  const by = (u: number): number => { const x = (u - near) / 0.2; return hump(u) ** 1.4 / (1 + x * x) }
  const beats = make(sec, (t) => {
    const x = (t / sec - near) / 0.2, f = hz * (1 - 0.055 * (x / Math.sqrt(1 + x * x))) * (1 + uneven * (Math.sin(TAU * 2.3 * t + a) + 0.6 * Math.sin(TAU * 5.1 * t + b))) * long
    p += f / RATE
    if (p >= 1) p -= 1, (loud = 0.55 + 0.9 * d()), (long = 0.982 + 0.036 * d())
    return loud * (p < 0.3 ? Math.sin((Math.PI * p) / 0.3) : -0.43 * Math.sin((Math.PI * (p - 0.3)) / 0.7)) * by(t / sec)
  })
  // The air they beat, in time with them.
  const air = hiss(sec, d), body = add(add(pass(beats, 'low', 1500), pass(beats, 'band', 620, 1.2), 0, 0.9), pass(beats, 'band', 1900, 1), 0, 1.1)
  for (let i = 0; i < air.length; i++) air[i]! *= Math.abs(beats[i]!) + 0.12 * by(i / air.length)
  return add(add(body, pass(air, 'band', 2400, 0.6), 0, 0.75), pass(air, 'band', 700, 0.8), 0, 0.5)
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
  cuckoo: { loud: -36, far: 1.6, takes: 2, make: (d) => { const call = (f: number, sec: number) => { const a = (t: number) => Math.min(1, t / 0.022) * Math.min(1, (sec - t) / 0.07) * (0.75 + 0.25 * hump(Math.min(1, t / sec))); return add(tone(sec, (t) => f * (1 - 0.07 * Math.exp(-t * 45) + 0.012 * hump(Math.min(1, t / sec))) * (1 + 0.006 * (d() - 0.5)), a, [1, 0.13, 0.05]), shape(pass(hiss(sec, d), 'band', f * 1.05, 3), a), 0, 0.5) }; return add(add(wave(0.62), call(662, 0.15)), call(524, 0.24), 0.32, 0.9) } },
  /** The smallest of the wood, on the highest twig: two notes like a very small pump. */
  tit: { loud: -42, far: 0.7, takes: 4, make: (d, n) => { const k = 0.95 + 0.1 * d(), many = 3 + (n % 3), each = 0.27 + 0.05 * d(), one = (hz: number, to: number, sec: number) => tone(sec, (t) => hz + (to - hz) * (t / sec), (t) => hump(t / sec) ** 0.6, [1, 0.06]); return row(many * each + 0.2, many * 2, (i) => Math.floor(i / 2) * each + (i % 2) * 0.115, (i) => (i % 2 ? one(4350 * k, 4150 * k, 0.12) : one(5900 * k, 6250 * k, 0.085)), (i) => (i % 2 ? 1 : 0.7)) } },
  swallow: { loud: -41, far: 0.2, takes: 4, make: (d) => {
    const n = 7 + Math.floor(5 * d()), out = wave(1.6)
    let at = 0.01
    for (let i = 0; i < n; i++) { const [a, b, s] = [3100 + 1900 * d(), 3200 + 2300 * d(), 0.035 + 0.05 * d()]; add(out, tone(s, (t) => a + (b - a) * (t / s), (t) => hump(t / s) ** 0.8, [1, 0.12]), at, 0.5 + 0.5 * d()); at += s + 0.015 + 0.045 * d() }
    // And at the end she grinds a very small coffee mill.
    return d() < 0.6 ? add(out, row(0.3, 11, (i) => i * 0.022, () => tone(0.014, () => 3900, (t) => hump(t / 0.014), [1, 0.3])), at + 0.02, 0.5) : out
  } },
  /** Black, with a grey neck, and she has seen everything. */
  jackdaw: { loud: -30, far: 0.5, takes: 4, make: (d, n) => {
    const one = (k: number) => { const f = bent([[0, 820 * k], [0.18, 1180 * k], [1, 640 * k]]), sec = 0.13; return pass(tone(sec, (t) => f(t / sec) * (1 + 0.03 * (d() - 0.5)), (t) => Math.min(1, t / 0.004) * Math.exp(-t * 13) * Math.min(1, (sec - t) / 0.03) * (0.75 + 0.5 * d()), [0.35, 1, 0.9, 0.7, 0.45, 0.3, 0.16]), 'low', 6200) }
    return n % 2 ? add(add(wave(0.45), one(1)), one(0.94), 0.21, 0.8) : one(1.02)
  } },
  caws: { loud: -29, far: 0.6, takes: 3, make: (d) => say('k R:60 a:240 h:40', { pitch: [[0, 330 + 30 * d()], [0.3, 400], [1, 300]], size: 0.95, rough: 0.85, tight: 1, breath: 0.5, seed: 1 + Math.floor(d() * 99) }) },
  /** From very far down, and there is more air in it than voice. */
  owl: { loud: -34, far: 1.1, takes: 2, make: (d) => {
    const hoo = (sec: number, f: number, quavers = 0): Wave => {
      const a = (t: number) => hump(Math.min(1, t / sec)) ** 0.75 * (quavers && t < sec * 0.55 ? 0.25 + 0.75 * Math.max(0, Math.sin(TAU * quavers * t - 0.9)) : 1), w = tone(sec, (t) => f * (0.94 + 0.08 * hump(Math.min(1, t / sec) ** 0.7)) * (1 + 0.004 * (d() - 0.5)), a, [1, 0.22, 0.12, 0.03])
      return add(w, shape(pass(hiss(sec, d), 'band', f * 1.1, 2.2), a), 0, 0.42)
    }
    return add(add(add(wave(5.8), hoo(0.95, 405)), hoo(0.17, 380), 3.3, 0.55), hoo(1.7, 412, 7.2), 3.78, 1)
  } },
  /** Fourteen in half a second, on a dead branch that he has chosen for its sound. */
  woodpecker: { loud: -33, far: 1.2, takes: 3, make: (d) => {
    const k = 0.92 + 0.2 * d(), at = (i: number) => 0.0445 * i - 0.00055 * i * i
    // Dry and far apart in pitch, and the wood goes on a little after each.
    return pass(row(1, 14, at, () => add(ring(push(0.35, d, 0.3), [[620 * k, 0.022, 0.7], [1130 * k, 0.02, 1], [1890 * k, 0.014, 0.7], [3050 * k, 0.008, 0.4]], 0.05), ring(push(1.2, d, 0.2), [[310 * k, 0.05, 0.5]], 0.07), 0, 0.5), (i) => Math.min(1, 0.45 + 0.14 * i) * (1 - 0.05 * Math.max(0, i - 6))), 'high', 240)
  } },
  bee: { loud: -38, far: 0, takes: 4, make: (d) => wings(d, 222 + 26 * d(), 2.3 + 1.2 * d(), 0.012) },
  /** She has no plan. */
  fly: { loud: -40, far: 0, takes: 3, make: (d) => wings(d, 172 + 14 * d(), 1.7 + 0.8 * d(), 0.05) },
  /** A file over a wing, eleven times, and he is gone. */
  grasshopper: { loud: -38, far: 0, takes: 3, make: (d) => { const n = 9 + Math.floor(4 * d()), hz = 6200 + 1800 * d(); return row(1.1, n, (i) => i * 0.083, () => shape(pass(pass(hiss(0.055, d), 'band', hz, 1.5), 'high', 3000), (t) => hump(t / 0.055) * (0.6 + 0.4 * Math.sin(TAU * 260 * t))), (i) => Math.min(1, 0.25 + i / 7)) } },
  /** Always on the other side of the trunk, and very cross about it. */
  squirrel: { loud: -34, far: 0.3, takes: 3, make: (d) => { const n = 6 + Math.floor(4 * d()); return row(1.1, n, (i) => i * (0.088 + 0.006 * i) + 0.01 * d(), () => add(tone(0.05, (t) => 1750 - 11000 * t * t * 9, (t) => hump(t / 0.05) ** 0.7, [1, 0.4, 0.25]), puff(d, 0.045, 3300, 1, 1), 0, 0.7), (i) => 1 - 0.07 * i) } },
  // ---- on two legs, and as high as a house
  /** One eye, and she does not know what he is. */
  cluck: { loud: -28, far: 0.12, takes: 6, make: (d, n) => cluck(d, 0.93 + 0.14 * d(), n % 6 === 5 ? 1.35 : 0.96) },
  /** Now she knows. */
  bucks: { loud: -26, far: 0.25, takes: 3, make: (d) => {
    const k = 0.95 + 0.1 * d(), out = wave(2.6), sec = 0.27
    let at = 0
    for (let i = 0; i < 4; i++) add(out, cluck(d, k * (1 + 0.02 * i)), at, 1.5 + 0.3 * i), (at += 0.17 + 0.07 * d())
    // Buck, buck, buck, bu-GAWK. In that one the throat is too small, and it breaks.
    const cry = beak(d, sec, bent([[0, 296 * k], [0.1, 318 * k], [0.7, 312 * k], [1, 270 * k]]), (u) => Math.min(1, u / 0.03) * (u < 0.55 ? 1 : Math.max(0, 1 - (u - 0.55) / 0.45) ** 1.4), [[312, 60, 0.12], [628, 110, 1], [940, 140, 0.34], [1420, 420, 0.42], [2150, 420, 0.34], [2900, 380, 0.2]], () => 1.7, 1.4)
    add(out, pass(pass(cry, 'low', 3300), 'low', 3900), at - 0.03, 0.9)
    for (let i = 0; i < 3; i++) add(out, cluck(d, k * (0.99 - 0.02 * i)), at + 0.36 + 0.22 * i + 0.06 * d(), 1.3 - 0.3 * i)
    return out
  } },
  /** To herself, in the sun. */
  croons: { loud: -34, far: 0, takes: 3, make: (d) => { const sec = 0.8 + 0.5 * d(), beat = 17 + 4 * d(), k = 0.94 + 0.12 * d(); return beak(d, sec, (u) => k * (318 + 40 * hump(u)), (u) => hump(u) ** 0.6 * (0.35 + 0.65 * Math.max(0, Math.sin(TAU * beat * u * sec)) ** 0.7), [[230, 70, 0.3], [640, 90, 1], [1290, 200, 0.2], [2050, 300, 0.12]], () => 0.8, 0.8) } },
  /** With his whole body: two short ones to get on his toes, and then one as long as he has breath. The octave over the note is the loud one. */
  cock: { loud: -26, far: 0.9, takes: 2, make: (d) => {
    const k = 0.97 + 0.06 * d(), out = wave(2.6), pipe = [[600, 110, 0.32], [1220, 170, 1], [1830, 190, 0.24], [2440, 160, 0.07], [3660, 260, 0.09]] as const
    const syllable = (at: number, sec: number, f: readonly (readonly [number, number])[], g: number, rough: (u: number) => number, a: (u: number) => number): void => void add(out, beak(d, sec, bent(f.map(([u, hz]) => [u, hz * k] as const)), (u) => Math.min(1, (u * sec) / 0.012) * a(u), pipe, rough, 0.3), at, g)
    const dies = (u: number) => Math.exp(-2.6 * u) * Math.min(1, (1 - u) / 0.2)
    syllable(0, 0.24, [[0, 440], [0.3, 462], [1, 446]], 0.75, () => 1.3, dies)
    syllable(0.29, 0.17, [[0, 545], [0.5, 580], [1, 566]], 0.7, () => 1, dies)
    // It is hoarse until it has found its note, holds it, and at the end there is no breath left, only air.
    syllable(0.5, 1.95, [[0, 560], [0.02, 632], [0.18, 618], [0.6, 612], [0.76, 606], [0.8, 596], [1, 590]], 1, (u) => 1.1 * Math.exp(-u * 5) + 0.1 + (u > 0.78 ? 0.9 : 0), (u) => (u < 0.77 ? 0.92 + 0.08 * Math.sin(u * 40) : 0.3 * Math.exp(-(u - 0.77) * 9) * Math.min(1, (1 - u) / 0.1)))
    return out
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
  frog: { loud: -30, far: 0.15, takes: 3, make: (d) => {
    const n = 26 + Math.floor(6 * d()), k = 0.92 + 0.12 * d(), each = 0.0142
    return pass(row(0.62, n, (i) => each * i * (1 + 0.004 * i) + 0.0008 * d(), () => ring(push(0.35, d, 0.5), [[620 * k, 0.012, 0.35], [1080 * k, 0.011, 0.5], [2020 * k, 0.012, 1], [2380 * k, 0.009, 0.5], [4100 * k, 0.005, 0.25]], 0.02), (i) => Math.min(1, 0.25 + 0.045 * i) * Math.min(1, (n - i) / 3) * (0.85 + 0.3 * d())), 'high', 700)
  } },
  /** He has never been so fast. */
  wheee: { loud: -38, far: 0, takes: 3, make: (d, n) => say('w i:780 h:80', { pitch: [[0, 720], [0.25, 1180 + 90 * n], [0.8, 1260], [1, 900]], size: 2.2, tight: 0.3, breath: 0.45, shake: [7.5, 45], seed: n + 2 + Math.floor(d() * 9) }) },
  /** A very small saw, and at the end of it a whistle. */
  dozes: { loud: -40, far: 0, takes: 2, make: (d) => add(add(wave(2.3), pass(say('n:90 R:520', { pitch: [[0, 260], [1, 330]], size: 1.7, breath: 0.6, flutter: 26, seed: 4 }), 'low', 2600), 0, 0.6), add(puff(d, 0.75, (t) => 1500 - 500 * t, 5, 0.8), tone(0.7, (t) => 1240 - 260 * t, (t) => 0.3 * hump(t / 0.7))), 1.1, 0.7) },
  /** A nose, and all the rest comes after it. */
  snuffles: { loud: -38, far: 0, takes: 3, make: (d) => { const n = 5 + Math.floor(4 * d()); return row(1, n, (i) => i * (0.1 + 0.02 * (i % 2)), (i) => puff(d, 0.07 + 0.03 * d(), (i % 2 ? 1900 : 1250) + 400 * d(), 1.4, 0.9), () => 0.5 + 0.5 * d()) } },
  /** Seven metres of cat. One feels it in the wheel before one hears it; in, a moment of nothing, and out, and that is a little lower. */
  purrs: { loud: -30, far: 0.1, takes: 2, make: (d) => {
    const out = wave(2.5)
    for (const [from, long, hz, g] of [[0.02, 1.02, 26, 0.75], [1.1, 1.34, 23.5, 1]] as const) for (let t = 0; t < long;) {
      const k = hump(Math.min(1, t / long)) ** 0.5 * g * (0.75 + 0.5 * d())
      add(out, ring(push(3.4 + 2.4 * d(), d, 0.6), [[52, 0.05, 1], [104, 0.042, 0.9], [186, 0.03, 0.55], [330, 0.02, 0.3], [610, 0.011, 0.14]], 0.07), from + t, k)
      t += (1 + 0.1 * (d() - 0.5)) / hz
    }
    return add(out, shape(pass(hiss(2.5, d), 'band', 480, 0.6), (t) => hump(Math.min(1, t / 1.05)) * 0.7 + (t > 1.1 ? hump(Math.min(1, (t - 1.1) / 1.35)) : 0)), 0, 0.03)
  } },
  /** An eye opens, and she says as little as one can. */
  mrr: { loud: -33, far: 0.05, takes: 2, make: (d) => say('m:90 R:260 a:60', { pitch: [[0, 150], [0.6, 196 + 12 * d()], [1, 172]], size: 0.72, tight: 0.6, breath: 0.25, flutter: 23, seed: 3 }) },
  /** So high that there is only the voice of her, and it falls. */
  eagle: { loud: -37, far: 1.8, takes: 2, make: (d) => row(1.7, 3, (i) => [0, 0.42, 0.78][i]!, (i) => { const f = (2350 - 160 * i) * (0.98 + 0.04 * d()), sec = 0.3 - 0.03 * i; return tone(sec, (t) => f * (0.93 + 0.12 * hump(Math.min(1, (t / sec) * 1.4)) - 0.1 * (t / sec)) * (1 + 0.01 * (d() - 0.5)), (t) => hump(t / sec) ** 0.55, [1, 0.2, 0.06]) }, (i) => 1 - 0.2 * i) },
  /** Eight strong strokes of wings as long as a door. */
  flight: { loud: -33, far: 0.2, takes: 3, make: (d) => row(1.5, 4, (i) => i * 0.34, () => add(puff(d, 0.24, (t) => 620 - 1200 * t, 0.7, 1.6), puff(d, 0.12, 1900, 0.8, 2), 0.02, 0.35), (i) => 1 - 0.14 * i) },
  // ---- and what is of wood, iron and water
  /** It comes over the clouds, and one has time to lean. */
  gust: { loud: -30, far: 0.5, takes: 3, make: (d) => { const sec = 2.7, w = pass(hiss(sec, d), 'band', (t) => 260 + 620 * hump(t / sec) ** 1.5, 1.4), s = pass(hiss(sec, d), 'band', (t) => 700 + 900 * hump(t / sec) ** 1.5, 9); return shape(add(w, s, 0, 0.6), (t) => hump((t / sec) ** 0.8) ** 2) } },
  /** The wire over the abyss, in the wind: it is as long as a street, and it sings the lowest notes there are. */
  wire: { loud: -31, far: 0.5, takes: 2, make: (d) => { const sec = 5.2, a = 6 * d(); return make(sec, (t) => { let v = 0; for (const [f, g] of [[98, 1], [98.7, 0.8], [147.3, 0.55], [196.4, 0.45], [294.8, 0.26], [393.1, 0.17], [589, 0.08], [884, 0.04]] as const) v += g * Math.sin(TAU * f * t + a * g + 0.6 * Math.sin(TAU * 0.7 * t)); return v * hump(t / sec) ** 1.5 * (0.8 + 0.2 * Math.sin(TAU * 1.9 * t + a)) }) } },
  /** A thread as long as a house, with drops on it, is touched. */
  thread: { loud: -36, far: 0.1, takes: 3, make: (d, n) => { const f = [523, 659, 784][n % 3]!; return add(ring(push(0.7, d, 0.2), [[f, 1.1, 1], [f * 2.003, 0.7, 0.5], [f * 3.01, 0.4, 0.3], [f * 4.03, 0.2, 0.16]], 1.2), row(1.2, 16, () => 0.05 + 1 * d() ** 1.4, () => { const g = 1500 + 2200 * d(); return ring(push(0.2, d), [[g, 0.02, 1], [g * 1.7, 0.01, 0.4]], 0.03) }, () => 0.25 * d()), 0, 0.8) } },
  /** The cellar door: two hinges of iron as long as he, and three hundredweight of larch that lean on them. */
  hinge: { loud: -31, far: 0.2, takes: 3, make: (d) => {
    // It sticks and slips, so often a second that it is a tone; and the tone goes down a stair, a step at a time and now and then one back up, until one can count the slips.
    const sec = 1.45, steps: [from: number, hz: number, to: number][] = [], x = wave(sec + 0.05)
    for (let t = 0, hz = 1150 + 350 * d(); t < sec;) { const long = 0.07 + 0.15 * d(); steps.push([t, hz, hz * (0.86 + 0.16 * d())]); t += long; hz = (hz * (d() < 0.25 ? 1.3 : 0.62 + 0.25 * d())) * (t > sec * 0.72 ? 0.55 : 1) }
    for (let t = 0.004, k = 0; t < sec - 0.01;) {
      while (k < steps.length - 1 && steps[k + 1]![0] <= t) k++
      const [from, hz, to] = steps[k]!, next = steps[k + 1]?.[0] ?? sec, f = Math.max(13, hz + (to - hz) * ((t - from) / (next - from))), at = Math.round(t * RATE), g = (0.75 + 0.5 * d()) * (f < 90 ? 1.9 : 1)
      for (let j = 0; j < 26 && at + j < x.length; j++) x[at + j]! += g * Math.exp(-j / 2.6)
      t += (1 + 0.035 * (d() - 0.5)) / f
    }
    const w = ring(x, [[430, 0.012, 0.3], [1060, 0.01, 0.55], [1950, 0.008, 0.6], [3150, 0.005, 0.5]], sec + 0.08)
    return pass(shape(add(w, x, 0, 0.25), (t) => Math.min(1, t / 0.05) * (0.55 + 0.45 * Math.sin(Math.min(1.57, t * 4))) * Math.min(1, Math.max(0, sec + 0.06 - t) / 0.12)), 'high', 140)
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
