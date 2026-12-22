// Who plays: profiles as data, and one small priority policy that every profile runs with its own knobs.
// The policy decides what the hands do next, from what player.ts lets it perceive. It never reads a hidden truth;
// those go through the Player's judge* methods.
import { BASE_BEDTIME_MIN, DAY_START_MIN, SIM_MIN_PER_SEC, WORK_END_MIN } from '../sim/types'
import type { Action, Agent, Email, GameState, Issue, Place, PlanId, SpotId } from '../sim/types'
import type { AskDef, DemandDef } from '../content/types'
import { UPGRADES } from '../content/upgrades'
import { DELIVERY_MENU, FOODS } from '../content/food'
import { isWorkHours } from '../sim/util'
import { REALISM_RULES, canClose, currentCard, inWorkflow, sameTargetShare } from '../sim/systems/agents'
import { COMPUTE, agentSlots, planPrice, selfAccountLimit, usageCap, usageLeft, usagePerSec } from '../sim/systems/compute'
import { ECONOMY, fridgeRoom, isHangry } from '../sim/systems/economy'
import { JOB_TUNING, hrWaits, plansLeft } from '../sim/systems/job'
import { researchLeft, upgradeDef, upgradeStatus } from '../sim/systems/upgrades'
import { NEIGHBOR_TUNING, canKnock, caller, errandSpotOf, friendshipOf, friendshipToAsk, offeredPitches, openErrand, recruitedCount, visiting, yourDoorFrom } from '../sim/systems/neighbors'
import type { Caller } from '../sim/systems/neighbors'
import { workUrgency } from '../sim/systems/work'
import { canPostScreenshot } from '../sim/systems/project'
import { NEIGHBORS, PEOPLE, REGULARS } from '../content/neighbors'
import { deliveryWaits } from '../sim/player'
import { ROOM_DOOR, SEAT_SPOT, YOUR_DOOR, inApartment, neighborSpot, placeOf, shopFor, spot, tripSec, whereOf } from '../sim/world'
import type { Spot } from '../sim/world'
import { ALERT, HR_KEY, calloutKey, glowLevel, type Brain, type Human, type Player, type Step, type Task } from './player'

// ---------- build orders: research in the order a player wants it ----------

/** Upgrade ids in the order to buy them. An id still locked (tier, requirements) is skipped until it unlocks. */
export const BUILD_ORDERS = {
  // What a player who knows the game buys: the output multipliers first, the work laptop's safety nets as the
  // load grows, and revenue once the game can sell.
  expert: [
    'claude-md', 'more-ram', 'status-line', 'second-email', 'prompt-library', 'coffee',
    'git-worktrees', 'plan-mode', 'mouse-jiggler', 'notification-hooks', 'skip-permissions', 'phish-filter',
    'long-running', 'orchestrator', 'private-repo', 'llc', 'bigger-model', 'prompt-caching', 'early-access', 'subagents', 'commit-accounts',
    'account-router', 'closet-rack', 'agent-swarm', 'auto-reply', 'voice-dictation', 'spot-instances',
    'decision-records', 'merch', 'issue-templates', 'ai-notetaker', 'hooks', 'standing-desk', 'meal-prep',
    'cross-alerts', 'soc-playbook', 'delegate-deputy', 'fleet-dashboard', 'wishlist-campaign', 'talking-points',
    'timestamp-laundering', 'launch-trailer',
  ],
  // Someone who means to ignore the work laptop: whatever answers for them first (the slacker rushes the jiggler).
  slacker: [
    'claude-md', 'more-ram', 'phish-filter', 'auto-reply', 'ai-notetaker', 'delegate-deputy', 'soc-playbook',
    'status-line', 'git-worktrees', 'plan-mode', 'long-running', 'orchestrator', 'bigger-model',
  ],
  balanced: [
    'claude-md', 'status-line', 'prompt-library', 'more-ram', 'coffee', 'second-email', 'issue-templates',
    'plan-mode', 'git-worktrees', 'mouse-jiggler', 'notification-hooks', 'phish-filter', 'skip-permissions', 'meal-prep',
    'long-running', 'orchestrator', 'voice-dictation', 'llc', 'private-repo', 'auto-reply', 'account-router', 'standing-desk', 'cross-alerts',
    'ai-notetaker', 'spot-instances',
    'bigger-model', 'prompt-caching', 'decision-records', 'fleet-dashboard', 'hooks', 'test-suite', 'commit-accounts', 'soc-playbook', 'delegate-deputy',
    'early-access', 'subagents', 'closet-rack', 'talking-points', 'wishlist-campaign', 'timestamp-laundering',
    'agent-swarm', 'merch', 'launch-trailer',
  ],
  'agents-first': [
    'claude-md', 'prompt-library', 'more-ram', 'status-line', 'second-email',
    'git-worktrees', 'plan-mode', 'skip-permissions', 'notification-hooks', 'mouse-jiggler',
    'voice-dictation', 'account-router', 'llc', 'spot-instances', 'cross-alerts',
    'long-running', 'orchestrator', 'bigger-model', 'decision-records', 'fleet-dashboard',
    'subagents', 'closet-rack', 'agent-swarm',
  ],
  'work-first': [
    'status-line', 'coffee', 'claude-md', 'second-email', 'issue-templates',
    'mouse-jiggler', 'phish-filter', 'notification-hooks', 'plan-mode', 'meal-prep',
    'auto-reply', 'ai-notetaker', 'cross-alerts', 'account-router', 'voice-dictation',
    'soc-playbook', 'delegate-deputy', 'long-running', 'orchestrator', 'bigger-model',
    'talking-points', 'subagents', 'closet-rack',
  ],
  'opsec-first': [
    'issue-templates', 'claude-md', 'status-line', 'second-email',
    'private-repo', 'mouse-jiggler', 'plan-mode', 'phish-filter',
    'commit-accounts', 'cross-alerts', 'account-router', 'auto-reply',
    'timestamp-laundering', 'long-running', 'orchestrator', 'bigger-model',
    'talking-points', 'subagents', 'closet-rack',
  ],
  autonomy: ['long-running', 'claude-md', 'status-line', 'plan-mode', 'test-suite', 'hooks', 'reviewer-agent', 'decision-records'],
  cheapest: [...UPGRADES].sort((a, b) => a.cost - b.cost).map((u) => u.id),
  none: [],
} satisfies Record<string, readonly string[]>
export type BuildOrderName = keyof typeof BUILD_ORDERS

/** A build order with the reviewer agent slotted in after the orchestrator, where long-running mode's last mitigation unlocks. */
function withAutonomy(order: readonly string[]): string[] {
  const out = [...order]
  out.splice(out.indexOf('orchestrator') + 1, 0, 'reviewer-agent')
  return out
}

/** The workflows (user, 2026-11-30: "When you get workflows, those are less efficient per token"). */
const WORKFLOW_RESEARCH = ['long-running', 'orchestrator', 'prompt-caching', 'agent-swarm', 'reviewer-agent']
/** What answers, attends or guards the work laptop for you. */
const OFFICE_RESEARCH: readonly string[] = ['mouse-jiggler', 'phish-filter', 'auto-reply', 'ai-notetaker', 'delegate-deputy', 'soc-playbook', 'cross-alerts']
const withoutWorkflows = (order: readonly string[]): string[] => order.filter((id) => !WORKFLOW_RESEARCH.includes(id))

// ---------- profiles ----------

export interface Profile extends Human {
  name: string
  blurb: string
  /** The two laptops this player ever turns to. The room and the hallway are always allowed. */
  views: { work: boolean; home: boolean }
  /** Touches nothing during the day. */
  idle: boolean
  prompt: {
    quality: number // share of fullPromptChars typed before sending
    pretype: boolean // type the next prompt into a working agent's draft while waiting
    // Agents whose streams it follows, first in the list: one pair of eyes (user, 2026-11-30: "If you're carefully
    // watching the CoT"). It steers only these.
    watch: number
    // Once the orchestrator hands long-running agents new tasks, and while usage is not short, which agents run
    // long-running (user, 2026-11-30: "ultimately to complete quickly you need to [use them]"): the ones it does not
    // watch, all of them (it still steers the ones it watches), or none.
    workflows: 'unwatched' | 'all' | false
    maxAgents: number | 'all' // most agents it keeps working ('all': every slot, whatever the usage)
    worthShare: number // never runs an agent whose share of output (multiAgentFalloff^(n-1)) is below this
    refactorAt: number // slop at which one agent is pointed at refactoring (Infinity: never)
  }
  attention: {
    workGlowNow: number // leave the home laptop at once at this glow level (4: never)
    workGlowSoon: number // leave once the agents are seen to, at this glow level
    homeGlowGo: number // at work with nothing to do, go home at this home glow level
    homeCheckSec: number // ...or once this long has passed since the home laptop
    // In work hours, never stay off the work laptop longer than this (off with the mouse jiggler). The one way back
    // that reads no light, so it is what brings a player back to a locked work laptop (user, 2026-11-27): under the
    // Away grace it never locks, over it every check costs a sign-in. It counts from leaving the work laptop, so the
    // walk back (desk to bed is 1.8 s with the sit, user 2026-11-28) lands on top of it.
    presenceSec: number
    tunnel: { chance: number; sec: number } // chance a call from the work laptop is ignored, and for how long
    neglectGuard: boolean // keep home time under twice work time in work hours (the neglect heat rule)
  }
  cardPuntChance: number // share of decision cards punted to the agent unread
  spend: {
    order: readonly string[] // research build order
    reserveDays: number // money kept back, in days of bills
    maxResearch: number // research projects open at once
    plans: boolean // upgrade Claude plans when usage runs short
    cloud: 'never' | 'need' | 'max'
    overage: boolean
    recruits: number // most neighbours to recruit for accounts
    rush?: string // buy this upgrade before anything else, waiting for its tier if need be, reserve or not
  }
  life: {
    eatBelow: number // hunger
    stockTo: number // things in the fridge it fills it back up to, at the bodega (the fridge holds ECONOMY.fridgeSize)
    sleepAt: number | null // in-game minute it goes to bed whatever is going on
    sleepWhenSpent: boolean // after work hours, go to bed once the agents have nothing to run on
  }
  feed: { clearIssuesAt: number; closeCallouts: boolean; calloutHeatMax: number; screenshotHeatMax: number } // callouts are closed only below calloutHeatMax heat
  /**
   * Neighbours dropping in with an ask: the share of knocks it goes to the door for (the rest it ignores), whether it
   * first waits for the work laptop to go quiet, the dearest errand it says Sure to (there, its seconds and back to the
   * desk; dearer ones get a Not now), and the longest it runs in work hours (the rest wait for the evening or a trip
   * it is making anyway).
   */
  dropIns: DropIns
  /** How it treats drop-ins once the reveal has said that neighbours have accounts, if that changes its mind. */
  dropInsAfterReveal?: DropIns
  /** Every agent runs autonomous, prompted once and never re-prompted or reset: from the moment long-running mode is
   * researched ('early'), or once the reviewer agent, its last mitigation, is ('mitigated'). 'hybrid' turns every
   * agent autonomous once the reviewer agent is in but keeps prompting them like the expert. */
  autonomy: 'early' | 'mitigated' | 'hybrid' | false
  /** Degenerate habits the exploit probes play. Ordinary players have none. */
  quirks?: Quirks
  /** Somebody on a first run (beginner.ts), making a beginner's mistakes. `learns`: the chance that one showing of what
   * it did wrong sinks in, 0 for a player who never learns. */
  beginner?: { learns: number }
  /** The profile whose dice this one rolls (its own by default), so that two play the same game until they differ. */
  dice?: string
}

export interface DropIns {
  help: number
  whenQuiet: boolean
  sureSec: number
  dayErrandSec: number
}

/** One degenerate habit each: what an adversarial player tries to get away with. */
export interface Quirks {
  skipMeetings?: boolean // never joins a meeting, so is never called on
  ignoreEmail?: boolean // never answers an email
  denyAll?: boolean // answers every permission prompt with n, unread
  energyDrinks?: boolean // keeps an energy-drink buzz going all day
  recruitAll?: boolean // knocks on every open door each evening, account-capped or not
  awayAutonomy?: boolean // long-running mode on for the agents before turning to work, off again on coming back
  chainCards?: boolean // re-prompts an agent the moment a decision card's run starts, so its next stop is a card again
  killBlocked?: boolean // closes an agent that asks permission and opens a fresh one instead of answering
  killCards?: boolean // closes an agent that raises a decision card and opens a fresh one instead of deciding
  slam?: boolean // re-prompts every working agent as fast as it can (user, 2026-11-30: "slamming more prompts")
  burnJob?: boolean // off the work laptop until a plan is on, does the plan, and again while HR has a plan left
  /**
   * Never at the work laptop until HR's first call is over, and from then on one of the owner's two examples (user,
   * 2026-12-22): at it all day ("just sitting on your work computer and not vibe coding, you get kind of bored"), or at
   * home and "flicking back to their work computer every minute or so and ... responding to emails" (LOOK_IN).
   */
  afterHr?: 'desk' | 'looksIn'
  /** At the work laptop only in these in-game minutes of the workday, meetings or not: what is the least an office takes? */
  officeHours?: readonly (readonly [from: number, to: number])[]
  deliveryOnly?: boolean // never goes out for food: eats what the fridge starts with, then lives on Hungr
}

const EXPERT: Profile = {
  name: 'expert',
  blurb: 'fast, accurate, good priorities, buys upgrades sensibly, recruits neighbours once out of its own usage, eats',
  limits: {
    reactionSec: 0.35,
    keysPerSec: 10,
    actionGapSec: 0.15,
    read: { email: 2, ping: 1.2, card: 5, permission: 0.8, pitch: 1.5, issue: 1, pane: 0.6 },
  },
  skills: { email: 0.95, phish: 0.9, ping: 0.95, cards: [0.92, 0.82, 0.7], permission: 0.95, pitch: 0.85, issue: 0.9, steer: 0.9 },
  views: { work: true, home: true },
  idle: false,
  prompt: { quality: 1, pretype: true, watch: 2, workflows: 'all', maxAgents: 10, worthShare: 0.25, refactorAt: 15 },
  attention: { workGlowNow: 2, workGlowSoon: 1, homeGlowGo: 1, homeCheckSec: 8, presenceSec: 38, tunnel: { chance: 0, sec: 0 }, neglectGuard: true },
  cardPuntChance: 0,
  spend: { order: BUILD_ORDERS.expert, reserveDays: 1.5, maxResearch: 2, plans: true, cloud: 'need', overage: false, recruits: PEOPLE.length },
  life: { eatBelow: 40, stockTo: 4, sleepAt: null, sleepWhenSpent: true },
  feed: { clearIssuesAt: 3, closeCallouts: true, calloutHeatMax: 75, screenshotHeatMax: 50 },
  dropIns: { help: 1, whenQuiet: true, sureSec: 16, dayErrandSec: 12 },
  autonomy: false,
}

const AVERAGE: Profile = {
  name: 'average',
  blurb: 'slower, less accurate, sometimes tunnel-visions on the home laptop',
  limits: {
    reactionSec: 0.6,
    keysPerSec: 9,
    actionGapSec: 0.25,
    read: { email: 3.5, ping: 2, card: 8, permission: 1.5, pitch: 2.5, issue: 2, pane: 1 },
  },
  skills: { email: 0.85, phish: 0.7, ping: 0.85, cards: [0.8, 0.65, 0.5], permission: 0.8, pitch: 0.6, issue: 0.75, steer: 0.6 },
  views: { work: true, home: true },
  idle: false,
  prompt: { quality: 0.8, pretype: false, watch: 2, workflows: 'unwatched', maxAgents: 6, worthShare: 0.3, refactorAt: 30 },
  // presenceSec: back 3 s before the 45 s Away grace is up, the walk included.
  attention: { workGlowNow: 3, workGlowSoon: 2, homeGlowGo: 2, homeCheckSec: 15, presenceSec: 42, tunnel: { chance: 0.12, sec: 15 }, neglectGuard: false },
  cardPuntChance: 0.1,
  spend: { order: BUILD_ORDERS.balanced, reserveDays: 1, maxResearch: 2, plans: true, cloud: 'need', overage: false, recruits: PEOPLE.length },
  life: { eatBelow: 30, stockTo: 3, sleepAt: null, sleepWhenSpent: true },
  feed: { clearIssuesAt: 5, closeCallouts: true, calloutHeatMax: 40, screenshotHeatMax: 100 },
  dropIns: { help: 0.5, whenQuiet: false, sureSec: Infinity, dayErrandSec: 0 },
  autonomy: false,
}

const NOVICE: Profile = {
  name: 'novice',
  blurb: 'slow, often wrong, short prompts, tunnel vision, buys the cheapest research',
  limits: {
    reactionSec: 1,
    keysPerSec: 7,
    actionGapSec: 0.4,
    read: { email: 5, ping: 3, card: 12, permission: 2.5, pitch: 3.5, issue: 3, pane: 1.5 },
  },
  skills: { email: 0.7, phish: 0.5, ping: 0.7, cards: [0.65, 0.5, 0.4], permission: 0.6, pitch: 0.45, issue: 0.55, steer: 0.3 },
  views: { work: true, home: true },
  idle: false,
  prompt: { quality: 0.45, pretype: false, watch: 1, workflows: false, maxAgents: 2, worthShare: 0.3, refactorAt: Infinity },
  attention: { workGlowNow: 3, workGlowSoon: 3, homeGlowGo: 2, homeCheckSec: 25, presenceSec: 55, tunnel: { chance: 0.25, sec: 25 }, neglectGuard: false },
  cardPuntChance: 0.3,
  spend: { order: BUILD_ORDERS.cheapest, reserveDays: 0.5, maxResearch: 3, plans: false, cloud: 'never', overage: false, recruits: 0 },
  life: { eatBelow: 25, stockTo: 2, sleepAt: null, sleepWhenSpent: false },
  feed: { clearIssuesAt: 8, closeCallouts: true, calloutHeatMax: 40, screenshotHeatMax: 100 },
  dropIns: { help: 0, whenQuiet: false, sureSec: Infinity, dayErrandSec: 0 },
  autonomy: false,
}

// Somebody on a first run who is not good at video games and is trying (user, 2026-12-21: "somebody who's a noob being
// able to try, make mistakes, and still recover"). These are its hands and habits on day 1; beginner.ts has the mistakes
// it makes and what it learns from them. A measuring instrument: the game never reads it.
const BEGINNER: Profile = {
  name: 'beginner',
  blurb: 'a first run: slow, misses things, loses an afternoon once, and learns from what the game shows',
  limits: {
    reactionSec: 1.2, // looks for where the thing is before moving; the novice takes 1
    keysPerSec: 5.5, // mashes with a few fingers; the novice 7, the average player 9
    actionGapSec: 0.6, // finds the button, then clicks it
    read: {
      email: 6.5, // 25 words (the median email, subject and sender with it) at an adult's 238 words a minute
      ping: 6, // 28 words with the three replies at the same pace is 7 s; the last reply is skimmed
      card: 22, // 115 words before you can choose is 29 s; the options are skimmed
      permission: 4, // a shell command it has never seen
      pitch: 5,
      issue: 4,
      pane: 2.5, // a raw terminal
    },
  },
  // email: an ask looks like an FYI one time in three. phish and cards: what they are is news to it until it has met one
  // (beginner.ts); these are the odds after that. steer 0: it does not know an agent can be corrected mid-run.
  skills: {
    email: 0.65, phish: 0.3, ping: 0.65, cards: [0.6, 0.5, 0.4],
    permission: 0.5, pitch: 0.45, issue: 0.5, steer: 0,
  },
  views: { work: true, home: true },
  idle: false,
  prompt: {
    quality: 0.45, pretype: false, watch: 1, workflows: false, maxAgents: 1, worthShare: 0.3, refactorAt: Infinity,
  },
  // Goes back to work when it blazes, or 65 s after leaving it, when it remembers; three calls in ten it does not hear.
  attention: {
    workGlowNow: 3, workGlowSoon: 3, homeGlowGo: 2, homeCheckSec: 20, presenceSec: 65,
    tunnel: { chance: 0.3, sec: 25 }, neglectGuard: false,
  },
  cardPuntChance: 0.4,
  spend: {
    order: BUILD_ORDERS.cheapest, reserveDays: 0.5, maxResearch: 2, plans: false, cloud: 'never', overage: false,
    recruits: 0,
  },
  life: { eatBelow: 20, stockTo: 2, sleepAt: null, sleepWhenSpent: false },
  feed: { clearIssuesAt: 8, closeCallouts: true, calloutHeatMax: 40, screenshotHeatMax: 100 },
  dropIns: { help: 0.3, whenQuiet: false, sureSec: Infinity, dayErrandSec: 0 },
  autonomy: false,
  beginner: { learns: 0.4 }, // a mistake shown once a day is made two or three times, one shown three times a day once
}

const HELPER_DROP_INS: DropIns = { ...EXPERT.dropIns, help: 1, whenQuiet: false, sureSec: Infinity }

// The degenerate probes play as the expert except for the one thing each probes.
export const PROFILES = {
  expert: EXPERT,
  average: AVERAGE,
  novice: NOVICE,
  beginner: BEGINNER,
  // The same hands and, dice included, the same first day up to the first thing the beginner learns from a call; it plays
  // that day again every day.
  'beginner-stuck': {
    ...BEGINNER,
    name: 'beginner-stuck',
    blurb: "the beginner's hands and first day, never learning: the same mistakes every day",
    beginner: { learns: 0 },
    dice: 'beginner',
  },
  slacker: {
    ...EXPERT,
    name: 'slacker',
    blurb: 'never looks at the work laptop; researches the mouse jiggler and work automation first',
    views: { work: false, home: true },
    spend: { ...EXPERT.spend, order: [...BUILD_ORDERS.slacker, ...BUILD_ORDERS.expert], rush: 'mouse-jiggler' },
  },
  dutiful: { ...EXPERT, name: 'dutiful', blurb: 'never looks at the home laptop', views: { work: true, home: false } },
  afk: { ...EXPERT, name: 'afk', blurb: 'does nothing at all', idle: true },
  // The sim refuses clock/sleep before 5:00 PM, so the sleeper goes to bed the moment work hours end.
  sleeper: { ...EXPERT, name: 'sleeper', blurb: 'goes to bed as soon as work hours end', life: { ...EXPERT.life, sleepAt: WORK_END_MIN } },
  'no-research': { ...EXPERT, name: 'no-research', blurb: 'never buys research', spend: { ...EXPERT.spend, order: BUILD_ORDERS.none } },
  // The friendship probes: the expert answering every drop-in at once, or none of them (demands it still answers).
  helper: { ...EXPERT, name: 'helper', blurb: 'the expert, helping with every drop-in the moment it knocks', dropIns: HELPER_DROP_INS },
  ignorer: { ...EXPERT, name: 'ignorer', blurb: 'the expert, ignoring every drop-in at its door', dropIns: { ...EXPERT.dropIns, help: 0 } },
  // The latecomer learns at the reveal (user, 2026-11-28: "Later on you're like, 'Oh no, I needed to make friends with
  // all these people.'"), and from then helps like the helper, to dig its way back in.
  latecomer: {
    ...EXPERT,
    name: 'latecomer',
    blurb: 'the expert, ignoring every drop-in at its door until the reveal, then helping with every one',
    dropIns: { ...EXPERT.dropIns, help: 0 },
    dropInsAfterReveal: HELPER_DROP_INS,
  },
  // The economy probe: the expert, never asking anyone for an account (docs/BALANCE.md: neighbours are the way past
  // your own accounts, so this one should finish days later or not at all).
  norecruit: { ...EXPERT, name: 'norecruit', blurb: 'the expert, never asking a neighbour for an account', spend: { ...EXPERT.spend, recruits: 0 } },
  // The realism probes: the expert with a sharper or a blunter engineering eye on decision cards.
  'card-sharp': { ...EXPERT, name: 'card-sharp', blurb: 'the expert, right on almost every decision card', skills: { ...EXPERT.skills, cards: [0.97, 0.95, 0.92] } },
  'coin-flip': { ...EXPERT, name: 'coin-flip', blurb: 'the expert, but a coin flip on every decision card', skills: { ...EXPERT.skills, cards: [0.5, 0.5, 0.5] } },
  'max-agents': {
    ...EXPERT,
    name: 'max-agents',
    blurb: 'spawns every slot, rents the most cloud, overage on',
    prompt: { ...EXPERT.prompt, maxAgents: 'all' },
    spend: { ...EXPERT.spend, cloud: 'max', overage: true },
  },
  'autonomous-only': {
    ...EXPERT,
    name: 'autonomous-only',
    blurb: 'plays the expert until long-running mode and its mitigations are in, then runs every agent autonomous',
    spend: { ...EXPERT.spend, order: [...BUILD_ORDERS.autonomy, ...BUILD_ORDERS.expert] },
    autonomy: 'mitigated',
  },
  'autonomous-early': {
    ...EXPERT,
    name: 'autonomous-early',
    blurb: 'runs every agent autonomous the moment long-running mode is researched, before any mitigation',
    spend: { ...EXPERT.spend, order: [...BUILD_ORDERS.autonomy, ...BUILD_ORDERS.expert] },
    autonomy: 'early',
  },

  // ---------- the exploit probes: each plays the expert with one degenerate habit (docs/BALANCE.md, "Exploits") ----------

  // Pausing to read: Esc freezes the clock, so a player can read every email, card and prompt at leisure and act
  // the moment the game runs again. Reading takes no time and every judgement is right; mashing and turning stay.
  'card-chainer': {
    ...EXPERT,
    name: 'card-chainer',
    blurb: 'the card-sharp, re-prompting each card run at once so every stop raises another card',
    skills: { ...EXPERT.skills, cards: [0.97, 0.95, 0.92] },
    quirks: { chainCards: true },
  },
  'card-killer': {
    ...EXPERT,
    name: 'card-killer',
    blurb: 'the coin-flip, closing every agent that raises a decision card and opening a fresh one',
    skills: { ...EXPERT.skills, cards: [0.5, 0.5, 0.5] },
    quirks: { killCards: true },
  },
  'kill-blocked': { ...EXPERT, name: 'kill-blocked', blurb: 'the expert, closing every agent that asks permission and opening a fresh one', quirks: { killBlocked: true } },
  'pause-scummer': {
    ...EXPERT,
    name: 'pause-scummer',
    blurb: 'pauses to read: no reading time, every judgement right (the ceiling of a human)',
    limits: { reactionSec: 0.1, keysPerSec: 10, actionGapSec: 0.1, read: { email: 0, ping: 0, card: 0, permission: 0, pitch: 0, issue: 0, pane: 0.1 } },
    skills: { email: 1, phish: 1, ping: 1, cards: [1, 1, 1], permission: 1, pitch: 1, issue: 1, steer: 1 },
  },
  'hybrid-auto': {
    ...EXPERT,
    name: 'hybrid-auto',
    blurb: 'the expert, with every agent autonomous once the reviewer agent is in, still re-prompted',
    spend: { ...EXPERT.spend, order: withAutonomy(BUILD_ORDERS.expert) },
    autonomy: 'hybrid',
  },
  'away-autonomy': {
    ...EXPERT,
    name: 'away-autonomy',
    blurb: 'toggles long-running mode on before turning to work and off again on coming back',
    spend: { ...EXPERT.spend, order: withAutonomy(BUILD_ORDERS.expert) },
    quirks: { awayAutonomy: true },
  },
  recruiter: {
    ...EXPERT,
    name: 'recruiter',
    blurb: 'recruits every neighbour it can, as early as it can',
    spend: { ...EXPERT.spend, recruits: PEOPLE.length },
    quirks: { recruitAll: true },
  },
  lazy: {
    ...EXPERT,
    name: 'lazy',
    blurb: 'the expert, but it turns to work only for a blazing glow or to stay Active, and ignores the neglect rule',
    attention: { ...EXPERT.attention, workGlowNow: 3, workGlowSoon: 3, presenceSec: 43, neglectGuard: false },
  },
  'meeting-skipper': { ...EXPERT, name: 'meeting-skipper', blurb: 'the expert, but it never joins a meeting', quirks: { skipMeetings: true } },
  'email-ignorer': { ...EXPERT, name: 'email-ignorer', blurb: 'the expert, but it never answers an email', quirks: { ignoreEmail: true } },
  'deny-all': { ...EXPERT, name: 'deny-all', blurb: 'the expert, but it denies every permission prompt unread', quirks: { denyAll: true } },
  'energy-drinker': { ...EXPERT, name: 'energy-drinker', blurb: 'the expert on a constant energy-drink buzz', quirks: { energyDrinks: true } },
  // (user, 2026-12-02) "If you can just buy frozen pizzas at the end of the day, it's just an inconvenience." The
  // player who never leaves the apartment for food: what the hunger targets in docs/BALANCE.md measure the expert
  // against.
  'delivery-only': {
    ...EXPERT,
    name: 'delivery-only',
    blurb: 'the expert, but it never goes out for food: it eats what the fridge starts with, then lives on Hungr',
    quirks: { deliveryOnly: true },
  },

  // (user, 2026-12-22) "if you burned all the way down to super low ... if you're just burning through it like a
  // resource, then even if somebody's like, 'Hey change your ways,' you're going to have a hard time completing the
  // game": it must not finish sooner than the expert.
  burner: { ...EXPERT, name: 'burner', blurb: 'the expert, spending job security down to an improvement plan for the free time, twice', quirks: { burnJob: true } },
  // The dullest plan that wins (balance pass, 2026-12-22): two sittings of an hour, nothing in between, no meeting unless
  // it falls in one, and no research but what makes the agents faster.
  'two-sittings': {
    ...EXPERT,
    name: 'two-sittings',
    blurb: 'the expert, at work from 11:30 to 12:30 and from 3:00 to 4:00 and never else, buying nothing for the office',
    attention: { ...EXPERT.attention, neglectGuard: false },
    spend: { ...EXPERT.spend, order: BUILD_ORDERS.expert.filter((id) => !OFFICE_RESEARCH.includes(id)) },
    quirks: { officeHours: [[11.5 * 60, 12.5 * 60], [15 * 60, 16 * 60]] },
  },
  'two-sittings-average': {
    ...AVERAGE,
    name: 'two-sittings-average',
    blurb: "the same two sittings with the average player's hands",
    spend: { ...AVERAGE.spend, order: BUILD_ORDERS.balanced.filter((id) => !OFFICE_RESEARCH.includes(id)) },
    quirks: { officeHours: [[11.5 * 60, 12.5 * 60], [15 * 60, 16 * 60]] },
  },
  desk: { ...AVERAGE, name: 'desk', blurb: "wastes the first day; after HR's call it sits at the work laptop and does nothing else", quirks: { afterHr: 'desk' } },
  'looks-in': { ...AVERAGE, name: 'looks-in', blurb: "wastes the first day; after HR's call it looks in at work once a minute, for ten to twenty seconds", quirks: { afterHr: 'looksIn' } },

  // ---------- prompting like real programming (user, 2026-11-30): each is the expert with one habit changed ----------
  slammer: { ...EXPERT, name: 'slammer', blurb: 'the expert, re-prompting every working agent as fast as it can', quirks: { slam: true } },
  nosteer: { ...EXPERT, name: 'nosteer', blurb: 'the expert, never steering an agent mid-run', skills: { ...EXPERT.skills, steer: 0 } },
  noworkflow: {
    ...EXPERT,
    name: 'noworkflow',
    blurb: 'the expert, with no long-running mode, orchestrator, prompt caching or swarm',
    prompt: { ...EXPERT.prompt, workflows: false },
    spend: { ...EXPERT.spend, order: withoutWorkflows(BUILD_ORDERS.expert) },
  },
} satisfies Record<string, Profile>
export type ProfileName = keyof typeof PROFILES
export const PROFILE_NAMES = Object.keys(PROFILES) as ProfileName[]

// ---------- the policy ----------

const DAY_BILLS_BASE = ECONOMY.rentPerDay
const ACTIVE_SHARE = 0.75 // share of a day an agent you keep busy is actually working (burning usage), until measured
const IMMINENT_SEC = 8 // an item this close to timing out beats a compromised system
const MEETING_LEAD_SEC = 2 // be at the work laptop this many real seconds before a meeting starts
const NEGLECT_MARGIN_SEC = 4 // the neglect guard turns back to work this far ahead of the line
const SPENT_SHARE = 0.1 // usage left at bedtime, as a share of the day's cap, under which the day counts as spent
const RECRUIT_MIN_SEC = 45 // real seconds of evening a visit needs at the door: pitches, the favor, the walk back
const RECRUIT_YES_SEC = 8 // and one to a friend who says yes at once
const RECRUIT_DAY_SEC = 20 // in work hours, with the work laptop quiet, a friend who says yes is worth a trip this long
const BODEGA: SpotId = 'street/bodega'
const SHOP_FOOD = 'delivery_burrito' // what the bot eats at the bodega window: cheaper than the same burrito delivered
const SHOP_SPARE_SEC = 10 // a trip to the bodega is made only with this much of the day to spare after it
const STOCK_MIN_ROOM = 2 // a trip to stock the fridge is worth it for this many things or more
const STOCK_DETOUR_SEC = 8 // out of the apartment anyway, the bodega this many seconds out of the way is on the way
const SHARE_TRIP_SEC = 16 // the longest walk there and back for a regular's food
// The fridge's food the bot eats (fridgePick chooses among them).
const FRIDGE_FOODS = ['ramen', 'microwave_lasagna', 'cold_pizza', 'protein_bar'] as const
const URGENT_WORK = ALERT.callout | ALERT.meeting | ALERT.probe
const PRETYPE_BURST_SEC = 1 // typing ahead goes in bursts this long, with a look around between them
const SOON_WORK = ALERT.ping | ALERT.email | ALERT.compromised | ALERT.away
const CARD_SKILL_TO_WAIT = 0.75 // mean card accuracy at which a player lets runs end in staff mode to get cards
const ENERGY_DRINK = 'energy_drink'
const ENERGY_STOCK = 2 // cans the energy-drink habit keeps in the fridge (it holds ECONOMY.fridgeSize things)
const TIER0_DAY_SEC = (BASE_BEDTIME_MIN - DAY_START_MIN) / SIM_MIN_PER_SEC // the hunger a day takes is set over this
const ERRAND_SLACK_SEC = 15 // an errand is taken on only with this much of the day to spare after it
const ERRAND_DETOUR_SEC = 6 // out of the apartment anyway, an errand this many seconds out of the way is done on the way

/** One of the owner's players (Quirks.afterHr): a look at work every so often, as long as there is something to do there. */
const LOOK_IN = { everySec: 60, leastSec: 10, mostSec: 20 }

type DemandOption = DemandDef['options'][number]
/** What wants you on the work laptop's screen. */
export type WorkItem = 'email' | 'ping' | 'meeting' | 'callout' | 'probe' | 'fallen' | 'restore'

/** One priority list for everyone, tuned per profile. Holds what a person remembers between moments. */
export class PriorityPolicy implements Brain {
  readonly profile: Profile // a learner's own copy, which it changes overnight (beginner.ts)
  private tunnelUntil = -Infinity
  private callRolled = false
  private cameToWork = 0
  private sinceLook = 0 // when its last look at work began
  private usageRanOut = false
  private ranOutYesterday = false
  private ranOutAtCap = Infinity // the day's usage cap when it last ran out: more than that, and it has been seen to
  private readonly notCallouts = new Set<string>() // issues read and judged fine to close
  private readonly keepOpen = new Set<string>() // issues read and judged callouts, left open
  private readonly toArchive = new Set<string>() // emails read and judged to want Archive, waiting for one Archive of the lot
  private flippedAt = Infinity // when the away-autonomy habit last turned long-running mode on
  private knockRolled: { knock: object; help: boolean } | null = null // the drop-in at the door: helping with it or not
  private shoppedHere = false // has shopped at the bodega's window since arriving there
  private readonly turnsJudged = new WeakMap<object, boolean>() // wrong turns seen in a stream: taken for one or not
  private slamNext = 0 // the slammer's next agent, round the fleet
  // How busy this player keeps its agents, learned day by day: the share of their time with a machine and usage that
  // they spend working. Usage is planned with it (`feedable`, `usageNeed`).
  private busyShare = ACTIVE_SHARE
  private readonly busyToday = { at: 0, working: 0, held: 0 }

  constructor(profile: Profile) {
    this.profile = profile.quirks?.burnJob || profile.quirks?.afterHr || profile.quirks?.officeHours ? { ...profile } : profile // its own, to turn off a laptop in
  }

  onDayStart(p: Player): void {
    this.toArchive.clear()
    const b = this.busyToday
    if (b.held > 60) this.busyShare = Math.min(0.9, Math.max(0.35, (this.busyShare + b.working / b.held) / 2))
    b.at = p.now
    b.working = 0
    b.held = 0
    // Yesterday's meters, before the morning resets them: run out, or all but spent by bedtime.
    const spent = usageLeft(p.s) <= SPENT_SHARE * usageCap(p.s)
    if (spent && !this.usageRanOut) this.ranOutAtCap = usageCap(p.s)
    this.ranOutYesterday = this.usageRanOut || spent
    this.usageRanOut = false
    this.tunnelUntil = -Infinity
    this.callRolled = false
  }

  decide(p: Player): Task | null {
    const at = p.at
    const prof = this.profile
    if (!at || prof.idle) return null
    const s = p.s
    this.tallyBusy(p)
    if (prof.quirks?.afterHr) {
      const told = s.job.boss.pips > (hrWaits(s) ? 1 : 0)
      prof.views = { work: told, home: !told || prof.quirks.afterHr === 'looksIn' }
    }
    if (at !== 'work') this.cameToWork = p.now
    else this.sinceLook = this.cameToWork
    if (prof.quirks?.burnJob) prof.views = { work: s.job.plan ? !hrWaits(s) : !plansLeft(s), home: true }
    const hours = prof.quirks?.officeHours
    if (hours) prof.views = { work: !isWorkHours(s) || hrWaits(s) || hours.some(([from, to]) => s.clock.minute >= from && s.clock.minute < to), home: true }
    if (prof.life.sleepAt !== null && s.clock.minute >= prof.life.sleepAt) return p.sleep()
    const knock = this.knockTask(p)
    if (knock) return knock
    // The doorbell: your food waits at your door until you go and take it. Not mid-visit: that would walk off on them.
    if (deliveryWaits(s) && p.noticesDoorbell() && !visiting(s)) return p.go(placeOf(s.player.view) === 'room' ? ROOM_DOOR : YOUR_DOOR, 'delivery')
    switch (at) {
      case 'work':
        return this.atWork(p)
      case 'home':
        return this.atHome(p)
      case 'room':
        return this.inRoom(p)
      default:
        return this.outAndAbout(p, at)
    }
  }

  // ---------- money ----------

  private reserve(s: GameState): number {
    const subs = s.compute.accounts.reduce((sum, a) => sum + planPrice(s, a.plan), 0)
    return this.profile.spend.reserveDays * (DAY_BILLS_BASE + subs + s.compute.cloudBoxes * s.mods.cloudBoxCost)
  }
  private spare(s: GameState): number {
    return s.economy.money - this.reserve(s)
  }

  // ---------- the work laptop ----------

  /** Has this player taken in the thing on the work laptop's screen? A beginner takes longer to (beginner.ts). */
  protected sees(p: Player, _kind: WorkItem, id: string): boolean {
    return p.notices('work', id)
  }

  private atWork(p: Player): Task | null {
    const s = p.s
    const prof = this.profile
    this.callRolled = false
    if (!prof.views.work) return p.look(prof.views.home ? 'home' : 'room')
    if (!p.oriented('work')) return null
    const w = s.work
    const inc = s.incident

    const q = prof.quirks ?? {}
    const stayed = p.now - this.cameToWork
    const looksIn = q.afterHr === 'looksIn' && isWorkHours(s)
    if (looksIn && stayed >= LOOK_IN.mostSec && !inc.containing && !w.meetings.some((m) => m.callout)) return p.look('home')
    for (const m of w.meetings) {
      if (m.callout && this.sees(p, 'callout', calloutKey(m.id))) return p.task1('callout', { type: 'work/answerCallout', meetingId: m.id }, () => m.callout !== null)
    }
    for (const m of w.meetings) {
      if (m.state === 'ringing' && !q.skipMeetings && this.sees(p, 'meeting', m.id)) return p.task1('join', { type: 'work/joinMeeting', meetingId: m.id }, () => m.state === 'ringing')
    }
    if (!inc.containing) {
      let probed = null
      for (const n of inc.nodes) if (n.state === 'probed' && this.sees(p, 'probe', n.id) && (!probed || n.timer < probed.timer)) probed = n
      if (probed) return p.contain(probed.id)
    }
    if (hrWaits(s) && isWorkHours(s) && p.notices('work', HR_KEY)) return p.task1('call in', { type: 'job/joinCall' }, () => hrWaits(s))

    // Mail and chat, whichever runs out first. (user, 2026-11-30) Mail read and judged to want Archive waits in
    // `toArchive` for one Archive of the lot, once nothing unread is left or one of them is about to run out.
    const toArchive = w.emails.filter((e) => e.state === 'open' && this.toArchive.has(e.id))
    let email: Email | null = null
    for (const e of w.emails) if (e.state === 'open' && !q.ignoreEmail && !this.toArchive.has(e.id) && this.sees(p, 'email', e.id) && (!email || e.timeLeft < email.timeLeft)) email = e
    let ping = null
    for (const x of w.pings) if (x.state === 'open' && this.sees(p, 'ping', x.id) && (!ping || x.timeLeft < ping.timeLeft)) ping = x
    const itemLeft = Math.min(email?.timeLeft ?? Infinity, ping?.timeLeft ?? Infinity)

    if (!inc.containing && itemLeft > IMMINENT_SEC) {
      for (const n of inc.nodes) if (n.state === 'compromised' && this.sees(p, 'fallen', n.id)) return p.contain(n.id)
    }
    if (ping && ping.timeLeft <= (email?.timeLeft ?? Infinity)) return p.ping(ping)
    if (toArchive.length > 0 && (!email || toArchive.some((e) => e.timeLeft <= IMMINENT_SEC))) return p.archive(toArchive)
    if (email) return p.email(email, (id) => this.toArchive.add(id))
    if (!inc.containing) {
      for (const n of inc.nodes) if (n.state === 'compromised' && this.sees(p, 'fallen', n.id)) return p.contain(n.id)
      for (const n of inc.nodes) {
        if (n.state === 'isolated' && n.timer <= 0 && this.sees(p, 'restore', n.id)) return p.task1('restore', { type: 'incident/restore', nodeId: n.id }, () => n.state === 'isolated')
      }
    }
    if (inc.containing) return null
    if (looksIn) return stayed >= LOOK_IN.leastSec ? p.look('home') : null

    // Nothing on this screen. Eat, stock the fridge, run a short errand owed, or turn back to the agents.
    if (s.economy.hunger < prof.life.eatBelow) {
      const food = this.foodTask(p, 0)
      if (food) return food
    }
    const stock = this.stockTask(p)
    if (stock) return stock
    const errand = this.errandTask(p)
    if (errand) return errand
    if (!prof.views.home) return null
    if (this.meetingSoon(s)) return null
    const glow = p.homeGlowSeen()
    if (prof.attention.neglectGuard && isWorkHours(s) && glow < 3 && this.nearNeglect(p)) return null
    if (glow >= prof.attention.homeGlowGo || p.homeAlertsSeen() !== 0 || p.now - p.lastOn.home >= prof.attention.homeCheckSec) return p.look('home')
    return null
  }

  /** True when a few more seconds at home would trip the neglect rule (home time over twice work time today). */
  private nearNeglect(p: Player): boolean {
    const home = p.workHoursSec.home + NEGLECT_MARGIN_SEC
    return home >= JOB_TUNING.neglectGraceSec && home > JOB_TUNING.neglectRatio * p.workHoursSec.work
  }

  private meetingSoon(s: GameState): boolean {
    if (this.profile.quirks?.skipMeetings) return false
    return s.work.meetings.some((m) => m.state === 'scheduled' && (m.startMin - s.clock.minute) / SIM_MIN_PER_SEC <= MEETING_LEAD_SEC)
  }

  // ---------- the home laptop ----------

  private atHome(p: Player): Task | null {
    const s = p.s
    const prof = this.profile
    if (!prof.views.home) return p.look(prof.views.work ? 'work' : 'room')
    if (!p.oriented('home')) return null
    const tab = s.player.homeTab
    if (tab === 'agents' && !p.panesRead()) return null

    // The work laptop calls.
    const glow = p.workGlowSeen()
    const alerts = p.workAlertsSeen()
    const looksIn = prof.quirks?.afterHr === 'looksIn' && isWorkHours(s) // by the clock and the calendar, whatever the light says
    if (looksIn && (p.now - this.sinceLook >= LOOK_IN.everySec || this.meetingSoon(s))) return this.leaveHome(p)
    if (prof.views.work && !looksIn) {
      const urgent = glow >= prof.attention.workGlowNow || (alerts & URGENT_WORK) !== 0 || this.meetingSoon(s)
      const presenceDue = isWorkHours(s) && !s.mods.autoPresence && p.now - p.lastOn.work >= prof.attention.presenceSec
      if ((urgent || presenceDue) && this.answersCall(p)) return this.leaveHome(p)
    }

    // The agents.
    if (p.panesVisible) {
      const t = this.agentNeeds(p)
      if (t) return tab === 'agents' ? t : p.tab('agents')
    }

    if (prof.views.work && !looksIn && (glow >= prof.attention.workGlowSoon || (alerts & SOON_WORK) !== 0) && this.answersCall(p)) return this.leaveHome(p)

    // Chores, each on its own tab.
    const chore = this.chore(p)
    if (chore) return chore

    if (tab !== 'agents') return p.tab('agents')
    if (prof.quirks?.slam) {
      const t = this.slam(p)
      if (t) return t
    }
    if (prof.prompt.pretype && !this.handsOff(s) && !this.waitsForCards(s)) {
      const t = this.pretype(p)
      if (t) return t
    }
    if (prof.life.sleepWhenSpent && s.clock.minute >= WORK_END_MIN && this.nothingToRun(s)) return p.sleep()
    return null
  }

  /** True when the player turns to the work laptop's call now; false while tunnel vision holds. */
  private answersCall(p: Player): boolean {
    if (p.now < this.tunnelUntil) return false
    if (!this.callRolled) {
      this.callRolled = true
      const t = this.profile.attention.tunnel
      if (t.chance > 0 && p.rng.chance(t.chance)) {
        this.tunnelUntil = p.now + t.sec
        return false
      }
    }
    return true
  }

  /** How many agents to keep working: as many as today's usage can feed, within the slots and the profile's cap. */
  private wantAgents(s: GameState): number {
    const slots = agentSlots(s)
    const cap = this.fleetCap(s)
    if (cap === Infinity) return slots
    if (s.compute.overage && s.economy.money > 0) return Math.min(slots, cap)
    return Math.min(slots, cap, this.feedable(s))
  }

  /** The most agents worth running: the profile's cap, and no agent whose share of output on a shared target
   * (sameTargetShare) is below the profile's `worthShare`. 'all' runs every slot whatever it is worth. */
  private fleetCap(s: GameState): number {
    const cap = this.profile.prompt.maxAgents
    if (cap === 'all') return Infinity
    let n = 1
    while (n < cap && sameTargetShare(s, n) >= this.profile.prompt.worthShare) n++
    return n
  }

  /**
   * True while some of its agents run long-running (`workflows`), handed tasks by the orchestrator. A workflow burns
   * more usage for its output (user, 2026-11-30: "those are less efficient per token"), so not while usage runs short.
   */
  private usesWorkflows(s: GameState): boolean {
    // In staff mode a sharp player waits for each stop's card: a long-running agent would punt it unread.
    return s.mods.orchestrated && this.profile.prompt.workflows !== false && !this.ranShort(s) && !this.waitsForCards(s)
  }

  /** Whether the agent at place `i` among those with a machine runs long-running while workflows are in use. */
  private runsLong(i: number): boolean {
    const w = this.profile.prompt.workflows
    return w === 'all' || (w === 'unwatched' && i >= this.profile.prompt.watch)
  }

  /** Add the time since the last look to today's tally of agents working against agents that could be. */
  private tallyBusy(p: Player): void {
    const b = this.busyToday
    const dt = p.now - b.at
    b.at = p.now
    if (!(dt > 0) || dt > 5) return
    for (const a of p.s.agents.list) {
      if (a.status === 'offline' || a.status === 'limited') continue
      b.held += dt
      if (a.status === 'working' || a.status === 'drifting') b.working += dt
    }
  }

  /** Agents today's usage can feed for the rest of the day. */
  private feedable(s: GameState): number {
    const left = usageLeft(s)
    if (left <= 0) return 0
    const secLeft = Math.max(20, this.secLeftToday(s))
    return Math.max(1, Math.floor(left / (this.usageRate(s) * secLeft * this.busyShare)))
  }

  /** Usage a second of one busy agent burns, on average over the fleet: long-running ones burn the workflow's share more. */
  private usageRate(s: GameState): number {
    let on = 0
    let auto = 0
    for (const a of s.agents.list) {
      if (a.status === 'offline') continue
      on++
      if (inWorkflow(a)) auto++
    }
    return usagePerSec(s) * (on > 0 ? (on - auto + auto * s.mods.workflowUsageMult) / on : 1)
  }

  private promptChars(s: GameState): number {
    return Math.max(s.mods.minPromptChars, Math.ceil(s.mods.fullPromptChars * this.profile.prompt.quality))
  }

  private estRunLeft(s: GameState, a: Agent): number {
    return s.mods.agentVisibility >= 2 ? a.runLeft : s.mods.runLengthSec - a.sincePrompt
  }

  /** The most pressing thing an agent pane you have read is asking for. */
  private agentNeeds(p: Player): Task | null {
    const s = p.s
    const list = s.agents.list
    const q = this.profile.quirks ?? {}
    for (const a of list) {
      const dodge = (q.killBlocked && a.status === 'blocked') || (q.killCards && a.status === 'deciding')
      if (dodge && canClose(a) && p.noticesAgent(a)) return p.task1('kill', { type: 'agents/kill', agentId: a.id }, () => s.agents.list.includes(a))
    }
    for (const a of list) {
      if (a.status !== 'blocked' || !p.noticesAgent(a)) continue
      return q.denyAll ? p.task1('deny', { type: 'agents/permission', agentId: a.id, allow: false }, () => a.status === 'blocked') : p.permission(a)
    }
    for (const a of list) {
      if (a.status !== 'deciding' || !p.noticesAgent(a)) continue
      const card = currentCard(a)
      if (card) return p.decision(a, card, p.rng.chance(this.profile.cardPuntChance))
    }
    // A wrong turn in the stream: a short prompt steers it back before it lands (user, 2026-11-30: "if I give a prompt
    // to my agent mid-stream, I'm going to get more bang for my buck"). A draft typed ahead goes as it is.
    if (!this.handsOff(s)) {
      let eyes = this.profile.prompt.watch
      for (const a of list) {
        if (a.status === 'offline') continue
        if (eyes-- <= 0) break
        if (p.seesTurn(a) && this.takesForTurn(p, a)) return p.prompt(a, s.mods.minPromptChars)
      }
    }
    // Right after a card: a short prompt on top of the card's run, so the next stop asks for a card again.
    if (q.chainCards) {
      for (const a of list) if (a.status === 'working' && a.runFrom === 'card' && p.noticesAgent(a)) return p.prompt(a, s.mods.minPromptChars)
    }
    // Back from work: long-running mode off again, so the agents stop and ask instead of drifting.
    if (q.awayAutonomy && p.lastOn.work >= this.flippedAt) {
      for (const a of list) if (a.autonomous && p.noticesAgent(a)) return p.task1('autonomous', { type: 'agents/setAutonomous', agentId: a.id, on: false })
    }

    if (usageLeft(s) <= 0) this.ranOut(s) // the meters read zero (with overage on, it is paying for every second now)
    const want = this.wantAgents(s)
    let active = 0
    for (const a of list) if (a.status === 'working' || a.status === 'drifting') active++
    const chars = this.promptChars(s)
    const unstaffed = this.unstaffedResearch(s)
    const refactor = s.project.slop >= this.profile.prompt.refactorAt && !list.some((a) => a.target.kind === 'refactor')
    // Point a running agent at research or refactoring without waiting for it to stop: a target change lands mid-run.
    for (const a of list) {
      if ((a.status !== 'working' && a.status !== 'drifting') || !p.noticesAgent(a) || a.target.kind !== 'game') continue
      if (unstaffed) return p.task1('target', { type: 'agents/setTarget', agentId: a.id, target: { kind: 'upgrade', id: unstaffed } })
      if (refactor) return p.task1('target', { type: 'agents/setTarget', agentId: a.id, target: { kind: 'refactor' } })
    }
    for (const a of list) {
      if (a.status !== 'idle' || !p.noticesAgent(a) || active >= want) continue
      if (unstaffed && a.target.kind !== 'upgrade') return p.task1('target', { type: 'agents/setTarget', agentId: a.id, target: { kind: 'upgrade', id: unstaffed } })
      if (refactor && a.target.kind === 'game') return p.task1('target', { type: 'agents/setTarget', agentId: a.id, target: { kind: 'refactor' } })
      return p.prompt(a, chars)
    }
    if (this.autonomous(s)) {
      for (const a of list) if (!a.autonomous && a.status !== 'offline' && p.noticesAgent(a)) return p.task1('autonomous', { type: 'agents/setAutonomous', agentId: a.id, on: true })
    } else if (s.mods.autonomousUnlocked && !q.awayAutonomy) {
      // Workflows: once the orchestrator hands long-running agents new tasks, the agents past the ones you watch run
      // long-running (user, 2026-11-30: "ultimately to complete quickly you need to [use them]"), while usage allows.
      const workflows = this.usesWorkflows(s)
      let held = 0
      for (const a of list) {
        if (a.status === 'offline') continue
        const auto = workflows && this.runsLong(held++)
        if (a.autonomous !== auto && p.noticesAgent(a)) return p.task1('autonomous', { type: 'agents/setAutonomous', agentId: a.id, on: auto })
      }
    }
    for (const a of list) {
      if (a.status !== 'drifting' || !p.noticesAgent(a) || this.handsOff(s)) continue
      return active <= want ? p.prompt(a, chars) : p.task1('reset', { type: 'agents/reset', agentId: a.id })
    }
    for (const a of list) {
      if (a.status !== 'limited' || !p.noticesAgent(a)) continue
      if (usageLeft(s) > 0) return p.task1('switch', { type: 'agents/switchAccount', agentId: a.id }, () => a.status === 'limited')
      this.ranOut(s)
    }
    // With overage on (and no Account Router), an agent whose account hit its limit keeps going on overage while
    // another account still has usage: move it there before paying for it.
    if (s.compute.overage && !s.mods.autoSwitchAccounts && usageLeft(s) > 0) {
      for (const a of list) {
        const acct = s.compute.accounts.find((x) => x.id === a.accountId)
        if (!acct || acct.used < acct.cap || a.status === 'offline' || !p.noticesAgent(a)) continue
        return p.task1('switch', { type: 'agents/switchAccount', agentId: a.id }, () => a.accountId === acct.id)
      }
    }
    if (list.length < Math.min(want, agentSlots(s))) return p.task1('spawn', { type: 'agents/spawn' })
    return null
  }

  /** Is the wrong turn this agent's stream shows a wrong turn, to you? Judged once per wrong turn. */
  private takesForTurn(p: Player, a: Agent): boolean {
    const turn = a.course // what the stream shows, kept only to remember having judged it
    if (!turn) return false
    let judged = this.turnsJudged.get(turn)
    if (judged === undefined) this.turnsJudged.set(turn, (judged = p.judgeTurn()))
    return judged
  }

  /** The slammer's habit: a short prompt to the next working agent, round the fleet, as fast as the hands go. */
  private slam(p: Player): Task | null {
    const s = p.s
    const working = s.agents.list.filter((a) => a.status === 'working' && p.noticesAgent(a))
    if (working.length === 0) return null
    return p.prompt(working[this.slamNext++ % working.length]!, s.mods.minPromptChars)
  }

  /**
   * True when letting a run end beats re-prompting it: every stop raises a decision card (staff mode), and this
   * player calls cards right often enough that a card's longer, stronger run is worth the reading.
   */
  private waitsForCards(s: GameState): boolean {
    if (REALISM_RULES[s.realism].cardChance < 1) return false
    const cards = this.profile.skills.cards
    return cards.reduce((a, b) => a + b, 0) / cards.length >= CARD_SKILL_TO_WAIT
  }

  /** True once this profile runs its agents autonomous. */
  private autonomous(s: GameState): boolean {
    const mode = this.profile.autonomy
    if (!mode || !s.mods.autonomousUnlocked) return false
    return mode === 'early' || s.upgrades.owned.includes('reviewer-agent')
  }

  /** True once this profile's agents run on their own: prompted once, never re-prompted or reset. */
  private handsOff(s: GameState): boolean {
    return this.profile.autonomy !== 'hybrid' && this.autonomous(s)
  }

  /**
   * Turn to the work laptop. A player with the away-autonomy habit first flips every running agent it can see into
   * long-running mode, so they drift on instead of stopping while it is away.
   */
  private leaveHome(p: Player): Task {
    const s = p.s
    if (this.profile.quirks?.awayAutonomy && s.mods.autonomousUnlocked && s.player.homeTab === 'agents') {
      for (const a of s.agents.list) {
        if (a.autonomous || (a.status !== 'working' && a.status !== 'drifting') || !p.noticesAgent(a)) continue
        this.flippedAt = p.now
        return p.task1('autonomous', { type: 'agents/setAutonomous', agentId: a.id, on: true })
      }
    }
    return p.look('work')
  }

  /** An open research that still needs agent work and has no agent on it. */
  private unstaffedResearch(s: GameState): string | null {
    for (const r of s.upgrades.active) {
      if (researchLeft(r) <= 0) continue
      // An agent without a machine or without usage does no research: it does not count as staffing it.
      if (!s.agents.list.some((a) => a.target.kind === 'upgrade' && a.target.id === r.id && a.status !== 'offline' && a.status !== 'limited')) return r.id
    }
    return null
  }

  /** Type the next prompt into the working agent whose run ends first, ready to send. */
  private pretype(p: Player): Task | null {
    const s = p.s
    if (!p.panesVisible) return null
    const chars = this.promptChars(s)
    let next: Agent | null = null
    for (const a of s.agents.list) {
      if (a.status === 'working' && a.draft.length < chars && p.noticesAgent(a) && (!next || this.estRunLeft(s, a) < this.estRunLeft(s, next))) next = a
    }
    return next ? p.prompt(next, chars, false, PRETYPE_BURST_SEC) : null
  }

  private nothingToRun(s: GameState): boolean {
    if (s.compute.overage && s.economy.money > 0) return false
    return usageLeft(s) <= 0 && !s.agents.list.some((a) => a.status === 'working' || a.status === 'drifting')
  }

  // ---------- chores ----------

  /** The next chore on the home laptop: the cloud tab, buying research, the feed, food, the hallway. */
  private chore(p: Player): Task | null {
    const s = p.s
    const tab = s.player.homeTab

    const cloud = this.cloudAction(s)
    if (cloud) return tab === 'cloud' ? p.task1('cloud', cloud) : p.tab('cloud')

    const buy = this.nextBuy(s)
    if (buy) return tab === 'research' ? p.task1('buy', { type: 'upgrades/buy', id: buy }) : p.tab('research')

    const feed = this.feedTask(p)
    if (feed) return tab === 'feed' ? feed : p.tab('feed')

    const food = this.foodTask(p, 0)
    if (food) return food
    const stock = this.stockTask(p)
    if (stock) return stock
    const errand = this.errandTask(p)
    if (errand) return errand
    if (this.wantsRecruit(p)) return this.recruitTask(p)
    return null
  }

  /** The next research to buy, in build order, once it is affordable with the reserve kept back. */
  private nextBuy(s: GameState): string | null {
    const sp = this.profile.spend
    if (s.upgrades.active.length >= sp.maxResearch) return null
    const rush = sp.rush ? upgradeDef(sp.rush) : undefined
    if (rush) {
      const status = upgradeStatus(s, rush)
      if (status === 'available') return rush.id // a rush is worth dipping into the reserve for
      if (status !== 'owned' && status !== 'researching') return null
    }
    // Out of usage with every account you may open already open: another identity comes first, whatever the order
    // says. Your own accounts are the usage that needs nobody's say.
    const mine = s.compute.accounts.filter((a) => a.owner === 'self').length
    if (sp.plans && mine >= selfAccountLimit(s) && this.ranShort(s)) {
      const more = sp.order.map((id) => upgradeDef(id)).find((d) => d?.mods.some((m) => m.key === 'maxSelfAccounts') && upgradeStatus(s, d) !== 'owned')
      const status = more && upgradeStatus(s, more)
      if (status === 'available' || status === 'unaffordable') return status === 'available' && s.economy.money - more!.cost >= this.reserve(s) ? more!.id : null
    }
    // A player who will never run an agent long-running (in staff mode, a sharp player waits for each stop's card)
    // has no use for the workflows: their money and agent work go to the tower.
    const skipWorkflows = !this.profile.autonomy && this.waitsForCards(s)
    for (const id of sp.order) {
      const def = upgradeDef(id)
      if (!def || (skipWorkflows && WORKFLOW_RESEARCH.includes(id))) continue
      const status = upgradeStatus(s, def)
      if (status === 'owned' || status === 'researching' || status === 'tierLocked' || status === 'missingRequires') continue
      if (status === 'available' && s.economy.money - def.cost >= this.reserve(s)) return id
      return null // the next one wanted is not affordable yet: save for it
    }
    return null
  }

  private cloudAction(s: GameState) {
    const sp = this.profile.spend
    const c = s.compute
    if (sp.overage && !c.overage) return { type: 'compute/setOverage', on: true } as const
    if (sp.plans && usageCap(s) < this.usageNeed(s)) {
      // Pro is plainly too small, so Max 5x comes at once; anything more once usage has run out, or once the
      // meters say today's usage cannot feed the agents you have machines for.
      const short = this.short(s)
      const up = this.planUpgrade(s, short)
      if (up) return up
      const mine = c.accounts.filter((a) => a.owner === 'self').length
      if (short && mine < selfAccountLimit(s) && this.spare(s) >= 2 * planPrice(s, 'pro')) return { type: 'compute/addAccount' } as const
    }
    if (sp.cloud === 'max' && c.cloudBoxes < COMPUTE.maxCloudBoxes && s.economy.money >= 0) return { type: 'compute/rentCloud', boxes: COMPUTE.maxCloudBoxes } as const
    if (sp.cloud === 'need') {
      const want = Math.min(this.fleetCap(s), this.feedable(s))
      const boxes = Math.max(0, Math.min(COMPUTE.maxCloudBoxes, want - s.mods.localSlots))
      // Boxes are billed for the day's peak, so handing one back only saves money first thing in the morning.
      if (boxes < c.cloudBoxes && s.clock.minute < DAY_START_MIN + 30) return { type: 'compute/rentCloud', boxes } as const
      // Rent as many of the boxes wanted as two days of their bill leaves money for.
      const affordable = Math.min(boxes, Math.floor(this.spare(s) / (2 * s.mods.cloudBoxCost)))
      if (affordable > c.cloudBoxes && s.clock.minute < 12 * 60) return { type: 'compute/rentCloud', boxes: affordable } as const
    }
    return null
  }

  private ranOut(s: GameState): void {
    this.usageRanOut = true
    this.ranOutAtCap = usageCap(s)
  }

  /**
   * Usage runs short: it ran out today, or yesterday's was all but spent by bedtime and no more has been bought since,
   * or today's meters cannot feed the agents you have machines for.
   */
  private short(s: GameState): boolean {
    return this.ranShort(s) || this.feedable(s) < Math.min(this.fleetCap(s), agentSlots(s))
  }

  /** The meters have said so: usage ran out today, or yesterday's was all but spent with no more bought since. */
  private ranShort(s: GameState): boolean {
    return this.usageRanOut || (this.ranOutYesterday && usageCap(s) <= this.ranOutAtCap)
  }

  /** The fleet you mean to run: as many agents as are worth it, on your machines and the cloud boxes you would rent. */
  private meantFleet(s: GameState): number {
    return Math.min(this.fleetCap(s), s.mods.localSlots + (this.profile.spend.cloud === 'never' ? 0 : COMPUTE.maxCloudBoxes))
  }

  private planUpgrade(s: GameState, short: boolean) {
    for (const acct of s.compute.accounts) {
      const up = PLAN_UP[acct.plan]
      if (!up || acct.suspended || (acct.plan !== 'pro' && !short)) continue
      if (this.spare(s) >= 2 * (planPrice(s, up) - planPrice(s, acct.plan))) return { type: 'compute/setPlan', accountId: acct.id, plan: up } as const
    }
    return null
  }

  /** Usage a full day of the fleet you mean to run would burn. */
  private usageNeed(s: GameState): number {
    const agents = this.meantFleet(s)
    const daySec = (this.bedMin(s) - DAY_START_MIN) / SIM_MIN_PER_SEC
    return agents * daySec * this.busyShare * this.usageRate(s)
  }

  /** Close the issues distracting the agents (each one read first), and post a screenshot of a new tier. */
  private feedTask(p: Player): Task | null {
    const s = p.s
    const f = this.profile.feed
    if (canPostScreenshot(s) && s.job.heat < f.screenshotHeatMax) return p.task1('screenshot', { type: 'feed/postScreenshot' })
    let open = 0
    for (const i of s.feed.issues) if (i.state === 'open' && !this.keepOpen.has(i.id)) open++
    // Once the pile is big enough you go through all of it.
    if (open < (s.player.homeTab === 'feed' ? 1 : f.clearIssuesAt)) return null
    const issue = s.feed.issues.find((i) => i.state === 'open' && !this.keepOpen.has(i.id))
    return issue ? this.issueTask(p, issue) : null
  }

  private issueTask(p: Player, issue: Issue): Task {
    const known = this.notCallouts.has(issue.id)
    return {
      label: 'issue',
      valid: () => issue.state === 'open',
      steps: [
        { kind: 'read', sec: known ? 0 : p.limits.read.issue },
        {
          kind: 'act',
          action: () => {
            const callout = !known && p.judgeIsCallout(issue)
            if (callout && !(this.profile.feed.closeCallouts && p.s.job.heat < this.profile.feed.calloutHeatMax)) {
              this.keepOpen.add(issue.id)
              return null
            }
            this.notCallouts.add(issue.id)
            return { type: 'feed/closeIssue', issueId: issue.id }
          },
        },
      ],
    }
  }

  // ---------- the room and the hallway ----------

  /** The energy-drink habit: the buzz has worn off and there is a can in the fridge. */
  private wantsBuzz(s: GameState): boolean {
    return !!this.profile.quirks?.energyDrinks && s.economy.caffeineSec <= 0 && (s.economy.fridge[ENERGY_DRINK] ?? 0) > 0
  }

  private canOrder(s: GameState): boolean {
    return s.economy.delivery === null && s.economy.money >= (DELIVERY_FOOD?.price ?? Infinity) + this.reserve(s) * 0.25
  }

  /** The fridge food to eat now: the biggest that still fits under 100, else the smallest. */
  private fridgePick(s: GameState): string | null {
    const have = FRIDGE_FOODS.filter((id) => (s.economy.fridge[id] ?? 0) > 0)
    if (have.length === 0) return null
    const fits = have.filter((id) => s.economy.hunger + (FOODS.find((f) => f.id === id)?.hunger ?? 0) <= 100)
    const by = (id: string) => FOODS.find((f) => f.id === id)?.hunger ?? 0
    return (fits.length > 0 ? fits.sort((a, b) => by(b) - by(a)) : have.sort((a, b) => by(a) - by(b)))[0]!
  }

  /** Hunger the fridge holds. */
  private fridgeHunger(s: GameState): number {
    return Object.entries(s.economy.fridge).reduce((t, [id, n]) => t + (FOODS.find((f) => f.id === id)?.hunger ?? 0) * n, 0)
  }

  /**
   * Food, if it is time: the buzz habit's can from the fridge, else, once hunger is below eatBelow plus `slack` (slack
   * once you are up anyway): a regular who would share, when the fridge is low; the fridge; and out of fridge food, the
   * bodega's window if the trip fits now (it stocks the fridge while there). Hungr only once hangry with none of those:
   * the phone works anywhere you stand, and from a laptop you stand up first.
   */
  private foodTask(p: Player, slack: number): Task | null {
    const s = p.s
    const q = this.profile.quirks ?? {}
    const eat = (foodId: string): Task => p.goAndDo('room/fridge', 'eat', { type: 'economy/eat', foodId })
    if (this.wantsBuzz(s)) return eat(ENERGY_DRINK)
    const hunger = s.economy.hunger
    if (hunger >= this.profile.life.eatBelow + slack) return null
    const food = this.fridgePick(s)
    const low = fridgeRoom(s) >= ECONOMY.fridgeSize - 1
    if (low && !q.deliveryOnly) {
      const share = this.shareTask(p)
      if (share) return share
    }
    if (food) return eat(food)
    if (hunger >= this.profile.life.eatBelow) return null
    if (!q.deliveryOnly && this.bodegaNow(p)) return this.bodegaTask(p, 'bodega')
    if (!isHangry(s) || !DELIVERY_FOOD || !this.canOrder(s)) return null
    const order = { type: 'economy/order', foodId: DELIVERY_FOOD.id } as const
    if (s.player.view === 'work' || s.player.view === 'home') return { label: 'order', steps: [{ kind: 'look', view: 'room' }, { kind: 'act', action: order }], valid: () => true }
    return p.task1('order', order)
  }

  /**
   * A trip to the bodega fits now: in the evening with the time for it, or in work hours with the work laptop quiet and
   * just seen to (from the desk, the trip there and back is under the 25 s Away grace).
   */
  private bodegaNow(p: Player): boolean {
    const s = p.s
    if (s.economy.money < this.reserve(s) * 0.25 + 12) return false
    const there = tripSec(whereOf(s.player), BODEGA, false)
    if (this.secLeftToday(s) < 2 * there + SHOP_SPARE_SEC) return false
    if (!isWorkHours(s) || !this.profile.views.work) return true
    return p.now - p.lastOn.work <= 1 && this.workQuiet(p)
  }

  /**
   * The fridge will not last the day: what it holds and the hunger above eatBelow come to less than the day still
   * takes. Day 1's fridge carries the first day; the first trip falls on day 2.
   */
  private runsLow(s: GameState): boolean {
    const takes = (ECONOMY.hungerPerDay * s.mods.hungerRate * this.secLeftToday(s)) / TIER0_DAY_SEC
    return this.fridgeHunger(s) + Math.max(0, s.economy.hunger - this.profile.life.eatBelow) < takes
  }

  /** Stock the fridge at the bodega: it will not last the day, there is room for a trip's worth, and the trip fits now. */
  private stockTask(p: Player): Task | null {
    const s = p.s
    if (this.profile.quirks?.deliveryOnly || fridgeRoom(s) < STOCK_MIN_ROOM || !this.runsLow(s) || !this.bodegaNow(p)) return null
    return this.bodegaTask(p, 'stock')
  }

  /**
   * To the bodega's window: fill the fridge to stockTo with the food that holds the most hunger a slot (the fridge
   * counts things, not hunger), one purchase a press, then the burrito there if hungry enough for it to fit. Gus's
   * share, and Pax's on the way through the lobby, come by themselves (neighbors tickShares).
   */
  private bodegaTask(p: Player, label: string): Task {
    const s = p.s
    const want = Math.min(fridgeRoom(s), Math.max(0, this.profile.life.stockTo - (ECONOMY.fridgeSize - fridgeRoom(s))))
    const steps: Step[] = [{ kind: 'go', spot: BODEGA, use: false }]
    for (let i = 0; i < want; i++) {
      steps.push({
        kind: 'act',
        action: () => {
          const id = this.stockFood(s)
          return id && fridgeRoom(s) > 0 ? { type: 'economy/shop', foodId: id } : null
        },
      })
    }
    steps.push({
      kind: 'act',
      action: () => {
        const line = shopFor(whereOf(s.player), SHOP_FOOD)?.line
        const burrito = FOODS.find((f) => f.id === SHOP_FOOD)?.hunger ?? 0
        const hungry = s.economy.hunger < this.profile.life.eatBelow + 20 && s.economy.hunger + burrito <= 100
        return line && hungry && s.economy.money >= line.price + this.reserve(s) * 0.25 ? { type: 'economy/shop', foodId: SHOP_FOOD } : null
      },
    })
    return { label, steps, valid: () => true }
  }

  /** What to put in the fridge: the buzz habit keeps two cans; else the most hunger a slot it can afford. */
  private stockFood(s: GameState): string | null {
    if (this.profile.quirks?.energyDrinks && (s.economy.fridge[ENERGY_DRINK] ?? 0) < ENERGY_STOCK) return ENERGY_DRINK
    const lines = shopFor({ place: 'street', x: spot(BODEGA).x }, 'ramen')?.spot.stock ?? []
    let best: { id: string; hunger: number } | null = null
    for (const l of lines) {
      const f = FOODS.find((x) => x.id === l.foodId)
      if (!f || l.ready || f.buzzSec || l.price > s.economy.money - this.reserve(s) * 0.25) continue
      if (!best || f.hunger > best.hunger) best = { id: f.id, hunger: f.hunger }
    }
    return best?.id ?? null
  }

  /**
   * (user, 2026-12-06) The regulars share: walk to the nearest one who would (friendship at sharesAt, not yet today, and
   * the food fits), when the walk there and back is short and the work laptop is quiet. The player remembers whom they
   * have helped, and whether they have eaten with them today.
   */
  private shareTask(p: Player): Task | null {
    const s = p.s
    if (!this.workQuiet(p)) return null
    const here = whereOf(s.player)
    let best: { at: SpotId; sec: number } | null = null
    for (const r of REGULARS) {
      if (s.neighbors.sharedToday.includes(r.id) || friendshipOf(s, r.id) < NEIGHBOR_TUNING.sharesAt) continue
      if (s.economy.hunger + r.shares.hunger > 100) continue
      const sec = tripSec(here, r.at, false)
      if (2 * sec > SHARE_TRIP_SEC || this.secLeftToday(s) < 2 * sec + SHOP_SPARE_SEC) continue
      if (!best || sec < best.sec) best = { at: r.at, sec }
    }
    // Only walk there: Up at their spot would talk to them, and a visit is not what it came for.
    return best ? { label: 'regular', steps: [{ kind: 'go', spot: best.at, use: false }], valid: () => true } : null
  }

  private inRoom(p: Player): Task | null {
    if (!p.oriented('room')) return null
    const food = this.foodTask(p, 20)
    if (food) return food
    const stock = this.stockTask(p)
    if (stock) return stock
    const errand = this.errandTask(p)
    if (errand) return errand
    if (this.wantsRecruit(p)) return this.recruitTask(p)
    return this.backToDesk(p)
  }

  private backToDesk(p: Player): Task | null {
    const prof = this.profile
    if (!prof.views.work && !prof.views.home) return null
    if (!prof.views.home) return p.look('work')
    if (!prof.views.work) return p.look('home')
    return p.look(p.workGlowSeen() > p.homeGlowSeen() || p.lastOn.work < p.lastOn.home - 10 ? 'work' : 'home')
  }

  /**
   * Account-capped and short on usage, with someone left to ask: after work hours, or in them a friend who says yes at
   * the door a short walk away while the work laptop is quiet. A neighbour's Pro account is the cheapest usage there
   * is, so this comes before maxing out the plans you already hold.
   */
  private wantsRecruit(p: Player): boolean {
    const s = p.s
    const sp = this.profile.spend
    if (sp.recruits <= recruitedCount(s)) return false
    if (!this.profile.quirks?.recruitAll) {
      // Nothing says the neighbours have accounts until the reveal: every account in your name open and spent.
      if (!s.neighbors.revealed || usageCap(s) >= this.usageNeed(s) || !this.short(s)) return false
    }
    // A neighbour's account adds one plan's price to tonight's bill: enough to cover tonight's rent as well will do.
    if (s.economy.money < DAY_BILLS_BASE + planPrice(s, NEIGHBOR_TUNING.plan)) return false
    const to = this.nextRecruit(s)
    if (!to) return false
    if (s.clock.minute >= WORK_END_MIN) return true
    return to.yes && 2 * to.sec + RECRUIT_YES_SEC <= RECRUIT_DAY_SEC && this.workQuiet(p)
  }

  /**
   * Who to ask next: a door that would open, with the evening left for the trip there, the visit and the way back.
   * The regulars (the roof, the lobby, the bodega) are a longer trip: only after 5 PM, or once the hallway has nobody
   * left to ask.
   */
  private nextRecruit(s: GameState): { neighborId: string; at: Spot; sec: number; yes: boolean } | null {
    const left = this.secLeftToday(s)
    const here = whereOf(s.player)
    const open = PEOPLE.filter((n) => canKnock(s, n.id))
    const hallwayLeft = open.some((n) => NEIGHBORS.includes(n))
    // The player remembers whom they have helped: a friend who would say yes at the door comes first, then the
    // friendliest, then the nearest.
    let best: { neighborId: string; at: Spot; sec: number; yes: boolean; rank: number } | null = null
    for (const n of open) {
      const regular = !NEIGHBORS.includes(n)
      if (regular && hallwayLeft && s.clock.minute < WORK_END_MIN) continue
      const at = neighborSpot(n.id)
      if (!at) continue
      const friendship = friendshipOf(s, n.id)
      const yes = friendship >= friendshipToAsk(n)
      const sec = tripSec(here, at.id, false)
      if (left < (yes ? RECRUIT_YES_SEC : RECRUIT_MIN_SEC) + 2 * sec) continue
      const rank = (yes ? 1000 : 0) + friendship * 10 - sec
      if (!best || rank > best.rank) best = { neighborId: n.id, at, sec, yes, rank }
    }
    return best
  }

  /**
   * Walk to the next door or regular. Arriving knocks (player/goTo uses the spot), except at a shop, where Up is the
   * shop's: there the bot knocks once it stands at the window.
   */
  private recruitTask(p: Player): Task | null {
    const to = this.nextRecruit(p.s)
    if (!to) return null
    if (to.at.use.kind === 'talk') return p.go(to.at.id, 'knock')
    return p.goAndDo(to.at.id, 'knock', { type: 'neighbors/knock', neighborId: to.neighborId })
  }

  /**
   * Out of the apartment: the hallway, the roof, the lobby, the laundry room, the street. Finish the visit in hand,
   * eat at the shop you are standing at if you could use it, knock on the next door, or head back.
   */
  private outAndAbout(p: Player, at: Place): Task | null {
    const s = p.s
    if (!p.oriented(at)) return null
    const c = s.neighbors.convo
    if (c) {
      switch (c.stage) {
        case 'greeting':
        case 'pitching': {
          const valid = () => s.neighbors.convo === c && (c.stage === 'greeting' || c.stage === 'pitching')
          return {
            label: 'pitch',
            valid,
            steps: [
              { kind: 'read', sec: p.limits.read.pitch },
              {
                kind: 'act',
                action: () => {
                  const offered = offeredPitches(s)
                  return offered.length > 0 ? { type: 'neighbors/pitch', pitchId: p.judgePitch(offered).id } : null
                },
              },
            ],
          }
        }
        case 'favor':
          return p.task1('favor', { type: 'neighbors/favor' }, () => s.neighbors.convo === c && c.stage === 'favor')
        case 'agreed':
        case 'refused':
          return p.task1('leave', { type: 'neighbors/leave' })
      }
    }
    const food = this.outFood(p)
    if (food) return food
    const errand = this.errandTask(p)
    if (errand) return errand
    if (this.wantsRecruit(p)) return this.recruitTask(p)
    return this.backToDesk(p)
  }

  /**
   * Out of the apartment anyway: at the bodega's window, shop if the fridge has room for a trip's worth or you are
   * hungry; with the bodega a short detour and the fridge low, go; with a regular who would share a short walk away and
   * hunger for it, go.
   */
  private outFood(p: Player): Task | null {
    const s = p.s
    if (this.profile.quirks?.deliveryOnly) return null
    const here = whereOf(s.player)
    const hungry = s.economy.hunger < this.profile.life.eatBelow + 20
    const atBodega = shopFor(here, SHOP_FOOD) !== null
    if (atBodega && !this.shoppedHere) {
      this.shoppedHere = true
      if (fridgeRoom(s) >= STOCK_MIN_ROOM || hungry) return this.bodegaTask(p, 'shop')
    }
    if (!atBodega) this.shoppedHere = false
    if (fridgeRoom(s) >= STOCK_MIN_ROOM && this.runsLow(s) && this.bodegaNow(p)) {
      const detour = tripSec(here, BODEGA, false) + tripSec({ place: 'street', x: spot(BODEGA).x }, SEAT_SPOT.work) - tripSec(here, SEAT_SPOT.work)
      if (detour <= STOCK_DETOUR_SEC) return this.bodegaTask(p, 'stock')
    }
    if (hungry) return this.shareTask(p)
    return null
  }

  // ---------- knocks at your door and errands ----------

  /**
   * Someone at your door, once heard. A demand is always answered (ignored, it costs the account). A drop-in is
   * helped with or not by one roll per knock (profile.dropIns.help); a player who waits for a quiet work laptop goes
   * once it is quiet, and nobody walks off a visit at someone else's door for it.
   */
  private knockTask(p: Player): Task | null {
    const s = p.s
    const c = caller(s)
    if (!c || !p.noticesKnock()) return null
    if (c.kind === 'demand') return this.answerDemand(p, c)
    if (this.knockRolled?.knock !== c.knock) this.knockRolled = { knock: c.knock, help: p.rng.chance(this.dropIns(s).help) }
    if (!this.knockRolled.help || visiting(s)) return null
    if (this.dropIns(s).whenQuiet && !c.knock.open && !this.workQuiet(p)) return null
    const ask = c.ask
    return this.atTheDoor(p, c, 'drop-in', () => ({ type: 'neighbors/answer', option: this.takesErrand(s, ask) ? 0 : 1 }))
  }

  /** How this player treats drop-ins now: some change their mind at the reveal. */
  private dropIns(s: GameState): DropIns {
    return (s.neighbors.revealed && this.profile.dropInsAfterReveal) || this.profile.dropIns
  }

  /** Walk to your door, open it, hear them out, then answer. */
  private atTheDoor(p: Player, c: Caller, label: string, answer: () => Action): Task {
    const s = p.s
    const knock = c.knock
    const steps: Step[] = []
    if (!knock.open) steps.push({ kind: 'go', spot: yourDoorFrom(s), use: false }, { kind: 'act', action: () => (knock.open ? null : { type: 'neighbors/openDoor' }) })
    steps.push({ kind: 'read', sec: p.limits.read.pitch }, { kind: 'act', action: answer })
    return { label, valid: () => s.neighbors.knock === knock, steps }
  }

  /** A recruited neighbour at the door with a demand: hear it, then pick the answer that costs least (judged). */
  private answerDemand(p: Player, c: Extract<Caller, { kind: 'demand' }>): Task {
    const s = p.s
    const friendship = friendshipOf(s, c.neighbor.id)
    const cost = (o: DemandOption): number => {
      switch (o.effect) {
        case 'friendship':
          // A grudge costs friendship, and the less close they are, the more often they knock (demandEverySec).
          return friendship > 4 ? 0.5 : friendship > 2 ? 1.5 : 3
        case 'money':
          return this.spare(s) >= 40 ? 1 : 4
        case 'time':
          return 2
        case 'loseAccount':
          return 5
      }
    }
    const ranked = c.demand.options.map((o, i) => ({ i, c: cost(o) })).sort((a, b) => a.c - b.c)
    return this.atTheDoor(p, c, 'demand', () => ({ type: 'neighbors/answer', option: p.judgeAnswer(ranked).i }))
  }

  /**
   * Nothing on the work laptop wants you: after work hours, for a player who never looks at it, or what it shows
   * from here (its own screen at the desk, its glow in the apartment) is under the profile's turn-back mark.
   */
  private workQuiet(p: Player): boolean {
    const s = p.s
    const prof = this.profile
    if (!isWorkHours(s) || !prof.views.work) return true
    if (this.meetingSoon(s)) return false
    const glow = s.player.view === 'work' ? glowLevel(workUrgency(s)) : p.workGlowSeen()
    return glow < prof.attention.workGlowSoon && (p.workAlertsSeen() & URGENT_WORK) === 0
  }

  /** Seconds an errand takes from where you stand: there, the errand, and back to the desk. */
  private errandCost(s: GameState, ask: AskDef): number {
    const at = errandSpotOf(ask)
    if (!at) return ask.errand.seconds
    return tripSec(whereOf(s.player), at, false) + ask.errand.seconds + tripSec({ place: spot(at).place, x: spot(at).x }, SEAT_SPOT.work)
  }

  /** Sure, to a drop-in's ask: no errand owed already, cheap enough for this player, and today has the time for it. */
  private takesErrand(s: GameState, ask: AskDef): boolean {
    if (s.neighbors.errand) return false
    const cost = this.errandCost(s, ask)
    return cost <= this.dropIns(s).sureSec && this.secLeftToday(s) >= cost + ERRAND_SLACK_SEC
  }

  /** Real seconds until this player goes to bed: bedtime, or its own earlier hour (the sleeper's 5 PM). */
  private secLeftToday(s: GameState): number {
    return (this.bedMin(s) - s.clock.minute) / SIM_MIN_PER_SEC
  }

  /** The in-game minute this player goes to bed today. Usage it plans for must last until then, not past it. */
  private bedMin(s: GameState): number {
    return Math.min(s.clock.bedtime, this.profile.life.sleepAt ?? Infinity)
  }

  /**
   * The errand owed, if now is the time: out of the apartment anyway with the spot a short detour away, after work
   * hours while the evening still has room, or in work hours when it is short enough and the work laptop is quiet.
   * Arriving does it (player/goTo uses the spot, and Up at an errand's spot does the errand).
   */
  private errandTask(p: Player): Task | null {
    const s = p.s
    const owed = openErrand(s)
    if (!owed || owed.errand.doing) return null
    const cost = this.errandCost(s, owed.ask)
    const out = !inApartment(s.player.view)
    const detour = cost - owed.ask.errand.seconds - tripSec(whereOf(s.player), SEAT_SPOT.work)
    const now =
      (out && detour <= ERRAND_DETOUR_SEC) ||
      (!isWorkHours(s) && this.secLeftToday(s) >= cost + ERRAND_SLACK_SEC / 2) ||
      (cost <= this.dropIns(s).dayErrandSec && this.workQuiet(p))
    return now ? p.go(owed.errand.spot, 'errand') : null
  }
}

const DELIVERY_FOOD = DELIVERY_MENU.find((f) => f.id === 'delivery_burrito') ?? DELIVERY_MENU[0]
const PLAN_UP: Record<PlanId, PlanId | null> = { pro: 'max5', max5: 'max20', max20: null }

export function isProfileName(name: string): name is ProfileName {
  return Object.hasOwn(PROFILES, name)
}
export function isBuildOrderName(name: string): name is BuildOrderName {
  return Object.hasOwn(BUILD_ORDERS, name)
}
