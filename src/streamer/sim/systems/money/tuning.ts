/** Every number money runs on (economy.md). */
export const MONEY = {
  startMoney: 24_000,
  // (user, 2026-12-14) "For streamer mode you have a lot of money, like you are making a lot more money." Subs and
  // donations were raised 2.5 and 2.1 times (build-economy-w3e, 2026-12-16), so that what a stream earns, not the
  // fixed sums mail pays ($2,000 to $25,000 a mail), is what a decent streamer lives on: before, mail was most of
  // an average streamer's money (scripts/balance/streamer-season.ts, the sub/don/gift/mail column).
  /**
   * Subs and bits: $0.85 a second per 1,000 viewers at interest 100, and interest^subPower of that below it. Subs are
   * the steady trickle: they were in proportion to interest, so a weak stream earned a fifth of a hyped one per viewer
   * and mail carried it. Since mail scales with the stream (a straight line through INBOX.payViewers in
   * build-money-w3g, 2026-12-18; a curve of the viewers since build-offers-w3i, 2026-12-19: inbox/tuning.ts and inbox
   * payAt) they went with interest^0.4: at interest 25 subs paid 57% of the top rate (was 25%), at 90 96% (was 90%),
   * so a better stream still earns more a viewer and far more through its viewers, and the weakest one still lives.
   * 0.75 since no bot keeps income in hand live (fix-money-w3g-r1): the profiles differ by how they stream, not by
   * what they keep, so a better stream earns more a viewer again: at 25 subs pay 35% of the top rate, at 90 92%.
   * At 1 (and donations at 2.5) the average published only 0.7 day later and the best lost Early seeds (101-108).
   */
  subPer1k: 1.7,
  subPower: 0.75,
  /**
   * Donations a second per 50,000 viewers at interest 100; they go with interest^donoPower: a hyped chat is rich. Each
   * is a moment chat reacts to, so the rate stays where it was and the donations grew instead. The power was 2 (a chat
   * at interest 25 tipped 1/16 of a hyped one's rate); 1.5 since mail scales with the channel (build-money-w3g); 2.25
   * since no bot keeps income in hand live (fix-money-w3g-r1), as subPower: a chat at 25 tips 1/23 of a hyped one's.
   */
  donoPer50k: 0.575,
  donoPower: 2.25,
  /** Donation sizes and their shares: a mean of about $108 (it was $50 with sizes $5 to $1,000). */
  donoSizes: [20, 50, 100, 200, 500, 1000, 2000, 5000],
  donoWeights: [0.292, 0.25, 0.18, 0.12, 0.08, 0.05, 0.025, 0.003],
  /** Broke: under the smallest Gacha bet. A state, never an ending: Deadwatch is free. */
  brokeUnder: 20,
  /** The HUD's income and burn rates are averaged over about this long. */
  rateTauSec: 5,
}
