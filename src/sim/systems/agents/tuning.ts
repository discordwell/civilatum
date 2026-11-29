// Every number the agents system uses that no upgrade touches. What upgrades touch lives in state.mods.
// The balance pass tunes these here and nowhere else.
import type { Agent, AgentStatus, Realism } from '../../types'
import type { OffRailsDef } from '../../../content/types'
import { clamp } from '../../util'

export const AGENT_TUNING = {
  /** A run's momentum falls linearly to this share of where it started. */
  momentumEndShare: 0.3,
  /** Prompt momentum = promptBoost * (floor + (1 - floor) * quality). */
  promptFloorShare: 0.4,
  /** A working agent raises a permission prompt about this often, divided by mods.permissionRate. */
  permissionMeanSec: 45,
  /** Share of the remaining run lost by denying a safe command. */
  denySafeRunLoss: 0.3,
  /** Slop a safe command you denied leaves behind: the agent hacks around it, a wrong call like a wrong decision. */
  denySafeSlop: 4,
  /** Momentum gained by denying a risky command. */
  denyRiskyBonus: 0.1,
  /** Chance that allowing a risky command sends the agent off the rails. */
  allowRiskyIncidentChance: 0.5,
  /** Momentum an agent past its run loses per second, times mods.driftRate. */
  driftPerSec: 0.03,
  /** An autonomous agent burns this many times the usage of one you prompt: long-running mode is expensive. */
  autonomousUsageMult: 1.5,
  /** Off-the-rails incidents per second at drift 1, times mods.offRailsRate. */
  offRailsPerSec: 0.02,
  /** A wrong decision buys a run this share of runLengthSec, at this momentum. */
  wrongRunShare: 0.5,
  wrongMomentum: 0.4,
  /** Share of stops whose last line is the classic "Should I proceed?" rather than a variant. */
  proceedChance: 0.4,
  /** Seconds between streamed terminal lines. */
  lineGapWork: [1.4, 2.8],
  lineGapDrift: [1.8, 3.2],
  /** A status line stays the last line at least this long before chatter resumes. */
  statusLinePause: 1.6,
  maxLines: 40,
  /** Drift at or above these picks the medium and severe drift lines. */
  driftMedium: 0.34,
  driftSevere: 0.67,
} as const

/** What an off-the-rails incident costs per point of severity. lostProgress is a share of the current tier's need. */
export const OFF_RAILS_COST: Record<OffRailsDef['effect'], number> = {
  slop: 6,
  lostProgress: 0.04,
  heat: 4,
  money: 30,
  usage: 25,
  jobSecurity: 3,
}

/**
 * How often a stop raises a decision card, from which day, which cards, what a wrong answer costs in slop, and what
 * a right one adds on top of mods.decisionBonus. Staff mode is the high-stakes table: wrong calls cost more, right
 * calls pay more.
 * (user, 2026-11-28) "Too many words. Having words at the beginning makes it hard." A card is paragraphs to read,
 * and Standard is the default mode, so its first day has none: a new player learns to prompt before reading cards.
 */
export interface RealismRules { cardChance: number; firstCardDay: number; maxDifficulty: 1 | 2 | 3; wrongSlop: number; rightBonus: number }
export const REALISM_RULES: Record<Realism, RealismRules> = {
  vibes: { cardChance: 0, firstCardDay: 1, maxDifficulty: 1, wrongSlop: 8, rightBonus: 0 },
  standard: { cardChance: 0.3, firstCardDay: 2, maxDifficulty: 2, wrongSlop: 8, rightBonus: 0 },
  staff: { cardChance: 1, firstCardDay: 1, maxDifficulty: 3, wrongSlop: 30, rightBonus: 0.25 },
}

/** What each status means to the rest of the system. */
export interface StatusRule {
  /** Produces output and burns usage each second. */
  active: boolean
  /** Why a sent prompt does not land, or null when it does. */
  promptRefusal: string | null
  /** 0..1: how badly this agent wants the player. */
  urgency(a: Agent): number
}
const waitedUrgency = (waited: number): number => 0.8 + 0.2 * clamp(waited / 20, 0, 1)
export const STATUS_RULES: Record<AgentStatus, StatusRule> = {
  idle: { active: false, promptRefusal: null, urgency: () => 0.6 },
  working: { active: true, promptRefusal: null, urgency: (a) => 0.25 * (1 - a.runLeft / Math.max(1, a.runTotal)) },
  drifting: { active: true, promptRefusal: null, urgency: (a) => 0.45 + 0.55 * a.drift },
  blocked: { active: false, promptRefusal: 'answer its permission prompt first', urgency: (a) => waitedUrgency(a.permission?.waited ?? 0) },
  deciding: { active: false, promptRefusal: 'make its decision first', urgency: (a) => waitedUrgency(a.decision?.waited ?? 0) },
  limited: { active: false, promptRefusal: 'it is out of usage', urgency: () => 0.5 },
  offline: { active: false, promptRefusal: 'it has no machine', urgency: () => 0 },
}
/** Each needy agent past the neediest adds this much to the home laptop's urgency. */
export const URGENCY_PER_EXTRA_NEEDY = 0.08
