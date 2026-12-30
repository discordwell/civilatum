import { rng } from '../../../ui/audio/synth'
import { ends, level, pass, trimmed } from './dsp'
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

/** One way of saying it: letters of mouth.ts, where the voice goes, and what else is on his mind. */
type Way = readonly [words: string, pitch: Throat['pitch'], more?: Partial<Throat>]
/** What he feels, a few ways of each. A very small throat with a mouth in front of it: no words, and one knows all the same. */
export const MOODS = {
  hello: [
    ['i:60 _:25 i:110', [[0, 900], [0.3, 1250], [0.45, 1050], [0.8, 1500], [1, 1300]]],
    ['i:130', [[0, 950], [0.55, 1420], [1, 1180]]],
    ['h e:60 y:50 i:50', [[0, 640], [0.6, 960], [1, 800]]],
    ['w i:70 _:20 w i:90', [[0, 760], [0.4, 1100], [0.55, 900], [0.9, 1350], [1, 1250]]],
  ],
  curious: [['u:60 o:90 i:110', [[0, 600], [0.5, 640], [1, 1120]]], ['m:120 i:90', [[0, 560], [0.5, 600], [1, 980]]], ['o:80 _:30 i:120', [[0, 620], [0.45, 600], [1, 1050]]]],
  worried: [
    ['u:75 _:30 u:75 _:30 o:130', [[0, 700], [0.3, 640], [0.6, 760], [1, 600]], { shake: [11, 40] }],
    ['w o:150 _:20 o:110', [[0, 640], [0.3, 820], [0.6, 700], [1, 860]], { shake: [12, 55] }],
    ['i:55 _:22 i:55 _:22 i:90', [[0, 900], [0.35, 960], [0.7, 1040], [1, 920]], { shake: [14, 40] }],
  ],
  scared: [['i:420 a:120', [[0, 850], [0.2, 1250], [0.8, 1150], [1, 760]], { shake: [13, 80], tight: 0.7 }], ['w a:300 i:180', [[0, 700], [0.4, 1050], [0.7, 1300], [1, 1100]], { shake: [12, 80], tight: 0.7 }], ['a:480', [[0, 800], [0.3, 1080], [1, 820]], { shake: [14, 90], tight: 0.6 }]],
  relieved: [['h:50 f:35 y:30 u:240', [[0, 760], [0.5, 640], [1, 380]], { breath: 0.3 }], ['h:40 a:200 h:60', [[0, 620], [0.4, 660], [1, 400]], { breath: 0.32 }], ['f:50 i:60 u:220', [[0, 820], [0.4, 760], [1, 430]], { breath: 0.25 }]],
  happy: [
    ['w i:110 h:20 i:240', [[0, 620], [0.35, 1000], [0.5, 900], [0.8, 1250], [1, 1000]], { shake: [7, 40] }],
    ['h a:65 h:28 a:65 h:28 a:100', [[0, 640], [0.4, 780], [1, 600]]],
    ['y a:80 y a:80 i:140', [[0, 700], [0.3, 820], [0.6, 960], [1, 1240]]],
    ['w u:230 i:90', [[0, 520], [0.6, 980], [1, 1180]], { shake: [8, 40] }],
  ],
  hurt: [['a:80 w:110', [[0, 1080], [0.3, 1000], [1, 480]], { rough: 0.15 }], ['U:70 f:80', [[0, 620], [1, 350]], { rough: 0.2 }], ['i:60 a:120', [[0, 1200], [0.4, 900], [1, 520]]]],
  /** Small, and he looks at his feet. */
  sorry: [['i:70 _:60 i:190', [[0, 900], [0.35, 820], [0.5, 760], [1, 520]], { shake: [6, 25], breath: 0.15 }], ['u:80 _:50 o:200', [[0, 620], [0.4, 600], [0.55, 560], [1, 400]], { shake: [6, 25], breath: 0.15 }], ['m:90 i:160', [[0, 560], [0.4, 700], [1, 460]], { breath: 0.12 }]],
  cross: [['b r U:120', [[0, 480], [0.5, 520], [1, 400]], { rough: 0.35 }], ['g r a:140', [[0, 430], [1, 520]], { rough: 0.4 }], ['h m:150', [[0, 460], [1, 400]], { rough: 0.2 }]],
  straining: [['n:80 i:170 h:50', [[0, 480], [0.6, 860], [1, 640]], { rough: 0.25, tight: 0.7 }], ['h U:75 p', [[0, 520], [1, 860]]], ['h:40 E:150 h:40', [[0, 520], [0.7, 800], [1, 620]], { rough: 0.3, tight: 0.7 }]],
  sleepy: [['h:60 a:420 u:220', [[0, 520], [0.4, 760], [1, 380]], { breath: 0.25 }], ['m:160 a:300 m:160', [[0, 480], [0.5, 640], [1, 370]], { breath: 0.2 }]],
  /** He hums what the band has just played. */
  proud: [['m:170 m:120 m:250', [[0, 523], [0.32, 523], [0.34, 659], [0.55, 659], [0.57, 784], [1, 780]], { shake: [5.5, 20] }], ['t a:80 d a:260', [[0, 587], [0.28, 587], [0.32, 784], [1, 780]], { shake: [6, 24] }]],
} satisfies Record<string, readonly Way[]>
export type Mood = keyof typeof MOODS
export const MOOD_IDS = Object.keys(MOODS) as Mood[]

/** So many of each, by how he says it and in what mood he got up. */
const EACH_WAY = 2
export function squeak(mood: Mood, way = 0): Wave {
  const list = MOODS[mood] as readonly Way[]
  const n = ((way % (list.length * EACH_WAY)) + list.length * EACH_WAY) % (list.length * EACH_WAY)
  return kept(`squeak.${mood}.${n}`, () => {
    const [words, pitch, more] = list[n % list.length]!
    const k = 0.94 + 0.12 * rng(MOOD_IDS.indexOf(mood) * 61 + n)()
    const w = say(words, { size: 1.75, tight: 0.35, breath: 0.07, rate: n < list.length ? 1.04 : 0.95, seed: n + 3, ...more, pitch: pitch.map(([u, hz]) => [u, hz * k] as const) })
    // Off the microphone a little: a small animal is never sharp.
    return trimmed(level(pass(w, 'low', 5200), mood === 'sleepy' ? -33 : -30, 0.4))
  })
}
