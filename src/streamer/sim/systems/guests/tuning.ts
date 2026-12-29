/** Every number the guest events run on (SPEC section 12; the event itself is stream.md section 13's visit). */
export const GUESTS_TUNING = {
  // ---- the meter ----
  // (user, 2026-12-15) "It's basically if you're playing the game and you're just dicking around and not finishing your
  // game because you feel like you're being punished for it. It's sort of an incentive to take some time and just
  // take advantage of it: go and make your own game." The meter fills with live time, faster the further the build is
  // behind the pace that publishes by day 20, the longer code has been off the stream, and while a job waits for
  // money: a player who cannot pay to code is not coding either. Every player meets the first event by day 3, a player
  // on pace one about every third day after, and one who never codes one about every second day. Regression
  // (play-w3f): at 0.034 a second, players who code met their first event on day 6 or 7 and the best met none: over 8
  // seeds the best had no event, the expert and keys player one and the average player two. Measured over seeds 1-6
  // (build-money-w3g), every coding profile's first event came on day 3, then every third day; the weak streamer, its
  // agents often waiting for money, every second or third day; the one who never codes every second day.
  fillPerSec: 0.125, // always, while live
  behindPerSec: 0.07, // more, with nothing built (behindPace 1), in proportion to the share of the pace missing
  /**
   * The pace the meter measures behind against: the whole build in this many stream days. It was the season's last
   * day, day 20, until no day was the last (user, 2026-12-19: "let's not have a time limit or fail state"); the meter
   * keeps that reference, so its measured rhythm stands, and it ends nothing.
   */
  paceDays: 20,
  behindWarmDays: 2, // the pace is measured over at least this many days, so a run's first minutes are not behind
  offPerSec: 0.02, // more, once code has been off the stream for T.offFullSec
  offFullSec: 180,
  stalledPerSec: 0.09, // more, while a job waits for money (agents stalledForMoney)
  codeShare: 0.25, // code at this share of the stream or more is code on stream
  quarters: [25, 50, 75, 100],
  /**
   * The email arrives only while at least half of the event and its 60 s answer still fit before midnight (startVisit cuts it
   * there); else as the next stream starts. With all of it, nobody came after 4 PM: "I felt cheated" (a newcomer, 2026-12-29). Regression (play-w3f): it waited 5 s into the next stream, and the meter's tag said "writes next stream:
   * too late today for a visit" in the first seconds of the stream the guest was about to write in.
   */
  inviteFits: 90 + 60,
  nearlyFull: 95, // a meter that would reach this in time counts as a guest today (writesToday): it fills by what he does
  /** So long before midnight the last goodbye is said. */
  outSec: 5,

  // ---- the event ----
  /**
   * The rush: while a guest is on call Claude works at Fast's speed in every terminal and Fast costs no more than
   * Regular (guests guestRush(), agents speedOf()). Token credit alone builds nothing for a player held back by its
   * hands, or by Regular; the rush lifts both, and makes the credit go twice as far for the rest.
   */
  rush: true,
  firstLineSec: 2,
  lineEvery: 16, // a new line opens this long after the last one opened
  lineGap: 3, // and at least this long after it closed
  lineWindow: 20, // seconds to answer a line
  answerBump: 2,
  missBump: -3,
  missCutSec: 7.5, // 15 in-game minutes off the event for each line left on read
  fanBonus: 0.1, // fans +10% at the end of the day a guest came
  arriveSize: 5, // their arrival is a moment of this size
  byeSec: 4, // the call ended: the tile stays this long with the guest's goodbye
}
