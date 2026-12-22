export const CLOCK = {
  /** A stream: 12:00 PM to 12:00 AM at 2 in-game minutes a real second. Milestones give no extra time (SPEC 3). */
  liveSec: 360,
  startMin: 12 * 60,
  minPerSec: 2,
  // (user, 2026-12-19) "let's not have a time limit or fail state": no day is the last, and no number of dead streams
  // in a row ends a run (clock.deadStreak still counts them: the next stream's title reads it). "If you really run dead
  // streams and burn yourself into poverty you just lose audience each time": a dead stream costs fans instead
  // (AUDIENCE.deadStreamFans). Until then day 20 ended an unpublished run, and so did three dead streams in a row.
  /**
   * Published by this day is early; from lateFrom on it is late; between, on time. Two lines of a score, not deadlines:
   * nothing happens on either day, and no screen names the second before a run is published (ui/bench/pace.ts).
   * (user, 2026-12-21) "The deadlines Be generous enough that even when you're figuring it out the first time, and if
   * you're not great at video games, you can do it. Note that a human who is bad is different from an agent playing that
   * just keeps doing the same boneheaded thing over and over and over. The point is to make the human who is bad have to
   * actually Kind of optimize."
   * On time is set by a beginner who learns (sim/beginner.ts LEARNER, the `beginner` profile): slow hands, a first day of
   * dead ends, a night's money at the machine, and some of what the bench says acted on. The same hands that never learn
   * (`stuck`) publish around day 100. Early is set by the best one pair of hands does (`personBest`: about half its runs).
   * Measured with
   *   npx tsx scripts/balance/streamer-money.ts 4201-4216 stuck,beginner,follower,personBest,best
   * and docs/BALANCE.md has the table. Early was day 4, then day 6 (2026-12-16), a mark only the scripts that type, spin
   * and talk in the same second reached; late was from day 11.
   */
  earlyBy: 7,
  lateFrom: 17,
}
