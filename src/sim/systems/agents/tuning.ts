// Every number the agents system uses that no upgrade touches. What upgrades touch lives in state.mods.
// The balance pass tunes these here and nowhere else.
import type { Agent, AgentStatus, Realism } from '../../types'
import type { OffRailsDef } from '../../../content/types'
import { clamp } from '../../util'

export const AGENT_TUNING = {
  /**
   * A run's momentum falls linearly to this share of where it started. 0.45 (was 0.3): re-prompting a working agent
   * no longer restarts its run (user, 2026-11-30), so a run you let finish must carry more of the output.
   */
  momentumEndShare: 0.45,
  /** Prompt momentum = promptBoost * (floor + (1 - floor) * quality). */
  promptFloorShare: 0.4,
  /**
   * How fast quality saturates with length: quality = (1 - e^(-k x)) / (1 - e^(-k)), x = length / fullPromptChars.
   * (user, 2026-11-30) "if I give a prompt to my agent mid-stream, I'm going to get more bang for my buck than if I had
   * written twice as much in my initial prompt": at k 3, a prompt twice as long as half a full one is worth 12% more.
   */
  promptCurve: 3,
  /** A working agent takes a wrong turn this often per second, times mods.wrongTurnRate and the tier's turnMult: at most one a run. */
  turnPerSec: 1 / 25,
  /** Share of its output an agent on a wrong turn still makes count. */
  offCourseShare: 0.15,
  /** Seconds on a wrong turn before it lands: the agent finds out the hard way. */
  turnLandSec: 8,
  /** A wrong turn that lands keeps this share of the momentum, and re-reads this many seconds of usage at once. */
  turnLandMomentum: 0.65,
  turnLandUsageSec: 4,
  /** Slop a faked test leaves when its wrong turn lands. */
  turnLandSlop: 3,
  /** A steer off a wrong turn: momentum = promptBoost * steerBoost, falling over the rest of the run. */
  steerBoost: 1.15,
  /** A message to a working agent on course: momentum + promptBoost * nudgeBoost, if none came in the last while. */
  nudgeBoost: 0.06,
  /**
   * A new pane's first run starts by reading the codebase this long: usage burns, nothing gets made. Closing a working
   * pane and opening a fresh one is then worth less than letting the run go (balance rule).
   */
  coldReadSec: 3,
  /** Every message to a working agent interrupts it: it re-reads rereadSec * interrupts, capped. They fade at 1 per fade. */
  rereadSec: 1,
  rereadMaxSec: 6,
  /**
   * 20 (was 10): a message on a timer that never slams comes at most every 20 s, and catches at most 2 wrong turns in 5
   * (they land at turnLandSec, 8 s), so prompting blind never pays like reading the stream. At 10 s a blind rhythm
   * caught 4 in 5 and made 70% of a reader's gain (rules play-test, round 3). (user, 2026-11-30) "If you're carefully
   * watching the CoT and prompting a lot you're going to get some increase in efficiency"
   */
  interruptFadeSec: 20,
  /** A nudge gains anything only while the interrupts it found were under this. */
  nudgeQuietBelow: 0.5,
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
  /**
   * An orchestrator's ticket for a long-running agent past its run starts it at this share of promptBoost. As good as
   * a full prompt: a workflow costs its usage (mods.workflowUsageMult) and the wrong turns it catches late, not its
   * prompts.
   */
  ticketShare: 1,
  /** The orchestrator catches a wrong turn of a long-running agent it runs after this long, and sets it back on its ticket. */
  orchestratorCatchSec: 4,
  /** Efficiency is measured over about this many seconds: older output and usage fade. */
  effWindowSec: 20,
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
