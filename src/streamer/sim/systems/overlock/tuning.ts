/** Every number the Overlock system runs on (stream.md 11). */
export const OVERLOCK = {
  /**
   * The match reports about once a second. With no report for this long nobody is playing it (a window that stopped
   * drawing, a bot that left): on stream that reads as idle, never as the last good second held forever.
   */
  staleSec: 2.5,
  /**
   * Overlock raises at most one moment this often. A good player lands a headshot every second or two (the scripted
   * skilled player: 0.9 moments a second); chat cheers the play, not each shot, and one Gacha Gamblor ball a second
   * makes a moment about every ten seconds.
   */
  momentGapSec: 6,
}
