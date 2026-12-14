import { configOf, driveTime, on } from './core'
import type { DriveState } from './types'

// The words a build's HUD shows, as pure functions, so a bug in the HUD (timerHours) is a change you can test.

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')

/** The build's clock: lap time on the lot's rally, time left in the stunt game, time on the road on the highway. */
export function clockText(s: DriveState): string {
  const cfg = configOf(s)
  const secs =
    cfg.goal.kind === 'lap'
      ? s.t - s.lap.startT
      : cfg.goal.kind === 'score'
        ? Math.max(0, cfg.seconds - driveTime(s))
        : driveTime(s)
  // timerHours: someone formatted seconds as hours, and kept the hundredths as a fourth field.
  if (on(s, 'timerHours')) return `0:00:${pad(secs / 60)}:${pad(secs % 60)} h`
  if (cfg.goal.kind === 'score') return `${Math.ceil(secs - 1e-6)}`
  // Whole tenths first, so 3.4999999 from adding up 1/60 s ticks reads 3.5.
  const tenths = Math.round(secs * 10)
  return `${Math.floor(tenths / 600)}:${pad((tenths / 10) % 60)}.${tenths % 10}`
}

/** The gate counter: "2/3" on the lot, the checkpoint count on the highway. */
export function gateText(s: DriveState): string {
  if (configOf(s).world === 'lot') return `${s.lap.passed}/${s.gates.length - 1}`
  return `${s.lap.passed}`
}

/** The newest trick while it is fresh, for the centre of the stunt HUD. */
export function trickPopup(s: DriveState): { name: string; points: number; combo: number } | null {
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const m = s.moments[i]!
    if (s.t - m.t >= 1.6) return null
    if (m.kind === 'trick') return { name: m.name, points: m.points, combo: s.combo }
  }
  return null
}

/**
 * A whole number with commas between thousands: 12,345. Not toLocaleString: the first call to it in a page loads the
 * locale's number data, about 5 ms, and in the builds whose HUD shows no big number that first call was the end card's.
 */
export function thousands(n: number): string {
  const whole = Math.round(n)
  const digits = String(Math.abs(whole)).replace(/\B(?=(\d{3})+$)/g, ',')
  return whole < 0 ? `-${digits}` : digits
}

/** Metres from home on the highway. */
export const distanceFromHome = (s: DriveState): number => Math.max(0, Math.round(s.car.pos[2] - s.startZ))

/** Metres to the next stop, or null past the last one. */
export function toNextStop(s: DriveState): number | null {
  const next = s.stops.at[s.stops.reached]
  return next === undefined ? null : Math.max(0, Math.round(next - (s.car.pos[2] - s.startZ)))
}

/** The family's mood as a face, for the HUD's four (or five) faces. */
export function moodFace(morale: number): 'happy' | 'okay' | 'sad' {
  return morale > 0.6 ? 'happy' : morale > 0.3 ? 'okay' : 'sad'
}
