// Which ending text a finished run gets. Content tags an ending with `when`; this table says what each tag means.
import type { GameState } from '../../types'
import type { EndingText, EndingWhen } from '../../../content/endings'
import { pick } from '../../rng'
import { ENDING_TUNING } from './tuning'

export { ENDING_TUNING }

const HOLDS: Record<EndingWhen, (s: GameState) => boolean> = {
  lowHeat: (s) => s.job.heat < ENDING_TUNING.lowHeat,
  highHeat: (s) => s.job.heat >= ENDING_TUNING.highHeat,
  trusted: (s) => s.job.security >= ENDING_TUNING.trusted,
  breachHeld: (s) => s.incident.active && s.incident.breach < ENDING_TUNING.breachHeld,
  wishlisted: (s) => s.project.wishlists >= ENDING_TUNING.wishlisted,
  fast: (s) => s.clock.day <= ENDING_TUNING.fastDays,
  hallway: (s) => s.neighbors.list.some((n) => n.status !== 'stranger'),
  offRails: (s) => s.stats.offRails > 0,
  cloud: (s) => Math.max(s.compute.cloudBoxes, s.compute.cloudPeakToday) > 0,
}

/**
 * Pick an ending from `list`: one whose condition holds if any does, else one without a condition.
 * Deterministic: draws from the run's rng.
 */
export function pickEnding(s: GameState, list: readonly EndingText[]): EndingText {
  const fitting = list.filter((e) => e.when && HOLDS[e.when](s))
  const plain = list.filter((e) => !e.when)
  return pick(s, fitting.length > 0 ? fitting : plain.length > 0 ? plain : list)
}
