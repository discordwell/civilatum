import type { Launch } from '../sim/systems/build/types'

// He has pressed Publish: what happens when, in seconds of the show. The pictures (LaunchShow.tsx, steam/), the sound (sound.ts), his face, the room's light and
// the simulation (which ends the stream after it, and says what chat types) all read it here. The show's seconds are the stream's own but for two of them, at which
// it stands still until he presses: `showSec`.
export const launch = {
  press: 0.24,
  /** The page of whoever sells there; the bar stops; what is in it is looked at; Greg; his tick goes; the button is there. */
  upload: 2.6, stuck: 4.1, check: 5, greg: 7.7, unticks: 8.75, asks: 9.3,
  /** [Take it out]. The last of it is gone; the hill has sunk; the frame opens. */
  take: 10, gone: 13.2, sunk: 14.6, opens: 16.4,
  /** The finished game, in three pictures: near, in the flowers, and he rolls by (right before the lens at the second of these); he rides along over all of it; he and Greg. Its title; the page comes back round it, with the button. (Four seconds more for it than
   * the one flight had, 2027-01-01: it is what he has worked for all the time.) */
  over: 17.5, passes: 19.3, rides: 20, both: 22.2, title: 24.2, back: 26, asksAgain: 26.3,
  /** [Release]: the page turns over, and nothing happens. */
  release: 26.9, turned: 27.6, cricket: 29,
  /** The first wishlist, the first review; then all of them; and there it stops. */
  ding: 31, mom: 31.9, rolls: 35.1, halts: 44.3,
  /** Somebody is still writing; he has written; he thinks better of it. */
  writes: 45.1, bored: 46, edits: 47.5,
  slam: 48.6,
  cut: 54.7, line: 55.35, dot: 55.81, end: 56.7,
} as const

/** Of what begins one after the other: the one that is on at second `t`. */
export function since<T extends readonly [from: number, ...unknown[]]>(all: readonly T[], t: number): T | undefined {
  let on: T | undefined
  for (const x of all) if (t >= x[0]) on = x
  return on
}

/** So long each of the two buttons waits for him. Then it goes by itself. */
export const WAITS = 4
/** And so long the bar hangs at 97 at the most, for whoever pressed before the last pictures of the show were there. A card that has never seen them compiles for ten seconds, and everything stands still for it: here it
 * stands still anyway, and everybody knows why (2027-01-01). */
export const HANGS = 16
type Shown = Pick<Launch, 'at' | 'take' | 'release' | 'loads'>
export type Button = 'take' | 'release'
const HOLDS: readonly (readonly ['loads' | Button, from: number, waits: number, most: number])[] = [
  ['loads', launch.stuck, launch.stuck + 0.55, HANGS], ['take', launch.asks, launch.take, WAITS], ['release', launch.asksAgain, launch.release, WAITS],
]

/** Which second of the show it is at second `sec` of the stream's clock; which button can be pressed in it, whether its bar hangs, and for how long the show has stood still for either. What only lives in the pictures
 * goes by the stream's own seconds and does not wait. */
export function showAt(l: Shown, sec: number): { t: number; asks: Button | null; waited: number; hangs: boolean } {
  let t = sec - l.at
  for (const [what, from, waits, most] of HOLDS) {
    if (what === 'loads' && l.loads === undefined) continue
    const asks = what !== 'loads' && l[what] === null && t >= from ? what : null
    if (t <= waits) return { t, asks, waited: 0, hangs: false }
    const held = l[what] ?? most
    if (t <= waits + held) return { t: waits, asks, waited: t - waits, hangs: what === 'loads' }
    t -= held
  }
  return { t, asks: null, waited: 0, hangs: false }
}
/** A live picture that is not there so soon after its beat has begun comes no more in it: nobody shall see the drawn one turn into it. (Until `waits` it is waited for.) For who wants less motion there is no beat to come late in:
 * the show stands at one second of each, far behind its beginning, and until 2027-01-01 they never saw the finished game as it is painted. */
export const tooLate = (t: number, begun: number, waits: number, still: boolean): boolean => !still && t > begun + 0.5 && t > waits
/** They are there: for how many seconds the bar will have hung then. */
export function hungUntil(l: Shown, sec: number): number {
  const { t, hangs, waited } = showAt(l, sec)
  return hangs ? waited : t <= launch.stuck + 0.55 ? 0 : HANGS
}

/** The same of a second of the show itself, for whoever goes to one by hand (part.tsx). */
export const asksAt = (t: number): Button | null => HOLDS.flatMap(([what, from, waits]) => (what !== 'loads' && t >= from && t <= waits ? what : []))[0] ?? null

/** What is taken out, one after the other: the second at which number `i` of `n` is gone. A cone; two flamingos; and then faster and faster. */
const FIRST_GONE = [launch.take + 0.75, launch.take + 1.2, launch.take + 1.34] as const
export function goesAt(i: number, n: number): number {
  const first = FIRST_GONE[i]
  if (first !== undefined) return first
  const u = (i - FIRST_GONE.length) / Math.max(1, n - FIRST_GONE.length), from = launch.take + 1.7
  return from + ((launch.gone - from) * Math.log1p(80 * u)) / Math.log1p(80)
}

/** The least round number (1, 2 or 5 and noughts) that is so many or more. */
const round = (n: number): number => {
  const ten = 10 ** Math.floor(Math.log10(n))
  return ten * [1, 2, 5, 10].find((k) => k * ten >= n)!
}
/** What comes of it, for a channel that so many watch: who plays it that evening, who has it on the wishlist in the end, and who has written something. The more there were, the more; and over a
 * million for anybody (the lead, 2026-12-31). */
export const comesOf = (viewers: number): Pick<Launch, 'playing' | 'wishlists' | 'reviews'> => {
  const wishlists = round(Math.max(1_000_000, viewers * 20))
  return { playing: round(Math.max(1000, viewers * 8)), wishlists, reviews: wishlists / 20 }
}

/** Each wishlist that is one bell: the first ones one by one. Then they are too many (sound.ts goes on with his tune). */
export const DINGS = [launch.ding, launch.ding + 2.3, launch.ding + 3.05, launch.ding + 3.6] as const
/** How far they have rolled in, 0 to 1. */
export const rolled = (t: number): number => Math.min(1, Math.max(0, (t - launch.rolls) / (launch.halts - launch.rolls)))
/** What of it is there when it stops, before anybody is overwhelmed: none of the noughts yet. */
const HALTS = 0.41873
/** One, two, three, and then more and more; from one number to the last by the same share in the same time. */
function counts(end: number, first: number, t: number): number {
  if (t >= launch.slam) return end
  const most = Math.max(first + 1, Math.floor(end * HALTS))
  return Math.floor(first * (most / first) ** (rolled(t) ** 0.8))
}
export const wishlistsAt = (l: Pick<Launch, 'wishlists'>, t: number): number => t < launch.rolls ? DINGS.filter((d) => t >= d).length : counts(l.wishlists, DINGS.length, t)
export const reviewsAt = (l: Pick<Launch, 'reviews'>, t: number): number => t < launch.mom ? 0 : t < launch.rolls ? 1 : counts(l.reviews, 1, t)

/** The line over the reviews, as it changes; the last one is the one that comes down across everything. */
export const RATINGS = [
  [launch.mom, 'Positive'], [launch.rolls + 3.6, 'Mostly Positive'], [launch.rolls + 6.2, 'Very Positive'], [launch.slam, 'Overwhelmingly Positive'],
] as const
export const ratingAt = (t: number): string | null => since(RATINGS, t)?.[1] ?? null
