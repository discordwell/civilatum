// Whether chat can say a line now: a line that claims or asks something (content/chat.ts LINE_NEEDS) is said only
// while that holds. The feed draws from a pool minus the lines that do not hold, with one pick as before.
import { LINE_NEEDS } from '../../../content/chat'
import type { LineNeed } from '../../../content/chat'
import type { GameState } from '../../types'
import { harnessOf, showingTurn, startCost, ticketFor } from '../agents/jobs'
import { canAfford } from '../money'

/**
 * Claude waits on the player: a job stopped at an Allow card or at a wrong turn to steer, or a terminal with nothing
 * running (no job, no Conductor to start one) and a ticket the money can start.
 */
export function claudeWaits(s: GameState): boolean {
  return s.agents.terminals.some((t) => {
    if (t.job) return t.job.pass?.ask?.state === 'asking' || showingTurn(t.job) !== null
    return !t.auto && ticketFor(s, t) !== null && canAfford(s, startCost(s, harnessOf(s, t.chip)), 'tokens')
  })
}

const HOLDS: Record<LineNeed, (s: GameState) => boolean> = {
  waits: claudeWaits,
}

/** Whether chat can say `text` now. */
export function canSay(s: GameState, text: string): boolean {
  const need = Object.hasOwn(LINE_NEEDS, text) ? LINE_NEEDS[text] : undefined
  return need === undefined || HOLDS[need](s)
}

/** The lines of `pool` chat can say now (every pool has lines that need nothing: needs.test.ts). */
export function sayable(s: GameState, pool: readonly string[]): readonly string[] {
  return pool.every((x) => canSay(s, x)) ? pool : pool.filter((x) => canSay(s, x))
}
