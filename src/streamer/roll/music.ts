import { bell, mtof, noise, tone, type Out } from '../../ui/audio/synth'
import { courseOf, sectionAt } from './course'
import { clamp, TAU } from './math'
import { dt } from './state'
import { T } from './tuning'
import type { State } from './types'

// The tune of Big Cheese. The wheel cranks it: one turn of the cheese is one bar, and the thunk of the missing wedge is
// its first beat, at full speed 150 beats a minute. So a bar has its place on the Heap: the turn that ends on the
// button is the fortieth, and the button itself is the first beat of the last chord. Slower wheel, slower tune;
// standing, silence. In the air one note is held; in a fall it runs down as a dropped music box does. Each of the
// deleted games adds its instrument.

/** Steps in a bar. */
export const STEPS = 16
/** The turn after whose thunk the tune begins, and the one that ends on the button. */
const FIRST = 1
export const LAST = 41

/** What sounds, for whoever checks it: seconds on the audio clock, and the note, or null for a drum. */
export type Heard = (e: { t: number; by: string; midi: number | null }) => void

// ---------- the tune: eight bars in C, up and over, up and over, and he makes it ----------

export type Line = readonly (number | null)[]
const _ = null
/** By eighths. world/noise plays it too, seven ways. */
export const TUNE: readonly Line[] = [
  [76, _, 79, 81, _, 72, _, _],
  [74, _, 79, 81, _, 71, _, _],
  [76, _, 79, 81, _, 84, _, _],
  [83, _, 79, _, 74, _, _, _],
  [77, _, 81, 84, _, 81, _, _],
  [76, _, 79, 84, _, 79, _, _],
  [74, _, 77, 81, _, 79, _, 71],
  [72, _, 76, _, 72, _, _, _],
]
/** The fortieth turn does not come to rest: it goes up to the button. */
export const UP: Line = [79, _, _, 79, 81, _, 83, _]
/** Under each bar: the root for the bass, and the chord. */
export const CHORDS: readonly { root: number; notes: readonly number[] }[] = [
  { root: 48, notes: [64, 67, 72] },
  { root: 43, notes: [62, 67, 71] },
  { root: 48, notes: [64, 67, 72] },
  { root: 43, notes: [62, 67, 71] },
  { root: 41, notes: [65, 69, 72] },
  { root: 48, notes: [64, 67, 72] },
  { root: 43, notes: [62, 65, 71] },
  { root: 48, notes: [64, 67, 72] },
]
const inTune = (turn: number) => (((turn - FIRST) % 8) + 8) % 8

// ---------- the band ----------

const box = (o: Out, t: number, m: number, peak = 0.05, d = 0.85) => {
  bell(o, { t, f: mtof(m), ratio: 4, index: 0.55, d, peak, send: 0.22 })
  tone(o, { t, f: mtof(m + 12), a: 0.002, d: d * 0.35, peak: peak * 0.22 })
}
const banjo = (o: Out, t: number, m: number, peak = 0.05) => {
  tone(o, { t, f: mtof(m), type: 'sawtooth', a: 0.002, d: 0.24, peak, lp: 4200, lpTo: 600, pan: -0.25 })
  noise(o, { t, d: 0.012, peak: peak * 0.5, bp: 2600, q: 1.5, pan: -0.25 })
}
const bass = (o: Out, t: number, m: number, peak = 0.13) => {
  tone(o, { t, f: mtof(m), type: 'triangle', a: 0.008, hold: 0.06, d: 0.24, peak, lp: 700 })
  tone(o, { t, f: mtof(m + 12), a: 0.008, d: 0.14, peak: peak * 0.3 })
}
const block = (o: Out, t: number, high: boolean, peak = 0.05) => {
  tone(o, { t, f: high ? 1397 : 1047, a: 0.001, d: 0.045, peak, pan: 0.2 })
  noise(o, { t, d: 0.014, peak: peak * 0.6, bp: high ? 2600 : 1900, q: 2, pan: 0.2 })
}
const brush = (o: Out, t: number, peak = 0.045) =>
  void noise(o, { t, a: 0.004, d: 0.085, peak, bp: 2300, q: 0.6, pan: 0.1 })
const hat = (o: Out, t: number, peak = 0.016) => void noise(o, { t, d: 0.026, peak, hp: 7800, pan: 0.15 })
/** Holds as long as the wheel takes for `len` steps. */
const reeds = (o: Out, t: number, notes: readonly number[], hold: number, peak: number) => {
  for (const m of notes)
    for (const detune of [-7, 6])
      tone(o, {
        t,
        f: mtof(m),
        type: 'sawtooth',
        detune,
        a: 0.03,
        hold: Math.max(0.02, hold - 0.06),
        d: 0.09,
        peak,
        lp: 1700,
        q: 0.8,
        pan: 0.18,
      })
}

type Say = (by: string, midi: number | null, play: () => void) => void

/** One step of one turn, with whoever plays there. `sec` is how long the step lasts now. */
function step(o: Out, t: number, turn: number, i: number, where: string, sec: number, say: Say) {
  const n = inTune(turn)
  const line = turn === LAST - 1 ? UP : TUNE[n]
  const { root, notes } = CHORDS[n]
  const m = i % 2 ? null : line[i / 2]
  const chop = i === 4 || i === 12
  const mel = (by: 'box' | 'banjo' | 'reeds', peak: number) => {
    if (m === null) return
    if (by === 'box') say('box', m, () => box(o, t, m, peak))
    if (by === 'banjo') say('banjo', m - 12, () => banjo(o, t, m - 12, peak))
    if (by === 'reeds') {
      const next = line.findIndex((k, j) => j > i / 2 && k !== null)
      say('reeds', m - 12, () => reeds(o, t, [m - 12], sec * ((next < 0 ? 8 : next) * 2 - i) * 0.9, peak))
    }
  }
  const blocks = (peak: number) => {
    if (i === 4 || i === 12 || i === 14) say('block', null, () => block(o, t, i === 14, peak))
  }
  const chops = (peak: number) => {
    if (chop) for (const k of notes.slice(1)) say('banjo', k, () => banjo(o, t, k, peak))
  }
  const oom = (peak: number) => {
    if (i === 0) say('bass', root, () => bass(o, t, root, peak))
    if (i === 8) say('bass', root === 43 ? 38 : root - 5, () => bass(o, t, root === 43 ? 38 : root - 5, peak * 0.85))
    // Before the chord changes it walks there, where there is a step between.
    const next = CHORDS[(n + 1) % 8].root
    const by = next === root || next === 41 ? 0 : next === 48 && root === 43 ? 47 : 45
    if (i === 14 && by) say('bass', by, () => bass(o, t, by, peak * 0.6))
  }
  const drums = (peak: number) => {
    if (chop) say('drums', null, () => brush(o, t, peak))
    if (i % 4 === 2) say('drums', null, () => hat(o, t))
    if (n % 4 === 3 && i >= 13) say('drums', null, () => brush(o, t, peak * 0.6))
  }
  switch (where) {
    case 'trail':
      // The banjo has the second half to itself; then it goes along under the box.
      if (n >= 4) mel('banjo', 0.15)
      else {
        mel('box', 0.05)
        if (i % 4 === 2) say('banjo', notes[(i >> 2) % 3], () => banjo(o, t, notes[(i >> 2) % 3], 0.055))
      }
      blocks(0.03)
      break
    case 'road':
      oom(0.105)
      chops(0.045)
      // Four bars with nobody in front: the bass walks by itself.
      if (n < 4) mel('box', 0.05)
      else if (i === 4 || i === 12) say('bass', root + 7, () => bass(o, t, root + 7, 0.05))
      break
    case 'ramps':
      oom(0.095)
      drums(0.045)
      if (n >= 4) mel('banjo', 0.14)
      else {
        mel('box', 0.05)
        chops(0.04)
      }
      break
    case 'family':
      oom(0.09)
      drums(0.035)
      if (n >= 4) mel('reeds', 0.03)
      else {
        mel('box', 0.05)
        if (chop) say('reeds', notes[0], () => reeds(o, t, notes, sec * 2, 0.012))
      }
      break
    case 'storm':
      // Rain, and one note a turn.
      if (i === 0 && line[0] !== null) say('box', line[0], () => box(o, t, line[0]!, 0.045, 1.6))
      break
    case 'tower':
      if (m !== null) say('box', m, () => box(o, t, m, 0.055, 1.3))
      break
    default:
      mel('box', 0.05)
      blocks(0.042)
  }
}

/** Everybody, on the button: seconds after it, two bars at the wheel's best pace. */
const ENDS: readonly { at: number; m?: number; chord?: readonly number[]; root?: number }[] = [
  { at: 0.3, m: 84, chord: [64, 67, 72], root: 48 },
  { at: 0.5, m: 79 },
  { at: 0.7, m: 81 },
  { at: 0.9, m: 83, chord: [62, 67, 71], root: 43 },
  { at: 1.1, m: 84, chord: [65, 69, 72], root: 41 },
  { at: 1.3, m: 86 },
  { at: 1.5, m: 83, chord: [62, 67, 71], root: 43 },
  { at: 1.9, m: 84, chord: [64, 67, 72, 76], root: 48 },
]
function finale(o: Out, t: number, say: Say) {
  for (const { at, m, chord, root } of ENDS) {
    const last = at === 1.9
    if (m)
      say('box', m, () => (box(o, t + at, m, 0.07, last ? 1.6 : 0.8), box(o, t + at, m + 12, 0.025, last ? 1.6 : 0.5)))
    if (m) say('banjo', m - 12, () => banjo(o, t + at, m - 12, 0.1))
    if (chord) for (const k of chord) say('reeds', k, () => reeds(o, t + at, [k], last ? 0.75 : 0.16, 0.022))
    if (root) say('bass', root, () => bass(o, t + at, root, 0.18))
    say('drums', null, () => brush(o, t + at, last ? 0.1 : 0.05))
    if (last) for (const k of [0, 1, 2]) say('block', null, () => block(o, t + at + 0.2 + k * 0.1, k === 2, 0.05))
  }
}

/** Thrown up the well: up the scale as he goes. */
const RUN = [60, 64, 67, 72, 76, 79, 84, 88, 91, 96]

// ---------- the crank ----------

export function music(heard?: Heard) {
  /** The last step that sounded: turn * 16 + step. */
  let at: number | null = null
  let angle: number | null = null
  let clock = 0
  /** In a fall: where the box had got to, by steps. */
  let run: { pos: number; time: number } | null = null
  let goal = false
  /** The note that is held in the air. */
  let held: { gain: GainNode; stops: (t: number) => void } | null = null
  let last = 76

  const letGo = (t: number) => {
    if (!held) return
    held.gain.gain.cancelScheduledValues(t)
    held.gain.gain.setTargetAtTime(0, t, 0.035)
    held.stops(t + 0.35)
    held = null
  }
  /** A whistle on the note the tune was at, with more and more of a shake. */
  const hold = (o: Out, t: number) => {
    const { ctx } = o
    const [osc, lfo] = [ctx.createOscillator(), ctx.createOscillator()]
    const [depth, gain] = [ctx.createGain(), ctx.createGain()]
    osc.type = 'triangle'
    osc.frequency.value = mtof(last)
    lfo.frequency.value = 6.2
    depth.gain.setValueAtTime(0, t)
    depth.gain.linearRampToValueAtTime(28, t + 0.7)
    gain.gain.value = 0
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.026, t + 0.09)
    lfo.connect(depth).connect(osc.detune)
    osc.connect(gain).connect(o.dest)
    for (const n of [osc, lfo]) n.start(t)
    const stops = (end: number) => {
      for (const n of [osc, lfo]) n.stop(end)
    }
    stops(t + 6)
    held = { gain, stops }
  }

  return {
    /** One tick, whose end is heard at `t`. */
    tick(s: State, o: Out, t: number) {
      const say =
        (when: number): Say =>
        (by, midi, play) => {
          heard?.({ t: when, by, midi })
          play()
        }
      clock++
      const turns = s.feel.crank ? s.angle / TAU : clock / (60 * 1.6)
      const before = angle
      angle = turns
      if (s.goal) {
        letGo(t)
        if (!goal) finale(o, t, say(t))
        goal = true
        return
      }
      goal = false

      const f = s.fall
      if (f) {
        letGo(t)
        at = null
        run ??= { pos: (before ?? turns) * STEPS, time: 0 }
        run.time += dt
        if (f.kind === 'up') {
          const n = Math.floor((run.time / Math.max(0.5, f.seat)) * RUN.length)
          const was = Math.floor(((run.time - dt) / Math.max(0.5, f.seat)) * RUN.length)
          if (n !== was && RUN[n]) say(t)('box', RUN[n], () => box(o, t, RUN[n], 0.045))
          return
        }
        // Slower and slower, and it hangs lower with every note.
        const rate = (STEPS / 1.6) * Math.max(0, 1 - run.time / 1.5) ** 1.2
        const old = Math.floor(run.pos)
        run.pos += rate * dt
        const now = Math.floor(run.pos)
        const i = ((now % STEPS) + STEPS) % STEPS
        const m = i % 2 ? null : TUNE[inTune(Math.floor(now / STEPS))][i / 2]
        if (now !== old && m !== null) {
          say(t)('box', m, () =>
            tone(o, {
              t,
              f: mtof(m),
              to: mtof(m) * (1 - 0.05 * run!.time),
              type: 'triangle',
              a: 0.002,
              d: 0.5,
              peak: 0.045,
              send: 0.2,
            }),
          )
        }
        return
      }
      run = null

      // Before a bump in the way is a jump, it goes on.
      if (s.air > 0.1 && s.jumping) {
        if (!held && at !== null) hold(o, t)
        at = null
        return
      }
      letGo(t)
      const pos = turns * STEPS
      const was = before === null ? pos : before * STEPS
      if (pos === was) return
      // Every step that the wheel has come over in this tick, forwards or back, at the moment it did.
      const [lo, hi] = [Math.min(pos, was), Math.max(pos, was)]
      for (let k = Math.floor(lo) + 1; k <= Math.floor(hi); k++) {
        if (k === at) continue
        at = k
        const when = t - dt * (1 - Math.abs((k - was) / (pos - was)))
        const turn = Math.floor(k / STEPS)
        if (turn < 0 || (turn >= LAST && s.course === 'full')) continue
        const i = k - turn * STEPS
        const where = s.course === 'test' ? 'plate' : s.feel.crank ? placeOf(s, turn) : sectionAt(courseOf(s), s.x).id
        // How long a step lasts at this pace.
        const sec = clamp(TAU / STEPS / Math.max(0.4, Math.abs(s.speed)), 0.05, 0.5)
        step(o, when, turn, i, where, sec, say(when))
        const m = i % 2 ? null : TUNE[inTune(turn)][i / 2]
        if (m !== null) last = m
      }
    },
    /** Nothing more: the pause, or nobody is to hear it. */
    hush(t: number) {
      letGo(t)
      angle = at = null
    },
  }
}

/** Who plays a turn is settled by where it begins: nobody comes in half way through a bar. */
const placeOf = (s: State, turn: number) => sectionAt(courseOf(s), Math.max(0, turn * TAU - T.phase + 0.8)).id

// ---------- the title: he sleeps, and so does the box ----------

/** Seconds of an eighth, and where in the title's own time it begins. */
export const LULLABY = { eighth: 0.42, from: 1.5 }
/**
 * What is left of the tune while he sleeps: its first notes, a chord now and then, and a bar in which one only hears
 * him.
 */
export function lullaby(o: Out, t: number, n: number, heard?: Heard) {
  const bar = Math.floor(n / 8) % 9
  const i = n % 8
  if (bar === 8) return
  const m = TUNE[bar][i]
  if (m !== null) {
    heard?.({ t, by: 'box', midi: m })
    box(o, t, m, i ? 0.034 : 0.046, 1.7)
  }
  if (i === 0)
    for (const k of [CHORDS[bar].root + 12, CHORDS[bar].notes[0]]) {
      heard?.({ t, by: 'box', midi: k })
      box(o, t, k, 0.026, 2)
    }
}
