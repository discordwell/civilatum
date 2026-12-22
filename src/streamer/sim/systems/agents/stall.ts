// Whether a job is on hold for money now. Kept apart from jobs.ts so the guests system can read it without importing
// the terminals, which reach the guests through their rush.
import type { GameState } from '../../types'

export const stalledForMoney = (s: GameState): boolean => s.agents.terminals.some((t) => t.job?.held)
