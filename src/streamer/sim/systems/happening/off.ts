import type { GameState } from '../../types'

/** His computer restarts: for ten seconds there is a circle and nothing else on it, and no game goes on. */
export const computerOff = (s: GameState): boolean => s.happening.on?.look === 'circle'

/** Today has had something of its own, or has it now: no guest comes as well. */
export const hadToday = ({ happening, clock }: GameState): boolean => happening.on !== null || happening.been.at(-1)?.day === clock.day

/** Chat comes back to it, an hour later: four lines that answer each other. The rest of chat looks on, as it does for a scene of Claude's. */
export const comesBack = (s: GameState): boolean => s.happening.after?.alone === true
