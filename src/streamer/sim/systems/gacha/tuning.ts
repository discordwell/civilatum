/**
 * Every number the Gacha Gamblor system runs on (stream.md 10, economy.md "Gacha Gamblor"; SPEC 10).
 * (user, 2026-12-14) "Gacha Gamblor costs money." "Generally you kind of want to keep a steady stream going." "you can
 * click a lot to be entertaining but it's more expensive"
 */
export const GACHA: {
  bets: readonly number[]
  betFans: readonly number[]
  startBet: number
  smallHeat: number
  bigHeat: number
  wastedAt: number
  showBalls: number
  autoPrice: number
  autoRate: number
  bigWinRate: number
  autoFloor: number
  autoLow: number
  autoLast: number
  handSec: number
  brokeSec: number
  brokeMoment: { valence: 1 | -1; size: number }
} = {
  /** The bet ladder, in dollars a ball. What each is worth to chat hangs on the channel's size (audience stakeHeat). */
  bets: [20, 100, 500, 2500],
  /** Fans at which each bet opens; it stays open. A new channel can already burn its money at $500 a ball. */
  betFans: [0, 5_000, 30_000, 80_000],
  /** What the machine takes on a new run: a rich streamer's, neither pocket change to his chat nor a show. */
  startBet: 100,
  /**
   * How big a ball is to the channel (audience stakeHeat, 0 to 1): under smallHeat what lands is a size smaller a
   * moment, so an Epic or a near miss passes without one; from bigHeat a size bigger. Chat's words and the machine's go
   * by these.
   */
  smallHeat: 0.2,
  bigHeat: 0.6,
  /** A ball is wasted on a channel when the bet under it is worth more than this share of it to chat. */
  wastedAt: 0.92,
  /** The game tells the player to raise to a bet, or to go to the machine, only while the money pays this many balls. */
  showBalls: 60,
  /** What Claude Auto-Spin costs, once. */
  autoPrice: 40_000,
  /** Its drops a second (one a second is worth 0.85 of hand play to chat). */
  autoRate: 1,
  /**
   * What the machine reads as while a big win plays, in drops a second: the show is what chat came for, so his hands can
   * be off it. Without this, chat called a machine raining coins idle.
   */
  bigWinRate: 1,
  /** Claude stops dropping while money is under this. */
  autoFloor: 1_000,
  /**
   * While he drops them, he takes a smaller ball once the money pays fewer than this many of the bet, and goes back up to
   * the player's own as soon as it pays a show of them (showBalls). A player who has just raised the bet himself has it down
   * to the last few (autoLast). Regression (testers, 2026-12-28; money.md): with $36,000 left Auto went on at $500 a ball
   * and lost $30,000 in two minutes, while the player typed prompts.
   */
  autoLow: 40,
  autoLast: 10,
  /** A drop by hand within this long means chat sees him playing, not the machine: auto's 0.85 does not apply. */
  handSec: 4,
  /** Going broke at the machine, if a ball left the chute within this long of the money running out. */
  brokeSec: 10,
  /** The moment chat sees when he spends himself broke at the machine. */
  brokeMoment: { valence: -1, size: 2 },
}
