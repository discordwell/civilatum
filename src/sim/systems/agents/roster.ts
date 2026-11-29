// The panes themselves, and what the rest of the game asks about them.
import type { Agent, GameState } from '../../types'
import type { DecisionCard } from '../../../content/types'
import { clamp } from '../../util'
import { cardById } from './deck'
import { STATUS_RULES, URGENCY_PER_EXTRA_NEEDY } from './tuning'

export const AGENT_NAMES = ['claude-1', 'claude-2', 'claude-3', 'claude-4', 'claude-5', 'claude-6', 'claude-7', 'claude-8', 'claude-9', 'claude-10', 'claude-11', 'claude-12']

export function makeAgent(s: GameState): Agent {
  const n = s.agents.nextId++
  const taken = new Set(s.agents.list.map((a) => a.name))
  return {
    id: `agent${n}`,
    name: AGENT_NAMES.find((name) => !taken.has(name)) ?? `claude-${n}`,
    accountId: s.compute.accounts[0]?.id ?? null,
    status: 'idle',
    target: { kind: 'game' },
    momentum: 0,
    momentumStart: 0,
    runLeft: 0,
    runTotal: 0,
    sincePrompt: 0,
    drift: 0,
    autonomous: false,
    draft: '',
    draftGoal: '',
    permission: null,
    decision: null,
    lastOutcome: '',
    cardRun: false,
    lines: [{ text: 'Welcome back. What are we building?', tone: 'dim' }],
    rate: 0,
    totalOutput: 0,
    lineIn: 1,
    resumeTo: null,
  }
}

/** Agents producing output right now (working or drifting). */
export function activeAgents(s: GameState): Agent[] {
  return s.agents.list.filter((a) => STATUS_RULES[a.status].active)
}

/** 0..1: how badly the home laptop wants you. The neediest agent sets it; each other needy one adds a little. */
export function agentsUrgency(s: GameState): number {
  let top = 0
  let needy = 0
  for (const a of s.agents.list) {
    const u = STATUS_RULES[a.status].urgency(a)
    top = Math.max(top, u)
    if (u >= 0.5) needy += 1
  }
  return clamp(top + URGENCY_PER_EXTRA_NEEDY * Math.max(0, needy - 1), 0, 1)
}

/** The decision card a deciding agent is waiting on. */
export function currentCard(a: Agent): DecisionCard | undefined {
  return a.decision ? cardById(a.decision.cardId) : undefined
}

/** 0..1: how good the prompt in the draft would be if sent now. */
export function draftQuality(s: GameState, a: Agent): number {
  return Math.min(1, a.draft.length / s.mods.fullPromptChars)
}

/**
 * A long-running agent past its run whose output has gone negative: it makes slop, and it needs you. Before that it
 * is on its own, still building. Every count and label of drifting agents goes by this.
 */
export function offRails(a: Agent): boolean {
  return a.status === 'drifting' && a.momentum < 0
}

/**
 * Why the pane cannot be closed, or null when it can. An agent waiting on your answer keeps its pane (balance rule):
 * closing it and opening a fresh one would dodge the permission prompt or decision card for free. The question it
 * holds decides, not its status, so the rule holds while the agent is offline or out of usage too.
 */
export function closeRefusal(a: Agent): string | null {
  if (a.permission) return 'answer its permission prompt first'
  if (a.decision) return 'make its decision first'
  return null
}

export function canClose(a: Agent): boolean {
  return closeRefusal(a) === null
}

/** True when Enter would send the draft. */
export function canSend(s: GameState, a: Agent): boolean {
  return STATUS_RULES[a.status].promptRefusal === null && a.draft.length >= s.mods.minPromptChars
}
