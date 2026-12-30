import { clamp } from '../../deadwatch/ending/mesh'
import { sixteenth, type Heard } from '../isle/lines/beat'
import { beat, chance, sing, type Band } from './band'
import type { Mixer } from './mixer'
import type { PlayerId, Skin } from './players'
import { BAR, held, inChord, PARTS, type Bar } from './tune'

// Do not touch the ground (isle/lines): one of this place begins a tune by himself, and with each piece he comes to there is one bar more of it,
// and one more who plays. What there is of it goes round and waits for him. The wheel on the ground, and somebody has pulled the plug: all of it
// runs down like a record. On the last piece everybody plays the last bar.

/** The bars in the order in which he gets them; the one that comes home is kept for the end. */
const BARS: readonly Bar[] = [...PARTS.A.slice(0, 7), ...PARTS.B]
const LAST: Bar = PARTS.A[7]!
/** Seconds the record takes to stop. */
const STOPS = 1.15

/** Who joins with which piece, and what he does, once every sixteenth. `m` the note of the tune here, `len` how long it is. */
interface At { t: number; i: number; sec: number; bar: Bar; m: number | null; len: number; k: number; cents: number; gain: number }
type Joins = (mx: Mixer, a: At) => void
const tune = (who: PlayerId, down: number, gain: number, pan: number, part = 0.92): Joins => (mx, a) => {
  if (a.m !== null) sing(mx, who, a.m + down, a.t, { len: Math.max(0.1, a.len * part), gain: gain * a.gain, pan, cents: a.cents, weight: 2 })
}
/** Beside the tune, a third or so under it. */
const under = (who: PlayerId, down: number, gain: number, pan: number): Joins => (mx, a) => {
  if (a.m !== null) sing(mx, who, inChord(a.m - 4, a.bar.chord) + down, a.t + 0.008, { len: a.len * 0.8, gain: gain * a.gain, pan, cents: a.cents, weight: 0.8 })
}
const drums = (list: readonly (readonly [skin: Skin, at: readonly number[], gain: number, pan?: number])[]): Joins => (mx, a) => {
  for (const [skin, at, gain, pan] of list) if (at.includes(a.i)) beat(mx, skin, a.t, gain * a.gain * (0.88 + 0.24 * chance(a.k, 3)), { pan, rate: 2 ** (a.cents / 1200), take: a.k % 4 })
}
const low = (who: PlayerId, down: number, gain: number): Joins => (mx, a) => {
  if (a.i === 0 || a.i === 8) sing(mx, who, (a.i ? (a.bar.root === 43 ? 38 : a.bar.root - 5) : a.bar.root) + down, a.t, { len: a.sec * 3.4, gain: gain * a.gain, cents: a.cents, weight: 1.4 })
  if (a.i === 14) sing(mx, who, a.bar.root + down + 2, a.t, { len: a.sec * 1.6, gain: gain * 0.5 * a.gain, cents: a.cents, weight: 0.8 })
}
const chords = (who: PlayerId, at: readonly number[], len: number, down: number, gain: number, pan: number): Joins => (mx, a) => {
  if (at.includes(a.i)) for (const n of a.bar.chord) sing(mx, who, n + down, a.t, { len: a.sec * len, gain: gain * a.gain, pan, cents: a.cents, weight: 0.5 })
}
/** One note of the chord after the other. */
const picks = (who: PlayerId, order: readonly (number | null)[], down: number, gain: number, pan: number): Joins => (mx, a) => {
  const n = order[a.i]
  if (n !== null && n !== undefined) sing(mx, who, a.bar.chord[n % 3]! + (n > 2 ? 12 : 0) + down, a.t, { gain: gain * (a.i % 8 ? 0.85 : 1) * a.gain, pan, cents: a.cents, weight: 0.5 })
}
const _ = null
const WITH: Record<Heard['voice'], readonly Joins[]> = {
  // Late, on a road from which somebody has gone home: vibraphone, a big string, a guitar with a spring in it, a clarinet from a window.
  exit: [
    tune('vibes', -12, 1.15, -0.12, 1.3),
    low('bass', -12, 1.1),
    drums([['kick', [0, 10], 0.7], ['brush', [4, 12], 0.8, -0.1], ['hat', [2, 6, 10, 14], 0.8, 0.3]]),
    chords('strings', [0], 15, 0, 0.5, 0.1),
    picks('surf', [0, _, 1, _, 2, _, 1, _, 3, _, 2, _, 1, _, 2, _], -12, 0.34, 0.35),
    tune('glock', 12, 0.4, 0.25),
    (mx, a) => { under('clarinet', -12, 0.62, -0.35)(mx, a); drums([['hat', [0, 4, 8, 12], 0.5, 0.35]])(mx, a) },
  ],
  // By a fire, and then all of the street: a mouth organ, a banjo, hands, somebody who whistles.
  trail: [
    tune('harmonica', -12, 1.05, -0.1, 1.02),
    picks('banjo', [0, _, 1, 2, 3, _, 2, 1, 0, _, 1, 2, 3, 2, 1, _], 0, 0.42, 0.32),
    low('bass', -12, 1.1),
    drums([['clap', [4, 12], 0.75, -0.2], ['kick', [0, 8], 0.65], ['clap', [15], 0.35, 0.2]]),
    drums([['brush', [2, 3, 6, 7, 10, 11, 14, 15], 0.55, -0.15], ['brush', [4, 12], 0.9, -0.15]]),
    under('harmonica', -12, 0.55, 0.3),
    chords('strings', [0, 8], 7.4, 0, 0.42, 0),
    // Somebody across the street whistles it.
    (mx, a) => { tune('whistler', 0, 0.6, 0.25)(mx, a); drums([['snare', [4, 12], 0.4, -0.1], ['hat', [2, 6, 10, 14], 0.6, 0.35]])(mx, a) },
  ],
}

/** Everything it may want, for whoever makes it beforehand (kitchen.worker.ts): all of it is played to nobody. */
export function* pantry(): Generator<() => void> {
  const nobody = { play: () => null } as unknown as Mixer
  for (const voice of ['exit', 'trail'] as const) for (const [n, bar] of [...BARS.slice(0, 8), LAST].entries()) yield () => {
    for (let i = 0; i < BAR; i++) {
      const m = i % 2 ? null : bar.line[i >> 1] ?? null
      for (const j of WITH[voice]) j(nobody, { t: 0, i, sec: 0.13, bar, m, len: 0.3, k: n * BAR + i, cents: 0, gain: 1 })
    }
    for (const c of bar.chord) for (const up of [0, 12]) sing(nobody, 'glock', c + up, 0)
  }
}

export function line(mx: Mixer): Band {
  let done = -1
  let from = NaN
  let gone = false
  const joins = (h: Heard, a: At, many: number) => WITH[h.voice].slice(0, many).forEach((j) => j(mx, a))
  /** What is played on one sixteenth of a bar. */
  function at(bar: Bar, i: number, t: number, sec: number, k: number, cents: number, gain: number): At {
    const m = i % 2 ? null : bar.line[i >> 1] ?? null
    return { t, i, sec, bar, m, len: m === null ? 0 : held(bar.line, i >> 1) * 2 * sec, k, cents, gain }
  }
  /** Who has just come: he runs up to his first note. */
  function hello(h: Heard, t: number, sec: number) {
    const bar = BARS[Math.min(h.got, h.of - 1) - 1] ?? LAST
    ;[0, 1, 2, 3].forEach((n) => sing(mx, 'glock', bar.chord[n % 3]! + (n > 2 ? 12 : 0), t + n * sec * 0.55, { gain: 0.34 + 0.06 * n, pan: 0.1 + 0.08 * n, weight: 1.2 }))
    if (h.got > 1) beat(mx, 'clap', t, 0.5, { pan: -0.2 })
  }
  return {
    pace: () => 0,
    step() {},
    look(t, m) {
      const { line: h, tick = 0 } = m
      if (!h?.got) return
      const each = sixteenth(h.got), sec = each / 60
      if (h.won) return end(h, tick, t)
      const start = h.off ? -h.off : h.came
      if (h.off) {
        if (gone) return
        const u = (tick - h.off) / 60 / STOPS
        if (start !== from) (from = start), (done = 0), mx.wind(t, 'band', 0.6)
        if (u >= 1) return void ((gone = true), mx.quiet(t, 'band'))
        // Slower and slower, and lower and lower: where it was when it began to stop, and how far it has got since.
        const was = Math.floor((h.off - h.came) / each)
        const n = Math.floor(((STOPS * 60) / each) * (u - (u * u) / 2))
        for (; done < n; done++) {
          const k = was + done + 1, p = (((h.got - 1) * BAR + k) % (h.got * BAR))
          joins(h, at(BARS[Math.floor(p / BAR)]!, p % BAR, t, sec / (1 - u * 0.9), k, 1200 * Math.log2(1 - 0.86 * u), 1.4 - 0.75 * u), Math.min(h.got, 4))
        }
        return
      }
      gone = false
      if (start !== from) {
        from = start
        done = -1
        mx.quiet(t, 'band')
        hello(h, t, sec)
      }
      const n = Math.floor((tick - h.came) / each)
      if (n - done > 6) done = n - 1
      for (; done < n;) {
        done++
        const p = ((h.got - 1) * BAR + done) % (h.got * BAR)
        // It has gone round often enough: they play more softly, and some of them only listen.
        const waits = done > Math.max(6, h.got * 3) * BAR
        joins(h, at(BARS[Math.floor(p / BAR)]!, p % BAR, Math.max(t - 0.02, t - (tick - h.came - done * each) / 60), sec, done, 0, waits ? 0.9 : 1.2 + 0.05 * h.got), waits ? Math.min(3, h.got) : h.got)
      }
    },
    fall() {},
    hush: (t) => {
      from = NaN
      mx.quiet(t, 'band')
    },
  }
  /** The last bar, everybody; it takes its time towards the end of it; and the chord. */
  function end(h: Heard, tick: number, t: number) {
    if (from !== h.won + 0.5) {
      from = h.won + 0.5
      done = -1
      mx.quiet(t, 'band')
      beat(mx, 'cymbal', t, 0.8, { pan: 0.1 })
    }
    const when = (n: number) => n * 7.5 + 0.11 * n * n
    while (done < 17 && when(done + 1) <= tick - h.won) {
      done++
      const sec = (when(done + 1) - when(done)) / 60
      if (done < BAR) {
        const a = at(LAST, done, t, sec, done, 0, 1.5)
        joins(h, a, 9)
        low('tuba', -12, 0.7)(mx, a)
        if (done >= 12) beat(mx, 'snare', t, 0.3 + 0.12 * (done - 12), { pan: -0.1 })
      } else if (done === BAR) {
        beat(mx, 'cymbal', t, 1, { pan: -0.1 })
        beat(mx, 'kick', t, 1)
        for (const [who, n, gain, pan] of [['bass', 36, 1.1, 0], ['tuba', 36, 0.8, 0.1], ['trumpet', 64, 0.5, -0.3], ['trumpet', 67, 0.5, 0.3], ['strings', 60, 0.7, -0.2], ['strings', 64, 0.7, 0.2], ['glock', 84, 0.5, 0.3],
          [h.voice === 'exit' ? 'vibes' : 'harmonica', 72, 1, 0]] as const) sing(mx, who, n, t, { len: 2.4, gain, pan, weight: 2 })
        for (const n of [0, 1, 2, 3, 4, 5]) sing(mx, 'banjo', [60, 64, 67, 72, 76, 79][n]!, t + 0.03 * n, { gain: 0.4, pan: 0.3 * clamp(n / 5) })
      } else beat(mx, 'kick', t, 0.6)
    }
  }
}
