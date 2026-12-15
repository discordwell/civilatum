import type { MailKind } from '../../../content/mail'

/** Every number the inbox runs on (stream.md section 12). */
export const INBOX = {
  /** A mail from the pool arrives this often while live, and the first this long after going live. */
  everySec: [40, 80] as const,
  firstSec: [12, 30] as const,
  /** Waiting each morning. */
  dawn: [2, 4] as const,
  /**
   * Shares of the random pool by kind. Noise (notices, bills, fans, hate, spam) is the cost of checking mail. Payout,
   * sale and bill keep each money mail's share from when all eight were payouts (16): 2 a mail.
   */
  weights: {
    sponsor: 22, payout: 10, sale: 4, tokens: 8, notice: 12, bill: 9, fan: 15, hate: 4, spam: 5, scam: 11,
  } as Partial<Record<MailKind, number>>,
  /** The list keeps at most this many; the oldest finished go first. */
  maxMail: 40,
  /** Characters one mashed key types into a reply (the Say box's rate). */
  mashChars: 3,
  /** An ad read takes this long of talking on stream. */
  adReadSec: 5,
  /** A mail that arrives this close to the end of a stream is due by the end of the next one. */
  lateSec: 60,
  /** A missed deal: that sponsor writes nothing for this many days. */
  pulledDays: 2,
  /** The inbox in the stream box this long sends the "new sign-in" notice. */
  onAirNoticeSec: 3,
  /** Tokens worth this much within one minute send the spend alert, and this much in the run the limit notice. */
  burnAlert: 70,
  spentAlert: 10_000,
  /** A day with this much dead air brings the counter's fan mail the next morning. */
  deadAirMail: 20,
}
