import type { MailKind } from '../../../content/mail'

/** Every number the inbox runs on (stream.md section 12). */
export const INBOX = {
  /** A mail from the pool arrives this often while live, and the first this long after going live. */
  everySec: [40, 80] as const,
  firstSec: [25, 50] as const,
  /**
   * Waiting each morning, beside those that have a cause. Two to four until 2026-12-29: with them four to seven letters lay there, and a stranger did chores for
   * the first minute of her third day while chat got bored.
   */
  dawn: [1, 2] as const,
  /** The Counter writes about a silence of so many seconds, and again when one is so many longer than the last he wrote about. */
  counts: { from: 30, more: 5 },
  /**
   * Shares of the random pool by kind: an envelope on the desk is mostly an offer, a fan or a trap. Notices, bills and
   * spam are 13 letters in 100 (26 until 2026-12-28).
   */
  weights: {
    sponsor: 22, payout: 10, sale: 4, tokens: 8, notice: 5, bill: 4, fan: 15, hate: 4, spam: 2, scam: 11,
  } as Partial<Record<MailKind, number>>,
  /** Once his game is out: a letter that has come does not come again for so many days. */
  restDays: 5,
  /** The list keeps at most this many; the oldest finished go first. */
  maxMail: 40,
  /** Whoever was answered says something about it in chat this long after, and their next line comes this long after that. */
  turnsUpSec: [7, 16] as const,
  turnsUpNextSec: [3, 5] as const,
  /** The viewers a letter brings come over this long. */
  viewersSec: 25,
  /** Characters one mashed key types into a reply (the Say box's rate). */
  mashChars: 3,
  /** An ad read takes its slogan said once on stream, and never more than this long of talking (index.ts readSec). */
  adReadSec: 5,
  /** A mail that arrives this close to the end of a stream is due by the end of the next one. */
  lateSec: 60,
  /** Something else may go on the stream while a sponsor's seconds are being counted, as long as so many are left of the day besides them. */
  dealSlackSec: 30,
  /** A missed deal: that sponsor writes nothing for this many days. */
  pulledDays: 2,
  /** The inbox in the stream box this long sends the "new sign-in" notice. */
  onAirNoticeSec: 3,
  /**
   * What mail pays follows the stream's size on a curve (index.ts payAt). (user, 2026-12-19) "also offers do scale
   * based on stream size. nonlinearly, but they do scale." A mail's sum as written (MailDef.amount) is what a stream of
   * payViewers viewers is paid (audience channelViewers: those watching, or off air yesterday's average); one of v
   * viewers gets (v / payViewers)^payPower of it, so a big stream is paid more a viewer and a small one little.
   * Regression (play-w3f): fixed sums ($2,000 to $25,000 a mail) were more than half of a weak streamer's money and a
   * rounding error for a strong one. build-money-w3g made pay a straight line through 120,000 viewers. This curve pays
   * a stream of 60,000 viewers what the line did, one of 40,000 a fifth less, one of 12,000 under half and one of
   * 370,000 two and a half times. Through 100,000 fans at a power of 2 the best published Early on 3 of seeds 7-11
   * and through 100,000 viewers the average came out later too: both cut the early days' pay. Only pay scales: a scam takes
   * what it says, and a fan's gift and a refund are what they are.
   * Through 60,000 viewers since build-money-w3t (2026-12-21; it was 95,000): the same curve at twice the pay at every
   * size ((95 / 60)^1.5 is 1.99), as every other dollar doubled with the price of agent time.
   */
  payViewers: 60_000,
  payPower: 1.5,
  payMin: 5,
  payKinds: ['sponsor', 'payout', 'sale', 'tokens'] as readonly MailKind[],
  /**
   * The washed streamer's mail (index.ts deliverWashed), for a channel wrecked on purpose: it had grown to grownFans,
   * half again the fans it starts with, and is down to downShare of that peak or under, and the last deadRun streams
   * all died. A third of the peak and three dead streams in a row: an honest bad stretch has a stream that lives.
   */
  washed: { grownFans: 60_000, downShare: 1 / 3, deadRun: 3 },
  /**
   * A morning with less than this in hand brings a letter from Streamr with the rest (index.ts deliverAdvance): about a day
   * of one terminal, or a third of a day of three. (user, 2026-12-21) "You're role-playing as a millionaire, highly
   * successful streamer. ... It's going to be kind of chill." Not for a channel under the critical audience, nor after a dead
   * stream: there Deadwatch is the way back.
   */
  advance: 15_000,
  /**
   * And at most this often, in days: a rescue and no wage. Every broke morning, it paid $14,000 a day to whoever burned it all
   * each night, and somebody with only Deadwatch on stream published 0.7 of a day sooner for it, before everybody who mixes.
   */
  advanceDays: 3,
  /** A channel under this share of its peak is far down: Deadwatch is the way back (index.ts deadwatchIsTheWayBack). */
  farDown: 0.5,
  /** Tokens worth this much within one minute send the spend alert, and this much in the run the limit notice. */
  burnAlert: 70,
  spentAlert: 10_000,
}
