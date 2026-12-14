export const CLOCK = {
  /** A stream: 12:00 PM to 12:00 AM at 2 in-game minutes a real second. Milestones give no extra time (SPEC 3). */
  liveSec: 360,
  startMin: 12 * 60,
  minPerSec: 2,
  /** Day 20 ending unpublished loses the run: it bounds a run as Civilatum's 25 days do. */
  lastDay: 20,
  /** Dead streams in a row that lose the run. A stream that survives resets the count. */
  deadStreakLoses: 3,
}
