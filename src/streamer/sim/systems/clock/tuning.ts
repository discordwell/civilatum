export const CLOCK = {
  /** A stream: 12:00 PM to 12:00 AM at 2 in-game minutes a real second. Milestones give no extra time (SPEC 3). */
  liveSec: 360,
  /** Midnight waits this long at most for a wave being fought, a big win being shown or a playtest's stamps. */
  overSec: 10,
  /** And for a line he is writing, for so long after his last key. */
  lineSec: 8,
  /** For a game of his own that he has his hands on, so long at most, and for so long after his last key: a fall takes four seconds. */
  rideSec: 90,
  handsOffSec: 5,
  startMin: 12 * 60,
  minPerSec: 2,
  // (user, 2026-12-19) "let's not have a time limit or fail state": no day is the last, and no number of dead streams
  // in a row ends a run (clock.deadStreak still counts them: the next stream's title reads it). "If you really run dead
  // streams and burn yourself into poverty you just lose audience each time": a dead stream costs fans instead
  // (AUDIENCE.deadStreamFans). Until then day 20 ended an unpublished run, and so did three dead streams in a row.
  /**
   * Published by this day is early; from lateFrom on it is late; between, on time. Two lines of a score, not deadlines:
   * nothing happens on either day, and no screen names them before a run is published.
   * (user, 2026-12-21) "The deadlines Be generous enough that even when you're figuring it out the first time, and if
   * you're not great at video games, you can do it. Note that a human who is bad is different from an agent playing that
   * just keeps doing the same boneheaded thing over and over and over. The point is to make the human who is bad have to
   * actually Kind of optimize."
   * On time is set by a beginner who learns (sim/beginner.ts LEARNER, the `beginner` profile): slow hands, a first day of
   * dead ends, a night's money at the machine, and Fast and the second terminal found late. The same hands that never
   * learn (`stuck`) take many times as long. Early is what the best players do. Measured with
   *   npx tsx scripts/balance/streamer-money.ts 4201-4204
   * Both moved a day later when day 1 lost its coding (user, 2026-12-22: "for the first day you aren't vibecoding at
   * all").
   */
  earlyBy: 8,
  lateFrom: 18,
}
