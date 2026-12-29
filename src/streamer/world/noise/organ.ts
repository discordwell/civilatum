import { clamp } from '../../deadwatch/ending/mesh'
import { beat, GUESTS, mod, sing, type Band, type Beat, type Guest, type Mood } from './band'
import type { Held, Mixer, Voice } from './mixer'
import { chord, note } from './players'
import { BAR, held, inChord, PARTS, type Bar } from './tune'

// The crank organ of Big Cheese. The wheel cranks it, half a bar a turn, so that the thunk is its first beat and its third.
// Rolled slowly it runs out of wind and sinks; when he is about to go over, it sways with him; dropped, it runs down.
// Near a place somebody from there joins in, and takes the tune when it is his turn. At night only the music box is awake.

/** What goes on for eight bars each: which part, and who is in front. `rest`: nobody plays, and one hears the wheel. */
const FORM: readonly { part: 'A' | 'B'; lead: 'organ' | 'guest' | 'none'; bells?: boolean; rest?: boolean }[] = [
  { part: 'A', lead: 'organ' },
  { part: 'A', lead: 'organ', bells: true },
  { part: 'B', lead: 'organ' },
  { part: 'A', lead: 'guest' },
  { part: 'A', lead: 'none' },
  { part: 'B', lead: 'guest', bells: true },
  { part: 'A', lead: 'organ', bells: true },
  { part: 'A', lead: 'none', rest: true },
]

/** The tune in a guest's hands: `m` the note, `len` how long, and once for each sixteenth on the way (`i` is 0 where it begins). */
const LEADS: Record<Guest, (mx: Mixer, t: number, m: number, len: number, i: number, sec: number, gain: number) => void> = {
  plate: (mx, t, m, len, i, _, gain) => void (i || sing(mx, 'kazoo', m - 12, t, { len, gain: gain * 0.9, pan: -0.2 })),
  trail: (mx, t, m, len, i, _, gain) => void (i || sing(mx, 'harmonica', m - 12, t, { len: len * 1.1, gain, pan: -0.25 })),
  rally: (mx, t, m, len, i, _, gain) => void (i || sing(mx, 'trumpet', m - 12, t, { len: len * 0.8, gain: gain * 0.8, pan: 0.25 })),
  coast: (mx, t, m, _, i, __, gain) => void (i || (sing(mx, 'pan', m, t, { gain, pan: 0.2 }), sing(mx, 'pan', m - 12, t + 0.012, { gain: gain * 0.4, pan: 0.3 }))),
  // Once a sixteenth, as long as the note lasts.
  flips: (mx, t, m, _, i, sec, gain) => void sing(mx, 'surf', m - 24, t, { len: sec * 1.15, fade: 0.01, gain: gain * (i ? 0.46 : 0.74), pan: 0.25, take: i % 3, send: 0.35 }),
  // It comes from far off, a little late and a little flat.
  exit: (mx, t, m, len, i, _, gain) => void (i || sing(mx, 'vibes', m, t + 0.045, { len: len * 1.3, cents: -28, gain, pan: -0.35, thin: true })),
}
/** What a guest does while somebody else has the tune. */
const RIFFS: Record<Guest, (mx: Mixer, t: number, i: number, bar: Bar, n: number, sec: number, gain: number) => void> = {
  plate(mx, t, i, bar, _, sec, gain) {
    if (i === 4 || i === 12) beat(mx, 'clap', t, gain, { pan: 0.15 })
    if (i === 14) beat(mx, 'clap', t, gain * 0.5, { pan: -0.15 })
    if (i === 0) sing(mx, 'kazoo', bar.chord[0], t, { len: sec * 6, gain: gain * 0.35, pan: -0.25 })
  },
  trail(mx, t, i, bar, _, sec, gain) {
    if (i === 0) sing(mx, 'harmonica', bar.chord[1], t, { len: sec * 7, gain: gain * 0.55, pan: -0.3 })
    if (i === 8) sing(mx, 'harmonica', bar.chord[2], t, { len: sec * 7, gain: gain * 0.5, pan: -0.3 })
    if (i % 4 === 2) sing(mx, 'banjo', bar.chord[(i >> 2) % 3], t, { gain: gain * 0.4, pan: 0.3 })
  },
  rally(mx, t, i, bar, n, sec, gain) {
    if (i === 0 || i === 8) {
      sing(mx, 'tuba', i ? fifth(bar.root) : bar.root - 12, t, { len: sec * 3, gain: gain * 0.9, pan: 0.2 })
      beat(mx, 'drum', t, gain * 0.7, { pan: 0.1 })
    }
    if (i === 4 || i === 12) beat(mx, 'snare', t, gain * 0.55, { pan: -0.15 })
    if (n % 4 === 3 && i === 11) beat(mx, 'roll', t, gain * 0.8, { pan: -0.15 })
  },
  coast(mx, t, i, bar, _, __, gain) {
    if ([0, 3, 6, 8, 11, 14].includes(i)) sing(mx, 'pan', bar.chord[(i * 2) % 3] + (i % 2 ? 12 : 0), t, { gain: gain * 0.5, pan: 0.3 })
    // BOSSA 1.
    if (i === 0 || i === 6 || i === 8 || i === 14) beat(mx, 'boom', t, gain * (i % 8 ? 0.5 : 0.8))
    if (i % 2 === 0) beat(mx, 'tss', t, gain * 0.8, { pan: 0.2 })
    if ([0, 6, 10].includes(i)) beat(mx, 'tock', t, gain * 0.7, { pan: -0.3 })
  },
  flips(mx, t, i, bar, _, sec, gain) {
    if (i >= 8 || i % 4 === 0) sing(mx, 'surf', bar.root + (i >= 12 ? 7 : 0), t, { len: sec * 1.1, fade: 0.01, gain: gain * 0.5, pan: 0.3, take: i % 3, send: 0.3 })
  },
  exit(mx, t, i, bar, _, sec, gain) {
    if (i === 0) mx.play(chord('strings', bar.chord, 1.5), t + 0.045, { kind: 'band', gain: gain * 0.9, hold: sec * 14, pan: -0.35, low: 2600, rate: 0.984 })
    if (i === 10) sing(mx, 'vibes', bar.chord[2] + 12, t + 0.045, { gain: gain * 0.5, cents: -28, pan: -0.35, thin: true })
  },
}
const fifth = (root: number): number => (root === 43 ? 38 : root - 5)

export function organ(mx: Mixer): Band {
  let last = 76
  let lead: Voice | null = null
  let note1: Held | null = null
  let sky = false

  const wobble = (t: number, m: Mood) =>
    m.danger ** 2 * 85 * Math.sin(t * 17) + 40 * m.danger * Math.sign(m.lean) * -1 - (m.speed < 2.6 ? 150 * (1 - m.speed / 2.6) ** 1.5 : 0) + clamp((m.speed - 11) / 7) * 35
  return {
    pace: () => null,
    step({ k, t, sec }, m) {
      const at = Math.floor(k / BAR)
      const [i, n] = [mod(k, BAR), mod(at, 8)]
      const form = FORM[mod(Math.floor(at / 8), FORM.length)]
      const bars = PARTS[form.part]
      const bar = bars[n]
      const cents = wobble(t, m)
      const pan = clamp(m.lean, -1, 1) * m.danger * 0.5
      const guests = GUESTS.map((id) => [id, m.near[id] ?? 0] as const).filter(([, w]) => w > 0.05).sort((a, b) => b[1] - a[1]).slice(0, 3)
      const first = guests[0]
      // Whoever has nobody with him plays the guest's part himself, on the box. At a guest's own place it is his tune: he has
      // it at once, and gives it back for eight bars in three.
      const home = !!first && first[1] > 0.6
      const front = first && (home ? form.lead !== 'none' || form.rest : form.lead === 'guest' && first[1] > 0.35) && !(home && mod(Math.floor(at / 8), 3) === 2) ? first[0] : null
      const quiet = form.rest && !front ? 0 : 1

      const line = form.part === 'A' && n === 7 && form.bells ? [72, null, 76, 77, 79, 81, 83, null] : bar.line
      if (front || (form.lead !== 'none' && quiet)) {
        // Of a note that is held a guest may play every sixteenth.
        let e = i >> 1
        while (e > 0 && line[e] === null) e--
        const key = line[e]
        if (key !== null && key !== undefined) {
          const len = held(line, e) * 2 * sec
          const into = i - e * 2
          if (front) LEADS[front](mx, t, key, Math.max(0.09, len * 0.92), into, sec, 0.55 + 0.45 * first![1])
          else if (!into) {
            lead = sing(mx, form.lead === 'guest' || m.night > 0.6 ? 'box' : 'pipe', key, t, { len: clamp(len * 0.86, 0.07, 0.9), cents, pan, gain: 0.85, fade: 0.018 })
            if (form.bells && i % 4 === 0) sing(mx, 'bell', key + 12, t, { gain: 0.5, pan: 0.2 })
          }
          if (!into) last = key
        }
      }
      if (quiet && !(m.near.rally && m.near.rally > 0.5)) {
        if (i === 0) sing(mx, 'drone', bar.root, t, { len: sec * 3.2, cents, gain: 0.9 - 0.4 * m.night })
        if (i === 8) sing(mx, 'drone', fifth(bar.root), t, { len: sec * 3.2, cents, gain: 0.8 })
      }
      if (quiet && (i === 4 || i === 12)) mx.play(chord('pipe', bar.chord, 0.5), t, { kind: 'band', gain: (front ? 0.3 : 0.4) * (1 - 0.6 * m.night), hold: clamp(sec * 1.7, 0.05, 0.4), fade: 0.015, rate: 2 ** (cents / 1200), pan: -0.12 })
      // Before the chord changes the bass walks there.
      if (quiet && i === 14 && bars[mod(n + 1, 8)].root !== bar.root) sing(mx, 'drone', inChord(bar.root + 3, bar.chord), t, { len: sec * 1.6, cents, gain: 0.5 })
      for (const [id, w] of guests) if (id !== front) RIFFS[id](mx, t, i, bar, n, sec, w * (guests.length > 2 ? 0.65 : 0.95))
      if (form.rest && !guests.length && n === 7 && i >= 8 && i % 2 === 0) sing(mx, 'box', [79, 81, 83, 86][(i - 8) >> 1], t, { gain: 0.6 })
    },
    look(t, m) {
      // In the air the wheel turns nothing: the note it was at stays, and shivers.
      const up = m.air > 0.12
      if (up && !sky) {
        lead?.end(t, 0.02)
        const n = note('whistle', last)
        note1 ??= mx.hold(n.w, t, 'band')
        note1.rate.setValueAtTime(n.rate, t)
        note1.gain(0.55, t, 0.05)
      }
      if (up && note1) note1.rate.setTargetAtTime(note('whistle', last).rate * 2 ** (clamp(m.high / 8) / 6), t, 0.1)
      if (!up && sky) {
        note1?.end(t)
        note1 = null
      }
      sky = up
    },
    fall(t) {
      this.hush(t)
      // Slower and slower, and it hangs lower with every note.
      let at = t + 0.03
      const line = PARTS.A.flatMap((b) => b.line).filter((m): m is number => m !== null)
      const from = line.indexOf(last)
      for (let i = 0; i < 7; i++) {
        sing(mx, 'box', line[(from + i + 1) % line.length], at, { cents: -26 * i ** 1.7, gain: 0.8 * 0.86 ** i })
        at += 0.12 * 1.28 ** i
      }
    },
    hush(t) {
      note1?.end(t)
      note1 = null
      sky = false
      mx.quiet(t, 'band')
    },
  }
}
