import { clamp } from '../../deadwatch/ending/mesh'
import { rng } from '../../../ui/audio/synth'
import { beat, mod, sing, type Band } from './band'
import { add, drive, hiss, make, pass, push, RATE, TAU, wave, type Wave } from './dsp'
import type { Held, Mixer } from './mixer'
import { note, skin, thin, type PlayerId } from './players'
import { BAR, held, inChord, PARTS } from './tune'

// Last Exit: the car radio. The tune as easy listening, in mono, out of a loudspeaker behind a grille. In every bend another
// station comes through under it, on which a marching band runs out of breath; a hard bump turns the knob; and the nearer
// the storm, the more of it is only crackle.

const PACE = (94 * 4) / 60

/** What it says when nobody sends anything. */
let crackle: Wave | null = null
function static_(): Wave {
  if (crackle) return crackle
  const dice = rng(5)
  const w = pass(pass(hiss(2.6, dice), 'high', 700), 'low', 3600).map((v) => v * 0.05)
  for (let i = 0; i < 90; i++) add(w, push(0.3 + dice(), dice, 0.8), dice() * 2.5, 1.6 * dice() ** 3, true)
  // A whistle where two stations rub against each other.
  let p = 0
  add(w, make(2.6, (t) => ((p += (TAU * (1500 + 500 * Math.sin((TAU * t) / 2.6) + 160 * Math.sin((TAU * 3 * t) / 2.6))) / RATE), Math.sin(p) * 0.008)))
  return (crackle = w)
}

/** The other one, all of it at once: a march in another key, that goes round and round whether one hears it or not. */
let other: Wave | null = null
export function* otherStation(): Generator<void, void, void> {
  if (other) return
  const sec = 60 / 126 / 4
  const w = wave(sec * BAR * 8)
  const put = (who: PlayerId, m: number, at: number, gain: number) => {
    const n = note(who, m)
    const x = n.rate === 1 ? n.w : make(n.w.length / RATE / n.rate, (_, j) => n.w[Math.min(n.w.length - 1, Math.round(j * n.rate))])
    add(w, x, at, gain, true)
  }
  for (const [b, bar] of PARTS.A.entries()) {
    const at = (i: number) => (b * BAR + i) * sec
    put('tuba', bar.root - 9, at(0), 1)
    put('tuba', bar.root - 14, at(8), 0.9)
    for (const i of [4, 12]) add(w, skin('snare', i), at(i), 0.7)
    yield
    for (const [e, m] of bar.line.entries()) if (m !== null) put('trumpet', m - 9, at(e * 2), 0.6 * Math.min(1, held(bar.line, e)))
    yield
  }
  other = drive(pass(pass(w, 'high', 420), 'low', 2700), 2).map((v) => v * 0.55)
}

export function radio(mx: Mixer): Band {
  let fuzz: Held | null = null
  let second: Held | null = null
  /** Where the knob stands: 0 on the station, 1 on the other one. */
  let knob = 0
  let turned = 0
  let was = 0
  let before = 0
  const loud = () => Math.cos((Math.PI / 2) * clamp(knob * 1.35))
  return {
    pace: () => PACE,
    step({ k, t, sec }, m) {
      if (m.air > 0.35) return
      const [n, i] = [mod(Math.floor(k / BAR), 32), mod(k, BAR)]
      const bar = (n >= 16 && n < 24 ? PARTS.B : PARTS.A)[n % 8]
      // It swings, as far as such people do.
      const at = t + (i % 4 === 2 ? sec * 0.55 : 0)
      const g = loud() * (1 - 0.9 * m.lost)
      if (g < 0.03) return
      const small = { thin: true, pan: 0 }
      const key = i % 2 ? null : bar.line[i >> 1]
      if (key !== null) sing(mx, 'vibes', key, at, { gain: g, len: held(bar.line, i >> 1) * 2 * sec * 1.4, ...small })
      if (i === 0) for (const c of [bar.chord[0], bar.chord[2]]) sing(mx, 'strings', c, t, { gain: 0.8 * g, len: sec * 13, fade: 0.09, ...small })
      if (i === 0 || i === 6 || i === 8) sing(mx, 'bass', i === 6 ? inChord(bar.root + 7, bar.chord) : i ? bar.root - 5 : bar.root, at, { gain: g * (i === 6 ? 0.6 : 1), ...small })
      if (i % 4 === 0 || i % 8 === 6) beat(mx, 'brush', at, g * (i === 4 || i === 12 ? 1 : 0.5), small)
    },
    look(t, m) {
      const dt = clamp(t - before, 0, 0.1)
      before = t
      // In a bend the hills are in the way of it.
      const bend = clamp((Math.abs(m.lean) - 0.25) * 1.6) * 0.62
      turned = Math.max(0, turned - dt / 5)
      const to = m.air > 0.35 ? 0 : Math.max(bend, turned > 0.08 ? 0.95 : 0)
      knob += (to - knob) * Math.min(1, dt * 5)
      // Between two stations there is only sea.
      const between = Math.sin(Math.PI * clamp(knob))
      fuzz ??= mx.hold(static_(), t, 'band', undefined, 0.5)
      if (other) second ??= mx.hold(other, t, 'band', undefined, 0.5)
      const jump = m.air > 0.35 ? 0 : 1
      fuzz.gain(jump * (0.05 + 0.5 * between + 0.75 * m.lost), t, 0.05)
      second?.gain(jump * Math.max(0, knob - 0.18) * (1 - 0.8 * m.lost), t, 0.06)
      if (was !== m.rush && m.rush) turned = 1
      was = m.rush
    },
    hush(t) {
      fuzz?.end(t)
      second?.end(t)
      fuzz = second = null
      mx.quiet(t, 'band')
    },
  }
}
