import { mtof, rng } from '../../../ui/audio/synth'
import { add, drive, ends, env, hiss, hump, level, make, pass, peak, pluck, push, RATE, ring, shape, TAU, trimmed, wave } from './dsp'
import type { Wave } from './dsp'
import { kept } from './shelf'
import * as van from './instruments'
import { DRUM_IDS, KIT, type Drum } from './kit'

// Everybody who plays in the seven bands. A note is worked out when it is first wanted and kept; one in between is the
// nearest one, played a little faster.

/** How each plays a note: `n` is which take of it. */
type Player = (hz: number, dice: () => number, m: number) => Wave

/** Tones that are there from the beginning to the end, each so many times the lowest. */
function stack(sec: number, hz: number, tones: readonly (readonly [times: number, gain: number])[], bend?: (t: number) => number): Wave {
  const out = wave(sec)
  const heard = tones.filter(([k]) => k * hz < 15000)
  for (const [i, [k, g]] of heard.entries()) {
    let p = i * 1.7
    for (let j = 0; j < out.length; j++) {
      p += (TAU * hz * k * (bend ? 2 ** (bend(j / RATE) / 1200) : 1)) / RATE
      out[j] += Math.sin(p) * g
    }
  }
  return out
}
/** Lips, reeds: a push of air so many times a second, the brighter the harder one blows. `bright` in tones. */
function blown(sec: number, hz: number, bright: (t: number) => number, cents: (t: number) => number, dice: () => number, square = false): Wave {
  const out = wave(sec)
  let p = 0
  let [k, b] = [1, 1]
  for (let j = 0; j < out.length; j++) {
    if (j % 32 === 0) {
      const t = j / RATE
      k = 2 ** ((cents(t) + 5 * (dice() - 0.5)) / 1200)
      b = Math.exp(-1 / Math.max(0.2, bright(t)))
    }
    p += (TAU * hz * k) / RATE
    // All tones at once: r sin x / (1 - 2 r cos x + r^2) is the sum of r^n sin nx.
    const x = p
    const d = 1 - 2 * b * Math.cos(x) + b * b
    let v = ((1 - b) * Math.sin(x) * 2) / d
    if (square) {
      const e = 1 + 2 * b * Math.cos(x) + b * b
      v = (v + ((1 - b) * Math.sin(x) * 2) / e) / 2
    }
    out[j] = v
  }
  return out
}
const bow = (from: number, sec: number) => (t: number) => from * Math.exp((-4 * t) / sec)

const NOTE = {
  /** The crank organ: a stopped pipe, a thinner one a hair beside it, and the breath before the tone. */
  pipe: (hz, dice) => {
    const w = stack(0.95, hz, [[1, 1], [2, 0.06], [3, 0.3], [5, 0.1], [2.004, 0.34], [1.0045, 0.5], [4.01, 0.16], [6.02, 0.06]])
    const chiff = shape(pass(hiss(0.06, dice), 'band', hz * 3, 4), (t) => Math.min(1, t * 400) * Math.exp(-t * 70))
    return add(shape(w, env(0.014, 0.82, 0.11)), chiff, 0, 2.2)
  },
  bell: (hz, dice) => add(shape(stack(1.1, hz, [[1, 1], [2.76, 0.42], [5.4, 0.16]]), (t) => Math.min(1, t * 1500) * Math.exp(-t * 5.5)), ring(push(0.25, dice), [[hz * 5.4, 0.12, 0.4], [hz * 8.9, 0.05, 0.3]], 0.1), 0, 0.6),
  /** What the climb has. */
  box: (hz) => shape(stack(1, hz, [[1, 1], [2, 0.24], [3.98, 0.32], [6.3, 0.1]]), (t) => Math.min(1, t * 900) * (0.75 * Math.exp(-t * 5) + 0.25 * Math.exp(-t * 22))),
  banjo: (hz, dice) => {
    const s = pluck(hz, 0.55, dice, { t: 0.7, at: 0.09, hard: 0.95, dull: 0.32, sharp: 14 })
    return add(s, ring(s, [[320, 0.03, 0.05], [760, 0.025, 0.05], [1450, 0.02, 0.03]]), 0, 1)
  },
  /** Two reeds, a hand that opens, and a note one has to climb up to. */
  harmonica: (hz, dice) => {
    const w = add(blown(0.9, hz, () => 5, (t) => -70 * Math.exp(-t * 26) + 6 * Math.sin(TAU * 5.6 * t), dice), blown(0.9, hz * 1.006, () => 5, (t) => -40 * Math.exp(-t * 26), dice), 0, 0.7)
    const hand = (t: number) => 700 + 1900 * Math.min(1, t / 0.16) * (0.82 + 0.18 * Math.sin(TAU * 5.6 * t))
    return shape(add(pass(w, 'band', hand, 1.1), pass(w, 'band', 3300, 2), 0, 0.35), env(0.035, 0.7, 0.15))
  },
  /** A dented barrel: the octave comes a moment after the note. */
  pan: (hz, dice) => {
    const w = wave(0.9)
    const tones: readonly [number, number, number, number][] = [[1, 1, 0.002, 6], [2, 0.75, 0.022, 7.5], [3.01, 0.28, 0.012, 11], [4.17, 0.14, 0.003, 17], [5.3, 0.08, 0.002, 24]]
    for (const [k, g, a, d] of tones) if (k * hz < 14000) add(w, make(0.9, (t) => g * Math.sin(TAU * hz * k * t * (1 + 0.004 * Math.exp(-t * 30))) * Math.min(1, t / a) * Math.exp(-t * d)))
    return add(w, ring(push(0.7, dice), [[hz * 6.8, 0.04, 0.3], [1900, 0.03, 0.2]], 0.05), 0, 0.5)
  },
  /** One stroke on a low string right at the bridge, an amplifier that has had enough, and a spring in the box behind. */
  surf: (hz, dice) => {
    const s = pluck(hz, 0.6, dice, { t: 1.3, at: 0.07, hard: 1, dull: 0.28, sharp: 22 })
    return drive(pass(pass(scaled(s, 0.9), 'high', 180), 'low', 4600), 1.8)
  },
  tuba: van.tuba,
  trumpet: (hz, dice) => van.horn(hz, dice),
  /** The note breaks, and jumps down to where it should have been. */
  cracked: (hz, dice) => van.horn(hz, dice, 1),
  /** He runs out of air on it. */
  tired: (hz, dice) => van.horn(hz, dice, 0, 1),
  /** He hums into a comb. */
  kazoo: (hz, dice) => {
    const w = blown(0.6, hz, () => 9, (t) => -160 * Math.exp(-t * 28) + 16 * Math.sin(TAU * 6.3 * t), dice, true)
    const buzz = drive(w, 3)
    return shape(pass(add(add(pass(buzz, 'band', 900, 1.6), pass(buzz, 'band', 2300, 2), 0, 0.6), w, 0, 0.25), 'low', 3800), env(0.03, 0.42, 0.14))
  },
  /** The good tone of a lounge. */
  vibes: (hz) => shape(stack(1.4, hz, [[1, 1], [4, 0.2], [9.9, 0.05]]), (t) => Math.min(1, t * 600) * Math.exp(-t * 3.2) * (1 + 0.28 * Math.sin(TAU * 4.6 * t))),
  strings: van.bows,
  bass: van.upright,
  /** The same, with a pick, and in a hurry. */
  low: (hz, dice) => shape(drive(pass(pluck(hz, 0.42, dice, { t: 0.8, at: 0.12, hard: 0.7, dull: 0.5, sharp: 20 }), 'low', 1500), 1.4), env(0.002, 0.26, 0.15)),
  /** The organ's own lowest pipe. */
  drone: (hz, dice) => shape(add(stack(0.55, hz, [[1, 1], [2, 0.4], [3, 0.34], [5, 0.12]]), pass(hiss(0.55, dice), 'band', hz * 3, 3), 0, 0.12), env(0.02, 0.3, 0.2)),
  /** Nothing at all: what one puts there until somebody has made it. */
  test: (hz) => shape(stack(0.5, hz, [[1, 1]]), env(0.004, 0.4, 0.08)),
  /** One key down the whole time in the air. */
  whistle: (hz) => stack(1, Math.round(hz), [[1, 1], [2, 0.12]], (t) => 28 * Math.sin(TAU * 6 * t)),
  // ---- the band on the island (instruments.ts)
  nylon: van.nylon, upright: van.upright, pizz: van.pizz, marimba: van.marimba, glock: van.glock, celesta: van.celesta, clarinet: van.clarinet, whistler: van.whistler,
  pipes: van.pipes, accordion: van.accordion, trombone: van.trombone, bows: van.bows, hum: van.hum,
} satisfies Record<string, Player>
export type PlayerId = keyof typeof NOTE
export const PLAYER_IDS = Object.keys(NOTE) as PlayerId[]

/** How loud a note of each is to an ear when it is played at 1. */
const LOUD: Record<PlayerId, number> = {
  pipe: -31, bell: -34, box: -32, banjo: -33, harmonica: -33, pan: -32, surf: -32, tuba: -30, trumpet: -31, cracked: -31, tired: -34, kazoo: -33, vibes: -34, strings: -38,
  bass: -32, low: -31, drone: -33, test: -36, whistle: -38,
  nylon: -31, upright: -29, pizz: -33, marimba: -30, glock: -36, celesta: -34, clarinet: -32, whistler: -34, pipes: -32, accordion: -33, trombone: -32, bows: -35, hum: -34,
}
/** Every how many half tones one is made: the others are stretched. */
const EACH: Partial<Record<PlayerId, number>> = { strings: 3, whistle: 12, trumpet: 2, harmonica: 2, kazoo: 2, tired: 3, cracked: 3, vibes: 3, box: 2, bell: 3, test: 12, nylon: 2, upright: 2, pizz: 3, marimba: 2, glock: 3, celesta: 3, clarinet: 2, whistler: 3, pipes: 2, accordion: 2, trombone: 2, tuba: 2, bows: 4, hum: 3 }

export interface Note { w: Wave; rate: number }
export function note(who: PlayerId, m: number, take = 0): Note {
  const each = EACH[who] ?? 1
  const at = Math.round(m / each) * each
  const w = kept(`note.${who}.${at}.${take}`, () => {
    const raw = (NOTE[who] as Player)(mtof(at), rng(at * 101 + take * 13 + PLAYER_IDS.indexOf(who)), at)
    // This one goes round and round: its ends stay as they are.
    if (who === 'whistle') return scaled(raw, 0.05 / peak(raw))
    return ends(trimmed(level(raw, LOUD[who], 0.5)), 0.0005, 0.01)
  })
  return { w, rate: 2 ** ((m - at) / 12) }
}
function scaled(w: Wave, k: number): Wave {
  return w.map((v) => v * k)
}

/** Several notes as one voice: a chord on the organ, or whoever stands in a row and plays it. */
export function chord(who: PlayerId, notes: readonly number[], sec: number): Wave {
  return kept(`chord.${who}.${notes.join()}.${sec}`, () => {
    const w = wave(sec)
    for (const m of notes) add(w, stretched(note(who, m)), 0, 0.62)
    return ends(w, 0.002, 0.05)
  })
}
/** A note as it sounds at its rate: for whoever mixes it into something. */
export const stretched = ({ w, rate }: Note): Wave => (rate === 1 ? w : make(w.length / RATE / rate, (_, j) => w[Math.min(w.length - 1, Math.round(j * rate))]))

// ---- drums

const SKINS = {
  kick: (dice) => KIT.thud(dice, 0.8),
  snare: (dice) => KIT.swat(dice, 0.8),
  /** Two for whoever plays surf: a stick and not a brush, and a cymbal that has somewhere else to be. */
  stick: (dice) => add(ring(push(1, dice), [[188, 0.07, 0.6], [334, 0.05, 0.4]], 0.12), shape(pass(hiss(0.17, dice), 'high', 1500), (t) => 0.3 * Math.exp(-t * 26)), 0, 1),
  zing: (dice) => {
    const w = wave(1.1)
    for (let i = 0; i < 22; i++) add(w, make(1.1, (t) => Math.sin(TAU * (2100 + 8300 * ((i * 0.618) % 1)) * t + i) * Math.exp(-t * (4 + 7 * dice())) * 0.05))
    return add(w, shape(pass(hiss(1.1, dice), 'high', 5200), (t) => 0.22 * Math.exp(-t * 7)))
  },
  /** Six strokes that run together. */
  roll: (dice) => {
    const w = wave(0.34)
    for (let i = 0; i < 9; i++) add(w, shape(pass(hiss(0.07, dice), 'high', 1700), (t) => Math.exp(-t * 55)), i * 0.027, 0.12 + 0.028 * i)
    return w
  },
  /** The big one that somebody carries on his belly. */
  drum: (dice) => ring(push(6, dice), [[62, 0.34, 1], [98, 0.24, 0.6], [171, 0.12, 0.3], [260, 0.06, 0.12]], 0.4),
  cymbal: (dice) => KIT.crash(dice),
  hat: (dice) => KIT.chick(dice, 0.4),
  tick: (dice) => ring(push(0.3, dice), [[2900, 0.03, 0.5], [4700, 0.02, 0.4]], 0.04),
  brush: (dice) => shape(pass(hiss(0.16, dice), 'band', 3300, 0.6), (t) => Math.min(1, t * 60) * Math.exp(-t * 26)),
  clap: (dice) => KIT.hands(dice, 0.6),
  /** The rhythm key of a cheap keyboard: a box that says boom, a box that says tss, and two that say tock. */
  boom: () => { let p = 0; return make(0.13, (t) => ((p += (TAU * 92 * Math.exp(-t * 3)) / RATE), Math.sign(Math.sin(p)) * 0.3 + Math.sin(p)) * Math.exp(-t * 26)) },
  tss: (dice) => { let v = 0; return make(0.05, (t, i) => ((v = i % 3 ? v : Math.sign(dice() - 0.5)), v * Math.exp(-t * 70))) },
  tock: () => make(0.05, (t) => Math.sign(Math.sin(TAU * 1180 * t)) * Math.exp(-t * 85)),
  gasp: (dice) => shape(pass(hiss(0.36, dice), 'band', (t) => 900 + 2600 * t, 1.3), (t) => hump(t / 0.36) ** 1.5),
  pant: (dice) => shape(pass(hiss(0.17, dice), 'band', (t) => 1500 - 3600 * t, 1.2), (t) => hump(t / 0.17) ** 1.3),
} satisfies Record<string, (dice: () => number) => Wave>
export type Skin = keyof typeof SKINS
export const SKIN_IDS = Object.keys(SKINS) as Skin[]
const SKIN_LOUD: Partial<Record<Skin, number>> = { hat: -46, tick: -46, tss: -46, tock: -42, brush: -42, cymbal: -36, zing: -36, gasp: -38, pant: -42, roll: -38, boom: -38, clap: -37 }
export function skin(id: Skin, take = 0): Wave {
  const n = ((take % 4) + 4) % 4
  return kept(`skin.${id}.${n}`, () => ends(trimmed(level(SKINS[id](rng(SKIN_IDS.indexOf(id) * 7 + n)), SKIN_LOUD[id] ?? -35, 0.5)), 0.0004, 0.008))
}
/** How loud a stroke of each is at its hardest. */
const DRUM_LOUD: Record<Drum, number> = { thud: -29, swat: -31, sweep: -44, rim: -36, chick: -43, splash: -41, ping: -40, crash: -32, seeds: -42, jingle: -41, hands: -34, block: -37, chip: -39, ting: -40, tom: -32 }
/** A stroke of the band's own kit, three strengths of it and three of each. */
export function stroke(id: Drum, k: number, take = 0): Wave {
  const [h, n] = [k < 0.4 ? 0.2 : k < 0.75 ? 0.55 : 1, ((take % 3) + 3) % 3]
  return kept(`kit.${id}.${h}.${n}`, () => ends(trimmed(level((KIT[id] as (d: () => number, k: number) => Wave)(rng(DRUM_IDS.indexOf(id) * 13 + n * 5 + Math.round(h * 90)), h), DRUM_LOUD[id] - 9 * (1 - h), 0.6)), 0.0004, 0.012))
}
/** A hand across four strings; muted, only the hand. */
export function strummed(notes: readonly number[], up: boolean, take = 0): Wave {
  const n = ((take % 2) + 2) % 2
  return kept(`strum.${notes.join()}.${up}.${n}`, () => ends(trimmed(level(van.strum(notes, up, 0.85, rng(notes[0]! * 7 + notes[3]! + n * 91 + (up ? 5 : 0)), mtof), up ? -35 : -33, 0.5)), 0.0005, 0.03))
}
export const chucked = (take = 0): Wave => kept(`chuck.${((take % 3) + 3) % 3}`, () => ends(level(van.chuck(rng(((take % 3) + 3) % 3 + 40)), -37, 0.5), 0.0005, 0.01))
const thinned = new Map<Wave, Wave>()
/** Out of a small loudspeaker behind a grille, on the medium wave. */
export function thin(w: Wave): Wave {
  let done = thinned.get(w)
  if (!done) thinned.set(w, (done = drive(pass(pass(pass(w, 'high', 280), 'low', 3900), 'band', 1250, 0.35), 1.15).map((v) => v * 0.95)))
  return done
}
