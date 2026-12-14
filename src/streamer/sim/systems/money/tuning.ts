/** Every number money runs on (economy.md). */
export const MONEY = {
  startMoney: 12_000,
  /** Subs and bits: $0.35 a second per 1,000 viewers at interest 100, in proportion to interest. */
  subPer1k: 0.35,
  /** Donations a second per 50,000 viewers at interest 100; they go with interest squared: a hyped chat is rich. */
  donoPer50k: 0.6,
  /** Donation sizes and their shares: a mean of about $50. */
  donoSizes: [5, 10, 25, 50, 100, 250, 500, 1000],
  donoWeights: [0.292, 0.25, 0.18, 0.12, 0.08, 0.05, 0.025, 0.003],
  /** Broke: under the smallest Gacha bet. A state, never an ending: Overlock is free. */
  brokeUnder: 20,
  /** The HUD's income and burn rates are averaged over about this long. */
  rateTauSec: 5,
}
