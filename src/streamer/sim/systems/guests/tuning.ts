/** Every number the guest events run on (SPEC section 12; the event itself is stream.md section 13's visit). */
export const GUESTS_TUNING = {
  // ---- the meter ----
  // (user, 2026-12-15) "It's basically if you're playing the game and you're just dicking around and not finishing your
  // game because you feel like you're being punished for it. It's sort of an incentive to take some time and just
  // take advantage of it: go and make your own game." The meter fills with live time, faster the further the build is
  // behind the pace that publishes by day 20 and the longer code has been off the stream. Tuned with the bot: a player
  // on pace gets about three events a run, one who never codes one about every second day, the first by day 3.
  // Measured over 20 days (a bot held at a share of the pace, Gacha Gamblor on stream): on pace 3 (days 6, 12, 18),
  // 90% of it 4, 60% 6, 40% 7, never coding 9. Regression (verify-events-w3c-r1): at 0.025 a player on pace waited
  // 6.2 days an event and got two in 20.
  fillPerSec: 0.034, // always, while live
  behindPerSec: 0.165, // more, with nothing built (behindPace 1), in proportion to the share of the pace missing
  behindWarmDays: 2, // the pace is measured over at least this many days, so a run's first minutes are not behind
  offPerSec: 0.02, // more, once code has been off the stream for T.offFullSec
  offFullSec: 180,
  codeShare: 0.25, // code at this share of the frame or more is code on stream
  quarters: [25, 50, 75, 100],
  /** The email arrives only while the event and its 60 s answer still fit before midnight; else at the next stream. */
  inviteFits: 180 + 60,
  inviteNextStreamSec: 5,

  // ---- the event ----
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
