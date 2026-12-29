import type { GameState } from '../../types'

/** His computer restarts: for ten seconds there is a circle and nothing else on it, and no game goes on. */
export const computerOff = (s: GameState): boolean => s.happening.on?.look === 'circle'
