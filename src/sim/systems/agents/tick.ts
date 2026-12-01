// One sim step for the fleet: usage, output, momentum, drift and the interruptions they roll.
import type { Agent, AgentTarget, GameState } from '../../types'
import { chancePerSec } from '../../rng'
import { TIERS } from '../../../content/tiers'
import { clamp } from '../../util'
import { assignAccount, drawUsage, usagePerSec } from '../compute'
import { issueDrag } from '../feed'
import { addOutput, cleanSlop } from '../project'
import { contributeAgentWork, upgradeDef } from '../upgrades'
import { accountLabel, becomeLimited, catchTurn, endRun, goOffRails, landTurn, nextTicket, raisePermission, resume, switchAccount, syncSlots, takeTurn } from './lifecycle'
import { inWorkflow, noteEff, sameTargetShare } from './roster'
import { say, streamLines } from './terminal'
import { AGENT_TUNING as T, STATUS_RULES } from './tuning'

/**
 * Burn this tick's usage, moving to another account first when autoSwitchAccounts allows it. The pane says so
 * whenever the account changed, including when compute switched it inside drawUsage.
 */
function drawFor(s: GameState, a: Agent, units: number): boolean {
  const before = a.accountId
  const drew = drawUsage(s, a, units) || (s.mods.autoSwitchAccounts && assignAccount(s, a) && drawUsage(s, a, units))
  if (drew && a.accountId !== before) say(a, `Switched to ${accountLabel(s, a.accountId)}.`, 'dim')
  return drew
}

/**
 * A limited agent goes back to work the moment it can draw usage again: overage turned on, a bigger plan, or (with
 * autoSwitchAccounts) another account. True when this tick's usage is already drawn.
 */
function retryLimited(s: GameState, a: Agent, units: number): boolean {
  if (a.resumeTo && STATUS_RULES[a.resumeTo].active) {
    if (!drawFor(s, a, units)) return false
    resume(s, a)
    return true
  }
  if (s.mods.autoSwitchAccounts) switchAccount(s, a) // nothing to draw for: it goes back to waiting for a prompt
  return false
}

function backToGame(a: Agent, why: string): void {
  a.target = { kind: 'game' }
  say(a, `${why} Back on the game.`, 'dim')
}

/** Send output where the agent is aimed. Negative output is slop whatever the target. */
function deliver(s: GameState, a: Agent, units: number): void {
  if (units <= 0) {
    if (units < 0) addOutput(s, units, a)
    return
  }
  const t = a.target
  switch (t.kind) {
    case 'game':
      return addOutput(s, units, a)
    case 'refactor':
      if (s.project.slop > 0) return cleanSlop(s, units)
      backToGame(a, 'No slop left to refactor.')
      return addOutput(s, units, a)
    case 'upgrade': {
      const used = contributeAgentWork(s, t.id, units)
      if (used >= units) return
      backToGame(a, `My part of ${upgradeDef(t.id)?.name ?? 'that research'} is done.`)
      return addOutput(s, units - used, a)
    }
  }
}

/**
 * How often a working agent takes a wrong turn now. The big codebase of the late tiers has more wrong ways to go
 * (TierDef.turnMult), more than one person can watch for: (user, 2026-11-30) "If you're carefully watching the CoT
 * and prompting a lot you're going to get some increase in efficiency but there's a lot of waiting", and of
 * workflows, "ultimately to complete quickly you need to [use them]". The orchestrator watches the agents it runs.
 */
function turnRate(s: GameState): number {
  return T.turnPerSec * s.mods.wrongTurnRate * (TIERS[s.project.tier]?.turnMult ?? 1)
}

function advanceRun(s: GameState, a: Agent, dt: number): void {
  const m = s.mods
  if (a.runTotal > 0) a.momentum -= ((1 - T.momentumEndShare) * a.momentumStart * dt) / a.runTotal
  a.runLeft -= dt
  if (a.runLeft <= 0) return endRun(s, a)
  if (a.course) {
    a.course.sec += dt
    if (m.orchestrated && inWorkflow(a) && a.course.sec >= T.orchestratorCatchSec) catchTurn(s, a)
    else if (a.course.sec >= T.turnLandSec) landTurn(s, a)
  } else if (!a.turned && a.rereadLeft <= 0 && m.wrongTurnRate > 0 && chancePerSec(s, turnRate(s), dt)) {
    return takeTurn(s, a)
  }
  if (!m.skipPermissionsUnlocked && chancePerSec(s, m.permissionRate / T.permissionMeanSec, dt)) raisePermission(s, a)
}

function advanceDrift(s: GameState, a: Agent, dt: number): void {
  const m = s.mods
  if (m.orchestrated) return nextTicket(s, a) // drifting since before the orchestrator came
  a.momentum = Math.max(m.driftFloor, a.momentum - T.driftPerSec * m.driftRate * dt)
  a.drift = a.momentum < 0 && m.driftFloor < 0 ? clamp(a.momentum / m.driftFloor, 0, 1) : 0
  if (a.drift > 0 && chancePerSec(s, T.offRailsPerSec * a.drift * m.offRailsRate, dt)) goOffRails(s, a)
}

const targetKey = (t: AgentTarget): string => (t.kind === 'upgrade' ? `upgrade:${t.id}` : t.kind)

export function tickAgents(s: GameState, dt: number): void {
  syncSlots(s)
  const m = s.mods
  const focus = 1 - issueDrag(s)
  const perSec = usagePerSec(s)
  const fade = Math.exp(-dt / T.effWindowSec)
  s.agents.effOut *= fade
  s.agents.effUse *= fade
  // (user, 2026-11-30) "for multiple agents working on the same task--there's a penalty, but you can mitigate it":
  // the nth agent producing on a target this tick, in list order, keeps falloff^(n-1) of its output (sameTargetShare).
  const onTarget = new Map<string, number>()
  for (const a of s.agents.list) {
    a.rate = 0
    a.effOut *= fade
    a.effUse *= fade
    a.interrupts = Math.max(0, a.interrupts - dt / T.interruptFadeSec)
    if (a.status === 'offline') continue
    a.sincePrompt += dt
    if (a.status === 'blocked' && a.permission) a.permission.waited += dt
    if (a.status === 'deciding' && a.decision) a.decision.waited += dt
    // (user, 2026-11-30) "When you get workflows, those are less efficient per token."
    const units = perSec * (inWorkflow(a) ? m.workflowUsageMult : 1) * dt
    const drawn = a.status === 'limited' && retryLimited(s, a, units)
    if (STATUS_RULES[a.status].active) {
      if (!drawn && !drawFor(s, a, units)) {
        becomeLimited(s, a)
        continue
      }
      const key = targetKey(a.target)
      const before = onTarget.get(key) ?? 0
      onTarget.set(key, before + 1)
      const share = sameTargetShare(s, before)
      // The epsilon keeps a 1 s re-read at 10 ticks of 0.1 s instead of 11 from float drift.
      if (a.rereadLeft > 0) a.rereadLeft = a.rereadLeft - dt > 1e-9 ? a.rereadLeft - dt : 0
      const course = a.rereadLeft > 0 ? 0 : a.course ? T.offCourseShare : 1
      a.rate = m.agentBaseRate * m.modelMult * a.momentum * share * focus * course
      a.totalOutput += a.rate * dt
      noteEff(s, a, a.rate * dt, units)
      deliver(s, a, a.rate * dt)
      if (a.status === 'working') advanceRun(s, a, dt)
      else advanceDrift(s, a, dt)
    }
    streamLines(s, a, dt)
  }
}
