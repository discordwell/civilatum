// Whether the agents wait on money now: a job that cannot pay its next second. Kept apart from jobs.ts so the guests
// system can read it without importing the agents, which reach the guests through the worker cap.
import type { GameState } from '../../types'

export const stalledForMoney = (s: GameState): boolean => s.agents.terminals.some((t) => t.job?.wait === 'money')
