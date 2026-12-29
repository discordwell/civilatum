import { clamp } from '../../deadwatch/ending/mesh'
import { beat, chance, mod, sing, type Band } from './band'
import type { Mixer } from './mixer'
import { BAR, held, inChord, PARTS } from './tune'

// Cone Rally: a marching band that runs along beside the race. The faster he goes the faster they play and the less air they
// have: notes crack, sag and are left out, somebody has to breathe in the middle of a line, and the second trumpet is late
// anyway. When he stops they stand there and pant.

export function march(mx: Mixer): Band {
  /** 0 fresh, 1 about to fall over. */
  let puff = 0
  let stood = 0
  let before = 0
  let begun = -1
  let pants = 0

  return {
    pace: (m) => (stood > 1.2 ? null : ((114 + 30 * clamp(m.speed / 28) + 30 * m.rush) * 4) / 60),
    step({ k, t, sec }, m) {
      const [n, i] = [mod(Math.floor(k / BAR), 16), mod(k, BAR)]
      const [bars, at] = [n < 8 ? PARTS.A : PARTS.B, n % 8]
      const bar = bars[at]
      const die = (what: number) => chance(k, what)
      if (begun < 0) begun = k
      if (k === begun) beat(mx, 'cymbal', t, 0.9)

      if (i === 0) {
        sing(mx, 'tuba', bar.root - 12, t + 0.05 * puff * die(1), { len: sec * 3, gain: 1, pan: 0.18, cents: -40 * puff * die(2) })
        beat(mx, 'drum', t, 0.8, { pan: 0.05 })
        if (at === 0) beat(mx, 'cymbal', t, 0.55, { pan: -0.1 })
      }
      if (i === 8) {
        sing(mx, 'tuba', bar.root === 43 ? 38 : bar.root - 5, t + 0.07 * puff * die(1), { len: sec * 3, gain: 0.9, pan: 0.18, cents: -50 * puff * die(2) })
        beat(mx, 'drum', t, 0.6, { pan: 0.05 })
      }
      if (i === 4 || i === 12) beat(mx, 'snare', t, 0.62, { pan: -0.2 })
      if (i === 10 || i === 14) beat(mx, 'snare', t, 0.28, { pan: -0.2 })
      if (i === 11 && at % 4 === 3) beat(mx, 'roll', t, 0.9, { pan: -0.2 })

      const m1 = i % 2 ? null : bar.line[i >> 1]
      const breath = at % 2 === 1 && i >= 12 && puff > 0.35
      if (m1 !== null) {
        const len = held(bar.line, i >> 1) * 2 * sec
        // On the last lap they leave out what they cannot reach.
        const out = die(3) < 0.5 * clamp(puff - 0.45) + 0.35 * m.rush * (i ? 1 : 0)
        const who = die(4) < 0.42 * clamp(puff - 0.25) ? 'cracked' : die(5) < 0.9 * clamp(puff - 0.4) ? 'tired' : 'trumpet'
        if (!out && !breath) sing(mx, who, m1 - 12, t, { len: len * (0.84 - 0.3 * puff), gain: 0.95, pan: -0.12, cents: -26 * puff })
      }
      if (breath && i === 12) beat(mx, 'gasp', t, 0.5 + 0.7 * puff, { pan: -0.12 })
      // He counted wrong at the start, and has been one beat behind ever since.
      const [late, li] = i >= 4 ? [bar, i - 4] : [bars[mod(at - 1, 8)], i + 12]
      const m2 = li % 2 ? null : late.line[li >> 1]
      if (m2 !== null && die(6) > 0.25 * puff) {
        const len = held(late.line, li >> 1) * 2 * sec
        sing(mx, puff > 0.6 && die(7) < 0.5 ? 'tired' : 'trumpet', inChord(m2 - 15, bar.chord), t + 0.02 + 0.05 * puff, { len: len * 0.55, gain: 0.42, pan: 0.42, cents: 14 - 40 * puff })
      }
    },
    look(t, m) {
      const dt = clamp(t - before, 0, 0.1)
      before = t
      puff = clamp(puff + dt * (m.speed > 3 ? 0.035 * (m.speed / 28) + 0.05 * m.rush - 0.008 : -0.2))
      stood = m.speed < 0.8 && m.air === 0 ? stood + dt : 0
      if (stood > 1.2) {
        begun = -1
        // Out, in, out, in, and slower as they get their breath back.
        const each = 0.42 + 0.5 * clamp(stood / 9)
        if (stood < 11 && stood / each > pants) {
          pants = Math.floor(stood / each) + 1
          beat(mx, 'pant', t, 0.85 * (1 - stood / 13), { pan: pants % 2 ? -0.25 : 0.3, rate: pants % 2 ? 1 : 0.86 })
        }
      } else pants = 0
    },
    hush: (t) => mx.quiet(t, 'band'),
  }
}
