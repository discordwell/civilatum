/**
 * Every number the Gacha Gamblor system runs on (stream.md 10, economy.md "Gacha Gamblor"; SPEC 10).
 * (user, 2026-12-14) "Gacha Gamblor costs money." "Generally you kind of want to keep a steady stream going." "you can
 * click a lot to be entertaining but it's more expensive"
 */
export const GACHA: {
  bets: readonly number[]
  betFans: readonly number[]
  autoRate: number
  autoFloor: number
  handSec: number
  brokeSec: number
  brokeMoment: { valence: 1 | -1; size: number }
} = {
  /** The bet ladder, in dollars a ball. Each level up is worth +20% to chat (the audience's gachaBetBonus). */
  bets: [20, 100, 500, 2500],
  /** Fans at which each bet opens (economy.md): the stakes grow with the channel. An opened bet stays open. */
  betFans: [0, 50_000, 80_000, 150_000],
  /** Claude Auto-Spin's drops a second (SPEC 10: one a second, worth 0.85 of hand play). */
  autoRate: 1,
  /** Claude stops dropping while money is under this (the shop's words: "Stops under $1,000"). */
  autoFloor: 1_000,
  /** A drop by hand within this long means chat sees him playing, not the machine: auto's 0.85 does not apply. */
  handSec: 4,
  /** Going broke at the machine, if a ball left the chute within this long of the money running out. */
  brokeSec: 10,
  /** The moment chat sees when he spends himself broke at the machine. */
  brokeMoment: { valence: -1, size: 2 },
}
