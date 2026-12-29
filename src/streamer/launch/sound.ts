// The show, heard: a score of beats at the picture's own seconds (timing.ts), made with the store-free synth. The button goes
// down, the title lands, a march runs after the counter and climbs a key with every bar, and through it they come whistling out
// of the sky; when the counter sticks there is nothing but a heart, one string and Greg, who chews; and the hit has the whole
// band, the crowd and the fireworks. The set switches off.
import { bell, leveled, mallet, mtof, noise, rng, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import { COMES, FIREWORKS, climb, launch } from './timing'

export interface Beat {
  /** Seconds into the show. */
  t: number
  play: (o: Out, at: number) => void
}

/**
 * The band against the other games. Recorded from the running game (2026-12-28), the loudest three seconds stood at -9.5 LUFS,
 * 18 dB over a fight in Deadwatch: that hurts in headphones. It is the loudest thing there is, by a few dB.
 */
const LEVEL = 0.6

// ---------- the band ----------

const brass = (o: Out, t: number, m: number, hold: number, peak: number): void => {
  for (const det of [-9, 7])
    tone(o, { t, f: mtof(m), type: 'sawtooth', detune: det, pan: det / 24, a: 0.016, hold, d: 0.22, peak, lp: 900, lpTo: 4200, q: 1.1, send: 0.16 })
}
const chordOf = (o: Out, t: number, notes: readonly number[], hold: number, peak: number): void => notes.forEach((m) => brass(o, t, m, hold, peak))
const bass = (o: Out, t: number, m: number, d: number, peak: number): void => {
  tone(o, { t, f: mtof(m), type: 'triangle', a: 0.006, hold: d * 0.5, d: d * 0.5, peak })
  tone(o, { t, f: mtof(m), type: 'sawtooth', a: 0.006, hold: d * 0.4, d: d * 0.5, peak: peak * 0.34, lp: 620 })
}
const kick = (o: Out, t: number, peak: number): void => {
  tone(o, { t, f: 165, to: 44, glide: 0.09, a: 0.001, d: 0.24, peak })
  noise(o, { t, d: 0.012, peak: peak * 0.35, lp: 3200 })
}
const snare = (o: Out, t: number, peak: number): void => {
  noise(o, { t, d: 0.13, peak, bp: 1900, q: 0.7, send: 0.14 })
  tone(o, { t, f: 230, to: 160, glide: 0.04, a: 0.001, d: 0.08, peak: peak * 0.5 })
}
const hat = (o: Out, t: number, peak: number): void => void noise(o, { t, d: 0.035, peak, hp: 7800 })
const crash = (o: Out, t: number, peak: number, d = 1.7): void => void noise(o, { t, a: 0.001, d, peak, hp: 3400, send: 0.3 })
/** Something as big as a house comes down. */
const boom = (o: Out, t: number, peak: number, d = 1): void => {
  tone(o, { t, f: 120, to: 31, glide: 0.34, a: 0.001, d, peak })
  noise(o, { t, a: 0.001, d: 0.22, peak: peak * 0.6, lp: 900 })
}
const squeak = (o: Out, t: number, f: number, up = 1.5): void => void tone(o, { t, f, to: f * up, glide: 0.07, a: 0.004, hold: 0.04, d: 0.07, peak: 0.07, send: 0.2 })
/** Somebody falls past, from up there to down here; and somebody lands on something that gives. */
const falls = (o: Out, t: number, pan: number, peak: number, high = 1900): void =>
  void tone(o, { t: t - 0.38, f: high, to: high * 0.3, glide: 0.62, a: 0.1, hold: 0.34, d: 0.18, peak, pan, vib: [17, 40] })
const boing = (o: Out, t: number, f: number, peak: number, pan = 0): void => void tone(o, { t, f, to: f * 2.4, glide: 0.22, type: 'triangle', a: 0.004, hold: 0.1, d: 0.22, peak, pan, vib: [23, 120] })
/** Greg: a stalk of daisy; and what an ox says who has sat down on a cheese. */
const chew = (o: Out, t: number): void => {
  noise(o, { t, a: 0.01, d: 0.05, peak: 0.13, bp: 620, q: 1.6 })
  noise(o, { t: t + 0.07, a: 0.004, d: 0.035, peak: 0.08, bp: 1500, q: 2 })
}
const moo = (o: Out, t: number, peak: number): void => {
  tone(o, { t, f: 118, to: 146, glide: 0.18, type: 'sawtooth', a: 0.05, hold: 0.42, d: 0.3, peak, lp: 420, lpTo: 760, q: 2.2, send: 0.2 })
  tone(o, { t: t + 0.4, f: 146, to: 92, glide: 0.4, type: 'sawtooth', a: 0.05, hold: 0.2, d: 0.3, peak: peak * 0.7, lp: 700, lpTo: 260, q: 2, send: 0.2 })
}
/** A whistle up, the bang, and what crackles down after it. */
function rocket(o: Out, t: number, i: number): void {
  const pan = i % 2 ? 0.5 : -0.5
  tone(o, { t: t - 0.42, f: 700, to: 2300, glide: 0.4, a: 0.05, hold: 0.28, d: 0.08, peak: 0.03, pan })
  tone(o, { t, f: 96, to: 36, glide: 0.2, a: 0.001, d: 0.5, peak: 0.3, pan: pan * 0.4 })
  noise(o, { t, a: 0.001, d: 0.42, peak: 0.24, bp: 900, bpTo: 260, q: 0.5, pan, send: 0.5 })
  for (let n = 0; n < 9; n++) noise(o, { t: t + 0.14 + n * 0.055 + (n % 3) * 0.013, d: 0.02, peak: 0.1 - n * 0.008, bp: 4800 + (n % 4) * 700, q: 2, pan: pan + (n % 5) * 0.1 - 0.2 })
}
/** A great many people, from here to there. */
function crowd(o: Out, t: number, hold: number, peak: number): void {
  const swell = { a: 0.12, hold, d: 1 }
  noise(o, { t, ...swell, peak, bp: 780, q: 0.9, pan: -0.35, send: 0.25 })
  noise(o, { t: t + 0.03, ...swell, peak: peak * 0.8, bp: 1250, q: 1.1, pan: 0.35, send: 0.25 })
  noise(o, { t: t + 0.05, ...swell, peak: peak * 0.4, bp: 2700, q: 0.9 })
}

// ---------- the tune ----------

type Note = readonly [beat: number, semitones: number, beats: number]
/** A bar of the march, and the chord under each half of it, in semitones from the key. */
const MARCH: readonly Note[] = [[0, 0, 0.7], [0.75, 0, 0.2], [1, 4, 0.8], [2, 7, 0.7], [2.75, 7, 0.2], [3, 12, 0.8]]
const UNDER = [
  [0, 4, 7],
  [5, 9, 12],
] as const
/** A key up with every bar, and the hit is one more: the note all of them wanted. */
const KEYS = [60, 62, 64, 66]
const HOME = 67

/** Beats a minute under the counter, at its first number and its last: four bars, exactly. */
const START = 2.05
const CLIMB = launch.stick - launch.count
const GAIN = (2 * (KEYS.length * 4 - START * CLIMB)) / CLIMB ** 2
/** The second at which beat `n` of the climb falls. */
const whenBeat = (n: number): number => launch.count + (Math.sqrt(START ** 2 + 2 * GAIN * n) - START) / GAIN

/** After the hit, 150 a minute, two bars and the last chord, which the switch cuts off. */
const BEAT = 0.4
const HYMN: readonly Note[] = [[0, 7, 0.45], [0.5, 7, 0.45], [1, 12, 1.4], [2.5, 11, 0.45], [3, 12, 0.45], [3.5, 14, 0.45], [4, 16, 1.4], [5.5, 12, 0.45], [6, 17, 0.9], [7, 14, 0.9], [8, 19, 0.9]]
const HYMN_CHORDS: readonly Note[] = [[0, 0, 2], [2, 7, 2], [4, 9, 2], [6, 5, 1], [7, 7, 1], [8, 0, 0.9]]
const MINOR = new Set([9])

export function launchScore(): Beat[] {
  const out: Beat[] = []
  const add = (t: number, play: Beat['play']): void => void out.push({ t, play })
  const r = rng(1001)

  // His hand on it: the spring takes the weight, and the button is down.
  add(0.02, (o, t) => {
    tone(o, { t, f: 190, to: 82, glide: 0.2, type: 'triangle', a: 0.02, hold: 0.12, d: 0.08, peak: 0.16 })
    noise(o, { t, a: 0.16, d: 0.04, peak: 0.07, bp: 700, bpTo: 240, q: 3 })
  })
  add(launch.press, (o, t) => {
    boom(o, t, 0.62, 0.7)
    noise(o, { t, d: 0.06, peak: 0.5, bp: 2300, q: 1.1, send: 0.4 })
    bell(o, { t, f: 196, ratio: 1.41, index: 3.2, d: 0.6, peak: 0.12, send: 0.4 })
  })
  // The title falls towards the glass.
  add(launch.press + 0.08, (o, t) => {
    const d = launch.title - launch.press - 0.1
    noise(o, { t, a: d * 0.94, d: d * 0.06, peak: 0.26, bp: 380, bpTo: 5200, q: 0.8 })
    tone(o, { t, f: mtof(43), to: mtof(67), type: 'sawtooth', a: d * 0.94, d: d * 0.06, peak: 0.08, lp: 500, lpTo: 4200 })
  })
  add(launch.title, (o, t) => {
    boom(o, t, 0.6, 1.1)
    crash(o, t, 0.2)
    chordOf(o, t, [48, 55, 60, 64, 67, 72], 0.2, 0.1)
  })
  add(launch.badge, (o, t) => {
    boom(o, t, 0.34, 0.4)
    snare(o, t, 0.26)
    chordOf(o, t, [50, 57, 62, 66, 69, 74], 0.34, 0.1)
    crash(o, t, 0.14, 1.1)
  })
  add(1.62, (o, t) => (squeak(o, t, 1500), squeak(o, t + 0.13, 1900, 1.8)))
  // The counter hops in, and a drum calls everybody to their places.
  add(2.13, (o, t) => {
    tone(o, { t, f: 330, to: 880, glide: 0.1, a: 0.004, d: 0.16, peak: 0.16 })
    for (let i = 0; i < 6; i++) snare(o, t + 0.02 + i * 0.058, 0.07 + i * 0.022)
  })

  // The march, faster and faster, with more of the band in every bar.
  for (let bar = 0; bar < KEYS.length; bar++) {
    const key = KEYS[bar]!
    const loud = 0.55 + bar * 0.18
    const at = (beat: number): number => whenBeat(bar * 4 + beat)
    for (const [beat, m, len] of MARCH)
      add(at(beat), (o, t) => {
        const hold = (at(beat + len) - at(beat)) * 0.72
        brass(o, t, key + m, hold, 0.15 * loud)
        if (bar >= 1) brass(o, t, key + m + 12, hold, 0.06 * loud)
        if (bar >= 2) bell(o, { t, f: mtof(key + 24 + m), ratio: 2, index: 1.1, d: 0.3, peak: 0.07, send: 0.2 })
      })
    for (let beat = 0; beat < 4; beat++) {
      const chord = UNDER[beat >> 1]!
      add(at(beat), (o, t) => {
        kick(o, t, 0.46 * loud)
        bass(o, t, key - 24 + chord[0], at(beat + 0.5) - at(beat), 0.32 * loud)
      })
      add(at(beat + 0.5), (o, t) => {
        snare(o, t, 0.17 * loud)
        bass(o, t, key - 17 + chord[0], at(beat + 0.5) - at(beat), 0.24 * loud)
        chordOf(o, t, chord.map((m) => key + m), 0.05, 0.042 * loud)
      })
      for (const x of [0, 0.25, 0.5, 0.75]) add(at(beat + x), (o, t) => hat(o, t, (x ? 0.045 : 0.07) * loud))
    }
  }
  // The counter's own sound: a rattle of little bells that climbs two octaves.
  for (let n = 0; whenBeat(n / 6) < launch.stick - 0.03; n++) {
    const t = whenBeat(n / 6)
    const up = climb(t)
    const pan = r() * 1.4 - 0.7
    add(t, (o, at) => mallet(o, { t: at, f: mtof(72 + [0, 4, 7, 9][n % 4]! + Math.floor(up * 4) * 6), peak: 0.05 + 0.05 * up, d: 0.16, pan }))
  }
  // A roll under the last bar, and everybody in the house gets up.
  const roll = whenBeat(12)
  for (let n = 0; n < 26; n++) add(roll + ((launch.stick - roll) * n) / 26, (o, t) => snare(o, t, 0.05 + n * 0.0085))
  add(roll, (o, t) => noise(o, { t, a: launch.stick - roll - 0.05, d: 0.05, peak: 0.17, bp: 620, bpTo: 2100, q: 0.7, send: 0.1 }))
  // They come (island/mice.ts): the first lands beside him, one uses Greg as a trampoline, the others go by.
  add(COMES.first - 0.4, (o, t) => falls(o, t + 0.4, -0.4, 0.05))
  add(COMES.first, (o, t) => (boing(o, t, 210, 0.1, -0.4), squeak(o, t + 0.24, 2100)))
  add(COMES.greg - 0.4, (o, t) => falls(o, t + 0.4, 0.3, 0.05, 2300))
  add(COMES.greg, (o, t) => boing(o, t, 130, 0.2, 0.3))
  COMES.past.forEach((at, i) => add(at - 0.4, (o, t) => falls(o, t + 0.4, i % 2 ? -0.6 : 0.6, 0.045, 1500 + (i % 4) * 260)))
  // Three on top of one another, each flatter than the last; and all of them like pins.
  COMES.pile.forEach((at, i) => {
    add(at - 0.4, (o, t) => falls(o, t + 0.4, 0.2, 0.05, 1700 + i * 330))
    add(at, (o, t) => (boing(o, t, 190 - i * 38, 0.12 + i * 0.03, 0.2), i && squeak(o, t + 0.06, 1500 + i * 300, 0.6)))
  })
  add(COMES.strike - 0.34, (o, t) => noise(o, { t, a: 0.3, d: 0.05, peak: 0.13, bp: 240, bpTo: 520, q: 1.2, pan: -0.2 }))
  add(COMES.strike, (o, t) => {
    noise(o, { t, a: 0.001, d: 0.09, peak: 0.34, bp: 1500, q: 0.7, send: 0.2 })
    for (const [i, late] of [0, 0.03, 0.05, 0.1, 0.17, 0.27].entries()) mallet(o, { t: t + late, f: 430 + ((i * 5) % 7) * 90, peak: 0.24 - i * 0.03, d: 0.08, pan: 0.1 + i * 0.1 })
    for (const i of [0, 1, 2]) squeak(o, t + 0.08 + i * 0.09, 1700 + i * 420, 1.9)
  })
  // One cheese comes down with nobody on it.
  add(COMES.cheese, (o, t) => [0, 0.17, 0.3, 0.39].forEach((late, i) => mallet(o, { t: t + late, f: 190 + i * 14, peak: 0.2 - i * 0.045, d: 0.1, pan: 0.15 })))
  FIREWORKS.forEach((at, i) => add(at - 0.45, (o, t) => rocket(o, t + 0.45, i)))

  // One short. A heart, a string, and Greg.
  add(launch.stick, (o, t) => {
    noise(o, { t, d: 0.05, peak: 0.12, bp: 1400, q: 1 })
    tone(o, { t, f: mtof(91), type: 'triangle', a: 0.05, hold: launch.slam - launch.stick - 0.12, d: 0.06, peak: 0.03, vib: [13, 34] })
    for (const [late, peak] of [[0.12, 0.34], [0.27, 0.22], [0.52, 0.36], [0.67, 0.24]] as const) tone(o, { t: t + late, f: 68, to: 40, glide: 0.08, a: 0.004, d: 0.13, peak })
    for (const late of [0.06, 0.2, 0.42]) chew(o, t + late)
  })
  add(launch.slam - 0.36, (o, t) => tone(o, { t, f: 860, to: 210, glide: 0.34, a: 0.02, hold: 0.26, d: 0.06, peak: 0.06, pan: 0.2 }))
  add(launch.slam + 0.14, (o, t) => moo(o, t, 0.2))
  add(launch.slam - 0.3, (o, t) => noise(o, { t, a: 0.27, d: 0.02, peak: 0.2, bp: 500, bpTo: 6500, q: 0.8 }))

  // And home.
  const home = (beat: number): number => launch.slam + beat * BEAT
  add(launch.slam, (o, t) => {
    boom(o, t, 0.9, 1.5)
    crash(o, t, 0.36, 2.6)
    crowd(o, t, launch.cut - launch.slam - 0.7, 0.3)
    for (let i = 0; i < 10; i++) bell(o, { t: t + 0.02 + i * 0.032, f: mtof(HOME + 12 + [0, 4, 7][i % 3]! + 12 * Math.floor(i / 3)), ratio: 2, index: 1.3, d: 0.8, peak: 0.075, pan: (i % 5) * 0.3 - 0.6, send: 0.35 })
  })
  for (const [beat, m, len] of HYMN)
    add(home(beat), (o, t) => {
      for (const [up, peak] of [[0, 0.17], [12, 0.1], [-12, 0.1]] as const) brass(o, t, HOME + m + up, len * BEAT * 0.8, peak)
      bell(o, { t, f: mtof(HOME + 24 + m), ratio: 2, index: 1.2, d: 0.7, peak: 0.075, send: 0.3 })
    })
  for (const [beat, root, len] of HYMN_CHORDS) {
    const chord = [0, MINOR.has(root) ? 3 : 4, 7]
    add(home(beat), (o, t) => {
      chordOf(o, t, chord.map((m) => HOME - 12 + root + m), len * BEAT * 0.82, 0.075)
      for (let n = 0; n < len * 2; n++) bass(o, t + n * BEAT * 0.5, HOME - 36 + root + (n % 2) * 12, BEAT * 0.48, 0.42)
    })
  }
  for (let beat = 0; beat < 8; beat++)
    add(home(beat), (o, t) => {
      kick(o, t, 0.62)
      if (beat % 2) snare(o, t, 0.34)
      hat(o, t + BEAT / 2, 0.12)
      if (beat % 4 === 3) for (const n of [1, 2, 3]) snare(o, t + (n * BEAT) / 4, 0.12 + n * 0.05)
    })
  add(home(8), (o, t) => (boom(o, t, 0.6, 0.5), crash(o, t, 0.3, 0.6)))
  // Cheese comes down on the lot of them.
  for (let t = launch.slam + 0.35; t < launch.cut - 0.1; t += 0.07 + 0.05 * r()) {
    const m = 84 + Math.floor(r() * 6) * 2
    const pan = r() * 1.6 - 0.8
    add(t, (o, at) => mallet(o, { t: at, f: mtof(m), peak: 0.045, d: 0.12, pan }))
  }

  // The helmet comes off with a cork's pop, and flies. The little one sits up and says hello, twice.
  add(launch.toss, (o, t) => {
    tone(o, { t, f: 260, to: 1100, glide: 0.05, a: 0.001, d: 0.07, peak: 0.36 })
    tone(o, { t: t + 0.05, f: 1900, to: 520, glide: 0.62, a: 0.02, hold: 0.45, d: 0.16, peak: 0.08, pan: -0.5, vib: [11, 60] })
  })
  add(launch.reveal, (o, t) => {
    tone(o, { t, f: 150, to: 620, glide: 0.18, a: 0.004, d: 0.24, peak: 0.24, vib: [19, 90] })
    squeak(o, t + 0.22, 2500)
    squeak(o, t + 0.36, 2900, 1.7)
  })

  // It comes down on Greg. And the little one has a helmet to take off, too.
  add(COMES.helmet, (o, t) => (mallet(o, { t, f: 523, peak: 0.24, d: 0.22, pan: 0.3 }), noise(o, { t, d: 0.03, peak: 0.14, bp: 2600, q: 1.2, pan: 0.3 })))
  add(COMES.tiny, (o, t) => {
    tone(o, { t, f: 620, to: 2200, glide: 0.04, a: 0.001, d: 0.06, peak: 0.16 })
    squeak(o, t + 0.24, 4100, 1.4)
  })

  // Off: everything that rings falls down the tube, the line snaps to a dot, and the dot goes.
  add(launch.cut, (o, t) => {
    const d = launch.line - launch.cut
    tone(o, { t, f: 1500, to: 46, glide: d, type: 'sawtooth', a: 0.004, hold: d * 0.7, d: d * 0.3, peak: 0.16, lp: 5200, lpTo: 240 })
    tone(o, { t, f: 380, to: 32, glide: d, a: 0.004, hold: d * 0.7, d: d * 0.35, peak: 0.34 })
    noise(o, { t, a: 0.004, hold: d * 0.6, d: d * 0.4, peak: 0.16, lp: 6200, lpTo: 200 })
  })
  add(launch.line - 0.11, (o, t) => {
    noise(o, { t, a: 0.001, d: 0.05, peak: 0.42, bp: 3400, q: 0.9 })
    tone(o, { t, f: 5200, to: 7400, glide: 0.5, a: 0.002, hold: 0.3, d: 0.2, peak: 0.02 })
  })
  add(launch.dot, (o, t) => {
    tone(o, { t, f: 880, to: 110, glide: 0.05, a: 0.001, d: 0.09, peak: 0.2 })
    bell(o, { t: t + 0.03, f: mtof(96), ratio: 2, index: 0.5, d: 0.75, peak: 0.05, send: 0.5 })
  })
  return out.sort((a, b) => a.t - b.t).map(({ t, play }) => ({ t, play: (o, at) => play(leveled(o, LEVEL), at) }))
}
