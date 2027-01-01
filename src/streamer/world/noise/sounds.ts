import { mtof, rng } from '../../../ui/audio/synth'
import { creature, CREATURES, type Creature } from './cast'
import { add, BOARD, drive, ends, env, grain, hiss, hump, level, make, pass, push, RATE, ring, shape, slips, TAU, trimmed, wave } from './dsp'
import type { Mode, Wave } from './dsp'
import { knock, THING_IDS, type Thing } from './knocks'
import { kept } from './shelf'
import * as van from './instruments'
import { MOOD_IDS, squeak, word, WORD_IDS, type Mood, type Word } from './words'

// What happens once and belongs to one place, and the list of everything that has a name. Whoever wants something to be heard
// says a moment with this name (moments.ts).

const sweep = (sec: number, f: (t: number) => number, a: (t: number) => number, tones: readonly number[] = [1]): Wave => {
  let p = 0
  return make(sec, (t) => {
    p += (TAU * f(t)) / RATE
    let v = 0
    for (let i = 0; i < tones.length; i++) v += tones[i] * Math.sin(p * (i + 1))
    return v * a(t)
  })
}
const air = (dice: () => number, sec: number, hz: (t: number) => number, q: number, a: (t: number) => number): Wave => shape(pass(hiss(sec, dice), 'band', hz, q), a)

const SPECIALS = {
  /** The basket on the Heap: a bell of wire as big as a house. Everybody on the island hears it. */
  tonk: (d) => add(ring(push(3.5, d, 0.1), [[98, 1.9, 0.8], [148.5, 1.6, 0.5], [233, 1.4, 0.55], [311, 1.1, 0.4], [467, 0.9, 0.3], [741, 0.6, 0.2], [1190, 0.35, 0.12]], 2), air(d, 0.05, () => 2400, 1, (t) => Math.exp(-t * 90)), 0, 0.05),
  /** Paper that rolls, slow and soft, as big as a car. */
  crump: (d) => {
    const out = wave(1)
    for (let i = 0; i < 250; i++) add(out, push(0.25 + 0.5 * d(), d, 1), 0.95 * d(), d() ** 5 * 4)
    return add(pass(out, 'high', 500), ring(push(16, d), [[68, 0.15, 1.4]], 0.3), 0, 0.7)
  },
  /** At the till. */
  beep: () => shape(make(0.17, (t) => Math.sin(TAU * 2093 * t) + 0.25 * Math.sin(TAU * 4186 * t)), env(0.002, 0.13, 0.03)),
  /** The big white pointer. Always the same. */
  tk: () => ring(push(0.35, rng(1), 0), [[2450, 0.016, 0.7], [880, 0.02, 0.35], [5200, 0.007, 0.3]], 0.04),
  /** The sun of 1985 moves one step. */
  tock: (d) => ring(push(0.7, d), [[610, 0.05, 0.8], [1240, 0.03, 0.4], [205, 0.06, 0.5]], 0.1),
  /** A new hat lands on the others. */
  plop: () => sweep(0.13, (t) => 300 + 420 * Math.min(1, t / 0.05), (t) => Math.min(1, t * 400) * Math.exp(-t * 36), [1, 0.12]),
  /** It is his: a bar of wood that is struck, each hat one higher. */
  hatOn: (d) => add(add(wave(1), van.marimba(mtof(67), d), 0, 1), ring(push(5, d, 0.4), [[150, 0.05, 0.6], [310, 0.03, 0.4]], 0.08), 0, 0.5),
  /** They are in the tip of the giant cone: a balloon that is rubbed for 0.9 s... */
  balloon: (d) => sweep(0.95, (t) => (520 + 900 * (t / 0.95) ** 1.6) * (1 + 0.05 * Math.sin(TAU * 27 * t) + 0.03 * d()), (t) => Math.min(1, t * 40) * (0.55 + 0.45 * Math.sin(TAU * 23 * t) ** 2) * (t > 0.92 ? 0 : 1), [1, 0.7, 0.5, 0.35, 0.2]),
  /** ...and out: a deep cork, and wind. */
  cork: (d) => add(add(wave(0.9), sweep(0.2, (t) => 105 + 330 * Math.min(1, t / 0.03) * Math.exp(-t * 9), (t) => Math.min(1, t * 700) * Math.exp(-t * 21), [1, 0.35, 0.1]), 0, 1.4), air(d, 0.8, (t) => 1500 - 900 * t, 0.7, (t) => Math.min(1, t * 20) * Math.exp(-t * 4.5)), 0.05, 0.25),
  /** The jury holds up a number. */
  paddle: (d) => ring(push(0.9, d), [[520, 0.06, 0.7], [1130, 0.04, 0.5], [2100, 0.025, 0.3], [240, 0.05, 0.4]], 0.1),
  /** The canvas: longer and lower the harder it is hit. */
  boing: (_, k) => {
    // It ends on a C or a G, as the band does. A steel ruler over the edge of a table: the string of tones is the ruler, and what goes to and fro in them is what
    // one says as "oing".
    const sec = 0.7 + 0.6 * k, f = [196, 130.8, 98, 98][Math.round(3 * k)]!
    const at = (t: number) => f * (0.62 + 0.38 * Math.min(1, t / (0.1 + 0.1 * k)) + 0.5 * hump(Math.min(1, t / (0.24 + 0.2 * k))))
    const sways = (t: number) => Math.sin(TAU * (12.5 - 3.5 * k) * t * (1 - 0.12 * t)) * Math.exp(-t * 1.5)
    const w = sweep(sec, (t) => at(t) * (1 + 0.05 * sways(t)), (t) => Math.min(1, t * 500) * Math.exp(-t * (4.8 - 1.6 * k)), Array.from({ length: 16 }, (_, i) => 1 / (i + 1) ** 0.75))
    return add(pass(w, 'band', (t) => 1150 + 850 * sways(t) + 700 * Math.exp(-t * 9), 2.4), pass(w, 'low', 480), 0, 0.22)
  },
  /** He is shot. */
  bang: (d) => drive(add(add(wave(1.3), sweep(0.7, (t) => 38 + 150 * Math.exp(-t * 22), (t) => Math.min(1, t * 900) * Math.exp(-t * 6)), 0, 2), air(d, 1.2, (t) => 260 + 3200 * Math.exp(-t * 11), 0.5, (t) => Math.min(1, t * 900) * Math.exp(-t * 5)), 0, 2.2), 1.5),
  /** A string that held the sun. */
  plink: () => add(sweep(0.8, (t) => 1740 + 60 * Math.exp(-t * 30), (t) => Math.min(1, t * 2000) * Math.exp(-t * 7), [1, 0.4, 0.3, 0.1]), sweep(0.25, (t) => 900 - 1900 * t, (t) => Math.exp(-t * 18), [0.3]), 0.02),
  /** A piece is bitten out. */
  bite: (d) => {
    const out = wave(0.5)
    for (let i = 0; i < 24; i++) add(out, push(0.5 + d(), d, 0.7), 0.05 * d(), 1.6 * d())
    add(out, sweep(0.16, (t) => 190 - 500 * t, (t) => Math.min(1, t * 400) * Math.exp(-t * 22)), 0, 1)
    for (const at of [0.2, 0.33]) add(out, air(d, 0.07, () => 1300, 1.2, (t) => hump(t / 0.07)), at, 0.35)
    return out
  },
  hiss: (d) => air(d, 0.9, () => 5200, 0.8, (t) => Math.min(1, t * 60) * Math.exp(-t * 4.4)),
  /** Something is off its hook and through the air. */
  whoosh: (d) => pass(air(d, 0.6, (t) => 260 + 760 * hump(t / 0.6), 0.9, (t) => hump(t / 0.6) ** 1.8), 'low', 2600),
  flap: (d) => { const out = wave(0.5); for (let i = 0; i < 5; i++) add(out, air(d, 0.07, () => 640, 0.9, (t) => hump(t / 0.07)), i * 0.085, 0.8 ** i); return out },
  flush: (d) => {
    const out = shape(add(pass(hiss(3.6, d), 'band', (t) => 900 * (1 - 0.13 * t), 0.6), pass(hiss(3.6, d), 'band', 2600, 0.6), 0, 0.5), (t) => Math.min(1, t * 4) * (t < 2.2 ? 1 : Math.exp((2.2 - t) * 2.6)))
    for (let i = 0; i < 90; i++) { const [f, t] = [220 + 700 * d(), 0.03 + 0.05 * d()]; add(out, sweep(t, (s) => f * (1 + 0.8 * (s / t)), (s) => hump(s / t)), 3.4 * d(), 0.3 * d()) }
    return add(out, sweep(0.5, (t) => 140 + 260 * t, (t) => hump(t / 0.5) * (0.6 + 0.4 * Math.sin(TAU * 11 * t))), 2.9, 0.5)
  },
  drip: () => sweep(0.09, (t) => 780 + 9000 * t * t * 9, (t) => Math.min(1, t * 900) * Math.exp(-t * 52), [1, 0.1]),
  /** The whole length of a sticky tape. */
  tape: (d) => shape(pass(hiss(0.55, d), 'band', (t) => 1500 + 2400 * t, 1.4), (t) => (Math.sin(TAU * (90 + 160 * t) * t) > 0.2 ? 1 : 0.25) * Math.min(1, t * 90) * (t > 0.5 ? 0 : 1)),
  /** A coin on a counter; the wedge of cheese, flat on its face; anything round that lies down: rolling.ts does the long one. */
  coin: (d) => { const out = wave(0.9); let [at, gap] = [0, 0.1]; for (let i = 0; i < 16; i++) { add(out, ring(push(0.5, d), [[2790, 0.12, 0.5], [4630, 0.09, 0.35], [7300, 0.05, 0.2]], 0.14), at, 0.95 ** i); at += gap; gap *= 0.84 } return out },
  /** Frozen water a mile wide: what is high gets there first. */
  crack: (d) => sweep(0.7, (t) => 240 + (5200 + 900 * d() * 0) * Math.exp(-t * 26) + 700 * Math.exp(-t * 6), (t) => Math.min(1, t * 1200) * Math.exp(-t * 7), [1, 0.12]),
  save: (d) => {
    // A small bell for him alone; the band says the rest.
    const out = wave(1.2)
    for (const [i, m] of [79, 84, 88].entries()) add(add(out, van.marimba(mtof(m), d), i * 0.062, 0.5), van.glock(mtof(m), d), i * 0.062, 0.35 + 0.1 * i)
    return out
  },
  /** Off the thunk: the spring in it, and the tune's own chord on top. */
  leap: (d) => {
    // Up the bars with one hand, and something soft that lets go.
    const out = add(wave(1.3), sweep(0.3, (t) => 70 + 90 * Math.min(1, t / 0.2), (t) => Math.min(1, t * 300) * Math.exp(-t * 11), [1, 0.3]), 0, 0.9)
    for (const [i, m] of [60, 64, 67, 72, 76, 79].entries()) add(add(out, van.marimba(mtof(m), d), i * 0.034, 0.5 + 0.06 * i), van.pizz(mtof(m + 12), d), i * 0.034 + 0.004, 0.22)
    return add(out, air(d, 0.4, (t) => 500 + 1800 * hump(t / 0.4), 0.9, (t) => hump(t / 0.4) ** 1.5), 0.02, 0.35)
  },
  hop: (d) => {
    // The edge lets go of the ground, the rind gives, and then there is only air.
    const out = add(wave(0.34), ring(push(1.8, d, 0.2), [[248, 0.045, 0.7], [505, 0.03, 0.45], [1080, 0.014, 0.2]], 0.1), 0, 0.8)
    add(out, sweep(0.16, (t) => 165 + 270 * Math.min(1, t / 0.12) ** 1.4, (t) => Math.min(1, t * 260) * Math.exp(-t * 17), [1, 0.3, 0.1]), 0.004, 0.6)
    return add(out, air(d, 0.24, (t) => 380 + 900 * hump(t / 0.24), 1.1, (t) => hump(t / 0.24) ** 1.7), 0.015, 0.22)
  },
  /** Down he goes: a cousin of the slide whistle, made of clay, and it wobbles at the end because it is not sure. */
  droop: (d) => {
    const f = (t: number) => 1180 * 2 ** (-1.75 * Math.min(1, t / 0.62) ** 1.25) * (1 + (t > 0.5 ? 0.075 * Math.sin(TAU * 11 * (t - 0.5)) : 0.012 * Math.sin(TAU * 7 * t)))
    const w = sweep(0.95, f, (t) => Math.min(1, t * 60) * (t < 0.62 ? 1 : Math.exp(-(t - 0.62) * 7)), [1, 0.16, 0.07, 0.02])
    return add(w, air(d, 0.95, f, 6, (t) => Math.min(1, t * 60) * Math.exp(-t * 2.2)), 0, 0.5)
  },
  /** Wood that has to carry somebody: slow, and it thinks about it. */
  creak: (d) => {
    // So many slips a second that it is a tone from the start; it sinks, jumps, sinks again, and at its end one hears them one by one: that is how the doors go
    // that somebody has recorded.
    const sec = 0.6 + 0.3 * d(), [high, down, jump] = [900 + 500 * d(), 1.1 + 0.5 * d(), 0.35 + 0.25 * d()]
    const f = (t: number) => { const u = t / sec; return high * 2 ** (-down * u) * (u > jump ? 0.67 : 1) * (1 + 0.03 * Math.sin(TAU * 6 * t)) * (u > 0.82 ? 0.06 + 0.94 * (1 - (u - 0.82) / 0.18) ** 2 : 1) }
    const k = 0.9 + 0.2 * d(), src = slips(sec, f, d, 0.02)
    const board = BOARD.map(([hz, t, g]): Mode => [hz * k, t * 0.6, g * 0.1])
    return shape(add(ring(src, board, sec + 0.05), src, 0, 0.3), (t) => Math.min(1, t * 24) * (0.4 + 0.6 * hump(Math.min(1, t / sec) ** 0.8) ** 0.7) * Math.min(1, Math.max(0, (sec + 0.045 - t) * 22)))
  },
  /** One swallow, not so big. */
  gulp: () => sweep(0.24, (t) => 420 - 1500 * t + 5200 * Math.max(0, t - 0.13) ** 1.2, (t) => hump(t / 0.24) ** 0.6, [1, 0.3]),
  /** A lighthouse that would rather be a ship. */
  shiphorn: (d) => shape(drive(add(sweep(2.1, () => 87.3, () => 1, [1, 0.8, 0.7, 0.5, 0.4, 0.3, 0.2]), sweep(2.1, () => 130.6, () => 1, [0.8, 0.6, 0.5, 0.3, 0.2]), 0, 0.7), 0.8), (t) => env(0.09, 1.5, 0.5)(t) * (1 + 0.04 * d())),
  /** A drive with a disk in it thinks. */
  disk: (d) => {
    const out = wave(0.9)
    for (const at of [0, 0.13, 0.26, 0.42, 0.47, 0.52, 0.57, 0.72]) add(out, shape(add(sweep(0.09, () => 92, () => 1, [1, 0.6, 0.8, 0.3, 0.5]), hiss(0.09, d), 0, 0.2), (t) => Math.min(1, t * 300) * (t > 0.045 ? 0 : 1)), at)
    return pass(out, 'band', 700, 0.6)
  },
  /** A coin goes into a machine, and it is pleased. */
  insert: (d) => {
    const out = wave(1.1)
    for (const at of [0, 0.07, 0.11]) add(out, ring(push(0.3, d), [[3100, 0.06, 0.5], [5200, 0.04, 0.3]], 0.08), at, 0.5)
    for (const [i, m] of [72, 76, 79, 84].entries()) add(out, make(0.075, (t) => Math.sign(Math.sin(TAU * 440 * 2 ** ((m - 69) / 12) * t)) * 0.3), 0.3 + i * 0.075)
    return add(out, shape(make(0.3, (t) => Math.sign(Math.sin(TAU * 1046.5 * t)) * 0.3), (t) => 1 - t / 0.3), 0.6)
  },
  /** A plank that has been cut until it is a note, at C5. */
  glass: (d) => ring(push(0.5, d, 0.1), [[523.25, 1.1, 0.8], [1418, 0.55, 0.3], [2846, 0.24, 0.16], [4710, 0.09, 0.08]], 0.2),
  bar: (d) => ring(push(1.1, d, 0.1), [[523.25, 0.42, 0.8], [2093, 0.12, 0.25], [4960, 0.04, 0.12], [262, 0.05, 0.2]], 0.45),
  wedding: () => { const out = wave(2.2); for (const [i, f] of [523.25, 659.25, 783.99, 1046.5, 1318.5].entries()) add(out, ring(push(0.6, rng(i + 1)), [[f, 1.4, 0.6], [f * 2.76, 0.5, 0.2], [f * 5.4, 0.2, 0.1]], 1.6), i * 0.09); return out },
} satisfies Record<string, (dice: () => number, power: number) => Wave>
export type Special = keyof typeof SPECIALS
export const SPECIAL_IDS = Object.keys(SPECIALS) as Special[]
const LOUD: Partial<Record<Special, number>> = {
  tonk: -23, glass: -29, bang: -20, beep: -27, tk: -33, tock: -30, plop: -31, balloon: -27, cork: -23, boing: -28, drip: -36, hop: -33, save: -28, leap: -25, droop: -30, hatOn: -28, whoosh: -34, hiss: -32, flap: -34, wedding: -25, bite: -24, flush: -29, crump: -30, tape: -30, bar: -29, creak: -33, gulp: -30, shiphorn: -23, disk: -32, insert: -27,
}
function special(id: Special, take: number, power: number): Wave {
  const [n, k] = [id === 'tk' ? 0 : ((take % 3) + 3) % 3, id === 'boing' ? Math.round(Math.min(1, power) * 3) / 3 : 1]
  return kept(`special.${id}.${n}.${k}`, () => ends(trimmed(level(SPECIALS[id](rng(SPECIAL_IDS.indexOf(id) * 71 + n + 3), k), (LOUD[id] ?? -28) - (id === 'boing' ? 7 * (1 - k) : 0), 0.5)), 0.0004, 0.01))
}

/** So big that one hears them from far off. */
export const FAR: Record<string, number> = { tonk: 1, thunder: 0.8, bang: 0.6, snore: 0.35, swallow: 0.5, yoohoo: 0.4, ooh: 0.4, cheer: 0.4, aah: 0.8, boing: 0.3, gull: 0.3, clack: 0.8, beep: 0.1, shiphorn: 0.7, peep: 0.3 }

export type SoundId = Thing | Special | Creature | Word | Mood
/** Everything that has a name, and what kind of thing it is. Of two with one name the first counts. */
export const SOUND_IDS: { group: 'thing' | 'special' | 'creature' | 'word' | 'squeak'; id: SoundId }[] = [
  ...SPECIAL_IDS.map((id) => ({ group: 'special' as const, id })),
  ...CREATURES.map((id) => ({ group: 'creature' as const, id })),
  ...THING_IDS.map((id) => ({ group: 'thing' as const, id })),
  ...WORD_IDS.map((id) => ({ group: 'word' as const, id })),
  ...MOOD_IDS.map((id) => ({ group: 'squeak' as const, id })),
]
const groups = new Map<string, (typeof SOUND_IDS)[number]['group']>()
for (const { id, group } of SOUND_IDS) if (!groups.has(id)) groups.set(id, group)
/** What sounds under this name, or null. */
export function sound(name: string, take = 0, power = 1): Wave | null {
  // 'word.plop' is his plop where 'plop' is the hat's.
  const [, group, id] = /^(\w+)\.(\w+)$/.exec(name) ?? []
  if (group) name = id
  switch (group ?? groups.get(name)) {
    case 'special': return special(name as Special, take, power)
    case 'creature': return creature(name as Creature, take, power)
    case 'thing': return knock(name as Thing, power, take)
    case 'word': return word(name as Word, take)
    case 'squeak': return squeak(name as Mood, take)
    default: return null
  }
}
export const isSound = (name: string): name is SoundId => groups.has(name.replace(/^\w+\./, ''))
