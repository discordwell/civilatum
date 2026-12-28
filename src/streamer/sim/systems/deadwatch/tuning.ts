/** Every number the Deadwatch system runs on (stream.md 11). */
export const DEADWATCH = {
  /** The hands (report perf) Deadwatch is weighed by while nobody plays it: an ordinary person's, a little above. */
  typicalPerf: 0.3,
  /** What a match's ending is worth for the 15 seconds of its scene, as if it were play this good. */
  endingPerf: { won: 1, lost: 0.5 },
  /**
   * The match reports about once a second. With no report for this long nobody is playing it (a window that stopped
   * drawing, a bot that left): on stream that reads as idle, never as the last good second held forever.
   */
  staleSec: 2.5,
  /** Day 1: hands that have not moved yet are finding the keys for this long after the match came on or was handed back. */
  findKeysSec: 12,
  /**
   * Deadwatch raises at most one moment this often. A good player lands a headshot every second or two (the scripted
   * skilled player: 0.9 moments a second); chat cheers the play, not each shot, and one Gacha Gamblor ball a second
   * makes a moment about every ten seconds.
   */
  momentGapSec: 6,
  /**
   * Keys taken off the match (a prompt typed, a card or an ask answered, its reports "unfocused") read for this long as
   * a game paused, worth nothing, before they read as idle. (user, 2026-12-19) "you do have to play deadwatch to build
   * up a critical audience again. but you can do that": a climb is Deadwatch all day, and the player still has to type
   * now and then. Regression (play3-climb, climb2 day 22, by hand in Chrome): at interest 22.5 a 12-s prompt and the asks
   * clicked on the way back took interest to 0 within 5 s of leaving (idle reads -0.5 at once) and chat left: -6,980
   * fans. Hands left still on the match (no input) are idle as before.
   */
  awaySec: 20,
}
