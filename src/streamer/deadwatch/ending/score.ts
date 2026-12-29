// The music of the two endings, made in code and played beat for beat with the picture (ending.ts has the beats they
// share). The win is a brass polka at 128 a minute that will not stand still: two bars asking, the punch answering, up
// a tone when the bells come in. The loss is four trombones falling down the stairs, a laugh, and the same tune played
// by people who are dead.
import { bell, mallet, mtof, noise, tone } from '../../../ui/audio/synth'
import type { Out } from '../../../ui/audio/synth'
import type { Ending } from '../engine'
import { splash, whistle } from '../bathSound'
import { BEAT, LOSS, WIN } from './ending'
import type { Place } from './ending'
import { BOARD } from './office'

/** Plays at `t` on the audio clock. */
type Play = (o: Out, t: number) => void
interface Note {
  /** Seconds into the ending. */
  at: number
  play: Play
}

export interface Score {
  /** Called at every step of an ending: what falls due in the next moment is handed to the audio clock. */
  play(o: Out, e: Ending, place?: Place): void
}

// ---- The band ----

const brass = (o: Out, t: number, midi: number, beats: number, peak = 0.16, detune = 0): void => {
  const d = beats * BEAT
  for (const cents of [-7, 6])
    tone(o, { t, f: mtof(midi), a: 0.018, hold: d * 0.45, d: d * 0.6, peak, type: 'sawtooth', lp: 700, lpTo: 2600,
      q: 1.2, detune: cents + detune, pan: cents / 30, send: 0.18 })
}
const stab = (o: Out, t: number, chord: readonly number[], beats: number, peak = 0.07): void => {
  chord.forEach((m, i) => brass(o, t, m, beats, peak, i * 3))
}
const tuba = (o: Out, t: number, midi: number, peak = 0.42): void => {
  tone(o, { t, f: mtof(midi), a: 0.012, hold: 0.08, d: 0.2, peak, type: 'triangle' })
  tone(o, { t, f: mtof(midi), a: 0.012, hold: 0.06, d: 0.16, peak: peak * 0.3, type: 'sawtooth', lp: 420 })
}
const kick = (o: Out, t: number, peak = 0.7): void => {
  tone(o, { t, f: 150, to: 42, glide: 0.09, d: 0.2, a: 0.001, peak })
  noise(o, { t, d: 0.012, peak: peak * 0.3, lp: 3000 })
}
const clap = (o: Out, t: number, peak = 0.32): void => {
  for (const late of [0, 0.011, 0.024]) noise(o, { t: t + late, d: late ? 0.12 : 0.02, peak, bp: 1500, q: 0.9,
    send: 0.25 })
}
const hat = (o: Out, t: number, peak = 0.1): void => void noise(o, { t, d: 0.035, peak, hp: 7500 })
const crash = (o: Out, t: number, peak = 0.3): void => void noise(o, { t, d: 1.6, peak, hp: 3800, send: 0.3 })

/** Two fingers in a leather glove. */
const snap = (o: Out, t: number): void => {
  noise(o, { t, d: 0.05, peak: 0.6, bp: 2100, q: 2.4, send: 0.5 })
  tone(o, { t, f: 1500, to: 620, d: 0.045, a: 0.001, peak: 0.3, send: 0.4 })
}
/** A ticket punch: down through the card, and open again. */
const punch = (o: Out, t: number): void => {
  noise(o, { t, d: 0.03, peak: 0.75, bp: 3100, q: 2 })
  bell(o, { t, f: 2700, ratio: 1.7, index: 0.8, d: 0.05, peak: 0.16 })
  noise(o, { t: t + 0.055, d: 0.025, peak: 0.34, bp: 4600, q: 2 })
}
/** A tram's brass bell. */
const ding = (o: Out, t: number, f: number): void => {
  bell(o, { t, f, ratio: 2.76, index: 1.1, d: 1.1, peak: 0.3, send: 0.35 })
  bell(o, { t, f: f * 2.01, ratio: 1.5, index: 0.4, d: 0.5, peak: 0.1, send: 0.3 })
}
/** A rocket goes up in the half second before `t`, bursts at it and crackles after. */
const rocket = (o: Out, t: number, i: number, big = false): void => {
  const pan = Math.sin(i * 2.3) * 0.8
  const loud = big ? 1.5 : 1
  noise(o, { t, d: big ? 1.1 : 0.6, peak: 0.34 * loud, lp: 900, lpTo: 90, pan, send: 0.5 })
  tone(o, { t, f: big ? 90 : 120, to: 34, d: big ? 0.6 : 0.32, a: 0.002, peak: 0.4 * loud, pan })
  for (let k = 0; k < (big ? 16 : 7); k++)
    noise(o, { t: t + 0.18 + ((k * 0.37 + i * 0.13) % 1) * (big ? 1.2 : 0.7), d: 0.02, peak: 0.1,
      bp: 3000 + ((k * 977) % 3000), q: 3, pan: pan * 0.6 })
}
const whistleUp = (o: Out, t: number, i: number): void =>
  void tone(o, { t, f: 700 + 90 * (i % 4), to: 2300 + 160 * (i % 3), a: 0.05, d: 0.42, peak: 0.05,
    pan: Math.sin(i * 2.3) * 0.8, vib: [23, 40] })

// ---- The tune ----

/** Her tune, a bar to a line: what the brass says in the beats of the bar, in semitones over the key. */
const ASK: readonly (readonly [beat: number, over: number, beats: number][])[] = [
  [[0, 7, 0.5], [0.5, 4, 0.4], [2, 7, 0.5], [2.5, 9, 0.4]],
  [[0, 9, 0.5], [0.5, 5, 0.4], [2, 9, 0.5], [2.5, 12, 0.4], [3.75, 12, 0.25]],
  [[0, 11, 0.5], [0.5, 7, 0.4], [2, 14, 0.5], [2.5, 11, 0.4]],
]
/** The same with the bells on the first beat: the brass comes after them. */
const ANSWER: readonly (readonly [beat: number, over: number, beats: number][])[] = [
  [[1, 7, 0.4], [1.5, 12, 0.5], [3, 7, 0.4], [3.5, 16, 0.5]],
  [[1, 9, 0.4], [1.5, 14, 0.5], [3, 12, 0.4], [3.5, 17, 0.5]],
  [[1, 14, 0.4], [1.5, 11, 0.4], [3, 9, 0.35], [3.33, 11, 0.35], [3.66, 14, 0.35]],
]
/** The bar's bass and its chord, over the key: home, the fourth, the fifth. */
const BASS = [0, 5, 7] as const
const CHORDS = [[12, 16, 19], [12, 17, 21], [11, 14, 19]] as const
const F = 53
const G = 55

export function win(): Note[] {
  const out: Note[] = []
  const on = (beat: number, play: Play): void => void out.push({ at: beat * BEAT, play })
  WIN.snaps.forEach((b) => on(b, snap))
  // Up to the reveal: the tuba walks, the cymbal swells.
  ;[0, 2, 4, 5].forEach((over, i) => on(3 + i / 4, (o, t) => tuba(o, t, 36 + over, 0.3)))
  on(2, (o, t) => noise(o, { t, a: 1.8 * BEAT, d: 0.15, peak: 0.22, hp: 3000 }))
  on(WIN.reveal, (o, t) => {
    crash(o, t, 0.4)
    stab(o, t, [F + 12, F + 16, F + 19, F + 24], 1, 0.08)
  })
  for (let bar = 0; bar < 6; bar++) {
    const from = 4 + bar * 4
    const second = from >= WIN.bellFrom
    const key = second ? G : F
    const at = bar % 3
    for (let b = 0; b < 4; b++) {
      on(from + b, kick)
      if (b % 2 === 1) on(from + b, clap)
      on(from + b, (o, t) => tuba(o, t, key - 24 + BASS[at]! + (b % 2 ? (at === 2 ? -5 : 7) : 12)))
      // The "pah" after each "oom".
      on(from + b + 0.5, (o, t) => {
        for (const m of CHORDS[at]!) tone(o, { t, f: mtof(key + m), a: 0.006, hold: 0.03, d: 0.09, peak: 0.055,
          type: 'sawtooth', lp: 1900, pan: 0.25 })
        hat(o, t, 0.12)
      })
      if (second) for (const q of [0.25, 0.75]) on(from + b + q, (o, t) => hat(o, t, 0.06))
    }
    for (const [b, over, beats] of (second ? ANSWER : ASK)[at]!) {
      on(from + b, (o, t) => brass(o, t, key + 12 + over, beats))
      // The third bar of each dance has a second line over the tune.
      if (at === 2) on(from + b, (o, t) => brass(o, t, key + 16 + over, beats, 0.07))
    }
  }
  on(WIN.bellFrom, (o, t) => crash(o, t))
  WIN.punches.forEach((b) => on(b, punch))
  WIN.bells.forEach((b, i) => on(b, (o, t) => ding(o, t, mtof(i % 2 ? 86 : 91))))
  WIN.stomps.forEach((b, i) =>
    on(b, (o, t) => {
      kick(o, t, 0.95)
      clap(o, t, 0.4)
      noise(o, { t, d: 0.3, peak: 0.4, lp: 240 })
      stab(o, t, i ? [G + 7, G + 14, G + 18, G + 23] : [G + 12, G + 16, G + 19, G + 24], 0.5, 0.08)
    }),
  )
  // Up in the air: a roll, and a slide whistle for the cap.
  for (let i = 0; i < 6; i++) on(29.25 + i / 8, (o, t) => noise(o, { t, d: 0.07, peak: 0.16 + 0.05 * i, bp: 420,
    q: 0.8 }))
  on(29.2, (o, t) => tone(o, { t, f: 420, to: 1500, d: 0.36, a: 0.03, peak: 0.12 }))
  on(WIN.land, (o, t) => {
    kick(o, t, 1)
    crash(o, t, 0.5)
    tuba(o, t, G - 24, 0.5)
    stab(o, t, [G + 12, G + 16, G + 19, G + 24, G + 28], 2.4, 0.08)
  })
  on(WIN.land + 0.35, (o, t) => tone(o, { t, f: 1600, to: 340, d: 0.28, a: 0.03, peak: 0.11 }))
  on(WIN.cap, (o, t) => {
    mallet(o, { t, f: 330, peak: 0.5, d: 0.12 })
    noise(o, { t, d: 0.05, peak: 0.4, lp: 700 })
  })
  on(WIN.cap + 0.5, (o, t) => bell(o, { t, f: mtof(103), ratio: 2, index: 0.5, d: 0.6, peak: 0.22, send: 0.5 }))
  WIN.rockets.forEach((b, i) => {
    on(b, (o, t) => rocket(o, t, i, b === WIN.reveal || b === WIN.land))
    if (b > WIN.reveal) on(b - 1.05, (o, t) => whistleUp(o, t, i))
  })
  return out
}

// ---- The other one ----

/** Something very heavy lands on you. */
const slam = (o: Out, t: number, size = 1): void => {
  tone(o, { t, f: 95, to: 24, glide: 0.35, d: 0.8, a: 0.001, peak: 0.8 * size })
  noise(o, { t, d: 0.4, peak: 0.7 * size, lp: 1400, lpTo: 70, send: 0.3 })
  bell(o, { t, f: 163, ratio: 1.41, index: 3, d: 1, peak: 0.2 * size, lp: 1600, send: 0.4 })
}
/** A trombone with the plunger in: shut, open, shut. */
const wah = (o: Out, t: number, midi: number, sec: number, drop = 0): void => {
  const f = mtof(midi)
  for (const cents of [-8, 9]) {
    const p = { f, type: 'sawtooth' as const, detune: cents, vib: [6.2, drop ? 55 : 22] as [number, number], q: 3,
      send: 0.22 }
    tone(o, { ...p, t, a: 0.05, hold: sec * 0.3, d: sec * 0.75, peak: 0.34, lp: 320, lpTo: 1500,
      ...(drop && { to: mtof(midi - drop), glide: sec }) })
  }
}
/** HA, from a chest with nothing in it. */
const ha = (o: Out, t: number, i: number, far = false): void => {
  const f = (far ? 150 : 118) * (1 - 0.035 * i)
  const pan = far ? Math.sin(i * 2.1) * 0.7 : 0
  noise(o, { t, a: 0.012, d: 0.09, peak: far ? 0.12 : 0.3, bp: 900, q: 1.2, pan })
  tone(o, { t: t + 0.02, f: f * 1.25, to: f * 0.8, a: 0.02, hold: 0.04, d: 0.13, peak: far ? 0.3 : 0.9,
    type: 'sawtooth', bp: 780, q: 1.6, pan, send: 0.3 })
  tone(o, { t: t + 0.02, f: f * 1.25, to: f * 0.8, a: 0.02, hold: 0.04, d: 0.13, peak: far ? 0.16 : 0.5,
    type: 'sawtooth', lp: 420, pan })
}
/** The dead have a kazoo. */
const kazoo = (o: Out, t: number, midi: number, beats: number, i: number): void => {
  const p = { a: 0.02, hold: beats * BEAT * 0.5, d: beats * BEAT * 0.5, type: 'square' as const,
    vib: [7, 60] as [number, number], q: 1.4 }
  tone(o, { ...p, t: t + 0.03 + 0.02 * (i % 3), f: mtof(midi), peak: 0.13, detune: -38 + ((i * 29) % 60), bp: 1200 })
}

/** The flaps of a board, and its bell. */
const flaps = (o: Out, t: number): void => {
  for (let i = 0; i < 9; i++) noise(o, { t: t + i * 0.018, d: 0.02, peak: 0.28, bp: 2100 + 300 * (i % 3), q: 2 })
}

function loss(streak: number, place: Place): Note[] {
  const out: Note[] = []
  const on = (beat: number, play: Play): void => void out.push({ at: beat * BEAT, play })
  on(LOSS.you, (o, t) => slam(o, t, 0.9))
  on(LOSS.lose, (o, t) => slam(o, t, 1.15))
  ;[62, 61, 60, 59].forEach((m, i) => on(LOSS.wahs[i]!, (o, t) => (i < 3 ? wah(o, t, m - 7, 0.42) : wah(o, t, m - 7,
    0.95, 5))))
  LOSS.laughs.forEach((b, i) => on(b, (o, t) => ha(o, t, i)))
  if (streak > 0) {
    // Down it goes, a step to each half beat, to the floor.
    for (let i = 0; i < 6; i++) on(LOSS.count + i / 2, (o, t) => mallet(o,
      { t, f: mtof(74 - 2 * i), peak: 0.4, d: 0.2, send: 0.2 }))
    on(LOSS.gone, (o, t) => {
      slam(o, t, 1)
      for (let k = 0; k < 9; k++) bell(o, { t: t + 0.03 + k * 0.035, f: 1500 + ((k * 733) % 2400), ratio: 1.7,
        index: 0.6, d: 0.16, peak: 0.12, pan: Math.sin(k * 1.9) * 0.8 })
    })
  } else for (const i of [0, 1, 2]) on(LOSS.count + i, (o, t) => slam(o, t, 0.75 + 0.15 * i))
  // Her tune, a semitone down and in the minor, on kazoos.
  for (let bar = 0; bar < 2; bar++) {
    const from = LOSS.danceFrom + bar * 4
    for (let b = 0; b < 4; b++) {
      on(from + b, (o, t) => tuba(o, t + 0.02 * (b % 3), 28 + (b % 2 ? 7 : bar * 5), 0.5))
      on(from + b + 0.5, (o, t) => noise(o, { t: t + 0.015 * b, d: 0.06, peak: 0.2, bp: 640, q: 2 }))
      if (b % 2) on(from + b, (o, t) => (punch(o, t), punch(o, t + BEAT / 2 + 0.03)))
    }
    ASK[bar]!.forEach(([b, over, beats], i) => {
      const flat = over % 12 === 4 || over % 12 === 9 ? over - 1 : over
      for (const up of [0, 12]) on(from + b, (o, t) => kazoo(o, t, 52 + up + flat, beats, i + up))
    })
  }
  if (place === 'baths') {
    // Whoever has the whistle now calls the dance, and the ones in the pool come down on every other beat.
    for (const [b, sec] of [[LOSS.danceFrom - 1, 0.12], [LOSS.danceFrom - 0.5, 0.12], [LOSS.stamps[0] - 0.5, 0.3]] as const) on(b, (o, t) => whistle(o, t, sec))
    for (let b = LOSS.danceFrom; b < LOSS.last; b += 2) on(b, (o, t) => splash(o, t, Math.sin(b * 2.3) * 0.6, 0.4, true))
  }
  if (place === 'office') {
    for (const [b] of BOARD.says) on(b, flaps)
    for (const k of [0, 0.5, 1]) on(BOARD.ding + 0.3 + k, (o, t) => ding(o, t, 1318))
  } else LOSS.taunts.forEach((b, i) => on(b, (o, t) => stab(o, t, [40 - i, 46 - i, 52 - i], 0.7, 0.13)))
  LOSS.stamps.forEach((b, i) => {
    on(b, (o, t) => slam(o, t, 0.75 + 0.12 * i))
    on(b + 0.5, (o, t) => ha(o, t, i, true))
  })
  on(LOSS.last, (o, t) => tone(o, { t, f: 1900, to: 160, d: 0.8, a: 0.08, peak: 0.16 }))
  on(LOSS.last + 1.75, (o, t) => slam(o, t, 1.3))
  for (let i = 0; i < 4; i++) on(LOSS.last + 2 + i / 2, (o, t) => (ha(o, t, i), ha(o, t + 0.04, i + 2, true)))
  on(LOSS.last + 3, (o, t) => wah(o, t, 40, 0.42, 7))
  return out
}

// ---- Playing it ----

/** Seconds ahead of the picture a note is handed to the audio clock, so a slow frame does not make it late. */
const AHEAD = 0.1
/** The audio clock and the picture part by this much when the stream was paused or the page stuttered. */
const PARTED = 0.06

export function createScore(): Score {
  let of: Ending | null = null
  let notes: Note[] = []
  let next = 0
  /** Where the ending's second 0 is on the audio clock. */
  let zero = 0
  return {
    play(o, e, place = 'depot') {
      const begun = o.ctx.currentTime + 0.02 - e.sec
      if (of !== e) {
        of = e
        notes = (e.won ? win() : loss(e.streak, place)).sort((a, b) => a.at - b.at)
        next = notes.findIndex((n) => n.at >= e.sec - 0.05)
        zero = begun
      }
      if (Math.abs(begun - zero) > PARTED) zero = begun
      for (; next >= 0 && next < notes.length && notes[next]!.at <= e.sec + AHEAD; next++) notes[next]!.play(o,
        Math.max(o.ctx.currentTime, zero + notes[next]!.at))
    },
  }
}
