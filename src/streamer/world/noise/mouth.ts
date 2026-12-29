import { rng } from '../../../ui/audio/synth'
import { add, drive, ends, env, hiss, level, make, pass, RATE, shape, TAU, trimmed, wave } from './dsp'
import type { Wave } from './dsp'

// A throat, and a mouth in front of it. The throat buzzes or breathes, the mouth is five hollows that ring at their own
// pitch, and what one takes for a letter is where the first three stand and how they move. The bigger the animal, the lower
// they are: `size` 1 is a grown man, a mouse is 1.35 and up.

interface Phone {
  /** Where the three hollows ring. */
  f: readonly [number, number, number]
  /** How much it buzzes, and how much it breathes. */
  v?: number
  h?: number
  /** Air through a gap: how much, and where it hisses. */
  s?: readonly [gain: number, hz: number, q: number]
  /** The gap opens with a pop at this pitch. */
  pop?: readonly [gain: number, hz: number]
  /** The lips or the tongue flutter. */
  trill?: number
  ms: number
}
const PHONES = {
  a: { f: [760, 1180, 2500], v: 1, ms: 150 },
  A: { f: [680, 1720, 2450], v: 1, ms: 140 },
  e: { f: [500, 1880, 2550], v: 0.95, ms: 130 },
  E: { f: [500, 1350, 1750], v: 0.95, ms: 140 },
  i: { f: [290, 2280, 2950], v: 0.85, ms: 140 },
  I: { f: [410, 1950, 2580], v: 0.9, ms: 100 },
  o: { f: [470, 860, 2400], v: 1, ms: 140 },
  O: { f: [590, 920, 2450], v: 1, ms: 130 },
  u: { f: [320, 800, 2250], v: 0.9, ms: 140 },
  U: { f: [620, 1200, 2450], v: 0.95, ms: 100 },
  w: { f: [300, 640, 2150], v: 0.6, ms: 60 },
  y: { f: [270, 2150, 3000], v: 0.6, ms: 55 },
  l: { f: [330, 1080, 2850], v: 0.6, ms: 65 },
  r: { f: [330, 1080, 1420], v: 0.6, ms: 70 },
  m: { f: [250, 950, 2150], v: 0.42, ms: 80 },
  n: { f: [260, 1600, 2600], v: 0.42, ms: 70 },
  N: { f: [270, 2050, 2700], v: 0.4, ms: 90 },
  b: { f: [230, 760, 2150], v: 0.16, pop: [0.3, 700], ms: 55 },
  d: { f: [230, 1750, 2650], v: 0.16, pop: [0.22, 3600], ms: 45 },
  g: { f: [230, 1950, 2350], v: 0.16, pop: [0.3, 1900], ms: 50 },
  p: { f: [300, 760, 2150], pop: [0.4, 900], ms: 65 },
  t: { f: [330, 1750, 2650], pop: [0.34, 4300], ms: 55 },
  k: { f: [330, 1950, 2350], pop: [0.45, 2100], ms: 60 },
  h: { f: [600, 1400, 2500], h: 0.5, ms: 70 },
  f: { f: [330, 1050, 2200], s: [0.09, 5600, 0.9], ms: 90 },
  v: { f: [280, 1050, 2200], v: 0.4, s: [0.04, 5200, 0.9], ms: 70 },
  s: { f: [330, 1750, 2650], s: [0.26, 7000, 2.2], ms: 90 },
  z: { f: [280, 1750, 2650], v: 0.35, s: [0.12, 6800, 2.2], ms: 80 },
  S: { f: [330, 1900, 2600], s: [0.34, 3000, 2], ms: 110 },
  /** "Brrr": the lips flutter. With and without a voice behind them. */
  B: { f: [360, 820, 2150], v: 1, trill: 1, ms: 240 },
  P: { f: [500, 1300, 2300], h: 0.9, trill: 1, ms: 300 },
  /** The tongue does. */
  R: { f: [430, 1300, 1800], v: 0.9, trill: 0.8, ms: 160 },
  _: { f: [500, 1400, 2450], ms: 60 },
} satisfies Record<string, Phone>
export type Letter = keyof typeof PHONES

export interface Throat {
  /** Hz over the whole of it: where in it, 0 to 1, and how high. */
  pitch: readonly (readonly [at: number, hz: number])[]
  size?: number
  /** Faster than the letters say. */
  rate?: number
  /** 0 clean, 1 a growl. */
  rough?: number
  breath?: number
  /** Shakes so often a second, by so many cents. */
  shake?: readonly [hz: number, cents: number]
  /** The flutter of `B`, `P` and `R`. */
  flutter?: number
  /** How tight the throat is, 0 to 1: a tight one buzzes higher up. */
  tight?: number
  seed?: number
}

/** One swing of the vocal cords: they part slowly and fall shut. Tight ones are shut for longer. */
const swings = new Map<number, Float32Array>()
function swing(tight: number): Float32Array {
  const key = Math.round(tight * 10)
  let w = swings.get(key)
  if (w) return w
  w = new Float32Array(1025)
  const shut = 0.72 - 0.3 * tight
  let sum = 0
  for (let i = 0; i < 1024; i++) {
    const p = i / 1024
    w[i] = p < shut ? Math.exp((2.4 * p) / shut) * Math.sin((Math.PI * p * 1.28) / shut) : -Math.exp(-(p - shut) * (18 + 40 * tight)) * 8.2
    sum += w[i]
  }
  for (let i = 0; i < 1024; i++) w[i] = (w[i] - sum / 1024) / 8
  w[1024] = w[0]
  swings.set(key, w)
  return w
}

const curve = (points: readonly (readonly [number, number])[], u: number): number => {
  let i = 0
  while (i < points.length - 2 && points[i + 1][0] <= u) i++
  const [a, b] = [points[i], points[i + 1] ?? points[i]]
  const k = b[0] > a[0] ? Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))) : 1
  return a[1] * (b[1] / a[1]) ** k
}

/** Control points of a line, one every FRAME samples, softened: a mouth takes its time. */
const FRAME = 64
function soften(x: Float32Array, ms: number): Float32Array {
  const r = Math.max(1, Math.round((ms / 1000) * RATE / FRAME / 2))
  let y = x
  for (let pass = 0; pass < 2; pass++) {
    const z = new Float32Array(x.length)
    let sum = 0
    for (let i = -r; i < x.length; i++) {
      sum += y[Math.min(x.length - 1, i + r)]
      if (i > r) sum -= y[i - r - 1]
      if (i >= 0) z[i] = sum / Math.min(2 * r + 1, i + r + 1)
    }
    y = z
  }
  return y
}

/**
 * Says `words`: letters of PHONES with spaces between them, each with its milliseconds if it is not to take its usual time.
 * 't a:90 d a:520' is a ta-daa.
 */
export function say(words: string, { pitch, size = 1, rate = 1, rough = 0, breath = 0.03, shake, flutter = 25, tight = 0.4, seed = 1 }: Throat): Wave {
  const dice = rng(seed * 7919 + words.length)
  const list = words.trim().split(/\s+/).map((w) => {
    const [p, ms] = w.split(':')
    const phone: Phone = PHONES[p as Letter] ?? PHONES._
    return { ...phone, sec: Number(ms ?? phone.ms) / 1000 / rate }
  })
  const long = list.reduce((n, p) => n + p.sec, 0) + 0.06
  const n = Math.ceil((long * RATE) / FRAME) + 1
  const track = () => new Float32Array(n)
  const [f1, f2, f3, buzz, air, trill] = [track(), track(), track(), track(), track(), track()]
  const out = wave(long)
  let at = 0
  for (const [i, p] of list.entries()) {
    const [from, to] = [Math.round((at * RATE) / FRAME), i === list.length - 1 ? n : Math.round(((at + p.sec) * RATE) / FRAME)]
    // A closed mouth already stands where the next letter wants it, half way.
    const next = list[i + 1]
    const lead = p.pop && next ? 0.35 : 0
    for (let k = from; k < to; k++) {
      f1[k] = p.f[0]
      f2[k] = p.f[1] * (1 - lead) + (next?.f[1] ?? 0) * lead
      f3[k] = p.f[2] * (1 - lead) + (next?.f[2] ?? 0) * lead
      const over = i === list.length - 1 && k * FRAME > (at + p.sec) * RATE
      buzz[k] = over ? 0 : p.v ?? 0
      air[k] = over ? 0 : p.h ?? 0
      trill[k] = p.trill ?? 0
    }
    if (p.s) {
      const [g, hz, q] = p.s
      const f = Math.min(11000, hz * size ** 0.6)
      const w = shape(pass(pass(hiss(p.sec + 0.03, dice), 'band', f, q), 'high', f * 0.6), env(0.02, Math.max(0.005, p.sec - 0.03), 0.045))
      add(out, w, at, g * 1.5)
    }
    if (p.pop) {
      const [g, hz] = p.pop
      add(out, shape(pass(hiss(0.05, dice), 'band', Math.min(9000, hz * size ** 0.7), 1.1), (t) => Math.min(1, t * 2500) * Math.exp(-t * 130)), at + p.sec - 0.004, g)
      if (!p.v) for (let k = to; k < Math.min(n, to + 14); k++) air[k] += 0.4 * (1 - (k - to) / 14)
    }
    at += p.sec
  }
  const [F1, F2, F3] = [soften(f1, 34), soften(f2, 42), soften(f3, 42)]
  const [V, H, T] = [soften(buzz, 14), soften(air, 14), soften(trill, 20)]
  const cord = swing(tight)
  const [mem, z1, z2] = [new Float32Array(10), new Float32Array(5), new Float32Array(5)]
  let [phase, beat, weak, wild, tr, hz, was] = [0, 0, 1, 1, 0, pitch[0][1], 0]
  for (let i = 0; i < out.length; i++) {
    const c = i / FRAME
    const k = Math.min(n - 2, Math.floor(c))
    const u = c - k
    if (i % 16 === 0) {
      const at = (a: Float32Array) => a[k] + (a[k + 1] - a[k]) * u
      const set = (j: number, f: number, bw: number) => {
        const r = Math.exp((-Math.PI * bw) / RATE)
        mem[j] = 2 * r * Math.cos((TAU * Math.min(f, RATE * 0.45)) / RATE)
        mem[j + 1] = -r * r
      }
      // A high voice has few tones to fill a hollow with: a wider one does not jump out when one of them runs across it.
      set(0, at(F1) * size, 80 * size + 0.32 * hz)
      set(2, at(F2) * size, 95 * size + 0.24 * hz)
      set(4, at(F3) * size, 150 * size + 0.2 * hz)
      set(6, 3500 * size, 260 * size)
      set(8, 4600 * size, 380 * size)
    }
    const t = i / RATE
    hz = curve(pitch, t / (long - 0.06)) * (shake ? 2 ** ((shake[1] * Math.sin(TAU * shake[0] * t)) / 1200) : 1)
    phase += (hz * wild) / RATE
    if (phase >= 1) {
      phase -= 1
      beat++
      // No two swings are the same; in a growl every other one is missing half of itself.
      wild = 1 + (0.012 + 0.05 * rough) * (dice() * 2 - 1)
      weak = (1 - 0.08 * dice()) * (rough && beat % 2 ? 1 - 0.75 * rough : 1)
    }
    const x = phase * 1024
    const j = Math.floor(x)
    const [v, h, fl] = [V[k] + (V[k + 1] - V[k]) * u, H[k] + (H[k + 1] - H[k]) * u, T[k]]
    let src = (cord[j] + (cord[j + 1] - cord[j]) * (x - j)) * weak * v
    src += (dice() * 2 - 1) * (h * 0.32 + breath * v * (phase < 0.6 ? 1 : 0.3))
    if (fl > 0.01) {
      // Shut, blown open, shut again.
      tr += (flutter * (1 + 0.1 * (wild - 1) * 10)) / RATE
      const p = tr % 1
      const open = p < 0.42 ? 0.04 : Math.sin((Math.PI * (p - 0.42)) / 0.58) ** 0.6
      src = src * (1 - fl + fl * open) + fl * (dice() * 2 - 1) * (p > 0.42 && p < 0.55 ? 0.22 : 0)
    }
    // The hollows, one behind the other.
    let y = src
    for (let q = 0; q < 5; q++) {
      const [a, b] = [mem[q * 2], mem[q * 2 + 1]]
      y = (1 - a - b) * y + a * z1[q] + b * z2[q]
      z2[q] = z1[q]
      z1[q] = y
    }
    // Out in the open what is high carries further.
    out[i] += (y - 0.72 * was) * 1.6
    was = y
  }
  return ends(out, 0.003, 0.02)
}

// ---- him

/** The mouse, when he speaks. */
const HIM = { size: 1.38, tight: 0.45, breath: 0.05 }
type Said = readonly [words: string, throat: Omit<Throat, 'size'> & { size?: number }, loud: number]

/** Every noise he makes himself, because nobody else had time to. */
export const WORDS = {
  beep: ['b i:125 _:75 b i:170 _:20', { pitch: [[0, 560], [1, 545]], tight: 0.8 }, -22],
  eerk: ['i:90 i:330 E:90 k', { pitch: [[0, 620], [0.25, 830], [0.7, 780], [1, 560]], rough: 0.35, tight: 0.9, shake: [21, 60] }, -22],
  skrrt: ['s:60 k R:300 t', { pitch: [[0, 420], [0.5, 520], [1, 380]], rough: 0.3, tight: 0.7 }, -23],
  tadaa: ['t a:95 d a:560', { pitch: [[0, 330], [0.24, 330], [0.29, 440], [1, 436]], shake: [6, 28], tight: 0.5 }, -20],
  bonk: ['b O:85 N:70 k', { pitch: [[0, 420], [1, 330]] }, -24],
  tok: ['t O:55 k', { pitch: [[0, 470], [1, 430]] }, -26],
  pow: ['p a:100 w:110', { pitch: [[0, 520], [1, 280]] }, -23],
  poof: ['p u:60 f:170', { pitch: [[0, 400], [1, 300]], breath: 0.15 }, -26],
  crash: ['p k S:170 k S:330', { pitch: [[0, 300], [1, 300]] }, -21],
  boing: ['b O:55 y:50 i:70 N:330', { pitch: [[0, 260], [0.3, 520], [1, 430]], shake: [13, 210] }, -23],
  splash: ['s p l A:70 S:260', { pitch: [[0, 440], [1, 330]] }, -24],
  neeow: ['n i:360 a:260 w:180', { pitch: [[0, 640], [0.45, 600], [0.75, 360], [1, 300]], tight: 0.8 }, -23],
  whee: ['w i:820', { pitch: [[0, 380], [0.35, 760], [0.7, 700], [1, 520]], shake: [7, 40] }, -23],
  oof: ['U:85 f:110', { pitch: [[0, 400], [1, 270]], rough: 0.2 }, -24],
  ow: ['a:110 w:150', { pitch: [[0, 700], [0.3, 760], [1, 420]] }, -23],
  hup: ['h U:85 p', { pitch: [[0, 380], [1, 560]] }, -25],
  heave: ['h:60 N:260 E:160 h:120', { pitch: [[0, 300], [0.6, 430], [0.8, 350], [1, 300]], rough: 0.55, tight: 0.9 }, -25],
  uhoh: ['U:120 _:60 o:300', { pitch: [[0, 470], [0.3, 470], [0.42, 370], [1, 350]] }, -24],
  yay: ['y e:380', { pitch: [[0, 430], [0.4, 640], [1, 560]] }, -23],
  hm: ['m:260', { pitch: [[0, 330], [0.5, 400], [1, 360]] }, -28],
  phew: ['f:70 y:40 u:330', { pitch: [[0, 520], [1, 270]], breath: 0.35 }, -26],
  /** The breath that one motor needs now and then. */
  gasp: ['h:230', { pitch: [[0, 300], [1, 300]] }, -27],
  ding: ['d i:60 N:430', { pitch: [[0, 660], [1, 655]] }, -25],
  brr: ['b B:420 m:90', { pitch: [[0, 240], [0.5, 420], [1, 300]] }, -22],
  raspberry: ['P:620', { pitch: [[0, 200], [1, 150]], flutter: 32 }, -25],
  aaah: ['a:1100', { pitch: [[0, 620], [0.2, 820], [1, 560]], shake: [6.5, 70], tight: 0.8 }, -22],
  lala: ['l a:180 l a:360', { pitch: [[0, 392], [0.33, 392], [0.36, 523], [1, 523]], shake: [6, 25] }, -24],
} satisfies Record<string, Said>
export type Word = keyof typeof WORDS
export const WORD_IDS = Object.keys(WORDS) as Word[]

/** How many ways he has of saying each. */
export const WAYS = 3
const spoken = new Map<string, Wave>()
export function word(id: Word, way = 0): Wave {
  const n = ((way % WAYS) + WAYS) % WAYS
  let w = spoken.get(id + n)
  if (!w) {
    const [words, throat, loud] = WORDS[id] as Said
    const k = [1, 1.07, 0.94][n]
    const pitch = throat.pitch.map(([u, hz]) => [u, hz * k] as const)
    w = say(words, { ...HIM, ...throat, pitch, rate: [1, 1.08, 0.95][n], seed: n + 1 })
    if (id === 'gasp') w = ends(w.reverse(), 0.01, 0.004)
    spoken.set(id + n, (w = trimmed(level(w, loud, 0.5))))
  }
  return w
}

// ---- and when he only squeaks

/** One squeak: so many seconds, where it goes, how loud it is on the way, and after how much of a pause. */
type Cheep = readonly [sec: number, hz: readonly number[], gain?: number, wait?: number]
export const MOODS = {
  hello: [[0.07, [1250, 1700]], [0.1, [1450, 2100, 1900], 1, 0.035]],
  curious: [[0.26, [1080, 1120, 1300, 1850]]],
  worried: [[0.06, [1700, 1500]], [0.06, [1780, 1560], 1, 0.02], [0.06, [1860, 1640], 1, 0.02], [0.09, [1950, 1600], 1, 0.02]],
  scared: [[0.62, [2300, 2650, 2550, 2700, 2400]]],
  relieved: [[0.4, [1700, 1500, 1150, 900], 0.8]],
  happy: [[0.06, [1500, 1800]], [0.06, [1750, 2150], 1, 0.03], [0.17, [2000, 2700, 2500], 1, 0.03]],
  hurt: [[0.17, [2700, 2300, 1300]]],
  cross: [[0.11, [1150, 1050], 1], [0.16, [1100, 850], 1, 0.05]],
  straining: [[0.34, [900, 1150, 1500], 0.8], [0.1, [1700, 1250], 1, 0.02]],
  sleepy: [[0.75, [950, 1350, 1300, 800], 0.6]],
} satisfies Record<string, readonly Cheep[]>
export type Mood = keyof typeof MOODS
export const MOOD_IDS = Object.keys(MOODS) as Mood[]

const squeaked = new Map<string, Wave>()
/** A small throat, almost a whistle, with some air and some rasp in it. */
export function squeak(mood: Mood, way = 0): Wave {
  const n = ((way % 4) + 4) % 4
  let out = squeaked.get(mood + n)
  if (out) return out
  const dice = rng(MOOD_IDS.indexOf(mood) * 61 + n)
  const list = MOODS[mood] as readonly Cheep[]
  out = wave(list.reduce((s, c) => s + c[0] + (c[3] ?? 0), 0.05))
  let at = 0.001
  const k = 0.93 + 0.14 * dice()
  for (const [sec, hz, gain = 1, wait = 0] of list) {
    at += wait
    let p = 0
    const w = make(sec, (t) => {
      const u = (t / sec) * (hz.length - 1)
      const i = Math.min(hz.length - 2, Math.floor(u))
      const f = hz[i] * (hz[i + 1] / hz[i]) ** (u - i) * k * (1 + (mood === 'scared' ? 0.05 * Math.sin(TAU * 19 * t) : 0.008 * Math.sin(TAU * 31 * t)))
      p += (TAU * f) / RATE
      const rasp = mood === 'cross' || mood === 'straining' ? 1 + 0.5 * Math.sin(p / 2) : 1
      const open = Math.sin(Math.PI * Math.min(1, t / sec) ** 0.8)
      return (Math.sin(p) + (0.22 + 0.3 * open) * Math.sin(2 * p + 0.4) + 0.16 * open * Math.sin(3 * p) + 0.05 * (dice() * 2 - 1)) * rasp * Math.min(1, t / 0.008) * open ** 0.5
    })
    add(out, drive(w, 1.1), at, gain)
    at += sec
  }
  out = trimmed(level(out, mood === 'sleepy' ? -33 : -29, 0.4))
  squeaked.set(mood + n, out)
  return out
}
