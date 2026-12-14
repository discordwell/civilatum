// How many readings a second the tracker may take: 30, or 15 while frames run late, so the game keeps its frame rate
// on a slower machine. Pure: it is told about frames and readings and answers with the cap.

/** An animation frame slower than this missed at least one refresh on a 60 Hz screen. */
const LATE_FRAME_MS = 25
/** A gap this long means the tab was hidden or the page paused, not that the machine is slow. */
const PAUSED_MS = 250
const WINDOW_MS = 2000
/** How long frames must run on time before the cap goes back up. */
const CALM_MS = 5000

export class RateGovernor {
  cap: 30 | 15 = 30
  private frames: { at: number; late: boolean }[] = []
  private trips: { at: number; ms: number }[] = []
  private calmSince: number | null = null

  /** An animation frame drew `intervalMs` after the one before. */
  frame(at: number, intervalMs: number) {
    if (intervalMs > PAUSED_MS) return
    this.frames.push({ at, late: intervalMs > LATE_FRAME_MS })
  }

  /** A reading came back `ms` after its camera frame was sent to the tracker. */
  trip(at: number, ms: number) {
    this.trips.push({ at, ms })
  }

  update(now: number): 30 | 15 {
    const since = now - WINDOW_MS
    while (this.frames.length && this.frames[0].at < since) this.frames.shift()
    while (this.trips.length && this.trips[0].at < since) this.trips.shift()
    const lateShare = this.frames.length >= 20 ? this.frames.filter((f) => f.late).length / this.frames.length : 0
    const ms = this.trips.map((x) => x.ms).sort((a, b) => a - b)
    const trip = ms.length >= 5 ? ms[ms.length >> 1] : 0
    if (lateShare > 0.1 || trip > 1000 / 30) {
      this.cap = 15
      this.calmSince = null
    } else if (lateShare <= 0.03 && trip <= 25) {
      this.calmSince ??= now
      if (now - this.calmSince >= CALM_MS) this.cap = 30
    } else this.calmSince = null
    return this.cap
  }
}
