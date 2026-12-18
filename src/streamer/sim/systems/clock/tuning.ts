export const CLOCK = {
  /** A stream: 12:00 PM to 12:00 AM at 2 in-game minutes a real second. Milestones give no extra time (SPEC 3). */
  liveSec: 360,
  startMin: 12 * 60,
  minPerSec: 2,
  /** Day 20 ending unpublished loses the run: it bounds a run as Civilatum's 25 days do. */
  lastDay: 20,
  /** Dead streams in a row that lose the run. A stream that survives resets the count. */
  deadStreakLoses: 3,
  /**
   * Published by this day is early; from lateFrom on it is late; between, on time. Early was day 4 (economy.md's
   * speedrun, from a prototype where tokens cost a tenth of today's). Moved to day 6 on 2026-12-16 (build-economy-w3e)
   * against scripts/balance/streamer-season.ts: the best play the bot has (the best profile: 7 keys a second, every
   * card and upgrade, a Conductor from day 3, fast mode while the money holds) publishes on day 6 on 9 or 10 of seeds
   * 1 to 11 (fix-economy-w3e-r1). Day 1 has no Swarm to buy, so its points are what can be typed; from day 3 the best
   * is limited by money, reaching 10,000 points late on day 5; stage 3 then takes most of day 6, 90-second playtests
   * of the last build, and a fix that does not hold can push the last one past midnight. The expert publishes on
   * days 7 and 8, the keys player on 8 to 10, the average keys-only player on 13 and 14.
   */
  earlyBy: 6,
  lateFrom: 11,
}
