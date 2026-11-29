// Every status transition an agent can make, each with the line that explains it.
//
//   idle --prompt--> working --run ends--> idle | deciding | drifting (autonomous)
//   working --permission--> blocked --y/n--> working
//   deciding --decide/punt--> working          drifting --reset--> idle, --prompt--> working
//   working | drifting --account spent--> limited --switch / morning--> back
//   any --no machine slot--> offline --slot frees--> back
import type { Agent, AgentStatus, GameState, TermLine } from '../../types'
import type { DecisionCard, DecisionOption, OffRailsDef } from '../../../content/types'
import { LIMIT_MESSAGES, OFF_RAILS, PERMISSIONS, TASKS } from '../../../content/chatter'
import { chance, pick } from '../../rng'
import { emit, toast } from '../../util'
import { agentSlots, assignAccount, burnUsage } from '../compute'
import { charge } from '../economy'
import { adjustHeat, adjustSecurity } from '../job'
import { addSlop, loseProgress, tierNeed } from '../project'
import { puntPick, rollCard } from './deck'
import { LIMITED_LINE, OFFLINE_LINE, decisionText, eraFor, idleQuestion, note, permissionText, restoreLine, say, setStatus } from './terminal'
import { AGENT_TUNING as T, OFF_RAILS_COST, REALISM_RULES, STATUS_RULES } from './tuning'

export function accountLabel(s: GameState, accountId: string | null): string {
  return s.compute.accounts.find((x) => x.id === accountId)?.label ?? 'no account'
}

export function startRun(s: GameState, a: Agent, momentum: number, seconds: number, line: TermLine, fromCard = false): void {
  a.cardRun = fromCard
  a.momentum = momentum
  a.momentumStart = momentum
  a.runLeft = seconds
  a.runTotal = seconds
  a.sincePrompt = 0
  a.drift = 0
  setStatus(s, a, 'working', line)
}

/** Send the draft. Re-prompting a working agent restarts its run and never lowers its momentum: attention always helps. */
export function sendPrompt(s: GameState, a: Agent): void {
  const m = s.mods
  const quality = Math.min(1, a.draft.length / m.fullPromptChars)
  const momentum = m.promptBoost * (T.promptFloorShare + (1 - T.promptFloorShare) * quality)
  say(a, `> ${a.draft}`, 'user')
  a.draft = ''
  a.draftGoal = ''
  s.stats.prompts += 1
  const task = pick(s, TASKS[eraFor(s.project.tier)])
  startRun(s, a, a.status === 'working' ? Math.max(momentum, a.momentum) : momentum, m.runLengthSec, { text: `On it: ${task}.`, tone: 'out' })
  emit(s, { type: 'promptSent', agentId: a.id, quality })
}

export function stopIdle(s: GameState, a: Agent, text: string): void {
  a.momentum = 0
  a.momentumStart = 0
  a.runLeft = 0
  a.drift = 0
  a.rate = 0
  setStatus(s, a, 'idle', { text, tone: 'warn' })
}

/**
 * The run is over. An autonomous agent punts its own card or keeps going; a normal one stops or asks.
 * (Balance rule) A run a decision card started ends in a plain stop: the next card needs a prompt first, so even
 * staff mode, where every other stop raises a card, keeps you typing.
 */
export function endRun(s: GameState, a: Agent): void {
  a.runLeft = 0
  const mayCard = !a.cardRun
  a.cardRun = false
  if (a.autonomous) {
    const card = mayCard ? rollCard(s, false) : null
    if (card) return resolveDecision(s, a, card, puntPick(s, card), 'silent')
    return setStatus(s, a, 'drifting', { text: 'Run done. No new instructions, so I will keep going on my own.', tone: 'warn' })
  }
  const card = mayCard ? rollCard(s, true) : null
  if (card) return raiseDecision(s, a, card)
  stopIdle(s, a, idleQuestion(s))
}

function raiseDecision(s: GameState, a: Agent, card: DecisionCard): void {
  a.momentum = 0
  a.momentumStart = 0
  a.decision = { cardId: card.id, waited: 0 }
  for (const para of card.agent.split('\n')) if (para.trim()) say(a, para, 'out')
  card.options.forEach((o, i) => say(a, `  ${i + 1}. ${o.text}`, 'out'))
  setStatus(s, a, 'deciding', { text: decisionText(a), tone: 'warn' })
}

/** How a decision was made: by the player, by "you decide", or by an autonomous agent on its own. */
export type DecidedBy = 'player' | 'punt' | 'silent'

export function resolveDecision(s: GameState, a: Agent, card: DecisionCard, option: DecisionOption, by: DecidedBy): void {
  const m = s.mods
  a.decision = null
  a.lastOutcome = option.outcome
  if (by === 'player') say(a, `> ${option.text}`, 'user')
  if (by === 'punt') say(a, '> You decide.', 'user')
  if (by === 'silent') say(a, `Decided on my own: ${card.question}`, 'dim')
  if (by !== 'player') say(a, `Going with: ${option.text}`, 'dim')
  say(a, option.outcome, option.correct ? 'good' : 'bad')
  if (option.correct) {
    s.stats.decisionsRight += 1
    const bonus = 1 + m.decisionBonus + REALISM_RULES[s.realism].rightBonus
    startRun(s, a, m.promptBoost * bonus, m.runLengthSec * bonus, { text: 'Good call. Running with it.', tone: 'good' }, true)
  } else {
    s.stats.decisionsWrong += 1
    const slop = REALISM_RULES[s.realism].wrongSlop
    addSlop(s, slop)
    if (by !== 'silent') say(a, card.explanation, 'dim')
    startRun(s, a, T.wrongMomentum, m.runLengthSec * T.wrongRunShare, { text: `That cost us: +${slop} slop. Carrying on, slower.`, tone: 'bad' }, true)
  }
  emit(s, { type: 'decisionMade', agentId: a.id, cardId: card.id, correct: option.correct, punted: by !== 'player' })
}

export function raisePermission(s: GameState, a: Agent): void {
  const def = pick(s, PERMISSIONS)
  a.permission = { command: def.command, risky: def.risky, waited: 0 }
  setStatus(s, a, 'blocked', { text: permissionText(def.command), tone: 'warn' })
}

/** Allow a safe one: carry on. Deny a safe one: shorter run. Deny a risky one: small bonus. Allow a risky one: maybe chaos. */
export function answerPermission(s: GameState, a: Agent, allow: boolean): void {
  const p = a.permission
  if (!p) return
  a.permission = null
  say(a, allow ? '> y' : '> n', 'user')
  if (!p.risky && allow) return setStatus(s, a, 'working', { text: 'Allowed. Carrying on.', tone: 'out' })
  if (!p.risky) {
    a.runLeft *= 1 - T.denySafeRunLoss
    addSlop(s, T.denySafeSlop)
    return setStatus(s, a, 'working', { text: `Denied. Hacking around it: +${T.denySafeSlop} slop, and this run will be shorter.`, tone: 'warn' })
  }
  if (!allow) {
    a.momentum += T.denyRiskyBonus * s.mods.promptBoost
    return setStatus(s, a, 'working', { text: 'Denied. Fair. Back on task.', tone: 'good' })
  }
  say(a, `Running ${p.command}`, 'bad')
  const wentWrong = chance(s, T.allowRiskyIncidentChance)
  if (wentWrong) goOffRails(s, a)
  setStatus(s, a, 'working', wentWrong ? { text: 'Well. Carrying on.', tone: 'warn' } : { text: 'Nothing caught fire. Carrying on.', tone: 'out' })
}

function applyOffRails(s: GameState, a: Agent, def: OffRailsDef): void {
  const cost = OFF_RAILS_COST[def.effect] * def.severity
  switch (def.effect) {
    case 'slop':
      return addSlop(s, cost)
    case 'lostProgress':
      return loseProgress(s, cost * tierNeed(s))
    case 'heat':
      return adjustHeat(s, cost, def.title)
    case 'money':
      return charge(s, cost, def.title)
    case 'usage':
      return burnUsage(s, a.accountId, cost)
    case 'jobSecurity':
      return adjustSecurity(s, -cost, def.title)
  }
}

export function goOffRails(s: GameState, a: Agent): void {
  const def = pick(s, OFF_RAILS)
  applyOffRails(s, a, def)
  say(a, `${def.title}.`, 'bad')
  say(a, def.description, 'warn')
  s.stats.offRails += 1
  s.agents.offRailsToday += 1
  emit(s, { type: 'agentOffRails', agentId: a.id, contentId: def.id, title: def.title, severity: def.severity })
  toast(s, `${a.name}: ${def.title}`, 'bad', 'home')
}

/** The agent's account is spent. It holds its run until it gets usage again. Compute announces the spent account. */
export function becomeLimited(s: GameState, a: Agent): void {
  a.resumeTo = a.status
  a.rate = 0
  say(a, pick(s, LIMIT_MESSAGES), 'dim')
  setStatus(s, a, 'limited', LIMITED_LINE)
}

/**
 * An account is gone (a neighbour pulled it). Its agents move to an account with usage left; when none has any,
 * they sit on another account (or none), and a working one is limited until it gets usage again.
 */
export function accountLost(s: GameState, accountId: string): void {
  for (const a of s.agents.list) {
    if (a.accountId !== accountId) continue
    if (assignAccount(s, a)) {
      note(a, `That account is gone. Switched to ${accountLabel(s, a.accountId)}.`, 'dim')
      continue
    }
    a.accountId = s.compute.accounts[0]?.id ?? null
    note(a, 'That account is gone, and every other one is spent.', 'bad')
    if (STATUS_RULES[a.status].active) becomeLimited(s, a)
  }
}

/** A research project finished: agents still aimed at it go back to the game. */
export function researchDone(s: GameState, upgradeId: string): void {
  for (const a of s.agents.list) {
    if (a.target.kind !== 'upgrade' || a.target.id !== upgradeId) continue
    a.target = { kind: 'game' }
    note(a, 'That research is done. Back on the game.', 'dim')
  }
}

/** End a limit or offline hold: back to whatever the agent was doing, saying so. */
export function resume(s: GameState, a: Agent): void {
  const to: AgentStatus = a.resumeTo ?? 'idle'
  a.resumeTo = null
  if (to === 'idle' || to === 'limited' || to === 'offline') return stopIdle(s, a, restoreLine(a, 'idle').text)
  setStatus(s, a, to, restoreLine(a, to))
}

/** Move an agent to an account with usage left, and a limited one back to work. False when every account is spent. */
export function switchAccount(s: GameState, a: Agent): boolean {
  const before = a.accountId
  if (!assignAccount(s, a)) return false
  if (a.accountId !== before) note(a, `Switched to ${accountLabel(s, a.accountId)}.`, 'dim')
  if (a.status === 'limited') resume(s, a)
  return true
}

/** The first agentSlots agents in list order have a machine; the rest are offline until one frees up. */
export function syncSlots(s: GameState): void {
  const slots = agentSlots(s)
  s.agents.list.forEach((a, i) => {
    if (i >= slots && a.status !== 'offline') {
      if (a.status !== 'limited') a.resumeTo = a.status
      a.rate = 0
      setStatus(s, a, 'offline', OFFLINE_LINE)
    } else if (i < slots && a.status === 'offline') {
      say(a, 'Back online.', 'dim')
      resume(s, a)
    }
  })
}
