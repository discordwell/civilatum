import type { Line } from '../../../roll/music'
import { clamp } from '../../land/noise'
import { chance, mod, sing, type Band, type Mood, type Sung } from '../band'
import type { Drum } from '../kit'
import type { Mixer } from '../mixer'
import { note, stroke, type PlayerId } from '../players'
import { below, CHORD, fifthOf, SONGS, type Chord, type Song, type SongId } from '../songs'
import { BAR, held } from '../tune'

// The tune on the alp. It is his, the one the wheel has always cranked (../crank.ts), and there it is played by whoever lives there on whatever they have: a zither alone at first, and with every bell that has rung one more joins in (PARTS). When he stops it stops. Over nothing there is only the wind.
// And once, when the great bell has rung, all of them play it by themselves, slowly, for everybody (SLOW).

const _ = null
/** What is yodelled over the first eight bars: from the chest up into the head and back, on nothing but the notes of the chord. */
const YODEL: readonly Line[] = [
  [67, 76, _, 72, _, 76, 79, _], [67, 74, _, 71, _, 74, 79, _], [69, 76, _, 72, _, 76, 81, _], [67, 77, _, 74, _, 71, 74, _],
  [69, 77, _, 72, _, 77, 81, _], [67, 76, _, 72, _, 76, 79, _], [69, 77, _, 74, _, 77, 79, 83], [84, _, 79, 76, 72, _, _, _],
]
/** What of it is played, eight bars at a time; `null` is eight bars of the place itself. It is never far away for long, and never there so long that one would like it to stop. */
const ROUNDS: readonly (readonly (SongId | null)[])[] = [
  ['A', null, 'A2', 'B', null, null], ['C', null, 'A', null, 'B', 'A2', null, null], ['A', 'B', null, null, 'D', null], ['B', null, 'A2', null, 'C', 'A', null, null],
]
/** Where the second half of a beat begins: they lean on it a little, as people do who dance in heavy shoes. */
const SWING = 0.56
/** When they play by themselves: seconds after the great bell at which it begins (the twelve have answered, and he sets out for home: games/alp/evening.ts), sixteenths a second, what is played then and what at home; and how long nobody plays afterwards. */
const SLOW = { after: 16.5, pace: 4.7, great: ['A', 'B', 'A2'] as readonly SongId[], home: ['A', 'B'] as readonly SongId[], still: 14 } as const

/** One sixteenth, and all that somebody has to know who plays it. */
interface At {
  k: number; i: number; t: number; sec: number
  /** Which bar of the eight, and its chords. */
  n: number; song: Song; c: Chord; next: Chord
  /** The note of the tune that begins here, and how long it is held. */
  m: number | null; len: number
  /** Who has it. */
  lead: Lead
  bells: number
  /** How loud all of it is, and how much the pitch gives when he is about to go over. */
  soft: number; cents: number
  floats: boolean
}
type Lead = 'zither' | 'squeeze' | 'fiddle' | 'yodel'
type Part = (mx: Mixer, a: At) => void
/** Nobody is quite in time, and nobody plays two notes alike. */
const plays = (mx: Mixer, a: At, who: PlayerId, m: number, how: Sung & { gain: number }, dice = 1): void =>
  void sing(mx, who, m, a.t + 0.007 * chance(a.k, dice), { fade: 0.03, ...how, cents: a.cents + (how.cents ?? 0), gain: how.gain * a.soft * (0.88 + 0.24 * chance(a.k, dice + 1)) })
const hits = (mx: Mixer, a: At, d: Drum, hard: number, gain: number, pan: number): void =>
  void mx.play(stroke(d, hard * (0.85 + 0.3 * chance(a.k, 31)), a.k), a.t + 0.005 * chance(a.k, 32), { kind: 'band', gain: gain * a.soft * (0.85 + 0.3 * chance(a.k, 33)), pan, weight: 0.4 })
/** Plucked, a string rings as long as nobody touches it. */
const rings = (a: At, least = 0.9): number => Math.max(least, a.len * 1.15)
const line = (a: At, of: readonly Line[]): number | null => (a.i % 2 ? null : of[a.n]![a.i >> 1] ?? null)
const lasts = (a: At, of: readonly Line[]): number => held(of[a.n]!, a.i >> 1) * 2 * a.sec

/** Who joins in, in this order: the first is there from the beginning, and each bell brings the next one. */
const PARTS: readonly Part[] = [
  // Whoever begins: the tune, one string at a time, and his thumb goes to the low ones now and then.
  (mx, a) => {
    if (a.lead === 'zither' && a.m !== null) plays(mx, a, 'zither', a.m - 12, { len: rings(a), gain: a.i % 8 ? 1 : 1.12, pan: -0.12, weight: 2 })
    if (a.i === 0 && a.bells < 1) plays(mx, a, 'zither', a.c.root + 12, { len: 1.6, gain: 0.66, pan: -0.2, weight: 1 }, 5)
  },
  // A big fiddle, and one finger.
  (mx, a) => {
    if (a.floats) return
    if (a.i === 0) plays(mx, a, 'upright', a.c.root, { len: a.sec * 3.6, gain: 0.95, weight: 1.3 }, 7)
    if (a.i === 8) plays(mx, a, 'upright', fifthOf(a.c), { len: a.sec * 3.4, gain: 0.82, weight: 1.2 }, 7)
    if (a.i === 14 && a.next.root !== a.c.root && a.bells > 5) plays(mx, a, 'upright', a.next.root + (a.next.root > a.c.root ? -1 : 2), { len: a.sec * 1.7, gain: 0.55, weight: 0.8 }, 7)
  },
  // The other hand of the zither: the chord, after the beat, never all of it at once; and where somebody else has the tune, one string after the other.
  (mx, a) => {
    if (a.lead === 'zither') { if (a.i === 4 || a.i === 12) for (const [j, x] of a.c.tones.entries()) plays(mx, { ...a, t: a.t + 0.016 * j }, 'zither', x, { len: 0.7, gain: 0.34, pan: -0.26, weight: 0.5 }, 9 + j) }
    else if (a.i % 2 === 0) plays(mx, a, 'zither', [a.c.tones[0]!, a.c.tones[1]!, a.c.tones[2]!, a.c.tones[0]! + 12][[0, 1, 2, 3, 2, 1, 2, 1][a.i >> 1]!]!, { len: 1, gain: 0.36 * (a.i % 8 ? 0.85 : 1.1), pan: -0.3, weight: 0.5 }, 9)
  },
  // The small box with buttons: only what its left hand does, short, on two and four.
  (mx, a) => { if (a.i === 4 || a.i === 12 || (a.i === 14 && a.bells > 8 && chance(a.k, 12) < 0.4)) for (const x of a.c.tones) plays(mx, a, 'squeeze', x, { len: a.sec * 1.35, gain: 0.2, pan: 0.3, fade: 0.015, weight: 0.4 }, 13) },
  // And now its right hand: the tune.
  (mx, a) => { if (a.lead === 'squeeze' && a.m !== null) plays(mx, a, 'squeeze', a.m, { len: Math.min(1.2, a.len * 0.94), gain: 0.86 * (a.i % 8 ? 0.95 : 1.06), pan: 0.16, weight: 2 }, 15) },
  // Nobody up there sings alone: a third under it, or a sixth.
  (mx, a) => {
    if (a.m === null || a.lead === 'yodel') return
    const under = below(a.m, a.c)
    if (a.lead === 'squeeze') plays(mx, a, 'squeeze', under, { len: Math.min(1.2, a.len * 0.9), gain: 0.5, pan: 0.26, weight: 1 }, 17)
    else plays(mx, a, 'zither', under - (a.lead === 'zither' ? 12 : 0), { len: rings(a), gain: 0.5, pan: -0.2, weight: 1 }, 17)
  },
  // The fiddle has long notes first, and is glad when it is asked for more.
  (mx, a) => {
    if (a.lead === 'fiddle') { if (a.m !== null) plays(mx, a, 'fiddle', a.m, { len: Math.min(1.25, a.len * 0.97), gain: 0.95, pan: -0.34, weight: 2 }, 19); return }
    const m = line(a, a.song.under)
    if (m !== null) plays(mx, a, 'fiddle', m + 12 > 76 ? m : m + 12, { len: Math.min(1.25, lasts(a, a.song.under) * 0.97), gain: 0.42, pan: -0.34, weight: 0.7 }, 19)
  },
  // Two shoes on a wooden floor, and hands that slap whatever there is to slap: knees, mostly.
  (mx, a) => {
    if (a.floats) return
    if (a.i === 0 || a.i === 8) hits(mx, a, 'thud', 0.5, 0.62, 0)
    if (a.i === 4 || a.i === 12) hits(mx, a, 'hands', 0.45, 0.46, 0.2)
    if (a.n % 4 === 3 && a.i > 9 && a.i % 2) hits(mx, a, 'hands', 0.3, 0.4, a.i % 4 === 1 ? -0.2 : 0.3)
  },
  // Somebody opens his mouth, on nothing at all; and where he has nothing to do he only holds a note.
  (mx, a) => {
    if (a.lead !== 'yodel') { const m = a.n % 4 === 3 ? line(a, YODEL) : null; if (m !== null && a.i > 7) plays(mx, a, 'yodel', m, { len: Math.min(1.1, lasts(a, YODEL) * 0.95), gain: 0.4, pan: 0.42, weight: 0.8, send: 0.3 }, 23); return }
    if (a.m !== null) plays(mx, a, 'yodel', a.m, { len: Math.min(1.2, a.len * 0.97), gain: 0.92, pan: 0.3, weight: 2, send: 0.25 }, 23)
  },
  // A second fiddle, that only knows two strokes, both of them short.
  (mx, a) => { if (a.i % 8 === 4 || a.i % 8 === 6) for (const x of [a.c.tones[1]!, a.c.tones[2]!]) plays(mx, a, 'fiddle', x, { len: a.sec * 0.95, gain: a.i % 8 === 4 ? 0.24 : 0.15, pan: -0.46, fade: 0.02, weight: 0.35 }, 25) },
  // And whoever has answered him all his life, from the next alp, a sixth above.
  (mx, a) => {
    if (a.lead === 'yodel' && a.m !== null && a.n > 1) plays(mx, a, 'yodeler', below(a.m, a.c), { len: Math.min(1.2, a.len * 0.97), gain: 0.62, pan: -0.36, weight: 1.4, send: 0.4 }, 27)
    else if (a.lead !== 'yodel' && a.n % 4 === 3 && a.i > 7) { const m = line(a, YODEL); if (m !== null) plays(mx, a, 'yodeler', below(m, a.c), { len: Math.min(1.1, lasts(a, YODEL) * 0.95), gain: 0.3, pan: -0.4, weight: 0.6, send: 0.4 }, 27) }
  },
  // High up on the zither, so fast that it only shines.
  (mx, a) => { if (a.n % 2 && a.i % 2 === 0 && a.i > 3) plays(mx, a, 'zither', a.c.tones[(a.i >> 1) % 3]! + 12, { len: 0.8, gain: 0.26, pan: 0.05, weight: 0.4 }, 29) },
  // The whole valley: the longest of them all has found the root of the chord.
  (mx, a) => { if (a.i === 0 && a.n % 2 === 0) plays(mx, a, 'alphorn', a.c.root + 12, { len: Math.min(2.3, a.sec * 14), gain: 0.5, pan: 0, fade: 0.12, weight: 1, send: 0.5 }, 35) },
]
/** Who can have the tune when so many bells have rung. Whoever has only just come has it first. */
const LEADS: readonly (readonly [from: number, who: Lead])[] = [[0, 'zither'], [4, 'squeeze'], [6, 'fiddle'], [8, 'yodel']]

/** The notes that are in four metres of spruce, by the number of its overtone. The seventh is flat and the eleventh lies between two keys, and whoever grew up there knows no other. */
const inTheWood = (n: number): { m: number; cents: number } => { const exact = 36 + 12 * Math.log2(n), m = Math.round(exact); return { m, cents: (exact - m) * 100 } }
/** What it says over the valley in the evening: overtone, and how long. */
const CALLS: readonly (readonly (readonly [overtone: number, sec: number])[])[] = [
  [[6, 0.9], [8, 1.5], [9, 0.5], [10, 1.9], [8, 2.2]], [[8, 0.6], [10, 0.6], [12, 2], [11, 0.7], [10, 0.7], [9, 1.2], [8, 2.3]], [[4, 1.6], [6, 1.2], [8, 0.7], [7, 0.8], [6, 2.3]], [[12, 1.4], [10, 0.7], [8, 0.7], [6, 1.2], [8, 2.4]],
]

export function alpBand(mx: Mixer, seed = 0): Band {
  let on: Chord | null = null
  /** They play by themselves: from which tick on, since which sixteenth, which songs, and until which tick nobody plays when that is over. By ticks: in a pause nothing goes on. */
  let slow: { at: number; k: number | null; songs: readonly SongId[]; over: number } | null = null
  let came = false
  /** The next time somebody blows the horn, on the audio clock. */
  let horn = -1
  let was: Lead = 'zither'
  let [eight, lead, rests] = [NaN, 'zither' as Lead, false]
  let song: Song | null = SONGS.A
  let bells = 0

  /** The `n`th eight bars since he set out: what is played, and by whom. */
  function decide(n: number): void {
    // The wheel begins two beats before the next eight bars (../crank.ts): the first whole ones are number 1. From round to round, the first one always first.
    let left = mod(n - 1, 4096), r = 0
    for (;; r++) { const round = ROUNDS[r ? Math.floor(chance(r + seed * 31, 41) * ROUNDS.length) : 0]!; if (left < round.length) { const id = round[left]!; rests = id === null; song = id ? SONGS[id] : null; break } left -= round.length }
    const can = LEADS.filter(([from]) => bells >= from).map(([, who]) => who)
    lead = can[Math.floor(chance(n + seed * 17, 42) * can.length)]!
    if (lead === was) lead = can[(can.indexOf(lead) + 1) % can.length]!
    if (song === SONGS.C && lead === 'yodel') lead = 'fiddle'
    was = lead
  }
  /** `many`: so many parts of it; `bars` since this song began. */
  function play(song: Song, lead: Lead, n: number, a: Pick<At, 'k' | 'i' | 't' | 'sec' | 'soft' | 'cents' | 'floats'>, many: number): void {
    const chords = song.chords[n]!, tune = lead === 'yodel' && song === SONGS.A ? YODEL : song.line
    const c = CHORD[chords[a.i < 8 ? 0 : 1]], next = CHORD[a.i < 8 ? chords[1] : song.chords[(n + 1) % 8]![0]]
    on = c
    const m = a.i % 2 ? null : tune[n]![a.i >> 1] ?? null, at: At = { ...a, n, song, c, next, m, len: m === null ? 0 : held(tune[n]!, a.i >> 1) * 2 * a.sec, lead, bells: many }
    for (let j = 0; j <= many && j < PARTS.length; j++) PARTS[j]!(mx, at)
  }
  const swung = (i: number, t: number, sec: number): number => { const b = i % 4; return t + sec * 4 * (b < 2 ? (b / 2) * SWING - b / 4 : SWING + ((b - 2) / 2) * (1 - SWING) - b / 4) }

  return {
    pace: () => (slow && slow.over < 0 ? SLOW.pace : null),
    keys: () => on?.tones ?? null,
    // Whoever rings it again while they play for it has them go on.
    great(tick) { if (!slow || slow.over >= 0 || slow.songs === SLOW.home) slow = { at: tick + SLOW.after * 60, k: null, songs: SLOW.great, over: -1 } },
    step({ k, t: straight, sec }, m) {
      bells = m.bells ?? 0
      if (slow) {
        // Nobody cranks it now: they play, and he may listen.
        if (slow.over >= 0) return
        else {
          if ((m.tick ?? 0) < slow.at) return
          slow.k ??= k
          const j = k - slow.k, bar = Math.floor(j / BAR), i = mod(j, BAR), n = bar % 8, id = slow.songs[Math.floor(bar / 8)]
          if (!id) return void (slow.over = (m.tick ?? 0) + SLOW.still * 60)
          // One after the other they come in, a bar apart; in the last bars it gets slower still, by itself, because nobody wants it to end.
          const last = bar >= slow.songs.length * 8 - 1, many = slow.songs === SLOW.home ? 12 : Math.min(12, Math.floor(1 + bar * 1.4))
          if (last && i > 8) return
          return play(SONGS[id], slow.songs === SLOW.home ? (bar < 8 ? 'yodel' : 'squeeze') : bar < 8 ? (bar < 4 ? 'zither' : 'squeeze') : bar < 16 ? 'yodel' : 'fiddle', n, { k: j, i, t: swung(i, straight, sec), sec, soft: 0.95 + 0.02 * bar, cents: 0, floats: false }, many)
        }
      }
      const bar = Math.floor(k / BAR), i = mod(k, BAR), now = Math.floor(bar / 8)
      if (now !== eight) decide((eight = now))
      if (!song || rests || m.sung) return
      // The nearer he is to going over the fewer of them go on, and over nothing nobody does.
      const thin = clamp(Math.max((m.danger - 0.35) / 0.35, (m.drop ?? 0) * 1.25)), night = m.night
      if (thin > 0.94) return
      const eager = clamp((m.speed - 1.2) / 4), many = Math.round(bells * (1 - thin) * (0.55 + 0.45 * eager) * (1 - 0.6 * clamp((night - 0.3) / 0.7)))
      play(song, night > 0.6 ? 'zither' : lead, mod(bar, 8), {
        k, i, t: swung(i, straight, sec), sec, floats: m.air > 0.12, soft: 0.82 * (0.8 + 0.2 * eager) * (1 - 0.75 * thin) * (1 - 0.3 * night) * (bells < 3 ? 1.12 : 1),
        cents: m.danger ** 2 * 38 * Math.sin(straight * 17) - 18 * m.danger * Math.sign(m.lean),
      }, many)
    },
    look(t, m) {
      const tick = m.tick ?? 0
      if (slow && ((slow.over >= 0 && tick >= slow.over) || tick < slow.at - SLOW.after * 60)) slow = null
      // He is home, and they all are there: whatever they were at, now it is this, once.
      if (m.plays && !came) mx.wind(t, 'band', 0.9), (slow = { at: tick + 50, k: null, songs: SLOW.home, over: -1 })
      came = !!m.plays
      // In the evening, when it is quiet, somebody far away blows into his piece of wood, and waits for what the mountains say.
      const evening = clamp((m.hour ?? 0) / 0.08 - 6.3) * (1 - clamp((m.hour ?? 0) / 0.08 - 10)), quiet = rests || !song || (m.stood ?? 0) > 1.5
      if (!evening || slow) return void (horn = -1)
      if (horn < 0) horn = t + 3
      if (t < horn || !quiet) return
      const call = CALLS[Math.floor(chance(Math.floor(t), 51) * CALLS.length)]!
      let at = t + 0.1
      for (const [n, sec] of call) { const x = inTheWood(n); sing(mx, 'alphorn', x.m, at, { len: sec * 0.94, cents: x.cents, gain: 0.55 * evening, pan: -0.35, low: 1500, fade: 0.09, send: 0.7, echo: 0.8, kind: 'air', weight: 1.2 }); at += sec }
      horn = at + 14 + 16 * chance(Math.floor(t), 52)
    },
    fall(t) {
      if (slow) return
      // The bellows falls shut, and it takes everybody with it.
      mx.wind(t, 'band', 0.45)
    },
    hush(t) { mx.quiet(t, 'band') },
  }
}

/** All they may want, the first first, for whoever makes it beforehand (../kitchen.worker.ts). */
export function* pantry(): Generator<() => void> {
  const songs = Object.values(SONGS), notes = (of: readonly (readonly Line[])[]): number[] => [...new Set(of.flat(2).filter((m): m is number => m !== null))]
  const tune = notes(songs.map((s) => s.line)), first = notes([SONGS.A.line, SONGS.A2.line]), chords = [...new Set(songs.flatMap((s) => s.chords.flat()))].map((id) => CHORD[id]), tones = [...new Set(chords.flatMap((c) => c.tones))]
  const all = (who: PlayerId, list: readonly number[]) => () => { for (const m of list) note(who, m) }
  const under = [...new Set(songs.flatMap((s) => s.line.flatMap((l, n) => l.flatMap((m, e) => (m === null ? [] : [below(m, CHORD[s.chords[n]![e < 4 ? 0 : 1]])])))))]
  yield all('zither', first.map((m) => m - 12))
  yield all('zither', [...new Set(chords.map((c) => c.root + 12))])
  yield all('zither', tune.map((m) => m - 12))
  yield () => { for (const c of chords) for (let r = c.root - 1; r <= c.root + 7; r++) note('upright', r) }
  yield all('zither', [...tones, ...tones.map((m) => m + 12)])
  yield all('squeeze', [...tones, ...tune])
  yield all('squeeze', under)
  yield all('zither', under.map((m) => m - 12))
  yield all('fiddle', [...tune, ...tones])
  yield all('fiddle', notes(songs.map((s) => s.under)).flatMap((m) => [m, m + 12]))
  yield () => { for (let n = 0; n < 3; n++) for (const h of [0.2, 0.55]) (stroke('hands', h, n), stroke('thud', h, n)) }
  yield all('yodel', [...notes([YODEL]), ...tune])
  yield all('yodeler', [...new Set([...under, ...YODEL.flatMap((l, n) => l.flatMap((m, e) => (m === null ? [] : [below(m, CHORD[SONGS.A.chords[n]![e < 4 ? 0 : 1]])])))])])
  yield all('alphorn', [...new Set([...chords.map((c) => c.root + 12), ...CALLS.flat().map(([n]) => inTheWood(n).m)])])
}
