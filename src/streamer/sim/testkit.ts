// For the tests that play the simulation.
import { deskProblems } from './systems/desk'
import type { GameState } from './types'

/** What is wrong with a state: a number that is not finite, a list that grows without bound, a debt, a broken desk. */
export function stateProblems(s: GameState): string[] {
  const out: string[] = []
  const walk = (v: unknown, path: string): void => {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) out.push(`${path} is ${v}`)
    } else if (Array.isArray(v)) {
      if (v.length > 1000) out.push(`${path} holds ${v.length}`)
      v.forEach((x, i) => walk(x, `${path}[${i}]`))
    } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`)
  }
  walk(s, 's')
  if (s.audience.viewers < 0 || s.audience.fans < 0) out.push('negative viewers or fans')
  if (s.money.balance < 0 || s.money.credit < 0) out.push('negative money')
  return [...out, ...deskProblems(s.desk)]
}
