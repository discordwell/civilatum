// Agents (home laptop): terminal panes of Claude agents you prompt, unblock and keep on the rails.
// See docs/DESIGN.md, "Agents (home laptop)". Owner: agents.
//   tuning.ts     every constant and the per-status / per-realism rule tables
//   lifecycle.ts  every status transition
//   tick.ts       one sim step: usage, output, momentum, drift
//   actions.ts    the player's agents/* actions
//   terminal.ts   what the panes say
//   deck.ts       decision cards
import type { System } from '../../types'
import { handleAgentAction } from './actions'
import { accountLost, researchDone, resume } from './lifecycle'
import { efficiency, makeAgent } from './roster'
import { say } from './terminal'
import { tickAgents } from './tick'

export { AGENT_NAMES, activeAgents, agentEfficiency, agentsUrgency, canClose, canSend, closeRefusal, currentCard, draftQuality, efficiency, fleetEfficiency, inWorkflow, makeAgent, offRails, promptQuality, sameTargetShare } from './roster'
export { turnDef } from './lifecycle'
export { promptAhead, promptCharsPerKey } from './actions'
export { streamShowsTurn } from './terminal'
export { AGENT_TUNING, REALISM_RULES } from './tuning'

export const agentsSystem: System = {
  id: 'agents',
  init(s) {
    s.agents = { list: [], nextId: 1, seenCards: [], seenPrompts: 0, offRailsToday: 0, effOut: 0, effUse: 0, outToday: 0, usedToday: 0 }
    s.agents.list.push(makeAgent(s))
    s.player.focusAgentId = s.agents.list[0]!.id
  },
  onDayStart(s) {
    s.agents.offRailsToday = 0
    s.agents.outToday = 0
    s.agents.usedToday = 0
    for (const a of s.agents.list) {
      if (a.status !== 'limited') continue
      say(a, 'Usage reset overnight.', 'dim')
      resume(s, a)
    }
  },
  tick: tickAgents,
  handle: handleAgentAction,
  onEvent(s, ev) {
    if (ev.type === 'accountLost') accountLost(s, ev.accountId)
    else if (ev.type === 'upgradeDone') researchDone(s, ev.id)
  },
  onDayEnd(s, summary) {
    const n = s.agents.offRailsToday
    if (n > 0) summary.notes.push({ label: `Agents went off the rails ${n} time${n === 1 ? '' : 's'}`, tone: 'bad' })
    const eff = efficiency(s.agents.outToday, s.agents.usedToday)
    if (s.mods.effMeter && eff !== null) summary.notes.push({ label: `Fleet efficiency today: ${Math.round(eff * 100)}%`, tone: 'neutral' })
  },
}
