// The show, heard: a score of beats at the picture's own seconds (timing.ts), made with the store-free synth. The button goes down; a room with a computer in it, a bar that ticks and
// stops; the check finds one thing after the other; they go plop, faster and faster, until it is one long plop; the hill sinks, and an ox chews. Over the clouds there is wind and nothing else.
// Then nothing, and one cricket. Then every wishlist is a note, and they come faster until they are his tune; it stops, somebody types; and the hit has the whole band and the crowd. The set switches off.
import { bell, leveled, mallet, mtof, noise, rng, tone } from '../../ui/audio/synth'
import type { Out } from '../../ui/audio/synth'
import { COMES, FOUND } from './steam/found'
import { NOTES, PARTS, held } from '../world/noise/tune'
import { DINGS, goesAt, launch } from './timing'

export interface Beat {
  /** Seconds into the show. */
  t: number
  play: (o: Out, at: number) => void
}

/**
 * The band against the other games. Recorded from the running game (2026-12-28), the loudest three seconds stood at -9.5 LUFS,
 * 18 dB over a fight in Deadwatch: that hurts in headphones. It is the loudest thing there is, by a few dB.
 */
const LEVEL = 0.68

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
  noise(o, { t, d: 0.13, peak, bp: 2100, q: 0.6, send: 0.12 })
  tone(o, { t, f: 210, to: 150, glide: 0.05, type: 'triangle', a: 0.001, d: 0.08, peak: peak * 0.5 })
}
const hat = (o: Out, t: number, peak: number): void => void noise(o, { t, d: 0.035, peak, hp: 7800 })
const crash = (o: Out, t: number, peak: number, d = 1.7): void => void noise(o, { t, a: 0.001, d, peak, hp: 3400, send: 0.3 })
/** Something as big as a house comes down. */
const boom = (o: Out, t: number, peak: number, d = 1): void => {
  tone(o, { t, f: 120, to: 31, glide: 0.34, a: 0.001, d, peak })
  noise(o, { t, a: 0.001, d: 0.22, peak: peak * 0.6, lp: 900 })
}
/** A great many people, from here to there. */
function crowd(o: Out, t: number, hold: number, peak: number): void {
  const swell = { a: 0.12, hold, d: 1 }
  noise(o, { t, ...swell, peak, bp: 780, q: 0.9, pan: -0.35, send: 0.25 })
  noise(o, { t: t + 0.03, ...swell, peak: peak * 0.8, bp: 1250, q: 1.1, pan: 0.35, send: 0.25 })
  noise(o, { t: t + 0.05, ...swell, peak: peak * 0.4, bp: 2700, q: 0.9 })
}

// ---------- the desk ----------

/** Greg: a stalk of daisy. */
const chew = (o: Out, t: number): void => {
  noise(o, { t, a: 0.01, d: 0.05, peak: 0.13, bp: 620, q: 1.6 })
  noise(o, { t: t + 0.07, a: 0.004, d: 0.035, peak: 0.08, bp: 1500, q: 2 })
}
/** A mouse button, dry. */
const click = (o: Out, t: number, peak = 0.3): void => {
  noise(o, { t, d: 0.008, peak, bp: 3400, q: 1.2 })
  noise(o, { t: t + 0.055, d: 0.006, peak: peak * 0.5, bp: 4600, q: 1.4 })
}
/** A great one, on the page. */
const press = (o: Out, t: number): void => {
  tone(o, { t, f: 150, to: 58, glide: 0.07, a: 0.001, d: 0.16, peak: 0.5 })
  noise(o, { t, d: 0.03, peak: 0.36, bp: 1900, q: 1 })
  noise(o, { t: t + 0.11, d: 0.014, peak: 0.16, bp: 3000, q: 1.2 })
}
const key = (o: Out, t: number, k: number): void => void noise(o, { t, d: 0.014, peak: 0.14 + 0.05 * (k % 3), bp: 2300 + (k % 4) * 420, q: 1.6, pan: ((k % 5) - 2) * 0.08 })
/** Something is no longer there. The higher `f`, the smaller it was. */
const plop = (o: Out, t: number, f: number, peak: number, pan = 0): void => {
  tone(o, { t, f, to: f * 2.7, glide: 0.055, a: 0.002, d: 0.06, peak, pan })
  noise(o, { t: t + 0.045, d: 0.012, peak: peak * 0.3, bp: f * 5, q: 2, pan })
}
/** A card is laid on a card. */
const lays = (o: Out, t: number, peak: number, pan: number): void => void noise(o, { t, a: 0.004, d: 0.04, peak, bp: 900 + 500 * pan, q: 0.7, pan })
/** One cricket: three strokes, twice. */
const cricket = (o: Out, t: number): void => {
  for (const [late, peak] of [[0, 0.07], [0.055, 0.085], [0.11, 0.09], [0.4, 0.075], [0.455, 0.09], [0.51, 0.095]] as const)
    tone(o, { t: t + late, f: 4300, to: 4480, glide: 0.03, type: 'triangle', a: 0.006, hold: 0.018, d: 0.014, peak, pan: -0.2, send: 0.25, vib: [92, 260] })
}
/** A wishlist: a small bell on a shop's counter. */
const ding = (o: Out, t: number, m: number, peak: number, d = 0.9, pan = 0): void => {
  bell(o, { t, f: mtof(m), ratio: 3.01, index: 1.1, d, peak, pan, send: 0.3 })
  mallet(o, { t, f: mtof(m), peak: peak * 0.7, d: 0.2, pan })
}

// ---------- the tune ----------

/** Eighths a second when they begin to roll in, how many there are until it stops, and the second at which number `n` falls. */
const BEGINS = 3.1, EIGHTHS = 48, ROLLS = launch.halts - launch.rolls - 0.1
const GAIN = (2 * (EIGHTHS - BEGINS * ROLLS)) / ROLLS ** 2
const whenEighth = (n: number): number => launch.rolls + (Math.sqrt(BEGINS ** 2 + 2 * GAIN * n) - BEGINS) / GAIN
/** After the hit: 150 a minute, until the switch cuts it off. */
const EIGHTH = 0.2
/** It comes down so long after it has begun to (steam/Last.tsx). */
const HIT = launch.slam + 0.16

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
    bell(o, { t, f: 196, ratio: 1.41, index: 3.2, d: 1.1, peak: 0.14, send: 0.4 })
  })
  add(launch.press + 0.5, (o, t) => chordOf(o, t, [48, 55, 60, 64, 67, 72], 0.5, 0.07))

  // Cut. A room with a computer in it: it is there until it is over the clouds, and again on the page.
  const room = (from: number, to: number): void => {
    for (let t = from; t < to - 0.05; t += 1) {
      const hold = Math.min(1, to - t)
      add(t, (o, at) => {
        noise(o, { t: at, a: 0.08, hold: hold - 0.08, d: 0.1, peak: 0.02, lp: 340 })
        tone(o, { t: at, f: 99, a: 0.08, hold: hold - 0.08, d: 0.1, peak: 0.012 })
      })
    }
  }
  room(launch.upload, launch.take)
  add(launch.upload, (o, t) => click(o, t, 0.4))
  for (let i = 0; i < 17; i++) {
    const u = i / 17
    add(launch.upload + 0.2 + (launch.stuck - launch.upload - 0.25) * (u < 0.5 ? u * 0.8 : 0.2 + u * 0.8), (o, t) => tone(o, { t, f: 620 + i * 34, type: 'triangle', a: 0.002, d: 0.035, peak: 0.13 }))
  }
  add(launch.stuck, (o, t) => tone(o, { t, f: 175, type: 'square', a: 0.002, hold: 0.05, d: 0.05, peak: 0.07, lp: 900 }))

  // It finds one; another; and then no end of them.
  const found = (t: number, i: number, peak: number): void => add(t, (o, at) => tone(o, { t: at, f: mtof([76, 76, 79, 81, 83][i % 5]! + 12 * Math.floor(i / 34)), type: 'square', a: 0.001, d: 0.03, peak, lp: 3600, pan: r() * 0.5 - 0.25 }))
  FOUND.forEach((t, i) => found(t, i, 0.13))
  const last = FOUND.at(-1)!
  for (let i = 0; i < 46; i++) found(last + (launch.greg - 0.12 - last) * (i / 46) ** 0.8, i, 0.075)
  add(launch.greg, (o, t) => tone(o, { t, f: 147, to: 139, glide: 0.2, type: 'triangle', a: 0.004, hold: 0.1, d: 0.3, peak: 0.24 }))
  for (const late of [0.2, 0.52, 0.84, 1.3, 1.65, 2]) add(launch.greg + late, chew)
  add(launch.unticks, (o, t) => click(o, t, 0.5))
  add(launch.asks, (o, t) => (tone(o, { t, f: mtof(67), type: 'triangle', a: 0.004, d: 0.14, peak: 0.1 }), tone(o, { t: t + 0.11, f: mtof(72), type: 'triangle', a: 0.004, d: 0.22, peak: 0.1 })))

  // Out with it. The list goes first, from its foot up; and then what it has listed.
  add(launch.take, press)
  for (let i = 0; i < 8; i++) add(launch.take + 0.2 + i * 0.065, (o, t) => plop(o, t, 900 - i * 45, 0.07, -0.4))
  const PLOPS = 118
  for (let i = 0; i < PLOPS; i++) {
    const u = i / PLOPS, t = goesAt(i, PLOPS), alone = i < 3
    const f = alone ? [260, 420, 470][i]! : 230 + 520 * r() + 260 * u
    const pan = r() * 1.4 - 0.7
    add(t, (o, at) => plop(o, at, f, alone ? 0.34 : 0.19 - 0.1 * u, alone ? 0 : pan))
  }
  // Until it is one long one.
  add(launch.gone - 1.1, (o, t) => {
    tone(o, { t, f: 210, to: 1500, glide: 1.05, type: 'triangle', a: 0.7, hold: 0.33, d: 0.05, peak: 0.13, vib: [38, 260] })
    noise(o, { t, a: 0.9, hold: 0.14, d: 0.05, peak: 0.12, bp: 700, bpTo: 3300, q: 1.2 })
  })
  // The hill lets its breath go, like a cake when somebody has opened the oven.
  add(launch.gone, (o, t) => {
    const d = launch.sunk - launch.gone
    noise(o, { t, a: 0.05, hold: d * 0.4, d: d * 0.6, peak: 0.22, bp: 1300, bpTo: 210, q: 0.8, send: 0.2 })
    tone(o, { t, f: 330, to: 52, glide: d, type: 'triangle', a: 0.04, hold: d * 0.5, d: d * 0.5, peak: 0.16, vib: [9, 60] })
  })
  add(launch.sunk, (o, t) => (tone(o, { t, f: 95, to: 45, glide: 0.1, a: 0.002, d: 0.24, peak: 0.36 }), noise(o, { t, d: 0.09, peak: 0.12, lp: 700 })))
  for (const late of [0.42, 0.72, 1.02]) add(launch.sunk + late, chew)

  // Up through the cloud, and out over it: there is nothing to be heard but the wind (the lead, 2026-12-31).
  add(launch.opens, (o, t) => {
    const to = launch.over - launch.opens, over = launch.back - launch.over
    noise(o, { t, a: to, hold: 0.2, d: 1.6, peak: 0.2, bp: 340, bpTo: 1500, q: 0.6, send: 0.3 })
    noise(o, { t: t + to * 0.6, a: 1.2, hold: over - 1.6, d: 1.4, peak: 0.21, bp: 620, bpTo: 420, q: 0.7, pan: -0.4, send: 0.2 })
    noise(o, { t: t + to + 0.4, a: 1.6, hold: over - 2.6, d: 1.2, peak: 0.13, bp: 1100, bpTo: 760, q: 1.1, pan: 0.5, send: 0.3 })
  })
  add(launch.title, (o, t) => {
    chordOf(o, t, [43, 55, 62, 67, 71, 74, 79], 0.9, 0.075)
    bass(o, t, 31, 1.2, 0.34)
    ding(o, t + 0.04, 91, 0.09, 1.6)
    noise(o, { t, a: 0.003, d: 1.3, peak: 0.1, hp: 5200, send: 0.4 })
  })
  // His wheel, as near as one's nose: from the right, by, and away to the left; and the wet grass under it.
  for (const [late, pan, peak] of [[-0.44, 0.6, 0.09], [-0.1, 0.1, 0.22], [0.28, -0.6, 0.1]] as const) add(launch.passes + late, (o, t) => {
    noise(o, { t, a: 0.24, hold: 0.04, d: 0.32, peak, bp: 200, q: 0.8, pan, send: 0.1 })
    noise(o, { t: t + 0.05, a: 0.18, d: 0.34, peak: peak * 0.45, bp: 2700, q: 0.7, pan })
  })
  // An ox has a bell, and has moved his head.
  add(launch.both + 0.3, (o, t) => { for (const [late, m, peak] of [[0, 67, 0.05], [0.38, 67, 0.03]] as const) bell(o, { t: t + late, f: mtof(m), ratio: 1.52, index: 1.6, d: 0.9, peak, pan: -0.35, send: 0.5 }) })

  room(launch.back, launch.turned)
  add(launch.back, (o, t) => noise(o, { t, a: 0.24, d: 0.2, peak: 0.1, bp: 1700, bpTo: 500, q: 0.7 }))
  add(launch.release, press)
  // The page turns over: paper.
  add(launch.release + 0.12, (o, t) => (noise(o, { t, a: 0.2, d: 0.12, peak: 0.17, bp: 900, bpTo: 2900, q: 0.6, pan: -0.2 }), noise(o, { t: t + 0.34, a: 0.03, d: 0.2, peak: 0.14, bp: 2600, bpTo: 700, q: 0.6, pan: 0.2 })))
  // Nothing. One cricket.
  for (const late of [0, 1.05, 2.02]) if (launch.cricket + late < launch.ding - 0.3) add(launch.cricket + late, cricket)

  // One. And his mom. Two. Three.
  DINGS.forEach((t, i) => add(t, (o, at) => ding(o, at, NOTES[i]!, 0.2, 1.4)))
  add(launch.mom, (o, t) => (lays(o, t + 0.12, 0.3, 0), tone(o, { t: t + 0.12, f: 130, to: 80, glide: 0.06, a: 0.002, d: 0.12, peak: 0.16 })))

  // They roll in: a bell for each, and at first one hears only that there are more of them; then it is his tune, and more of the band has come in with every line over it.
  const bars = PARTS.A
  for (let n = 0; n < EIGHTHS; n++) {
    const bar = Math.floor(n / 8), beat = n % 8, { line, root, chord } = bars[bar % bars.length]!, m = line[beat], up = n / EIGHTHS, t = whenEighth(n)
    const long = whenEighth(n + held(line, beat)) - t
    if (m != null) add(t, (o, at) => {
      ding(o, at, m, 0.15 + 0.03 * up, 0.5, (beat - 3.5) * 0.12)
      if (bar >= 1) mallet(o, { t: at, f: mtof(m + 12), peak: 0.05 + 0.05 * up, d: 0.14 })
      if (bar >= 3) brass(o, at, m - 12, long * 0.7, 0.05 + 0.05 * up)
    })
    if (bar >= 1 && beat % 4 === 0) add(t, (o, at) => bass(o, at, root + (beat ? 7 : 0) - (root > 45 ? 12 : 0), long * 0.8, 0.2 + 0.1 * up))
    if (bar >= 2) add(t, (o, at) => {
      if (beat % 4 === 0) kick(o, at, 0.22 + 0.2 * up)
      if (beat % 4 === 2) snare(o, at, 0.07 + 0.1 * up)
      hat(o, at, 0.03 + 0.03 * up)
    })
    if (bar >= 3 && beat % 2) add(t, (o, at) => chordOf(o, at, chord, 0.04, 0.03 + 0.02 * up))
  }
  COMES.forEach((t, i) => add(t + 0.14, (o, at) => lays(o, at, 0.16 - 0.002 * i, (i % 5) * 0.3 - 0.6)))
  // It stops, in the middle of it.
  add(launch.halts, (o, t) => noise(o, { t, d: 0.03, peak: 0.1, bp: 1300, q: 1 }))

  // Somebody types. He has written. He goes on typing.
  const types = (from: number, to: number): void => {
    for (let t = from, k = 0; t < to; t += 0.075 + 0.11 * r(), k++) add(t, (o, at) => key(o, at, k))
  }
  types(launch.writes + 0.1, launch.bored - 0.12)
  add(launch.bored, (o, t) => (lays(o, t, 0.24, 0), tone(o, { t: t + 0.02, f: 131, to: 98, glide: 0.22, type: 'triangle', a: 0.004, hold: 0.12, d: 0.35, peak: 0.26 })))
  types(launch.edits - 0.42, launch.edits - 0.05)
  add(launch.edits, (o, t) => lays(o, t, 0.2, 0))
  add(launch.edits + 0.35, (o, t) => tone(o, { t, f: 330, to: 990, glide: 0.16, type: 'triangle', a: 0.01, hold: 0.08, d: 0.1, peak: 0.16 }))
  add(launch.slam - 0.3, (o, t) => noise(o, { t, a: 0.42, d: 0.03, peak: 0.22, bp: 400, bpTo: 6500, q: 0.8 }))

  // And all of it at once.
  add(HIT, (o, t) => {
    boom(o, t, 0.9, 1.5)
    crash(o, t, 0.36, 2.6)
    crowd(o, t, launch.cut - HIT - 0.7, 0.3)
    for (let i = 0; i < 12; i++) ding(o, t + 0.02 + i * 0.03, 72 + [0, 4, 7][i % 3]! + 12 * Math.floor(i / 6), 0.07, 0.8, (i % 5) * 0.3 - 0.6)
  })
  for (let n = 0; HIT + n * EIGHTH < launch.cut - 0.05; n++) {
    const bar = Math.floor(n / 8), beat = n % 8, { line, root, chord } = bars[bar]!, m = line[beat], t = HIT + n * EIGHTH
    if (m != null) add(t, (o, at) => {
      const hold = held(line, beat) * EIGHTH * 0.78
      for (const [up, peak] of [[0, 0.15], [-12, 0.11], [12, 0.05]] as const) brass(o, at, m + up, hold, peak)
      ding(o, at, m + 12, 0.085, 0.6)
    })
    add(t, (o, at) => {
      bass(o, at, root - (root > 45 ? 12 : 0) + (beat % 2 ? 12 : 0), EIGHTH * 0.9, 0.36)
      if (beat % 2 === 0) kick(o, at, 0.55)
      if (beat % 4 === 2) snare(o, at, 0.32)
      else hat(o, at, 0.1)
      if (beat % 2) chordOf(o, at, chord, 0.09, 0.05)
      if (bar % 2 && beat > 5) for (const k of [0.33, 0.66]) snare(o, at + k * EIGHTH, 0.13)
    })
  }
  // The last one, in all of that.
  add(launch.slam + 3, (o, t) => lays(o, t, 0.3, -0.2))
  // More of them than one can count.
  for (let t = HIT + 0.4; t < launch.cut - 0.1; t += 0.06 + 0.05 * r()) {
    const m = 84 + [0, 2, 4, 7, 9, 12][Math.floor(r() * 6)]!, pan = r() * 1.6 - 0.8
    add(t, (o, at) => mallet(o, { t: at, f: mtof(m), peak: 0.045, d: 0.12, pan }))
  }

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
