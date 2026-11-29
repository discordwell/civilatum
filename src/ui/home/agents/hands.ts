// The player's hands on the home laptop: every action a key or a click takes, with its sound and the juice it
// needs to remember. Keys and buttons both call these, so a click and a keystroke never feel different.
import { canSend, currentCard } from '../../../sim/systems/agents'
import { researchLeft } from '../../../sim/systems/upgrades'
import type { Action, Agent, GameState, HomeTab, Research } from '../../../sim/types'
import { sfx } from '../../audio'
import { act } from '../../store'
import { homeJuice, noteSend, notePick, noteTyping } from './juice'
import type { Pick } from './juice'

/** One mashed keystroke into an agent's prompt. */
export function mash(s: GameState, a: Agent, keys = 1): void {
  sfx('key', 'home')
  noteTyping(homeJuice(), s, a.id)
  act({ type: 'agents/type', agentId: a.id, keys })
}

/** Enter: send the draft. A refusal still goes to the sim, which says why. */
export function send(s: GameState, a: Agent): void {
  if (canSend(s, a)) {
    sfx('send', 'home')
    noteSend(homeJuice(), a)
  } else sfx('deny', 'home')
  act({ type: 'agents/send', agentId: a.id })
}

/** Y or N on a permission prompt. */
export function answer(a: Agent, allow: boolean): void {
  sfx(allow ? 'click' : 'deny', 'home')
  act({ type: 'agents/permission', agentId: a.id, allow })
}

/** An option of the card the agent is waiting on, or "you decide". */
export function decide(a: Agent, pick: Pick): void {
  const card = currentCard(a)
  if (!card) return
  sfx('click', 'home')
  notePick(homeJuice(), a.id, pick, card)
  act(pick === 'punt' ? { type: 'agents/punt', agentId: a.id } : { type: 'agents/decide', agentId: a.id, optionId: pick.optionId })
}

/** One step of your attention on a research, or a refusal sound while it cools down. */
export function stepResearch(r: Research): void {
  if (r.cooldown > 0 || researchLeft(r).human <= 0) {
    sfx('deny', 'home')
    return
  }
  sfx('click', 'home')
  act({ type: 'upgrades/step', id: r.id })
}

/** Any other button on the home laptop. */
export function tap(action: Action): void {
  sfx('click', 'home')
  act(action)
}

/** Open a tab over the terminals, or close it back to them. */
export function openTab(from: HomeTab, to: HomeTab): void {
  if (from === to) return
  sfx(to === 'agents' ? 'close' : 'open', 'home')
  act({ type: 'player/homeTab', tab: to })
}
