import type { GameState } from '../../types'

/** His computer restarts: for ten seconds there is a circle and nothing else on it, and no game goes on. */
export const computerOff = (s: GameState): boolean => s.happening.on?.look === 'circle'

/** Today has had something of its own, or has it now: no guest comes as well. */
export const hadToday = ({ happening, clock }: GameState): boolean => happening.on !== null || happening.been.at(-1)?.day === clock.day
