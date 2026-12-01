// The player's hands on the home laptop: every agents/* action.
import type { Action, Agent, AgentTarget, GameState } from '../../types'
import { PROMPTS } from '../../../content/chatter'
import type { DecisionCard, DecisionOption } from '../../../content/types'
import { chance } from '../../rng'
import { canUse, toast } from '../../util'
import { agentSlots, assignAccount } from '../compute'
import { typingFactor } from '../economy'
import { upgradeDef } from '../upgrades'
import { cardById, puntPick } from './deck'
import { answerPermission, nextTicket, resolveDecision, sendPrompt, stopIdle, switchAccount, type DecidedBy } from './lifecycle'
import { closeRefusal, makeAgent } from './roster'
import { note, say } from './terminal'
import { STATUS_RULES } from './tuning'

type AgentAction = Extract<Action, { type: `agents/${string}` }>

function nextPrompt(s: GameState): string {
  return PROMPTS[s.agents.seenPrompts++ % PROMPTS.length]!
}

/** Prompt characters one mashed keystroke types: charsPerKey * typingMult * typingFactor. */
export function promptCharsPerKey(s: GameState): number {
  return s.mods.charsPerKey * s.mods.typingMult * typingFactor(s)
}

/**
 * Each keystroke types promptCharsPerKey characters of the corpus. A fractional share rounds up by chance so hangry
 * typing is slower on average without losing whole keys.
 */
function typeInto(s: GameState, a: Agent, keys: number): void {
  const want = Math.max(0, keys) * promptCharsPerKey(s)
  typeChars(s, a, Math.floor(want) + (want % 1 > 0 && chance(s, want % 1) ? 1 : 0))
}

/**
 * Type exactly `n` characters of the corpus into the draft. Once the draft has reached full quality, typing stops at
 * the end of the current prompt; before that the next prompt is appended. (user, 2026-11-30: "type the words") Type
 * mode sends the characters the player typed one for one (agents/typeText), with no dice.
 */
function typeChars(s: GameState, a: Agent, chars: number): void {
  let n = Math.floor(chars)
  while (n > 0) {
    if (a.draft.length >= a.draftGoal.length) {
      if (a.draft.length >= s.mods.fullPromptChars) return
      a.draftGoal = a.draftGoal ? `${a.draftGoal} ${nextPrompt(s)}` : nextPrompt(s)
    }
    const take = Math.min(n, a.draftGoal.length - a.draft.length)
    a.draft = a.draftGoal.slice(0, a.draft.length + take)
    n -= take
  }
}

/**
 * The text the draft grows into from where it stands: the rest of its prompt and the prompts typing would add after
 * it, up to full quality, as typeChars adds them. Pure: type mode shows it as the text to type.
 */
export function promptAhead(s: GameState, a: Agent): string {
  let goal = a.draftGoal
  let seen = s.agents.seenPrompts
  while (goal.length < s.mods.fullPromptChars) {
    const next = PROMPTS[seen++ % PROMPTS.length]!
    goal = goal ? `${goal} ${next}` : next
  }
  return goal.slice(a.draft.length)
}

function targetName(t: AgentTarget): string {
  if (t.kind === 'game') return 'the game'
  if (t.kind === 'refactor') return 'refactoring (cleaning up slop)'
  return `research: ${upgradeDef(t.id)?.name ?? t.id}`
}

function setTarget(s: GameState, a: Agent, target: AgentTarget): void {
  if (target.kind === 'upgrade' && !s.upgrades.active.some((r) => r.id === target.id)) {
    toast(s, 'Start that research before pointing an agent at it', 'info', 'home')
    return
  }
  a.target = target
  note(a, `Target: ${targetName(target)}.`, 'dim')
}

function spawn(s: GameState): void {
  if (s.agents.list.length >= agentSlots(s)) {
    toast(s, 'No free slot. Rent a cloud box to run another agent.', 'info', 'home')
    return
  }
  const a = makeAgent(s, true)
  assignAccount(s, a)
  s.agents.list.push(a)
  s.player.focusAgentId = a.id
}

function kill(s: GameState, a: Agent): void {
  const refusal = closeRefusal(a)
  if (refusal) {
    toast(s, `${a.name}: ${refusal}`, 'info', 'home')
    return
  }
  s.agents.list = s.agents.list.filter((x) => x !== a)
  if (s.player.focusAgentId === a.id) s.player.focusAgentId = s.agents.list[0]?.id ?? null
}

function send(s: GameState, a: Agent): void {
  const refusal = STATUS_RULES[a.status].promptRefusal
  if (refusal) {
    toast(s, `${a.name}: ${refusal}`, 'info', 'home')
    return
  }
  if (a.draft.length < s.mods.minPromptChars) {
    toast(s, `Keep typing: a prompt needs ${s.mods.minPromptChars} characters`, 'info', 'home')
    return
  }
  sendPrompt(s, a)
}

function setAutonomous(s: GameState, a: Agent, on: boolean): void {
  if (on && !s.mods.autonomousUnlocked) {
    toast(s, 'Long-running mode needs research first', 'info', 'home')
    return
  }
  if (a.autonomous === on) return
  a.autonomous = on
  if (on) {
    // A stopped agent does not wait for you once it runs long: the orchestrator hands it its next ticket at once.
    // Without one there is nothing to go on yet, and the line says so.
    if (a.status === 'idle' && !s.mods.orchestrated) return note(a, 'Long-running mode on. Give me a task and I will not stop to ask.', 'dim')
    note(a, 'Long-running mode on. I will not stop to ask.', 'dim')
    if (a.status === 'idle') nextTicket(s, a)
    return
  }
  const ticket = a.runFrom === 'ticket' && a.runLeft > 0 // the orchestrator's to its end (inWorkflow)
  note(a, ticket ? 'Long-running mode off after this ticket.' : 'Long-running mode off. I will stop and ask.', 'dim')
  if (a.status === 'drifting') stopIdle(s, a, 'Stopped. Should I proceed?')
  if (a.resumeTo === 'drifting') a.resumeTo = 'idle'
}

function decide(s: GameState, a: Agent, by: DecidedBy, choose: (card: DecisionCard) => DecisionOption | undefined): void {
  if (a.status !== 'deciding' || !a.decision) return
  const card = cardById(a.decision.cardId)
  if (!card) {
    a.decision = null
    return stopIdle(s, a, 'Lost my train of thought. Should I proceed?')
  }
  const option = choose(card)
  if (option) resolveDecision(s, a, card, option, by)
}

function apply(s: GameState, action: AgentAction): void {
  if (action.type === 'agents/spawn') return spawn(s)
  const a = s.agents.list.find((x) => x.id === action.agentId)
  if (!a) return
  switch (action.type) {
    case 'agents/kill':
      return kill(s, a)
    case 'agents/type':
      if (a.status !== 'offline') typeInto(s, a, action.keys)
      return
    case 'agents/typeText':
      if (a.status !== 'offline' && action.chars > 0) typeChars(s, a, action.chars)
      return
    case 'agents/send':
      return send(s, a)
    case 'agents/permission':
      if (a.status === 'blocked') answerPermission(s, a, action.allow)
      return
    case 'agents/decide':
      return decide(s, a, 'player', (card) => card.options.find((o) => o.id === action.optionId))
    case 'agents/punt':
      return decide(s, a, 'punt', (card) => puntPick(s, card))
    case 'agents/setTarget':
      return setTarget(s, a, action.target)
    case 'agents/setAutonomous':
      return setAutonomous(s, a, action.on)
    case 'agents/reset':
      if (a.status !== 'drifting') return
      say(a, '> git reset --hard', 'user')
      return stopIdle(s, a, 'Back to the last good commit. Should I proceed?')
    case 'agents/switchAccount':
      if (!switchAccount(s, a)) note(a, 'Every account is spent. Usage resets at 9:00 AM.', 'bad')
      return
  }
}

/** Handle an agents/* action. True when the action was ours, even if the moment did not allow it. */
export function handleAgentAction(s: GameState, action: Action): boolean {
  if (!action.type.startsWith('agents/')) return false
  if (canUse(s, 'home')) apply(s, action as AgentAction)
  return true
}
