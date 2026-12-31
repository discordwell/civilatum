import { clamp } from '../../deadwatch/ending/mesh'
import { chance, GUESTS, mod, sing, type Band, type Beat, type Guest, type Mood } from './band'
import type { Drum } from './kit'
import type { Mixer, Voice } from './mixer'
import { chucked, note, stroke, strummed, type PlayerId } from './players'
import { below, CHORD, fifthOf, SONGS, type Chord, type SongId } from './songs'
import { BAR, held } from './tune'

// The band of Big Cheese. The wheel conducts: the thunk of the missing wedge is always on a beat, and the faster he rolls the
// more of them play. They have eight bars at a time and decide anew who is in front, so that no minute comes twice; every place
// has them play as people play there. About to go over he hears only what is thin and high, down he hears nothing, saved
// he hears everybody. Now and then they stop, and one hears the cheese.

/** Who is in front, who stands beside him, and how they play. */
export interface Plan { song: SongId; lead: PlayerId; second: PlayerId | null; back: PlayerId; under: PlayerId; shine: PlayerId | null; full: number }
type Feel = 'road' | Guest

/** A round: seven times eight bars, and how much of the band. The first is always the first one; after that nobody knows. */
const ROUNDS: readonly (readonly (readonly [song: SongId, full: number])[])[] = [
  [['A', 1], ['A2', 2], ['B', 3], ['A2', 4], ['C', 1], ['D', 2], ['B', 3]],
  [['C', 1], ['A', 2], ['B', 3], ['A', 4], ['D', 2], ['A2', 1], ['B', 4]],
  [['B', 1], ['A2', 3], ['B', 4], ['C', 1], ['A', 2], ['D', 1], ['A2', 3]],
]
const LONG = 7
/** Bars they play before they go for a drink, whatever becomes of him meanwhile, and bars they stay: then one hears the wheel, and somebody who plays to himself, and is
 * glad when they are back. Where good things happen all the time that is as soon as nothing wonderful has happened for a moment. */
const THIRST = 22
const DRINK = 8
/** Bars all of them play because something was wonderful. */
const GLAD = 4

const LEADS: readonly PlayerId[] = ['pipes', 'nylon', 'whistler', 'marimba', 'clarinet', 'nylon', 'accordion', 'marimba']
const HOME: Record<Guest, readonly PlayerId[]> = {
  plate: ['marimba', 'celesta', 'pizz', 'nylon'], trail: ['harmonica', 'banjo', 'whistler', 'nylon'], rally: ['trumpet', 'pipes', 'clarinet'], coast: ['pan', 'nylon', 'whistler'], flips: ['surf', 'pipes', 'surf'], exit: ['vibes', 'nylon', 'clarinet', 'nylon'],
}
/** Below the tune as it is written, in half tones: where each of them feels at home. */
const DOWN: Partial<Record<PlayerId, number>> = { clarinet: 12, nylon: 12, accordion: 12, kazoo: 12, harmonica: 12, trumpet: 12, surf: 24, banjo: 12, trombone: 24, hum: 24, bows: 12, marimba: 12, vibes: 12 }
/** How loud each stands in front, and where he stands. */
const FRONT: Partial<Record<PlayerId, readonly [gain: number, pan: number]>> = {
  pipes: [0.95, -0.1], whistler: [0.9, 0.12], clarinet: [1.05, -0.15], nylon: [1.15, 0.16], marimba: [1.25, 0.2], accordion: [1, -0.2], kazoo: [0.8, -0.2], celesta: [1.1, 0.2], harmonica: [1, -0.25], banjo: [1.1, 0.25],
  pizz: [1.2, 0.1], trumpet: [0.8, 0.2], pan: [1.1, 0.2], surf: [0.8, 0.22], vibes: [1.15, -0.2],
}
/** How hard they play when there are so few of them, 0 to 4. */
const SOFT = [0.8, 0.72, 0.84, 1, 1.1] as const
const plucks = (id: PlayerId): boolean => ['nylon', 'marimba', 'celesta', 'glock', 'banjo', 'pan', 'vibes', 'pizz'].includes(id)
/** Swing: where the second half of a beat begins. */
const SWING: Record<Feel, number> = { road: 0.575, plate: 0.55, trail: 0.63, rally: 0.53, coast: 0.51, flips: 0.52, exit: 0.6 }

/** What the drummer does in a bar, by sixteenths: which, how hard, from how much of the band on. */
type Pattern = readonly (readonly [drum: Drum, at: readonly number[], hard: number, gain: number, from: number, pan?: number])[]
const two: Pattern = [
  ['thud', [0, 8], 0.6, 0.95, 1], ['swat', [4, 12], 0.55, 0.8, 1.6, -0.08], ['seeds', [2, 6, 10, 14], 0.7, 0.8, 1, 0.35], ['seeds', [0, 4, 8, 12], 0.3, 0.45, 2, 0.35],
  ['chick', [4, 12], 0.5, 0.55, 2.4, -0.3], ['jingle', [4, 12], 0.5, 0.65, 3, 0.4], ['hands', [4, 12], 0.6, 0.6, 3.6, -0.2], ['thud', [14], 0.3, 0.5, 2.6],
]
const DRUMS: Record<Feel, Pattern> = {
  road: two,
  plate: [['thud', [0, 8], 0.6, 0.95, 1], ['hands', [4, 12], 0.6, 0.72, 1.4, 0.18], ['block', [2, 7, 10, 14], 0.5, 0.5, 1.2, -0.32], ['chip', [3, 11], 0.4, 0.4, 2, -0.32], ['chick', [2, 6, 10, 14], 0.4, 0.55, 2.4, 0.3], ['swat', [4, 12], 0.5, 0.5, 3, -0.08], ['hands', [15], 0.3, 0.35, 2.6, 0.18]],
  // A train goes by.
  trail: [['thud', [0, 8], 0.55, 0.95, 1], ['swat', [2, 3, 6, 7, 10, 11, 14, 15], 0.2, 0.62, 1.4, -0.08], ['swat', [4, 12], 0.7, 0.85, 1.4, -0.08], ['rim', [6, 14], 0.5, 0.5, 2, 0.25], ['jingle', [4, 12], 0.4, 0.55, 2.6, 0.4], ['hands', [4, 12], 0.5, 0.45, 3.4, 0.2]],
  rally: [['thud', [0, 8], 0.8, 1.1, 1], ['swat', [4, 12], 0.9, 0.85, 1, -0.1], ['swat', [6, 7, 14, 15], 0.3, 0.5, 1.6, -0.1], ['swat', [2, 10], 0.3, 0.45, 2, -0.1], ['splash', [4, 12], 0.5, 0.5, 2.6, 0.3], ['jingle', [2, 6, 10, 14], 0.3, 0.4, 3, 0.35]],
  coast: [['thud', [0, 6, 8, 14], 0.45, 0.8, 1], ['rim', [0, 6, 12], 0.5, 0.75, 1, -0.25], ['seeds', [0, 2, 4, 6, 8, 10, 12, 14], 0.4, 0.66, 1, 0.35], ['seeds', [3, 7, 11, 15], 0.2, 0.36, 2, 0.35], ['chick', [4, 12], 0.4, 0.5, 2.4, -0.3], ['tom', [14], 0.4, 0.4, 2.8, 0.15], ['ting', [4], 0.5, 0.4, 3, 0.45]],
  flips: [['thud', [0, 8, 10], 0.7, 0.85, 1], ['swat', [4, 12, 14], 0.9, 0.9, 1, -0.08], ['ping', [0, 2, 4, 6, 8, 10, 12, 14], 0.6, 0.62, 1.4, 0.3], ['tom', [6, 7], 0.6, 0.55, 2.4, 0.2], ['hands', [4, 12, 14], 0.7, 0.55, 3, -0.2]],
  exit: [['thud', [0, 10], 0.5, 0.9, 1], ['rim', [8], 0.6, 0.85, 1, -0.2], ['chick', [2, 6, 10, 14], 0.4, 0.5, 1.4, 0.3], ['ping', [0, 4, 8, 12], 0.4, 0.42, 2, 0.35], ['swat', [8], 0.5, 0.6, 2.4, -0.08], ['seeds', [2, 6, 10, 14], 0.4, 0.5, 2.8, -0.35]],
}

/** `wish`: for whoever wants to hear one of them alone. */
export function combo(desk: Mixer, seed = 0, wish: Partial<Plan> = {}): Band {
  let soft = 1
  const mx: Mixer = { ...desk, play: (w, t, how = {}) => desk.play(w, t, { ...how, gain: (how.gain ?? 1) * soft }) }
  let plan: Plan | null = null
  let feel: Feel = 'road'
  let section = NaN
  /** How much of the band there is now, 0 to 4, and until which bar everybody plays, because something was wonderful. */
  let full = 1
  let glad = -1
  let bars = 0
  let alone = false
  /** Bars since they came back, or since he first heard them; and how many more they stay away. */
  let since = 0
  let away = 0
  let sky = false
  let rolled = 0
  let was: PlayerId = 'clarinet'
  let on: Chord | null = null
  /** Sixteenths they are ahead of the wheel's own count: on the road that sings they are where the road is in the tune. */
  let shift = 0

  const pick = <T,>(list: readonly T[], k: number, what: number): T => list[Math.floor(chance(k + seed * 31, what) * list.length)]!
  /** The `n`th eight bars. */
  const eight = (n: number) => { const round = Math.floor(n / LONG); return (round < 1 ? ROUNDS[0]! : pick(ROUNDS, round, 8))[mod(n, LONG)]! }
  function decide(n: number, m: Mood): Plan {
    const [song, most] = eight(n)
    const own = feel === 'road' ? LEADS : HOME[feel]
    let front = pick(own, n, 1)
    if (front === was) front = own[(own.indexOf(front) + 1) % own.length]!
    if (song === 'C') front = pick(['clarinet', 'pizz', 'trombone'], n, 2)
    if (m.night > 0.6) front = pick(['celesta', 'whistler', 'clarinet'], n, 3)
    was = front
    const beside: PlayerId | null = song === 'B' || most > 3 ? pick(plucks(front) ? ['clarinet', 'accordion', 'whistler'] : ['marimba', 'nylon', 'pizz'], n, 4) : null
    return { song, lead: front, second: beside, back: feel === 'plate' ? 'kazoo' : pick(plucks(front) ? ['clarinet', 'pipes', 'glock'] : ['marimba', 'glock', 'pizz'], n, 5), under: pick(['bows', 'clarinet', 'accordion'], n, 6), shine: most > 2 ? pick(['glock', 'celesta'], n, 7) : null, full: most, ...wish }
  }

  function hit(d: Drum, t: number, hard: number, gain: number, k: number, pan = 0) {
    mx.play(stroke(d, hard * (0.85 + 0.3 * chance(k, 11)), k), t + 0.004 * chance(k, 12), { kind: 'band', gain: gain * (0.86 + 0.28 * chance(k, 13)), pan, weight: d === 'thud' || d === 'swat' ? 0.9 : 0.4 })
  }
  const say = (who: PlayerId, n: number, t: number, len: number, gain: number, pan: number, k: number, weight = 0.7, cents = 0): Voice | null =>
    sing(mx, who, n - (DOWN[who] ?? 0), t + 0.005 * chance(k, 14), { len: plucks(who) ? Math.max(0.3, len) : len, gain: gain * (0.9 + 0.2 * chance(k, 15)), pan, cents, fade: plucks(who) ? 0.05 : 0.022, weight })

  /** Who plays the chords, and how. */
  function comp(c: Chord, i: number, t: number, sec: number, k: number, much: number) {
    const strum = (up: boolean, gain: number, len: number) => mx.play(strummed(c.uke, up, k), t, { kind: 'band', gain: gain * much, pan: 0.28, hold: len, fade: 0.03, weight: 0.5 })
    const chop = (who: PlayerId, gain: number, len: number, pan = -0.25) => { for (const n of c.tones) sing(mx, who, n + 12 - (who === 'trumpet' ? 12 : 0), t, { len, gain: gain * much, pan, fade: 0.015, weight: 0.35 }) }
    switch (feel) {
      case 'coast':
        if (i === 0 || i === 6 || i === 10) strum(false, i ? 0.6 : 0.75, sec * 3.4)
        if (i === 3 || i === 13) strum(true, 0.5, sec * 2)
        return
      case 'trail':
        // It rolls over the strings, three and three and two.
        if (i % 2 === 0 || i % 4 === 3) sing(mx, 'banjo', [c.tones[0]! + 12, c.tones[1]! + 12, c.tones[2]! + 12, c.tones[1]! + 12][[0, 1, 2, 3, 0, 2, 1, 3][(i >> 1) % 8]!]!, t, { gain: 0.36 * much * (i % 8 ? 0.8 : 1), pan: 0.32, weight: 0.4 })
        if (i === 4 || i === 12) strum(false, 0.5, sec * 1.4)
        return
      case 'rally':
        // Oom he has; this is pah.
        if (i % 8 === 4) chop('accordion', 0.3, sec * 1.5, 0.28), strum(false, 0.4, sec * 1.3)
        if (i % 16 === 14 && chance(k) < 0.5) chop('accordion', 0.2, sec, 0.28)
        return
      case 'flips':
        if (i % 4 === 2) for (const n of c.tones) sing(mx, 'surf', n, t, { len: sec * 0.9, gain: 0.13 * much, pan: -0.32, take: i % 3, weight: 0.35 })
        return
      case 'exit':
        if (i === 0 || i === 6) strum(i === 6, 0.5, sec * 5)
        if (i === 11) mx.play(chucked(k), t, { kind: 'band', gain: 0.6 * much, pan: 0.28, weight: 0.3 })
        return
      default:
        if (i === 4 || i === 12) strum(false, 0.85, sec * (full > 2 ? 1.7 : 2.4))
        if (i === 6 || i === 14) strum(true, 0.62, sec * 1.6)
        if (i === 10 && full > 1.5) strum(true, 0.55, sec * 1.5)
        if (i === 0 || i === 8) mx.play(chucked(k), t, { kind: 'band', gain: 0.55 * much, pan: 0.28, weight: 0.3 })
    }
  }
  function bass(c: Chord, next: Chord, i: number, t: number, sec: number, k: number, much: number) {
    const who: PlayerId = feel === 'rally' ? 'tuba' : 'upright'
    const put = (n: number, len: number, gain = 1) => sing(mx, who, n, t, { len: sec * len, gain: gain * much * (feel === 'flips' ? 0.8 : feel === 'rally' ? 0.75 : 1), fade: 0.03, weight: 1.2 })
    if (feel === 'coast') {
      if (i === 0) put(c.root, 5)
      if (i === 6) put(fifthOf(c), 1.8, 0.8)
      if (i === 8) put(fifthOf(c), 5, 0.9)
      if (i === 14) put(next.root, 1.8, 0.8)
      return
    }
    const walks = full > 2.6 && feel !== 'rally' && plan?.song !== 'C'
    if (walks) {
      // Four to the bar, and the last of them leans on the next chord.
      const line = [c.root, c.root + (c.tones.some((x) => (x - c.root) % 12 === 3) ? 3 : 4), fifthOf(c), next.root + (next.root > c.root ? -1 : next.root < c.root ? 1 : chance(k) < 0.5 ? 2 : -1)]
      if (i % 4 === 0) put(line[i >> 2]!, 3.5, i ? 0.86 : 1)
      return
    }
    if (i === 0) put(c.root, 3.4)
    if (i === 8) put(fifthOf(c), 3.2, 0.9)
    // Before the chord changes he goes there on foot.
    if (i === 12 && next.root !== c.root && full > 1.4) put(next.root + (next.root > c.root ? -3 : 3), 1.7, 0.6)
    if (i === 14 && next.root !== c.root) put(next.root + (next.root > c.root ? -1 : 2), 1.6, 0.66)
  }

  return {
    pace: () => null,
    keys: () => on?.tones ?? null,
    glad(t) {
      glad = bars + GLAD
      // Whoever was away is there at once.
      if (away) since = away = 0
      full = 4
      soft = SOFT[4]
      hit('crash', t, 1, 0.8, bars, 0.1)
      hit('thud', t, 1, 1, bars)
    },
    step({ k: count, t: straight, sec }, m) {
      if (m.sung && m.tune !== undefined) shift += mod(m.tune - shift + 64, 128) - 64
      const k = count + shift
      const bar = Math.floor(k / BAR)
      const [i, n] = [mod(k, BAR), mod(bar, 8)]
      if (i === 0) {
        bars++
        const [first] = GUESTS.map((id) => [id, m.near[id] ?? 0] as const).sort((a, b) => b[1] - a[1])
        const now: Feel = first![1] > 0.55 ? first![0] : 'road'
        if (Math.floor(bar / 8) !== section || (now !== feel && n % 2 === 0)) {
          if (now !== feel) was = 'clarinet'
          feel = now
          section = Math.floor(bar / 8)
          plan = decide(section, m)
        }
        since++
        if (away && (!--away || (m.sung && m.tune !== undefined))) since = away = 0, (glad = bars + 2), hit('crash', straight, 0.9, 0.5, k, 0.2)
        else if (!away && since > THIRST && n % 4 === 0 && bars >= glad && !m.sung) away = DRINK
        // The road has the tune; the whole band is under it, and goes on with the second half when it is through.
        if (m.sung && m.tune !== undefined) plan = { ...(plan ?? decide(section, m)), song: 'A', full: 3 }
        const eager = m.speed < 1.6 ? 0.95 : 1 + 3 * clamp((m.speed - 2.5) / 6.5)
        full = bars < glad ? 4 : Math.min(plan!.full, m.tune !== undefined && m.sung ? Math.max(2.2, eager) : eager)
        // Whoever has not rung them yet has nobody to play with him (games/alp).
        if (m.rich !== undefined) full = Math.min(full, 0.8 + 3.2 * m.rich)
        const at = Math.floor(full)
        soft = SOFT[at]! + (SOFT[Math.min(4, at + 1)]! - SOFT[at]!) * (full - at)
        // Before all of them come in, all of them stop: one stroke, and whoever has the tune is alone with the wheel.
        if (away) soft = SOFT[0]
        alone = n === 7 && !away && since < THIRST && full > 1.5 && !m.sung && bars > glad - 4 && eight(section + 1)[1] > 2
      }
      if (!plan) return
      const swing = SWING[feel]
      const beat = i % 4
      const t = straight + sec * 4 * (beat < 2 ? (beat / 2) * swing - beat / 4 : swing + ((beat - 2) / 2) * (1 - swing) - beat / 4)
      // The nearer he is to going over, the fewer of them dare to go on.
      const thin = clamp(Math.max((m.danger - 0.35) / 0.4, m.drop ?? 0))
      const much = 1 - thin
      const floats = m.air > 0.12
      const cents = m.danger ** 2 * 45 * Math.sin(straight * 17) - 20 * m.danger * Math.sign(m.lean)
      if (away) {
        // They have gone for a drink, and one of them has stayed: he plays the tune to himself, his thumb the bass, and where it takes a breath the strings between.
        // In the last bars somebody taps his foot.
        const c = CHORD[SONGS.A.chords[n]![i < 8 ? 0 : 1]], key = i % 2 === 0 && (n % 2 === 0 ? i < 12 : i > 8) ? SONGS.A.line[n]![i >> 1] : null
        on = c
        if (key !== null && key !== undefined) say(m.night > 0.6 ? 'celesta' : 'nylon', key, t, sec * 5, 0.95 * much, 0.12, k, 1.5)
        else if (i % 4 === 2 || (n % 2 && i % 4 === 0 && i)) say('nylon', c.tones[(i >> 1) % 3]! + 12, t, sec * 4, 0.42 * much, 0.05, k + 1, 0.8)
        if (i % 8 === 0) say('nylon', (i ? fifthOf(c) : c.root) + (c.root < 33 ? 36 : 24), t, sec * 7, 0.6 * much, -0.05, k + 2, 1)
        if (away <= 3 && m.night < 0.6) {
          if (i === 4 || i === 12) hit('hands', t, 0.4, 0.5 * much, k, 0.15)
          if (away <= 2 && (i === 0 || i === 8)) hit('thud', t, 0.5, 0.8 * much, k)
          if (i % 4 === 2) hit('seeds', t, 0.5, 0.6 * much, k, 0.35)
          if (away === 1 && i >= 10) hit('tom', t, 0.4 + 0.05 * i, 0.4 * much, k, 0.15)
        }
        return
      }
      const song = SONGS[plan.song]
      const chords = song.chords[n]!
      // Whoever else has the tune is somewhere else in it: one chord goes with all of it.
      const lost = m.sung && m.tune === undefined
      const c = lost ? CHORD.C : CHORD[chords[i < 8 ? 0 : 1]]
      on = c
      const next = lost ? CHORD.C : CHORD[i < 8 ? chords[1] : song.chords[(n + 1) % 8]![0]]
      // Whoever stands about hears them, but only just.
      const calm = (1 - 0.55 * m.night) * (m.speed < 1.5 ? 0.7 : 1)

      // ---- the tune
      if (i % 2 === 0) {
        const e = i >> 1
        const key = m.sung ? null : song.line[n]![e]
        const [gain, pan] = FRONT[plan.lead] ?? [1, 0]
        const who: PlayerId = thin > 0.5 ? 'celesta' : plan.lead
        if (key !== null && key !== undefined) {
          const len = Math.min(1.15, held(song.line[n]!, e) * 2 * sec)
          // Now and then he slides up to it.
          const slides = len > 4 * sec && !plucks(who) && chance(k, 21) < 0.3 ? 0.055 : 0
          if (slides) say(who, key - 2, t, slides, gain * 0.6, pan, k, 0.8)
          say(who, key, t + slides, clamp(len * 0.93 - slides, 0.08, 1.1), gain * (i % 8 ? 0.94 : 1.04), pan, k, 2, cents)
          // Whoever blows has somebody beside him who plucks the same notes: that is where they begin, and one hears a band and not a machine.
          if (!plucks(who) && much > 0.3 && !alone) say(feel === 'trail' ? 'banjo' : k % 256 < 128 ? 'pizz' : 'nylon', key, t, len, 0.5, -pan, k + 6, 0.9)
          if (plan.second && much > 0.5 && !alone) say(plan.second, below(key, c), t + 0.008, len * 0.85, 0.5 * (FRONT[plan.second]?.[0] ?? 0.9) * much, -pan - 0.12, k + 1, 0.8)
          if (plan.shine && i % 4 === 0 && full > 2.5 && much > 0.5) say(plan.shine, plan.shine === 'glock' ? key + 12 : key, t, 1, 0.5, 0.35, k + 2, 0.4)
        }
        // Somebody sings along with the road, a third under it.
        const theirs = m.sung && !lost && much > 0.5 && n > 0 ? song.line[n]![e] : null
        if (theirs !== null && theirs !== undefined) say(plan.lead, below(theirs, c), t, Math.min(1, held(song.line[n]!, e) * 2 * sec * 0.9), 0.6 * gain, -0.2, k + 9, 1)
        const answer = song.back[n]![e]
        if (answer !== null && answer !== undefined && full > 1.2 && much > 0.4 && !lost && !alone) say(plan.back, answer + (plan.back === 'glock' ? 12 : 0), t, sec * 1.8, 0.66 * calm, -0.36, k + 3, 0.5)
        const long = song.under[n]![e]
        if (long !== null && long !== undefined && full > 1.8 && !lost && !alone) say(plan.under, long + (DOWN[plan.under] ?? 0), t, Math.min(1.2, held(song.under[n]!, e) * 2 * sec * 0.96), (plan.under === 'bows' ? 0.75 : 0.45) * calm, plan.under === 'bows' ? 0 : -0.4, k + 4, 0.5)
      }
      // ---- and everybody else
      if (alone && i > 0) {
        // Round the corner, and here they are.
        if (i >= 12) hit(i % 2 ? 'swat' : 'tom', t, 0.4 + 0.14 * (i - 12), 0.6 * much, k + 5, 0.1)
      } else if (much > 0.12) {
        if (full > 0.9) comp(c, i, t, sec, k, (lost ? 0.7 : 1) * much * calm * (thin ? 0.8 : 1))
        if (!floats) bass(c, next, i, t, sec, k, much)
        if (m.night < 0.7 && !floats) for (const [d, at, hard, gain, from, pan] of DRUMS[feel]) if (full >= from && at.includes(i) && !(plan.song === 'C' && d !== 'thud' && d !== 'rim' && d !== 'seeds' && d !== 'block')) hit(d, t, hard, gain * much, k + at.length * 7, pan)
        // Round the corner into the next eight.
        if (n === 7 && i >= 12 && full > 1.8 && m.night < 0.7) hit(i % 2 ? 'swat' : 'tom', t, 0.3 + 0.12 * (i - 12), 0.5 * much, k + 5, 0.1)
        if (n === 0 && i === 0 && full > 2.4) hit('crash', t, 0.8, 0.34 * much, k, 0.25)
      } else if (i % 2 === 0) say('pizz', c.tones[(i >> 1) % 3]! + 24, t, sec, 0.5 * thin, 0.3 - 0.6 * ((i >> 1) % 2), k, 0.5)
    },
    look(t, m) {
      // In the air the ground is gone from under the band as well: no bass and no feet, only two mallets that tremble on the chord until he is down,
      // higher the higher he is. (It was a roll on the snare: nobody likes it four times a minute.)
      const flies = m.air > 0.22
      if (flies && !sky) rolled = t
      for (; flies && rolled < t + 0.03; rolled += 0.074) {
        const k = Math.round(rolled / 0.074)
        const tones = on?.tones ?? CHORD.C.tones
        sing(mx, 'marimba', tones[(k % 2) * 2]! + 12 + (m.high > 3 ? 12 : 0), rolled, { gain: 0.1 + 0.26 * clamp(m.air / 1.4), pan: k % 2 ? 0.25 : -0.25, weight: 0.4 })
      }
      sky = flies
    },
    fall(t) {
      sky = false
      glad = -1
      // When he is up again all of them are there.
      if (away) since = away = 0
      // Somebody has stepped on the cable.
      mx.wind(t, 'band', 0.5)
    },
    hush(t) {
      sky = false
      mx.quiet(t, 'band')
    },
  }
}

/** Everything they may want, what is wanted first first, for whoever makes it beforehand (kitchen.worker.ts). */
export function* pantry(): Generator<() => void> {
  const songs = Object.values(SONGS)
  const keys = [...new Set(songs.flatMap((s) => s.line.flat()).filter((m): m is number => m !== null))]
  const backs = [...new Set(songs.flatMap((s) => s.back.flat()).filter((m): m is number => m !== null))]
  const unders = [...new Set(songs.flatMap((s) => s.under.flat()).filter((m): m is number => m !== null))]
  const chords = [...new Set(songs.flatMap((s) => s.chords.flat()))].map((id) => CHORD[id])
  const all = (who: PlayerId, list: readonly number[], down = DOWN[who] ?? 0) => () => { for (const m of list) note(who, m - down) }
  const drums = (feel: Feel) => () => { for (const [d, , hard] of DRUMS[feel]) for (let n = 0; n < 3; n++) (stroke(d, hard, n), stroke(d, hard * 1.15, n), stroke(d, hard * 0.85, n)) }
  // The first half minute first: he sets out on the plate, or on the road beside it.
  const first = [...new Set((['A', 'A2'] as const).flatMap((id) => SONGS[id].line.flat()).filter((m): m is number => m !== null))]
  const hand = (c: Chord) => () => { for (const n of [0, 1]) (strummed(c.uke, false, n), strummed(c.uke, true, n), chucked(n)) }
  const early = [...new Set([...SONGS.A.chords.flat(), ...SONGS.A2.chords.flat()])].map((id) => CHORD[id])
  yield drums('plate')
  yield () => { for (const c of early) for (let r = c.root - 1; r <= c.root + 7; r++) note('upright', r) }
  for (const c of early) yield hand(c)
  for (const who of new Set([...HOME.plate, ...LEADS])) yield all(who, first)
  yield all('kazoo', backs)
  yield drums('road')
  yield () => { for (const c of chords) for (let r = c.root - 1; r <= c.root + 7; r++) note('upright', r) }
  for (const c of chords) yield hand(c)
  for (const who of LEADS) yield all(who, keys)
  for (const who of ['glock', 'pizz', 'marimba', 'clarinet'] as const) yield all(who, backs.map((m) => m + (who === 'glock' ? 12 : 0)))
  for (const who of ['bows', 'clarinet', 'accordion'] as const) for (const m of unders) yield () => void note(who, m)
  for (const id of GUESTS) {
    for (const who of new Set(HOME[id])) yield all(who, keys)
    yield drums(id)
  }
  yield () => { for (const c of chords) for (let r = c.root - 1; r <= c.root + 7; r++) note('tuba', r) }
  yield () => { for (const c of chords) for (const m of c.tones) (note('banjo', m + 12), note('surf', m), note('trumpet', m), note('pizz', m + 24)) }
}
