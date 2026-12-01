// The panes themselves, and what the rest of the game asks about them.
import type { Agent, GameState } from '../../types'
import { TIERS } from '../../../content/tiers'
import type { DecisionCard } from '../../../content/types'
import { clamp } from '../../util'
import { cardById } from './deck'
import { AGENT_TUNING as T, STATUS_RULES, URGENCY_PER_EXTRA_NEEDY } from './tuning'

export const AGENT_NAMES = ['claude-1', 'claude-2', 'claude-3', 'claude-4', 'claude-5', 'claude-6', 'claude-7', 'claude-8', 'claude-9', 'claude-10', 'claude-11', 'claude-12']

/**
 * A pane. A cold one is a new session (a pane you opened): it has not read the codebase, so its first prompt starts
 * with the read (AGENT_TUNING.coldReadSec). The first pane of the game is the session you left last night.
 */
export function makeAgent(s: GameState, cold = false): Agent {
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
    runFrom: 'prompt',
    cold,
    course: null,
    turned: false,
    interrupts: 0,
    rereadLeft: 0,
    effOut: 0,
    effUse: 0,
    lines: [{ text: cold ? 'New session. What are we building?' : 'Welcome back. What are we building?', tone: 'dim' }],
    rate: 0,
    totalOutput: 0,
    lineIn: 1,
    resumeTo: null,
  }
}

/**
 * Count output and usage toward an agent's efficiency and the fleet's. The usage is counted without the tier's
 * factor (TierDef.usageMult), so the number says how you run your agents, not how big the codebase is.
 */
export function noteEff(s: GameState, a: Agent, out: number, used: number): void {
  const use = used / (TIERS[s.project.tier]?.usageMult ?? 1)
  a.effOut += out
  a.effUse += use
  s.agents.effOut += out
  s.agents.effUse += use
  s.agents.outToday += out
  s.agents.usedToday += use
}

/** Output per usage unit of a lone agent on the base model over a full prompt's run, on course: 100% efficiency. */
const EFF_REF = (1 + T.momentumEndShare) / 2

/**
 * Output per usage unit (noteEff's, without the tier's factor), against a lone agent's full prompt run on course on
 * the base model: 1 is 100%. Null before any usage.
 */
export function efficiency(out: number, use: number): number | null {
  return use > 1e-6 ? out / use / EFF_REF : null
}

/** An agent's efficiency over the last moments (AGENT_TUNING.effWindowSec), or null before it has used anything. */
export const agentEfficiency = (a: Agent): number | null => efficiency(a.effOut, a.effUse)
/** The fleet's efficiency over the last moments. */
export const fleetEfficiency = (s: GameState): number | null => efficiency(s.agents.effOut, s.agents.effUse)

/**
 * True while the agent runs as a workflow: long-running mode is on, or it is on an orchestrator's ticket, which stays
 * the orchestrator's to its end even with long-running mode turned off part way. A workflow burns
 * mods.workflowUsageMult times the usage and the orchestrator catches its wrong turns. (user, 2026-11-30) "When you
 * get workflows, those are less efficient per token."
 */
export function inWorkflow(a: Agent): boolean {
  return a.autonomous || (a.runFrom === 'ticket' && a.runLeft > 0)
}

/**
 * The share of its output the agent producing on a target after `before` others keeps:
 * multiAgentFalloff^before, the same for a steered agent and a workflow. (user, 2026-11-30) "for multiple agents
 * working on the same task--there's a penalty, but you can mitigate it"
 */
export function sameTargetShare(s: GameState, before: number): number {
  return s.mods.multiAgentFalloff ** before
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

/**
 * 0..1: how good a prompt of `chars` characters is. Each character adds less than the last (AGENT_TUNING.promptCurve),
 * and a prompt of fullPromptChars or more is as good as a prompt gets.
 */
export function promptQuality(s: GameState, chars: number): number {
  const x = Math.min(1, Math.max(0, chars / s.mods.fullPromptChars))
  return (1 - Math.exp(-T.promptCurve * x)) / (1 - Math.exp(-T.promptCurve))
}

/** 0..1: how good the prompt in the draft would be if sent now. */
export function draftQuality(s: GameState, a: Agent): number {
  return promptQuality(s, a.draft.length)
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
