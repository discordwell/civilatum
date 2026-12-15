/** Every number the guests run on (stream.md section 13, economy.md "The collab email"). */
export const GUESTS_TUNING = {
  // ---- buzz: clips of the agents going around ----
  buzzPerSec: 0.25, // a second, times the terminals' share of the frame, while interest is at least buzzInterest
  buzzInterest: 50,
  buzzReact: 3, // reacting to an agent moment chat saw
  buzzTier: 8, // a tier reached while the terminals or the game are on stream
  quarters: [25, 50, 75, 100],
  inviteTier: 3, // the email comes only once the game is at this tier (SPEC 7: "from tier 3")
  retryBuzz: 60, // the invite turned down or let lapse: buzz falls here and they ask again when it refills
  /** The email arrives only while the visit and its 60 s answer still fit before midnight; else at the next stream. */
  inviteFits: 180 + 60,
  inviteNextStreamSec: 5,

  // ---- the visit ----
  firstLineSec: 2,
  lineEvery: 16, // a new line opens this long after the last one opened
  lineGap: 3, // and at least this long after it closed
  lineWindow: 20, // seconds to answer a line
  answerBump: 2,
  misreadBump: -1, // the reply that misreads the line: chat writes "he didn't read it"
  missBump: -3,
  missCutSec: 7.5, // 15 in-game minutes off the visit for each line left on read
  viewerLift: 0.2, // viewers +20% while they are on call (they arrive with the usual lag)
  fanBonus: 0.1, // fans +10% at the end of the day they came
  arriveSize: 5, // their arrival is a moment of this size
  byeSec: 4, // the call ended: the tiles stay this long with the guests' goodbyes
}
