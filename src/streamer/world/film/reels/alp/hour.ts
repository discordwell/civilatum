import type { Rules } from '../../../games/alp'
import type { State } from '../../../types'

/** It stays that hour: in the game the sun rises by itself, and in a film of ten seconds it had gone from the first light to noon (2027-01-01). For `Run.set`. */
export const stays = (hour: number) => (s: State): void => void Object.assign(s.game as Rules, { hour, told: -1 } satisfies Partial<Rules>)
