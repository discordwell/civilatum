import { mtof, rng } from '../../../ui/audio/synth'
import { add, drive, ends, env, hiss, level, make, pass, peak, pluck, push, RATE, ring, shape, TAU, trimmed, wave } from './dsp'
import type { Mode, Wave } from './dsp'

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
  const most = Math.min(26, Math.floor(13000 / hz))
  let [k, b] = [1, 1]
  for (let j = 0; j < out.length; j++) {
    if (j % 32 === 0) {
      const t = j / RATE
      k = 2 ** ((cents(t) + 5 * (dice() - 0.5)) / 1200)
      b = Math.exp(-1 / Math.max(0.2, bright(t)))
    }
    p += (TAU * hz * k) / RATE
    // All tones at once: r sin x / (1 - 2 r cos x + r^2) is the sum of r^n sin nx.
    const x = square ? p : p
    const d = 1 - 2 * b * Math.cos(x) + b * b
    let v = ((1 - b) * Math.sin(x) * 2) / d
    if (square) {
      const e = 1 + 2 * b * Math.cos(x) + b * b
      v = (v + ((1 - b) * Math.sin(x) * 2) / e) / 2
    }
    out[j] = v
  }
  void most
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
  /** Low brass in a round man. */
  tuba: (hz, dice) => {
    const w = blown(0.42, hz, (t) => 1.1 + 5.5 * Math.min(1, t / 0.035) * Math.exp(-t * 4), (t) => -110 * Math.exp(-t * 45), dice)
    return shape(add(w, pass(hiss(0.42, dice), 'band', 380, 1), 0, 0.03), env(0.018, 0.22, 0.16))
  },
  trumpet: (hz, dice) => trumpet(hz, dice, 0, 0),
  /** The note breaks, and jumps down to where it should have been. */
  cracked: (hz, dice) => trumpet(hz, dice, 1, 0),
  /** He runs out of air on it. */
  tired: (hz, dice) => trumpet(hz, dice, 0, 1),
  /** He hums into a comb. */
  kazoo: (hz, dice) => {
    const w = blown(0.6, hz, () => 9, (t) => -160 * Math.exp(-t * 28) + 16 * Math.sin(TAU * 6.3 * t), dice, true)
    const buzz = drive(w, 3)
    return shape(add(add(pass(buzz, 'band', 950, 2), pass(buzz, 'band', 2600, 2.4), 0, 0.9), pass(buzz, 'band', 4300, 3), 0, 0.4), env(0.02, 0.45, 0.12))
  },
  /** The good tone of a lounge. */
  vibes: (hz) => shape(stack(1.4, hz, [[1, 1], [4, 0.2], [9.9, 0.05]]), (t) => Math.min(1, t * 600) * Math.exp(-t * 3.2) * (1 + 0.28 * Math.sin(TAU * 4.6 * t))),
  /** Strings, as a home keyboard understands them. */
  strings: (hz, dice) => {
    const w = wave(1.5)
    for (const d of [0.994, 1.0, 1.0065]) add(w, blown(1.5, hz * d, () => 4, () => 0, dice), 0, 0.4)
    return shape(pass(w, 'low', 2300), env(0.22, 0.8, 0.45))
  },
  /** A big string and a thumb. */
  bass: (hz, dice) => shape(pass(pluck(hz, 0.6, dice, { t: 1, at: 0.28, hard: 0.35, dull: 0.8, sharp: 18 }), 'low', 900), env(0.003, 0.32, 0.25)),
  /** The same, with a pick, and in a hurry. */
  low: (hz, dice) => shape(drive(pass(pluck(hz, 0.42, dice, { t: 0.8, at: 0.12, hard: 0.7, dull: 0.5, sharp: 20 }), 'low', 1500), 1.4), env(0.002, 0.26, 0.15)),
  /** The organ's own lowest pipe. */
  drone: (hz, dice) => shape(add(stack(0.55, hz, [[1, 1], [2, 0.4], [3, 0.34], [5, 0.12]]), pass(hiss(0.55, dice), 'band', hz * 3, 3), 0, 0.12), env(0.02, 0.3, 0.2)),
  /** Nothing at all: what one puts there until somebody has made it. */
  test: (hz) => shape(stack(0.5, hz, [[1, 1]]), env(0.004, 0.4, 0.08)),
  /** One key down the whole time in the air. */
  whistle: (hz) => stack(1, Math.round(hz), [[1, 1], [2, 0.12]], (t) => 28 * Math.sin(TAU * 6 * t)),
} satisfies Record<string, Player>
export type PlayerId = keyof typeof NOTE
export const PLAYER_IDS = Object.keys(NOTE) as PlayerId[]

function trumpet(hz: number, dice: () => number, crack: number, tired: number): Wave {
  const sec = 0.62
  const cents = (t: number) =>
    -55 * Math.exp(-t * 40) + (t > 0.18 ? 11 * Math.sin(TAU * 5.4 * t) : 0) + (crack && t < 0.075 ? 498 : 0) - (tired ? 150 * Math.max(0, (t - 0.12) / 0.4) ** 1.6 : 0)
  const w = blown(sec, hz, (t) => 1.5 + (tired ? 3 : 6.5) * Math.min(1, t / 0.045) * (0.72 + 0.28 * Math.exp(-t * 9)) * (1 - tired * Math.min(0.8, t * 2)), cents, dice)
  const air = pass(hiss(sec, dice), 'band', 1500, 0.8)
  const bell = add(add(w, pass(w, 'band', 1250, 1.6), 0, 0.7), pass(w, 'band', 2700, 2), 0, 0.5)
  return shape(add(bell, air, 0, 0.03 + 0.28 * tired), (t) => env(0.014, 0.46 - 0.12 * tired, 0.13)(t) * (tired ? 1 - 0.35 * Math.sin(TAU * 9 * t) * t : 1) * (crack && t > 0.07 && t < 0.085 ? 0.25 : 1))
}

/** How loud a note of each is to an ear when it is played at 1. */
const LOUD: Record<PlayerId, number> = {
  pipe: -31, bell: -34, box: -32, banjo: -33, harmonica: -33, pan: -32, surf: -32, tuba: -30, trumpet: -31, cracked: -31, tired: -34, kazoo: -33, vibes: -34, strings: -38,
  bass: -32, low: -31, drone: -33, test: -36, whistle: -38,
}
/** Every how many half tones one is made: the others are stretched. */
const EACH: Partial<Record<PlayerId, number>> = { strings: 3, whistle: 12, trumpet: 2, harmonica: 2, kazoo: 2, tired: 3, cracked: 3, vibes: 3, box: 2, bell: 3, test: 12 }

const played = new Map<string, Wave>()
export interface Note { w: Wave; rate: number }
export function note(who: PlayerId, m: number, take = 0): Note {
  const each = EACH[who] ?? 1
  const at = Math.round(m / each) * each
  const key = `${who}${at}.${take}`
  let w = played.get(key)
  if (!w) {
    const dice = rng(at * 101 + take * 13 + PLAYER_IDS.indexOf(who))
    w = (NOTE[who] as Player)(mtof(at), dice, at)
    if (who === 'whistle') scaleTo(w, 0.05)
    else w = ends(trimmed(level(w, LOUD[who], 0.5)), 0.0005, 0.01)
    played.set(key, w)
  }
  return { w, rate: 2 ** ((m - at) / 12) }
}
function scaleTo(w: Wave, top: number) {
  const k = top / peak(w)
  for (let i = 0; i < w.length; i++) w[i] *= k
}
function scaled(w: Wave, k: number): Wave {
  return w.map((v) => v * k)
}

/** Several notes as one voice: a chord on the organ, or whoever stands in a row and plays it. */
const chords = new Map<string, Wave>()
export function chord(who: PlayerId, notes: readonly number[], sec: number, strum = 0): Wave {
  const key = `${who}${notes.join()}${sec}`
  let w = chords.get(key)
  if (!w) {
    w = wave(sec + strum * notes.length)
    for (const [i, m] of notes.entries()) {
      const n = note(who, m)
      const stretched = n.rate === 1 ? n.w : make(n.w.length / RATE / n.rate, (_, j) => n.w[Math.min(n.w.length - 1, Math.round(j * n.rate))])
      add(w, stretched, i * strum, 0.62)
    }
    chords.set(key, (w = ends(w, 0.002, 0.05)))
  }
  return w
}

// ---- drums

const SKINS = {
  kick: (dice) => {
    let p = 0
    return add(make(0.24, (t) => ((p += (TAU * (46 + 95 * Math.exp(-t * 42))) / RATE), Math.sin(p) * Math.exp(-t * 17))), push(1.2, dice), 0, 2.5)
  },
  snare: (dice) => add(ring(push(1, dice), [[188, 0.07, 0.6], [334, 0.05, 0.4]], 0.12), shape(pass(hiss(0.17, dice), 'high', 1500), (t) => 0.3 * Math.exp(-t * 26)), 0, 1),
  /** Six strokes that run together. */
  roll: (dice) => {
    const w = wave(0.34)
    for (let i = 0; i < 9; i++) add(w, shape(pass(hiss(0.07, dice), 'high', 1700), (t) => Math.exp(-t * 55)), i * 0.027, 0.12 + 0.028 * i)
    return w
  },
  /** The big one that somebody carries on his belly. */
  drum: (dice) => ring(push(6, dice), [[62, 0.34, 1], [98, 0.24, 0.6], [171, 0.12, 0.3], [260, 0.06, 0.12]], 0.4),
  cymbal: (dice) => {
    const w = wave(1.1)
    for (let i = 0; i < 22; i++) add(w, make(1.1, (t) => Math.sin(TAU * (2100 + 8300 * ((i * 0.618) % 1)) * t + i) * Math.exp(-t * (4 + 7 * dice())) * 0.05))
    return add(w, shape(pass(hiss(1.1, dice), 'high', 5200), (t) => 0.22 * Math.exp(-t * 7)))
  },
  hat: (dice) => shape(pass(hiss(0.045, dice), 'high', 7600), (t) => Math.exp(-t * 90)),
  tick: (dice) => ring(push(0.3, dice), [[2900, 0.03, 0.5], [4700, 0.02, 0.4]], 0.04),
  brush: (dice) => shape(pass(hiss(0.16, dice), 'band', 3300, 0.6), (t) => Math.min(1, t * 60) * Math.exp(-t * 26)),
  /** Three pairs of paws, never quite together. */
  clap: (dice) => {
    const w = wave(0.16)
    for (const at of [0, 0.011, 0.023]) add(w, shape(pass(hiss(0.09, dice), 'band', 1150 + 500 * dice(), 1.6), (t) => Math.exp(-t * (at > 0.02 ? 45 : 190))), at + 0.004 * dice())
    return w
  },
  /** The rhythm key of a cheap keyboard: a box that says boom, a box that says tss, and two that say tock. */
  boom: () => { let p = 0; return make(0.13, (t) => ((p += (TAU * 92 * Math.exp(-t * 3)) / RATE), Math.sign(Math.sin(p)) * 0.3 + Math.sin(p)) * Math.exp(-t * 26)) },
  tss: (dice) => { let v = 0; return make(0.05, (t, i) => ((v = i % 3 ? v : Math.sign(dice() - 0.5)), v * Math.exp(-t * 70))) },
  tock: () => make(0.05, (t) => Math.sign(Math.sin(TAU * 1180 * t)) * Math.exp(-t * 85)),
  gasp: (dice) => shape(pass(hiss(0.36, dice), 'band', (t) => 900 + 2600 * t, 1.3), (t) => Math.sin((Math.PI * t) / 0.36) ** 1.5),
  pant: (dice) => shape(pass(hiss(0.17, dice), 'band', (t) => 1500 - 3600 * t, 1.2), (t) => Math.sin((Math.PI * t) / 0.17) ** 1.3),
} satisfies Record<string, (dice: () => number) => Wave>
export type Skin = keyof typeof SKINS
export const SKIN_IDS = Object.keys(SKINS) as Skin[]
const SKIN_LOUD: Partial<Record<Skin, number>> = { hat: -46, tick: -46, tss: -46, tock: -42, brush: -42, cymbal: -36, gasp: -38, pant: -42, roll: -38, boom: -38, clap: -37 }
const beaten = new Map<string, Wave>()
export function skin(id: Skin, take = 0): Wave {
  const n = ((take % 4) + 4) % 4
  let w = beaten.get(id + n)
  if (!w) beaten.set(id + n, (w = ends(trimmed(level(SKINS[id](rng(SKIN_IDS.indexOf(id) * 7 + n)), SKIN_LOUD[id] ?? -35, 0.5)), 0.0004, 0.008)))
  return w
}
export type { Mode }

const thinned = new Map<Wave, Wave>()
/** Out of a small loudspeaker behind a grille, on the medium wave. */
export function thin(w: Wave): Wave {
  let done = thinned.get(w)
  if (!done) thinned.set(w, (done = drive(pass(pass(pass(w, 'high', 420), 'low', 2700), 'band', 1500, 0.5), 2.2).map((v) => v * 0.75)))
  return done
}
