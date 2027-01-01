import { rng } from '../../../ui/audio/synth'
import type { Sounds } from '../types'
import type { How, Mixer, Voice } from './mixer'
import { note, skin, thin, type PlayerId, type Skin } from './players'

/** Places where the band plays as people play there, in the order in which the Heap has them, bottom to top. */
export const GUESTS = ['plate', 'trail', 'rally', 'coast', 'flips', 'exit'] as const
export type Guest = (typeof GUESTS)[number]

/** One sixteenth of the tune. */
export interface Beat {
  /** Which one since it began; a band that is cranked backwards counts down. */
  k: number
  t: number
  /** How long it lasts at this pace. */
  sec: number
}
/** What a band can see of him. */
export interface Mood {
  /** m/s. */
  speed: number
  /** How near he is to going over, and to which side. */
  danger: number
  lean: number
  /** Seconds in the air, and metres above where he left the ground. */
  air: number
  high: number
  /** How near each place is, 0 to 1. */
  near: Partial<Record<Guest, number>>
  /** What a game asks of its band, see Hearing in index.ts. */
  rush: number
  lost: number
  /** So much of the band there is at most, 0 to 1 (Sounds.rich). */
  rich?: number
  /** 1 is night. */
  night: number
  /** The line he is on (isle/lines), and the tick of the state. */
  line?: Sounds['line']
  tick?: number
  /** It goes down beside him: how deep and how near, 0 to 1. */
  drop?: number
  /** Somebody else has the tune: a road, a row of flamingos. */
  sung?: boolean
  /** And he knows it: so many sixteenths he is ahead of the wheel's count. */
  tune?: number
  /** Seconds he has stood still. */
  stood?: number
  /** On the alp: how many bells have rung, and the hour (alp/hours.ts). */
  bells?: number
  hour?: number
}
export interface Band {
  /** Sixteenths a second, or null: he cranks it himself. */
  pace(m: Mood): number | null
  step(b: Beat, m: Mood): void
  /** The notes of the chord they are on, for whoever wants to play along. */
  keys?(): readonly number[] | null
  /** Every frame. */
  look?(t: number, m: Mood): void
  /** Saved, arrived, found: everybody at once. */
  glad?(t: number): void
  /** The great bell of the alp has rung. */
  great?(t: number): void
  /** He is down: whatever it does about that. */
  fall?(t: number): void
  /** Not a sound more. */
  hush(t: number): void
}

export interface Sung extends How {
  /** Seconds. */
  len?: number
  cents?: number
  take?: number
  /** Out of a small loudspeaker. */
  thin?: boolean
}
export function sing(mx: Mixer, who: PlayerId, m: number, t: number, { len, cents = 0, take = 0, thin: small, ...how }: Sung = {}): Voice | null {
  const n = note(who, m, take)
  return mx.play(small ? thin(n.w) : n.w, t, { kind: 'band', hold: len, ...how, rate: n.rate * 2 ** (cents / 1200) })
}
export function beat(mx: Mixer, id: Skin, t: number, gain = 1, how: How & { take?: number; thin?: boolean } = {}): Voice | null {
  const w = skin(id, how.take ?? Math.floor(t * 7.3))
  return mx.play(how.thin ? thin(w) : w, t, { kind: 'band', gain, ...how })
}
/** A die that falls the same way for the same sixteenth. */
export const chance = (k: number, what = 0): number => rng((k * 7919 + what * 104729) | 0)()
/** Of `n`, counted from anywhere, backwards too. */
export const mod = (k: number, n: number): number => ((k % n) + n) % n
