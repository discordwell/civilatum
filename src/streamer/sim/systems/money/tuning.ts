/** Every number money runs on (economy.md). */
export const MONEY = {
  /**
   * A new run's money: a rich streamer's float, three of a new player's big jobs before chat has paid anything
   * (user, 2026-12-21: "You're role-playing as a millionaire, highly successful streamer"). It was $12,000, and $24,000
   * when every dollar doubled with agent time (build-money-w3t; agents/tuning.ts costPerSec). At $24,000 a beginner's
   * second and third days ran one terminal on what was left (292 and 584 points; seeds 4201-4208, out on days 13 to 16);
   * at $50,000 it opens the second terminal on day 2 and is out on days 12 to 16.
   */
  startMoney: 50_000,
  // (user, 2026-12-14) "For streamer mode you have a lot of money, like you are making a lot more money." Subs and
  // donations were raised 2.5 and 2.1 times (build-economy-w3e, 2026-12-16), so that what a stream earns, not the
  // fixed sums mail pays ($2,000 to $25,000 a mail), is what a decent streamer lives on: before, mail was most of
  // an average streamer's money (scripts/balance/streamer-season.ts, the sub/don/gift/mail column).
  /**
   * Subs and bits: $1.55 a second per 1,000 viewers at interest 100, and interest^subPower of that below it ($0.85 until
   * build-money-w3t: the price of agent time doubled, and the pay with it). Subs are
   * the steady trickle: they were in proportion to interest, so a weak stream earned a fifth of a hyped one per viewer
   * and mail carried it. Since mail scales with the stream (a straight line through INBOX.payViewers in
   * build-money-w3g, 2026-12-18; a curve of the viewers since build-offers-w3i, 2026-12-19: inbox/tuning.ts and inbox
   * payAt) they went with interest^0.4: at interest 25 subs paid 57% of the top rate (was 25%), at 90 96% (was 90%),
   * so a better stream still earns more a viewer and far more through its viewers, and the weakest one still lives.
   * 0.75 since no bot keeps income in hand live (fix-money-w3g-r1): the profiles differ by how they stream, not by
   * what they keep, so a better stream earns more a viewer again: at 25 subs pay 35% of the top rate, at 90 92%.
   * At 1 (and donations at 2.5) the average published only 0.7 day later and the best lost Early seeds (101-108).
   * 0.65 since 2026-12-28 (money.md): two ordinary days by hand closed at $15,000 and $1,800. At 25 subs pay 41% of the top
   * rate, at 50 64%, at 90 93%. At 0.6 (and donations at 1.6) a lukewarm stream was paid a fifth more, and somebody with only
   * Deadwatch on it published as soon as the same hands on everything.
   */
  subPer1k: 1.55,
  subPower: 0.65,
  /**
   * Donations a second per 50,000 viewers at interest 100; they go with interest^donoPower: a hyped chat is rich. Each
   * is a moment chat reacts to, so the rate stays where it was and the donations grew instead. The power was 2 (a chat
   * at interest 25 tipped 1/16 of a hyped one's rate); 1.5 since mail scales with the channel (build-money-w3g); 2.25
   * since no bot keeps income in hand live (fix-money-w3g-r1), as subPower: a chat at 25 tips 1/23 of a hyped one's.
   * 1.8 since 2026-12-28, as subPower: at 25 a twelfth of a hyped one's, at 50 29%, at 90 83%.
   */
  donoPer50k: 0.53,
  donoPower: 1.8,
  /**
   * While a guest is on call chat tips this much of it: it watches the guest. A visit pays in tokens and in work done, and at
   * a whole rate of tips it earned over twice what the same three minutes earned alone (streamer-middle.ts).
   */
  guestTips: 0.5,
  /** Donation sizes and their shares: a mean of about $215 ($108 until build-money-w3t doubled every dollar). */
  donoSizes: [20, 50, 100, 200, 500, 1000, 2000, 5000],
  donoWeights: [0.292, 0.25, 0.18, 0.12, 0.08, 0.05, 0.025, 0.003],
  /** Broke: under the smallest Gacha bet. A state, never an ending: Deadwatch is free. */
  brokeUnder: 20,
  /** The HUD's income and burn rates are averaged over about this long. */
  rateTauSec: 5,
}
