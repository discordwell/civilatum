/** Every number money runs on (economy.md). */
export const MONEY = {
  startMoney: 12_000,
  // (user, 2026-12-14) "For streamer mode you have a lot of money, like you are making a lot more money." Subs and
  // donations were raised 2.5 and 2.1 times (build-economy-w3e, 2026-12-16), so that what a stream earns, not the
  // fixed sums mail pays ($2,000 to $25,000 a mail), is what a decent streamer lives on: before, mail was most of
  // an average streamer's money (scripts/balance/streamer-season.ts, the sub/don/gift/mail column).
  /** Subs and bits: $0.90 a second per 1,000 viewers at interest 100, in proportion to interest (was $0.35). */
  subPer1k: 0.9,
  /**
   * Donations a second per 50,000 viewers at interest 100; they go with interest squared: a hyped chat is rich. Each
   * is a moment chat reacts to, so the rate stays where it was and the donations grew instead.
   */
  donoPer50k: 0.6,
  /** Donation sizes and their shares: a mean of about $108 (it was $50 with sizes $5 to $1,000). */
  donoSizes: [10, 25, 50, 100, 250, 500, 1000, 2500],
  donoWeights: [0.292, 0.25, 0.18, 0.12, 0.08, 0.05, 0.025, 0.003],
  /** Broke: under the smallest Gacha bet. A state, never an ending: Overlock is free. */
  brokeUnder: 20,
  /** The HUD's income and burn rates are averaged over about this long. */
  rateTauSec: 5,
}
