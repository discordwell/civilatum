import { rng } from '../../../ui/audio/synth'
import { add, drive, ends, hump, level, make, RATE, TAU, trimmed, wave } from './dsp'
import type { Wave } from './dsp'
import { say, type Throat } from './mouth'
import { kept } from './shelf'

// The mouse himself: what he says when he has to make the noise of something, and how he squeaks.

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
  /** What the rules of CAR GAME (1) have him say besides (games/carGame/mouth.ts), each as long as it stands beside his head. */
  back: ['b i:150 _:20', { pitch: [[0, 520], [1, 515]], tight: 0.8 }, -26],
  meep: ['m i:115 _:60 m i:150 _:20', { pitch: [[0, 600], [1, 590]], tight: 0.9 }, -22],
  eek: ['i:90 i:280 k', { pitch: [[0, 700], [0.3, 980], [1, 860]], tight: 0.9, shake: [17, 70] }, -23],
  /** He scrapes along on his belly. */
  krr: ['k R:430', { pitch: [[0, 190], [1, 170]], rough: 0.7, tight: 1, flutter: 34 }, -25],
  /** The horn is stuck, and this is as long as one breath of it. */
  beeeep: ['b i:5450', { pitch: [[0, 560], [0.6, 556], [1, 530]], tight: 0.8, shake: [5, 12] }, -25],
  brm: ['b B:120 m:60', { pitch: [[0, 210], [0.5, 260], [1, 215]] }, -27],
  bump: ['b U:40 m:60 p', { pitch: [[0, 340], [1, 260]] }, -26],
  fwap: ['f:70 w:30 A:80 p', { pitch: [[0, 420], [1, 330]] }, -25],
  plop: ['p l O:90 p', { pitch: [[0, 300], [0.6, 520], [1, 600]] }, -25],
  creak: ['k R:470 i:60 k', { pitch: [[0, 330], [0.7, 620], [1, 700]], rough: 0.6, tight: 1, flutter: 31 }, -26],
  plink: ['p l i:90 N:120 k', { pitch: [[0, 760], [1, 740]] }, -26],
  rumble: ['R:260 U:80 m:170', { pitch: [[0, 170], [0.5, 200], [1, 150]], flutter: 19, rough: 0.4 }, -25],
  splat: ['s:80 p l A:150 t', { pitch: [[0, 460], [1, 280]] }, -24],
  pop: ['p O:45 p', { pitch: [[0, 420], [1, 520]] }, -25],
  hhp: ['h:290 p', { pitch: [[0, 300], [1, 300]] }, -28],
  nom: ['n O:130 m:190', { pitch: [[0, 380], [0.4, 420], [1, 260]] }, -23],
  haah: ['h:180 a:480 h:90', { pitch: [[0, 430], [1, 240]], breath: 0.4 }, -25],
  hole: ['a:1050', { pitch: [[0, 700], [0.15, 760], [1, 210]], shake: [7, 60], tight: 0.75 }, -23],
  pff: ['p f:330', { pitch: [[0, 300], [1, 300]] }, -28],
  boom: ['f:90 w:40 U:190 m:260 p', { pitch: [[0, 300], [0.4, 260], [1, 130]] }, -19],
  tsss: ['t s:1350', { pitch: [[0, 300], [1, 300]] }, -29],
  fanfare: ['t a:110 _:30 t a:110 _:30 t a:110 _:30 t a:1050', { pitch: [[0, 392], [0.2, 392], [0.29, 392], [0.32, 523], [0.7, 523], [1, 520]], shake: [6, 30], tight: 0.6 }, -20],
  fall: ['a:600', { pitch: [[0, 780], [1, 330]], tight: 0.8 }, -24],
} satisfies Record<string, Said>
export type Word = keyof typeof WORDS
export const WORD_IDS = Object.keys(WORDS) as Word[]

/** How many ways he has of saying each. */
export const WAYS = 3
export function word(id: Word, way = 0): Wave {
  const n = ((way % WAYS) + WAYS) % WAYS
  return kept(`word.${id}.${n}`, () => {
    const [words, throat, loud] = WORDS[id] as Said
    const k = [1, 1.07, 0.94][n]
    const pitch = throat.pitch.map(([u, hz]) => [u, hz * k] as const)
    const w = say(words, { ...HIM, ...throat, pitch, rate: [1, 1.08, 0.95][n], seed: n + 1 })
    return trimmed(level(id === 'gasp' ? ends(w.reverse(), 0.01, 0.004) : w, loud, 0.5))
  })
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

/** A small throat, almost a whistle, with some air and some rasp in it. */
export function squeak(mood: Mood, way = 0): Wave {
  const n = ((way % 4) + 4) % 4
  return kept(`squeak.${mood}.${n}`, () => cheep(mood, n))
}
function cheep(mood: Mood, n: number): Wave {
  const dice = rng(MOOD_IDS.indexOf(mood) * 61 + n)
  const list = MOODS[mood] as readonly Cheep[]
  const out = wave(list.reduce((s, c) => s + c[0] + (c[3] ?? 0), 0.05))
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
      const open = hump(Math.min(1, t / sec) ** 0.8)
      return (Math.sin(p) + (0.22 + 0.3 * open) * Math.sin(2 * p + 0.4) + 0.16 * open * Math.sin(3 * p) + 0.05 * (dice() * 2 - 1)) * rasp * Math.min(1, t / 0.008) * open ** 0.5
    })
    add(out, drive(w, 1.1), at, gain)
    at += sec
  }
  return trimmed(level(out, mood === 'sleepy' ? -33 : -29, 0.4))
}
