import { greats, type Great } from './best'
import { AIR, FALL, lately } from './memory'

/** `what` left out: there is nothing to see, and why. */
export interface Worth { words: string; what?: Great['what'] }

/** From here on it is rare; it is said so long, and not again before so many seconds of play. */
const RARE = 4, SAYS = 4 * 60, REST = 3 * 60 * 60
let said = -1e9
let now: { worth: Worth; tick: number } | null = null
let looked = 0
let whose: unknown = null

/** Somebody has asked, and there is no film to be had: he is told so, for two seconds and a half. */
let no: { worth: Worth; till: number } | null = null
export const refuse = (): void => void (no = { worth: { words: lately() ? 'clip what?' : 'no cameras in here.' }, till: performance.now() + 2500 })

/** Something rare has just happened, and is over: he can press the key without missing anything. */
export function worth(): Worth | null {
  if (no && performance.now() < no.till) return no.worth
  const m = lately()
  if (!m) return null
  if (whose !== m.s) (whose = m.s), (said = -1e9), (now = null), (looked = 0)
  const { tick } = m.s
  if (now && tick - now.tick < SAYS) return now.worth
  now = null
  // In the climb he remembers what was before it, and that was then.
  if (tick !== m.last) return null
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
