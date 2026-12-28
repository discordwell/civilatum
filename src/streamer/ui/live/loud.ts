// One thing at a time is loud. What asks for the player now, the most urgent first: a wrong turn runs out, a guest's email
// runs out, a permission prompt stops its job, a new build of his game waits to be opened. The first has the colour and its key, the rest wait as outlines.
import { showingTurn } from '../../sim/systems/agents'
import { readyShown, unopened } from '../../sim/systems/build'
import type { PaneId } from '../../sim/systems/desk/types'
import { AUDIENCE } from '../../sim/systems/audience'
import type { GameState } from '../../sim/types'
import { waitingInvite } from '../windows/call/invite'
import { termState } from '../windows/terminal/view'

export type Asking = { pane: PaneId; why: 'steer' | 'ask' | 'invite' | 'new'; left: number | null }

/** Everything that asks, the loud one first. */
export function asking(s: GameState): Asking[] {
  if (s.clock.phase !== 'live') return []
  const out: Asking[] = []
  for (const t of s.agents.terminals) {
    const st = termState(s, t)
    if (st === 'steer') out.push({ pane: `term:${t.id}`, why: 'steer', left: showingTurn(t.job)!.left })
    else if (st === 'ask') out.push({ pane: `term:${t.id}`, why: 'ask', left: null })
  }
  if (waitingInvite(s)) out.push({ pane: 'inbox', why: 'invite', left: null })
  if (unopened(s)) out.push({ pane: 'roblox', why: 'new', left: null })
  const RANK = { steer: 0, invite: 1, ask: 2, new: 3 }
  return out.sort((a, b) => RANK[a.why] - RANK[b.why] || (a.left ?? 0) - (b.left ?? 0))
}

/** The one that is loud: none while chat walks out (the number is), under a light (its sign is), while a playtest has the hands, or Publish stands on the stream. */
export const loudOf = (s: GameState): PaneId | null =>
  leaving(s) !== null || s.lights.on || s.build.playtest || readyShown(s) ? null : (asking(s)[0]?.pane ?? null)

/** Something is loud, so Spin is not gold. */
export const hushed = (s: GameState): boolean => leaving(s) !== null || s.lights.on !== null || loudOf(s) !== null

/** Seconds until the stream ends for want of a viewer, or null. */
export function leaving(s: GameState): number | null {
  return s.clock.phase === 'live' && s.audience.deadSec > 0 ? Math.max(0, AUDIENCE.deadSec - s.audience.deadSec) : null
}
