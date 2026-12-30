import { greats, type Great } from './best'
import { AIR, FALL, lately } from './memory'

export interface Worth { words: string; what: Great['what'] }

/** From here on it is rare; it is said so long, and not again before so many seconds of play. */
const RARE = 4, SAYS = 4 * 60, REST = 3 * 60 * 60
let said = -1e9
let now: { worth: Worth; tick: number } | null = null
let looked = 0
let whose: unknown = null

/** Something rare has just happened, and is over: he can press the key without missing anything. */
export function worth(): Worth | null {
  const m = lately()
  if (!m) return null
  if (whose !== m.s) (whose = m.s), (said = -1e9), (now = null), (looked = 0)
  if (now && m.last - now.tick < SAYS) return now.worth
  now = null
  // Twice a second is often enough.
  if (m.last - said < REST || m.last - looked < 30) return null
  looked = m.last
  // Not while he flies or lies there: it is over when he rolls again.
  for (let t = m.last; t > m.last - 24 && t >= m.first; t--) if (m.at(t)[AIR] || m.at(t)[FALL]) return null
  const from = Math.max(m.last - 9 * 60, m.first)
  const g = greats(m, from, m.last).filter((x) => x.worth >= RARE && x.to < m.last - 20 && x.to > m.last - 210).at(-1)
  if (!g) return null
  said = m.last
  now = { worth: { words: 'clip that?', what: g.what }, tick: m.last }
  return now.worth
}
