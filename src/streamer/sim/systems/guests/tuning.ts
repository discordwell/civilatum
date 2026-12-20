/** Every number the guest events run on (SPEC section 12; the event itself is stream.md section 13's visit). */
export const GUESTS_TUNING = {
  // ---- the meter ----
  // (user, 2026-12-15) "It's basically if you're playing the game and you're just dicking around and not finishing your
  // game because you feel like you're being punished for it. It's sort of an incentive to take some time and just
  // take advantage of it: go and make your own game." The meter fills with live time, faster the further the build is
  // behind the pace that publishes by day 20, the longer code has been off the stream, and while the agents wait for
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
  codeShare: 0.25, // code at this share of the frame or more is code on stream
  quarters: [25, 50, 75, 100],
  /**
   * The email arrives only while the event and its 60 s answer still fit before midnight; else as the next stream
   * starts. Regression (play-w3f): it waited 5 s into the next stream, and the meter's tag said "writes next stream:
   * too late today for a visit" in the first seconds of the stream the guest was about to write in.
   */
  inviteFits: 180 + 60,

  // ---- the event ----
  /**
   * The rush: while a guest is on call every agent runs at fast mode's speed and fast mode costs no more than Regular
   * (guests guestRush(), agents speedOf()). Regression (play-w3f, verify-tidysim-w3f-r1): the event's gifts were its
   * token credit and 8 more agents, which build nothing for a player held back by its hands or by Regular mode (the
   * careful profile, one terminal in Regular, gained 0 points on 2 seeds of 4), and little for one that keeps money
   * in hand (the expert, 56 on the mean). The rush lifts both, and makes the credit go twice as far for the rest.
   */
  rush: true,
  firstLineSec: 2,
  lineEvery: 16, // a new line opens this long after the last one opened
  lineGap: 3, // and at least this long after it closed
  lineWindow: 20, // seconds to answer a line
  answerBump: 2,
  misreadBump: -1, // the reply that misreads the line: chat writes "he didn't read it"
  missBump: -3,
  missCutSec: 7.5, // 15 in-game minutes off the event for each line left on read
  viewerLift: 0.2, // viewers +20% while a guest is on call (they arrive with the usual lag)
  fanBonus: 0.1, // fans +10% at the end of the day a guest came
  arriveSize: 5, // their arrival is a moment of this size
  byeSec: 4, // the call ended: the tile stays this long with the guest's goodbye
}
