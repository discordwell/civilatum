/** Every number the Gacha Gamblor system runs on (stream.md 10, economy.md "Gacha Gamblor"; SPEC 10). */
export const GACHA: {
  bets: readonly number[]
  betFans: readonly number[]
  startBet: number
  smallHeat: number
  bigHeat: number
  showBalls: number
  autoRate: number
  autoFloor: number
  handSec: number
  brokeSec: number
  brokeMoment: { valence: 1 | -1; size: number }
} = {
  /** The bet ladder, in dollars a ball. What each is worth to chat is the channel's size to say (audience stakeHeat). */
  bets: [20, 100, 500, 2500],
  /** Fans at which each bet opens. An opened bet stays open. A new channel can already burn its money at $500 a ball. */
  betFans: [0, 5_000, 30_000, 80_000],
  /** What the machine takes on a new run: a rich streamer's, neither pocket change to his chat nor a show. */
  startBet: 100,
  /**
   * How big a ball is to the channel (audience stakeHeat, 0 to 1): under smallHeat what lands is a size smaller a moment,
   * so an Epic or a near miss passes without one; from bigHeat a size bigger. Chat's words and the machine's go by these.
   */
  smallHeat: 0.2,
  bigHeat: 0.6,
  /** The money in hand, in balls at a bet, from which the game tells the player to raise to it: a minute or two of them. */
  showBalls: 60,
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
