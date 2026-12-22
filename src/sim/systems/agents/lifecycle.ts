// Every status transition an agent can make, each with the line that explains it.
//
//   idle --prompt--> working --run ends--> idle | deciding | drifting (autonomous) | working (orchestrated)
//   a new pane's first prompt: working, reading the codebase first
//   working --wrong turn--> working, off course --prompt (steer) | lands--> working, on course
//   working --permission--> blocked --y/n--> working
//   deciding --decide/punt--> working          drifting --reset--> idle, --prompt--> working
//   working | drifting --account spent--> limited --switch / morning--> back
//   any --no machine slot--> offline --slot frees--> back
import type { Agent, AgentStatus, GameState, PromptKind, RunFrom, TermLine } from '../../types'
import type { DecisionCard, DecisionOption, OffRailsDef } from '../../../content/types'
import { LIMIT_MESSAGES, NUDGE_LINES, OFF_RAILS, PERMISSIONS, REREAD_LINES, TASKS, WRONG_TURNS } from '../../../content/chatter'
import { chance, pick } from '../../rng'
import { emit, toast } from '../../util'
import { agentSlots, assignAccount, burnUsage, usagePerSec } from '../compute'
import { charge } from '../economy'
import { adjustHeat, adjustSecurity } from '../job'
import { addSlop, loseProgress, tierNeed } from '../project'
import { upgradeDef } from '../upgrades'
import { puntPick, rollCard } from './deck'
import { inWorkflow, noteEff, promptQuality } from './roster'
import { CAUGHT_LINE, LIMITED_LINE, OFFLINE_LINE, decisionText, eraFor, idleQuestion, note, permissionText, restoreLine, say, setStatus } from './terminal'
import { AGENT_TUNING as T, OFF_RAILS_COST, REALISM_RULES, STATUS_RULES } from './tuning'

export function accountLabel(s: GameState, accountId: string | null): string {
  return s.compute.accounts.find((x) => x.id === accountId)?.label ?? 'no account'
}

export function startRun(s: GameState, a: Agent, momentum: number, seconds: number, line: TermLine, from: RunFrom = 'prompt'): void {
  a.runFrom = from
  a.momentum = momentum
  a.momentumStart = momentum
  a.runLeft = seconds
  a.runTotal = seconds
  a.sincePrompt = 0
  a.drift = 0
  a.course = null
  a.turned = false
  a.rereadLeft = 0
  setStatus(s, a, 'working', line)
  if (a.cold) readCodebase(a)
}

/**
 * Send the draft. To an agent that is not working it starts a run; to a working one it is a message mid-run.
 * (user, 2026-11-30) "If you're slamming more prompts into the agent, it doesn't always help. I would like it to be
 * more like real-life programming."
 */
export function sendPrompt(s: GameState, a: Agent): void {
  const m = s.mods
  const quality = promptQuality(s, a.draft.length)
  say(a, `> ${a.draft}`, 'user')
  a.draft = ''
  a.draftGoal = ''
  s.stats.prompts += 1
  if (a.status === 'working') return message(s, a, quality)
  const momentum = m.promptBoost * (T.promptFloorShare + (1 - T.promptFloorShare) * quality)
  const task = pick(s, TASKS[eraFor(s.project.tier)])
  const on = a.target.kind === 'upgrade' ? `${upgradeDef(a.target.id)?.name ?? 'the'} research` : task
  startRun(s, a, momentum, m.runLengthSec, { text: `On it: ${on}.`, tone: 'out' })
  emit(s, { type: 'promptSent', agentId: a.id, quality, kind: 'start' })
}

/**
 * A new session reads the codebase before it builds: the first coldReadSec of its first run, a prompt's or an
 * orchestrator's ticket, burn usage and make nothing, as a re-read does. (Balance rule) Without it, closing a working
 * pane and opening a fresh one restarted the run at full momentum, the re-prompt trick that messages mid-run no
 * longer allow.
 */
function readCodebase(a: Agent): void {
  a.cold = false
  a.rereadLeft = T.coldReadSec
  say(a, 'New session: reading the codebase first.', 'dim')
  a.lineIn = Math.max(a.lineIn, a.rereadLeft)
}

/** The run's momentum starts again from `momentum` and falls over what is left of the run, as a fresh run's does. */
function restartDecay(a: Agent, momentum: number): void {
  a.momentum = momentum
  a.momentumStart = momentum
  a.runTotal = Math.max(a.runLeft, 1e-6)
}

/**
 * A message to a working agent. Sent while its stream shows a wrong turn, it steers it back, worth more than a longer
 * first prompt would have been. Sent to an agent on course, it adds a little, and only when nothing came in a while.
 * Either way it interrupts: the agent re-reads its context, longer the more messages it has had lately, so slamming
 * prompts costs. (user, 2026-11-30) "if I give a prompt to my agent mid-stream, I'm going to get more bang for my buck
 * than if I had written twice as much in my initial prompt."
 */
function message(s: GameState, a: Agent, quality: number): void {
  const quiet = a.interrupts < T.nudgeQuietBelow
  a.interrupts = Math.min(a.interrupts + 1, T.rereadMaxSec / T.rereadSec)
  // A message never cuts short a read under way, a new pane's first read among them.
  a.rereadLeft = Math.max(a.rereadLeft, Math.min(T.rereadMaxSec, T.rereadSec * a.interrupts))
  const course = a.course
  if (course && !quiet) say(a, pick(s, REREAD_LINES), 'dim')
  let kind: PromptKind = 'nudge'
  if (course) {
    kind = 'steer'
    a.course = null
    restartDecay(a, Math.max(a.momentum, s.mods.promptBoost * T.steerBoost))
    setStatus(s, a, 'working', { text: turnDef(course.turnId)?.steered ?? 'Right. Changing course.', tone: 'good' })
    emit(s, { type: 'wrongTurn', agentId: a.id, turnId: course.turnId, stage: 'steered' })
  } else {
    kind = quiet ? 'nudge' : 'slam'
    if (quiet) a.momentum += s.mods.promptBoost * T.nudgeBoost
    // A slam's last line is the re-read it costs, never an acknowledgement: at visibility 0 the text is all you get.
    setStatus(s, a, 'working', { text: pick(s, quiet ? NUDGE_LINES : REREAD_LINES), tone: 'dim' })
  }
  a.lineIn = Math.max(a.lineIn, a.rereadLeft)
  emit(s, { type: 'promptSent', agentId: a.id, quality, kind })
}

const TURNS_BY_ID = new Map(WRONG_TURNS.map((w) => [w.id, w]))
export const turnDef = (id: string) => TURNS_BY_ID.get(id)

/** The run takes its wrong turn: the stream says so, and from here most of its output goes the wrong way. */
export function takeTurn(s: GameState, a: Agent): void {
  const def = pick(s, WRONG_TURNS)
  a.course = { turnId: def.id, sec: 0 }
  a.turned = true
  say(a, def.turn, 'warn')
  a.lineIn = T.statusLinePause
  emit(s, { type: 'wrongTurn', agentId: a.id, turnId: def.id, stage: 'taken' })
}

/** Nobody steered it: the agent finds out the hard way. It backs out (momentum lost, context re-read) or fakes a test (slop). */
export function landTurn(s: GameState, a: Agent): void {
  const course = a.course
  if (!course) return
  a.course = null
  const def = turnDef(course.turnId)
  a.momentum *= T.turnLandMomentum
  a.momentumStart *= T.turnLandMomentum
  const reread = T.turnLandUsageSec * usagePerSec(s) * (inWorkflow(a) ? s.mods.workflowUsageMult : 1)
  burnUsage(s, a.accountId, reread)
  noteEff(s, a, 0, reread)
  if (def?.effect === 'slop') addSlop(s, T.turnLandSlop)
  say(a, def?.landed ?? 'That was the wrong way. Backing out.', 'bad')
  a.lineIn = T.statusLinePause
  emit(s, { type: 'wrongTurn', agentId: a.id, turnId: course.turnId, stage: 'landed' })
}

/** The orchestrator catches a long-running agent's wrong turn, slower than you would, and puts it back on its ticket. */
export function catchTurn(s: GameState, a: Agent): void {
  const course = a.course
  if (!course) return
  a.course = null
  restartDecay(a, Math.max(a.momentum, s.mods.promptBoost * T.ticketShare))
  say(a, CAUGHT_LINE, 'good')
  a.lineIn = T.statusLinePause
  emit(s, { type: 'wrongTurn', agentId: a.id, turnId: course.turnId, stage: 'caught' })
}

/**
 * An orchestrator hands a long-running agent past its run its next task: a new run, as a full prompt of yours would.
 * The ticket is the orchestrator's to its end (`inWorkflow`): turning long-running mode off on it does not make it
 * a steered agent's run.
 */
export function nextTicket(s: GameState, a: Agent): void {
  const task = pick(s, TASKS[eraFor(s.project.tier)])
  startRun(s, a, s.mods.promptBoost * T.ticketShare, s.mods.runLengthSec, { text: `Orchestrator: next ticket. ${task}.`, tone: 'out' }, 'ticket')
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
  landTurn(s, a)
  a.runLeft = 0
  const mayCard = a.runFrom !== 'card'
  if (a.autonomous) {
    const card = mayCard ? rollCard(s, false) : null
    if (card) return resolveDecision(s, a, card, puntPick(s, card), 'silent')
    if (s.mods.orchestrated) return nextTicket(s, a)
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
    startRun(s, a, m.promptBoost * bonus, m.runLengthSec * bonus, { text: 'Good call. Running with it.', tone: 'good' }, 'card')
  } else {
    s.stats.decisionsWrong += 1
    const slop = REALISM_RULES[s.realism].wrongSlop
    addSlop(s, slop)
    if (by !== 'silent') say(a, card.explanation, 'dim')
    startRun(s, a, T.wrongMomentum, m.runLengthSec * T.wrongRunShare, { text: `That cost us: +${slop} slop. Carrying on, slower.`, tone: 'bad' }, 'card')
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
      return adjustSecurity(s, -cost, def.title, 'agents')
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
