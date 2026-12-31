/** Every number the shop runs on. What the finished game is worth to chat is the audience's (AUDIENCE.finishedPlayed). */
export const SHOP = {
  // ---- as he goes on, where the show has not said it (Launch): from those who play it ----
  copiesPerPlayer: 1.2,
  wishlistsPerPlayer: 1.6,
  playersPerReview: 25,

  // ---- what it sells ----
  /**
   * Copies a live second for each viewer, with his hands on it on the stream. A channel of 150,000 viewers sells a third of a million of them in a day on
   * which he does nothing else. Scripted people play it in scripts/balance/streamer-after.ts.
   */
  perViewer: 0.0065,
  /** The part of that while it drives itself there, and while it is not on the stream at all. */
  watched: 0.55,
  off: 0.3,
  /** What he gets of a copy, in dollars. */
  share: 3,
  wishlistsPerCopy: 0.4,
  copiesPerReview: 28,

  // ---- who has it on: it swings about where it began, and grows with the root of the copies ----
  playedLift: 1.3,
  watchedLift: 1.05,
  offLift: 0.85,
  playingTau: 25,
  /** So much of it comes and goes by itself. */
  flicker: 0.0016,

  // ---- the reviews ----
  /** Seconds between two, with his hands on the game, and otherwise. */
  every: { played: [3.6, 6.4], else: [6, 10] } as const,
  /** What he has just done is written about so soon after it, and not later than that. */
  soon: [1.6, 3.4] as const,
  freshSec: 16,
  /** One about what he has done comes no sooner than this after the last. */
  leastSec: 2.2,
  /** Of the reviews that could be about something, so many are. */
  aboutHim: 0.9,
  keeps: 12,
  /** What somebody has written about something he did rests for so many days more: "he is smiling at it" came on three days running (a stranger, 2026-12-31). */
  restDays: 1,
  /** Hours on record: how many of the reviews have so many. */
  hours: [
    [0.1, 2, 0.2],
    [2, 20, 0.35],
    [20, 200, 0.33],
    [200, 2400, 0.12],
  ] as readonly (readonly [from: number, to: number, share: number])[],

  // ---- what is seen from there ----
  bigFall: 12, // metres
  /** So many falls, none later than this after the one before. */
  often: 3,
  oftenSec: 25,
  hats: 5,
  stillSec: 9,
  silentSec: 25,
  /** Something that goes on, such as the mail on the stream, is news again after so long. */
  againSec: 70,
} as const

/** A round number is a moment for chat: the next one above `n`. */
export function nextRound(n: number): number {
  for (let ten = 1000; ; ten *= 10) for (const k of [1, 2.5, 5]) if (k * ten > n) return k * ten
}
