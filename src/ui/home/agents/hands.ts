// The player's hands on the home laptop: every action a key or a click takes, with its sound and the juice it
// needs to remember. Keys and buttons both call these, so a click and a keystroke never feel different.
import { canSend, currentCard } from '../../../sim/systems/agents'
import type { Action, Agent, GameState, HomeTab } from '../../../sim/types'
import { sfx } from '../../audio'
import { act } from '../../store'
import { typeKey, typedPrompt, typingRatio } from '../../typing/hands'
import { homeJuice, noteSend, notePick, noteTyping } from './juice'
import type { Pick } from './juice'

/** One mashed keystroke into an agent's prompt. */
export function mash(s: GameState, a: Agent, keys = 1): void {
  sfx('key', 'home')
  noteTyping(homeJuice(), s, a.id)
  act({ type: 'agents/type', agentId: a.id, keys })
}

/**
 * (user, 2026-11-30) "type the words instead of keyboard mashing": one key of type mode into an agent's prompt. Only
 * the next letter types (typing/model pressKey); a wrong one buzzes small and is marked, and the draft keeps all it had.
 */
export function typeWord(s: GameState, a: Agent, key: string): void {
  const { text, at } = typedPrompt(s, a)
  const r = typeKey('home', a.id, text, at, key, typingRatio(s, 'home'))
  noteTyping(homeJuice(), s, a.id)
  switch (r.kind) {
    case 'right':
    case 'complete':
      sfx('key', 'home')
      act({ type: 'agents/typeText', agentId: a.id, chars: r.to - at })
      return
    case 'fumble':
      return sfx('key', 'home')
    case 'wrong':
    case 'done':
      return sfx('typo', 'home')
    case 'harmless':
      return
  }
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
