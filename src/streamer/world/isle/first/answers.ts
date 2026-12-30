import { SAID } from '../../ride/moments'
import type { Moment, V3 } from '../../types'

// Has anything answered him? What the ride says about himself is no answer; what the world does to him, or shows him near by, is.

const HIS = new Set<string>([...Object.keys(SAID).filter((k) => !['hat', 'boing', 'shot', 'caught', 'splash', 'rail', 'place'].includes(k)), 'tk', 'tik', 'window-shut', 'puff'])
/** By its weight: so many metres away he still takes it for his. */
const NEAR = [0, 16, 40, 120, 120, 200] as const
export const answers = (m: Moment, at: V3): boolean =>
  // The ducklings behind him peep all the time.
  !HIS.has(m.kind) && !(m.weight < 2 && (m.kind === 'peep' || m.kind === 'quack')) && Math.hypot(m.at[0] - at[0], m.at[2] - at[2]) < NEAR[Math.min(5, Math.round(m.weight))]!
