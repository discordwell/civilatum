import type { State } from '../../types'

// There are no sounds yet, so he makes them all himself, and he has one mouth: one word at a time. What matters more cuts off
// what matters less; when much happens at once he has to hurry, and then he is out of breath. What he says now is in the
// game's state, for whoever writes it beside his head and whoever makes it heard.

/** Each word he has: how much it matters, and how long it takes, in ticks (0: until he stops). */
const WORDS = {
  hum: [0, 60], motor: [0, 0], brm: [0, 13], air: [1, 18], back: [1, 16],
  erk: [2, 26], whee: [2, 40], bump: [2, 14],
  fwap: [3, 20], box: [4, 22], horn: [4, 24], bonk: [5, 26], oof: [5, 24], ow: [4, 30],
  plop: [5, 18], creak: [5, 40], whistle: [6, 84], plink: [7, 24], rumble: [2, 34], splat: [7, 34], pop: [7, 16],
  eek: [5, 30], krr: [2, 30], beep: [10, 0],
  hhp: [6, 26], hold: [6, 0], nom: [7, 26], haah: [6, 44], hole: [7, 48], pff: [7, 26],
  tada: [8, 72], boom: [9, 40], hush: [9, 0], tsss: [8, 90], fanfare: [8, 110], hang: [8, 34], fall: [8, 40], crash: [7, 40],
} as const satisfies Record<string, readonly [rank: number, long: number]>
export type Word = keyof typeof WORDS

export interface Mouth {
  kind: Word
  /** What stands beside his head now: '' while he is quiet. */
  word: string
  /** When he began with it, and when he is done (0: until something else). */
  tick: number
  till: number
  /** 0 to 1. */
  loud: number
  /** How often: the boxes in a "bobobob", the times he has hummed. */
  many: number
  /** Ticks of air he has left. */
  air: number
  gear: number
}
const LUNG = 200
export const mouth = (): Mouth => ({ kind: 'hush', word: '', tick: 0, till: 1, loud: 0, many: 0, air: LUNG, gear: 0 })

/** The motor gives way to everything; whatever else has no end holds until something that matters as much. */
const busy = (m: Mouth, tick: number) => (m.till === 0 ? m.kind !== 'motor' : tick < m.till)

/** He says it now, if nothing that matters more is in his mouth. */
export function utter(m: Mouth, s: State, kind: Word, loud = 0.7, many = 1, long: number = WORDS[kind][1]): boolean {
  if (busy(m, s.tick) && WORDS[m.kind][0] > WORDS[kind][0]) return false
  if (kind === 'box' && m.kind === 'box' && busy(m, s.tick)) {
    // One long word for all of them.
    m.many += many
    m.till = Math.min(m.tick + 84, Math.max(m.till, s.tick + 16 + Math.min(40, many * 2)))
    m.loud = Math.max(m.loud, loud)
    return true
  }
  Object.assign(m, { kind, loud, many, tick: s.tick, till: long ? s.tick + long : 0, word: '' })
  m.word = spell(m, 0)
  return true
}
/** He stops, whatever it was. */
export function quiet(m: Mouth, s: State): void {
  Object.assign(m, { kind: 'hush', word: '', tick: s.tick, till: s.tick })
}

/** How far the flap of his box opens for a word, and every how many ticks it claps; without the second it stays open. */
const LIPS: Partial<Record<Word, readonly [open: number, claps?: number]>> = {
  hum: [0.35, 15], brm: [0.3], air: [0.5], back: [0.35], erk: [0.55], whee: [0.6], bump: [0.5, 14], fwap: [0.8, 12], box: [0.9, 5],
  horn: [0.6, 12], bonk: [0.8], oof: [0.7], ow: [0.9], plop: [0.5, 9], creak: [0.5, 5], whistle: [0.2], plink: [0.5, 12],
  rumble: [0.5, 6], splat: [0.8], pop: [0.8, 16], eek: [0.7], krr: [0.4, 3], beep: [0.35], hhp: [0.9], nom: [1, 13], haah: [1],
  hole: [1], pff: [0.25], tada: [1], boom: [1], tsss: [0.15], fanfare: [0.8, 14], hang: [0.9], fall: [1], crash: [0.9, 10],
}
/** What one sees of it on the box he wears (hero/gear.ts): the flap, and how it shivers with the motor. */
export function lips(m: Mouth, s: State): NonNullable<State['gear']> {
  if (m.kind === 'motor') return { motor: 0.3 + 0.7 * m.loud }
  const [open, claps] = (busy(m, s.tick) && LIPS[m.kind]) || [0]
  const t = s.tick - m.tick
  const ends = m.till ? Math.min(1, (m.till - s.tick) / 5) : 1
  return { motor: 0, mouth: open * Math.min(1, (t + 1) / 3) * ends * (claps ? 0.5 + 0.5 * Math.cos((2 * Math.PI * t) / claps) : 1) }
}

const r = (n: number) => 'r'.repeat(Math.max(1, Math.round(n)))
const TUNE = ['dum', 'dum di', 'dum di dum', 'dada', 'dada dum'] as const

/** The word as it is written `t` ticks after he began with it: some grow. */
export function spell(m: Mouth, t: number): string {
  switch (m.kind) {
    case 'motor': return `${m.gear ? '' : 'b'}${r(2 + Math.min(6, t / 8) * (0.4 + m.loud * 0.8))}${m.loud > 0.86 ? 'RR' : 'm'}`
    case 'brm': return 'brm.'
    case 'hum': return TUNE[m.many % TUNE.length]!
    case 'air': return 'hhh'
    case 'back': return 'beep.'
    case 'erk': return `e${'e'.repeat(1 + Math.min(6, Math.floor(t / 4)))}rk`
    case 'whee': return `wh${'e'.repeat(2 + Math.min(7, Math.floor(t / 5)))}`
    case 'bump': return 'bmp'
    case 'fwap': return 'fwap'
    case 'box': return `${'bo'.repeat(1 + Math.min(4, Math.max(Math.floor(t / 4), 0), Math.max(1, m.many)))}b`
    case 'horn': return 'meep meep'
    case 'bonk': return 'bonk'
    case 'ow': return 'ow'
    case 'oof': return 'oof'
    case 'plop': return 'plop'
    case 'creak': return `cr${'e'.repeat(1 + Math.min(7, Math.floor(t / 6)))}ak`
    case 'whistle': return `f${'i'.repeat(1 + Math.min(4, Math.floor(t / 7)))}${'u'.repeat(1 + Math.min(9, Math.max(0, Math.floor((t - 20) / 7))))}`
    case 'plink': return 'plink'
    case 'rumble': return m.many % 2 ? 'grumble' : 'rumble'
    case 'splat': return 'splat'
    case 'pop': return 'pop'
    case 'hhp': return 'hhhp'
    case 'nom': return 'NOM'
    case 'haah': return `H${'A'.repeat(2 + Math.min(6, Math.floor(t / 4)))}H`
    case 'hole': return `${'a'.repeat(3 + Math.min(12, Math.floor(t / 4)))}`
    case 'fall': return `${'a'.repeat(3 + Math.min(9, Math.floor(t / 3)))}`
    case 'pff': return 'pff'
    case 'tada': return t < 12 ? 'ta-' : `ta-d${'a'.repeat(2 + Math.min(4, Math.floor((t - 12) / 5)))}!`
    case 'boom': return 'FWUMP'
    case 'crash': return 'KSSH'
    case 'tsss': return `t${'s'.repeat(2 + Math.min(9, Math.floor(t / 7)))}`
    case 'fanfare': return ['ta', 'ta ta', 'ta ta ta', `ta ta ta t${'a'.repeat(2 + Math.min(6, Math.max(0, Math.floor((t - 34) / 6))))}!`][Math.min(3, Math.floor(t / 11))]!
    case 'eek': return 'eek!'
    case 'krr': return `k${'r'.repeat(3 + Math.floor((t % 30) / 5))}`
    case 'beep': return `b${'e'.repeat(3 + Math.min(9, Math.floor(t / 9)))}p`
    case 'hang': case 'hold': case 'hush': return ''
  }
}

/** What his mouth does with nothing else to say: the motor, by how fast it goes. `runs` is false where there is no motor to be. */
export function mumble(m: Mouth, s: State, fast: number, drive: number, runs: boolean): void {
  const { tick } = s
  if (!busy(m, tick)) {
    const back = fast < -0.02 && (drive < 0 || s.bugs.includes('reverseOnly'))
    if (!runs) quiet(m, s)
    else if (m.air <= 0) {
      utter(m, s, 'air', 0.4)
      m.air = LUNG
    } else if (back) {
      if (tick - m.till > 16) utter(m, s, 'back', 0.5)
    } else if (fast < 0.06 && drive <= 0) {
      // Standing it ticks over. After a while he begins to hum.
      if (m.kind === 'motor') quiet(m, s)
      if (tick - m.till > 24) {
        const n = m.kind === 'brm' ? m.many + 1 : m.kind === 'hum' ? m.many + 1 : 0
        if (n > 11 && n % 12 < 4) utter(m, s, 'hum', 0.35, n)
        else utter(m, s, 'brm', 0.45, n)
      }
    } else {
      const gear = Math.min(3, Math.floor(Math.max(0, fast) * 3.7))
      if (m.kind !== 'motor' || gear > m.gear) {
        utter(m, s, 'motor', 0.4)
        m.gear = gear
      } else if (gear < m.gear - 1) m.gear = gear
      m.loud = 0.35 + 0.65 * Math.min(1, Math.abs(fast))
    }
  }
  if (m.kind === 'motor') m.air--
  else m.air = Math.min(LUNG, m.air + 3)
  // Out of breath in the middle of a word.
  if (m.kind === 'motor' && m.air <= 0) {
    m.till = tick
    m.kind = 'hush'
  }
  m.word = m.till === 0 || tick < m.till ? spell(m, tick - m.tick) : ''
}
