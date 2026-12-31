import { mtof, rng } from '../../../ui/audio/synth'
import { add, drive, ends, hiss, hump, level, make, pass, push, RATE, ring, shape, TAU, trimmed, wave } from './dsp'
import type { Wave } from './dsp'
import { say, type Throat } from './mouth'
import { kept } from './shelf'

// Everybody else who has a mouth. People do not speak, they mumble: the letters of the line are said as they come, too fast
// and through the nose, so that one nearly understands it, and it rises where there is a question mark.

// ---- people

interface Speaker {
  hz: number
  size: number
  rate: number
  /** How far it goes up and down. */
  sings: number
  throat?: Partial<Throat>
  loud: number
}
export const SPEAKERS = {
  mom: { hz: 226, size: 1.13, rate: 1.75, sings: 1.35, loud: -26 },
  kid: { hz: 372, size: 1.34, rate: 1.35, sings: 1.6, throat: { tight: 0.7 }, loud: -25 },
  // Like an oboe: she speaks in tones, and they shake a little.
  grandma: { hz: 262, size: 1.02, rate: 1.0, sings: 1.5, throat: { shake: [5.4, 55], tight: 0.9, breath: 0.06 }, loud: -25 },
  dad: { hz: 330, size: 1.38, rate: 1.3, sings: 1.3, loud: -26 },
  man: { hz: 118, size: 0.98, rate: 1.3, sings: 1.3, loud: -26 },
  /** He reads the weather. */
  news: { hz: 132, size: 1, rate: 1.5, sings: 1.18, loud: -26 },
  ducks: { hz: 250, size: 1.05, rate: 1.4, sings: 1.4, throat: { rough: 0.7, tight: 1 }, loud: -27 },
  pegs: { hz: 440, size: 1.6, rate: 1.9, sings: 1.5, loud: -31 },
} satisfies Record<string, Speaker>
export type SpeakerId = keyof typeof SPEAKERS

const TWO: Record<string, string> = {
  sh: 'S', ch: 't S', th: 'd', oo: 'u', ee: 'i', ea: 'i', ou: 'a w', ow: 'o w', ai: 'e y', ay: 'e y', ck: 'k', ng: 'N', qu: 'k w', ph: 'f', er: 'E', ir: 'E', ur: 'E', ar: 'a r', oy: 'O y', ll: 'l', ss: 's', tt: 't', rr: 'r', wh: 'w', oa: 'o',
}
const ONE: Record<string, string> = {
  a: 'A', b: 'b', c: 'k', d: 'd', e: 'e', f: 'f', g: 'g', h: 'h', i: 'I', j: 'd S:60', k: 'k', l: 'l', m: 'm', n: 'n', o: 'O', p: 'p', q: 'k', r: 'r', s: 's:70', t: 't', u: 'U', v: 'v', w: 'w', x: 'k s:60', y: 'i', z: 'z',
}
/** Letters into sounds, as somebody would who has been told of English. */
function letters(word: string): string {
  let w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (w.length > 3 && w.endsWith('e')) w = w.slice(0, -1)
  const out: string[] = []
  for (let i = 0; i < w.length; i++) {
    const two = TWO[w.slice(i, i + 2)]
    if (two) out.push(two), i++
    else if (ONE[w[i]]) out.push(ONE[w[i]])
  }
  return out.join(' ')
}
const said = new Map<string, Wave>()
/** The last sixty lines are kept: there are more of them than of anything else. */
export function talk(who: SpeakerId, text: string): Wave {
  const key = `${who}:${text}`
  let w = said.get(key)
  if (w) return w
  const s: Speaker = SPEAKERS[who]
  const words = text.split(/\s+/).filter((x) => /[a-z]/i.test(x)).slice(0, 14)
  const dice = rng([...text].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) | 0)
  const shout = text === text.toUpperCase() && text.length > 3
  const asks = text.trim().endsWith('?')
  const pitch: [number, number][] = []
  for (const [i] of words.entries()) {
    const u = i / words.length
    const step = 1 / words.length
    const tired = 1.12 - 0.24 * u
    const up = 1 + (s.sings - 1) * dice()
    const here = s.hz * tired * (shout ? 1.4 : 1)
    pitch.push([u + step * 0.1, here * up], [u + step * 0.75, (here / up ** 0.5) * (asks && i === words.length - 1 ? 1.75 : 1)])
  }
  if (asks) pitch.push([1, s.hz * 1.9])
  w = say(words.map(letters).join(' _:35 ') || 'm:300', { ...s.throat, pitch: pitch.length > 1 ? pitch : [[0, s.hz], [1, s.hz]], size: s.size, rate: s.rate, rough: s.throat?.rough ?? (shout ? 0.25 : 0) })
  // Behind the music, not in front of it: nobody has to understand them, it is written beside them.
  w = trimmed(level(pass(w, 'low', 5400), s.loud - 4 + (shout ? 3 : 0), 0.5))
  if (said.size > 60) said.delete(said.keys().next().value!)
  said.set(key, w)
  return w
}

// ---- animals

/** One quack. `f` how high, `size` how big its bill is, `flat` how much it cares: 0 very much, 1 not at all. Two reeds that snap shut so many times a
 * second, never evenly, and a bill before them that is one long nose: as a throat with a mouth it had been a radio between two stations. */
const BILL = [[900, 3, 1], [1650, 4, 1], [2700, 4, 0.6]] as const
function quack(dice: () => number, f: number, size: number, flat: number, sec = 0.2): Wave {
  const [long, eager] = [sec * 1.25, 0.24 + 0.3 * (1 - flat)]
  const reeds = wave(long + 0.02)
  for (let t = 0.001, slow = 0; t < long; ) {
    const u = t / long, i = Math.round(t * RATE)
    slow += 0.3 * (dice() - 0.5 - slow)
    const g = 0.8 + 0.4 * dice()
    for (let j = 0; j < 60 && i + j < reeds.length; j++) reeds[i + j]! += g * (Math.exp(-j / 5) - 0.32 * Math.exp(-j / 16))
    t += 1 / (f * (0.8 + eager * hump(Math.min(1, u * 1.25 + 0.08)) - 0.22 * u) * (1 + 0.07 * (4 * slow + dice() - 0.5)))
  }
  const out = wave(long + 0.05)
  for (const [hz, q, g] of BILL) add(out, pass(reeds, 'band', (t) => hz * size * (0.86 + 0.2 * hump(Math.min(1, (t / long) * 1.15))), q), 0, g)
  return shape(out, (t) => Math.min(1, t / 0.012) * (t < long * 0.55 ? 1 : Math.max(0, 1 - (t - long * 0.55) / (long * 0.5)) ** 1.4))
}
/** The five who race, each with his own idea of a quack, and how many at a time. */
const DUCKS = {
  /** The bathtub: under water at first. */
  tub: (d) => bubbled(d, quack(d, 300, 0.95, 0.4, 0.26)),
  /** The shoe: small, quick, three at once. */
  shoe: (d) => several(d, [0, 0.13, 0.25], () => quack(d, 470, 1.2, 0.1, 0.1)),
  /** The trolley: everything on him rattles. */
  trolley: (d) => shape(quack(d, 380, 1.05, 0.2, 0.36), (t) => 0.62 + 0.38 * Math.sign(Math.sin(TAU * 17 * t))),
  /** The filing cabinet: one, low, and that is all. */
  cabinet: (d) => quack(d, 215, 0.84, 1, 0.26),
  /** The tiny perfect racing car: higher than need be. */
  tiny: (d) => several(d, [0, 0.17], (i) => quack(d, 610 + 110 * i, 1.35, 0, 0.13)),
} satisfies Record<string, (dice: () => number) => Wave>
function several(_: () => number, at: readonly number[], one: (i: number) => Wave): Wave {
  const out = wave(at[at.length - 1] + 0.5)
  for (const [i, t] of at.entries()) add(out, one(i), t, 1 - 0.14 * i)
  return out
}
function bubbled(dice: () => number, w: Wave): Wave {
  const out = add(wave(w.length / RATE + 0.35), pass(w, 'low', (t) => (t < 0.1 ? 700 : 5000)))
  for (let i = 0; i < 7; i++) {
    const [f, sec] = [280 + 500 * dice(), 0.04 + 0.04 * dice()]
    let p = 0
    add(out, make(sec, (t) => ((p += (TAU * f * (1 + 1.5 * (t / sec))) / RATE), Math.sin(p) * hump(t / sec))), 0.05 + 0.32 * dice(), 0.07)
  }
  return out
}
/** An ox: the mouth is shut at first. `m` is how high he is in the tower. */
function moo(dice: () => number, f: number, sec: number): Wave {
  const wide = 0.85 + 0.3 * dice()
  const w = say(`m:${sec * 190} u:${sec * 130} O:${sec * 260 * wide} a:${sec * 200 * wide} U:${sec * 130} m:${sec * 130}`, {
    pitch: [[0, f * 0.66], [0.12, f * 0.84], [0.34, f * 1.06], [0.62, f * (0.96 + 0.08 * dice())], [0.85, f * 0.86], [1, f * 0.6]], size: 0.8, rough: 0.16, tight: 1, breath: 0.2, shake: [3.1, 9], slow: 4.5, seed: 1 + Math.floor(dice() * 99) })
  // Through a nose as long as an arm: that is what one knows it by, also from far off.
  return add(w, pass(drive(pass(w, 'high', 220), 4), 'band', 1350, 0.6), 0, 0.55)
}
const bark = (dice: () => number): Wave => say('r:15 A:70 U:50', { pitch: [[0, 500], [0.35, 780], [1, 420]], size: 1.1, rough: 0.7, tight: 1, breath: 1.2, seed: 1 + Math.floor(dice() * 99) })
/** Down, and down again. */
function gull(dice: () => number): Wave {
  const out = wave(1.75)
  const sec = 0.3
  for (let i = 0; i < 4; i++) {
    const k = 1300 * (1 - 0.03 * i) * (0.97 + 0.06 * dice())
    let p = 0
    add(out, make(sec, (t) => {
      const u = t / sec
      p += (TAU * k * (0.72 + 0.55 * hump(Math.min(1, u * 1.5 + 0.12)) - 0.25 * u) * (1 + 0.02 * (dice() - 0.5))) / RATE
      let y = 0
      for (const [j, g] of [0.5, 1, 0.8, 0.5, 0.3].entries()) y += g * Math.sin(p * (j + 1) + j)
      return y * hump(u ** 0.6) ** 0.7
    }), i * 0.42, 1 - 0.1 * i)
  }
  return out
}
/** Thirty who say the same, none of them quite in time. */
function many(dice: () => number, n: number, spread: number, one: (i: number) => Wave): Wave {
  const parts = Array.from({ length: 6 }, (_, i) => one(i))
  const out = wave(parts[0].length / RATE + spread + 0.05)
  for (let i = 0; i < n; i++) {
    const p = parts[i % parts.length]
    const rate = 0.88 + 0.26 * dice()
    add(out, make(Math.min(out.length, p.length / rate) / RATE - 0.001, (_, j) => p[Math.min(p.length - 1, Math.floor(j * rate))]), spread * dice() ** 1.5, 0.35 + 0.65 * dice())
  }
  return out
}

type Voice = (dice: () => number, power: number) => Wave
export const VOICES_OF = {
  ...DUCKS,
  quack: (d) => quack(d, 231, 1, 0.3, 0.19),
  mother: (d) => several(d, [0, 0.24, 0.46], (i) => quack(d, 210 - 10 * i, 0.94, 0.25, 0.18)),
  peep: (d) => { let p = 0; return make(0.16, (t) => ((p += (TAU * (2500 + 900 * hump(t / 0.16)) * (0.97 + 0.06 * d())) / RATE), (Math.sin(p) + 0.25 * Math.sin(2 * p)) * hump(t / 0.16) ** 0.6)) },
  moo: (d) => moo(d, 138, 1.75 + 0.5 * d()),
  /** Greg, dragged from his daisies. */
  sigh: () => say('h:140 u:620 h:260', { pitch: [[0, 120], [0.3, 112], [1, 70]], size: 0.72, breath: 0.6, rough: 0.2 }),
  bark: (d) => several(d, [0, 0.23], () => bark(d)),
  gull,
  coo: () => say('u:120 R:300 u:210', { pitch: [[0, 300], [0.4, 390], [1, 290]], size: 0.95, flutter: 19, breath: 0.12 }),
  yoohoo: () => say('y u:330 _:25 h:35 u:520', { pitch: [[0, 500], [0.16, 640], [0.4, 640], [0.5, 480], [1, 472]], size: 1.05, shake: [5.6, 48], tight: 0.6, breath: 0.06 }),
  /** Ninety-six of them, as long as he is in the air. */
  ooh: (d) => many(d, 40, 0.16, (i) => say('o:260 u:1100', { pitch: [[0, 420 + 60 * i], [0.4, 640 + 70 * i], [1, 600 + 60 * i]], size: 1.7, breath: 0.12, seed: i + 1 })),
  cheer: (d) => many(d, 44, 0.3, (i) => say('y e:260 e:700', { pitch: [[0, 380 + 70 * i], [0.4, 660 + 60 * i], [1, 520 + 60 * i]], size: 1.65, rough: 0.12, breath: 0.12, seed: i + 1 })),
  aah: (d) => many(d, 30, 0.2, (i) => say('a:700', { pitch: [[0, 520 + 50 * i], [1, 330 + 40 * i]], size: 1.6, breath: 0.15, seed: i + 1 })),
  /** In through the nose, out through the lips: something as big as the sky, asleep. */
  snore: (d) => {
    const out = wave(4.2)
    // It swells: from far off a breath that begins at once and ends at once is a radio between two stations.
    const swells = (w: Wave, by: number): Wave => shape(w, (t) => hump(Math.min(1, t / (w.length / RATE))) ** by)
    add(out, swells(say('n:160 E:1500 h:240', { pitch: [[0, 40], [0.6, 56], [1, 44]], size: 0.75, rough: 0.8, tight: 1, breath: 1.1, seed: 1 + Math.floor(d() * 99) }), 1.3), 0)
    return add(out, swells(say('P:1350', { pitch: [[0, 60], [1, 44]], size: 0.6, flutter: 15, breath: 0.4 }), 0.6), 2.6, 1.1)
  },
  /** One long swallow. */
  swallow: (d) => {
    let p = 0
    const gulp = make(0.55, (t) => ((p += (TAU * (210 * Math.exp(-t * 4.2) + 38)) / RATE), Math.sin(p) * hump(t / 0.55) ** 0.5))
    return add(add(wave(1.9), shape(pass(hiss(1.25, d), 'band', (t) => 260 + 800 * t, 1.4), (t) => Math.min(1, t * 2) * Math.max(0, 1 - Math.max(0, t - 1.05) * 6)), 0, 1.2), gulp, 1.2, 1.5)
  },
  /** The small one. It clears its throat, and it is thunder. */
  thunder: (d, power) => {
    const sec = 1.4 + 3 * power
    const rolls = Array.from({ length: Math.ceil(sec * 4) + 2 }, () => d() ** 2)
    const loud = (t: number) => { const i = Math.floor(t * 4); return rolls[i] + (rolls[i + 1] - rolls[i]) * (t * 4 - i) }
    const out = shape(pass(pass(hiss(sec, d), 'low', (t) => 90 * (1 + 1.6 * Math.exp(-t * 2))), 'low', 500), (t) => Math.min(1, t * 12) * (loud(t) + 0.7 * Math.exp(-t * 5)) * Math.exp((-3 * t) / sec))
    for (let i = 0; i < 48; i++) add(out, push(0.6 + 2 * d(), d, 0.9), 0.35 * d() ** 2, 0.6 * d())
    return drive(level(out, -20, 0.9), 1.6)
  },
  cough: () => say('k:20 U:70 h:40 _:50 k:20 U:110 h:80', { pitch: [[0, 120], [1, 85]], size: 0.8, rough: 0.8, breath: 0.7 }),
  /** A flamingo of hollow plastic; its note is up to whoever hits it. */
  bird: (d) => add(ring(push(2.1, d, 0.15), [[523.25, 0.21, 1], [1046.5, 0.1, 0.26], [1569.8, 0.055, 0.12], [262, 0.07, 0.12]], 0.3), shape(pass(hiss(0.05, d), 'band', 880, 1), (t) => Math.exp(-t * 90)), 0, 0.12),
  /** All heads at once. */
  clack: (d) => {
    const out = wave(0.09)
    for (let i = 0; i < 26; i++) add(out, ring(push(0.35, d), [[1500 + 1100 * d(), 0.012, 0.5], [3300 + 900 * d(), 0.008, 0.3]], 0.02), 0.007 * d(), 0.3)
    return out
  },
} satisfies Record<string, Voice>
export type Creature = keyof typeof VOICES_OF
const LOUD: Partial<Record<Creature, number>> = { peep: -34, clack: -30, bird: -31, coo: -33, snore: -29, sigh: -33, ooh: -27, cheer: -24, aah: -30, thunder: -21, yoohoo: -23, moo: -24, swallow: -25 }
export const CREATURES = Object.keys(VOICES_OF) as Creature[]

export function creature(id: Creature, take = 0, power = 1): Wave {
  const [n, p] = [((take % 3) + 3) % 3, id === 'thunder' ? (power < 0.5 ? 0.2 : 1) : 1]
  return kept(`creature.${id}.${n}.${p}`, () => ends(trimmed(level((VOICES_OF[id] as Voice)(rng(CREATURES.indexOf(id) * 37 + n * 5 + 2), p), LOUD[id] ?? -26, 0.5)), 0.001, 0.015))
}
/** How much faster a creature's sound has to go to be the note `m`: birds, ducklings and oxen can carry a tune between them. */
export const TUNED: Partial<Record<Creature, number>> = { bird: 523.25, peep: 2900, moo: 138, clack: 1500 }
export const toNote = (id: Creature, m: number): number => mtof(m) / (TUNED[id] ?? 440)
const scaled = (w: Wave, k: number): Wave => w.map((v) => v * k)
