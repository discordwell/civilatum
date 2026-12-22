// Shapes of the static content tables. Runtime copies of these live in GameState (see sim/types.ts).
import type { EmailKind, PlanId, PostCategory, SpotId } from '../sim/types'

export interface TierDef {
  tier: number
  era: string // 'Ancient'
  name: string // 'It Compiles'
  need: number // output units to reach the NEXT tier (0 for the final tier)
  fanfare: string
  previewNote: string
  bedtimeBonusMin: number // inspiration: extra minutes awake at this tier
  usageMult: number // usage an agent burns per second at this tier, times mods.usagePerOutput: a bigger codebase is more to read
  turnMult: number // how often a working agent takes a wrong turn at this tier, times AGENT_TUNING.turnPerSec: more ways to go wrong
}
export interface PlanDef { id: PlanId; name: string; cap: number; pricePerDay: number }
export interface SelfAccountDef { label: string; note: string } // one of the player's own accounts
// hunger: points restored. eatSec: seconds away from the keyboard eating it. delivery: ordered, not kept in the
// fridge. buzzSec: seconds of caffeine that make you type faster.
export interface FoodDef { id: string; name: string; price: number; blurb: string; hunger: number; eatSec: number; delivery: boolean; buzzSec?: number }

export interface DecisionOption { id: string; text: string; correct: boolean; outcome: string }
export interface DecisionCard {
  id: string
  topic: string
  difficulty: 1 | 2 | 3
  tier: number
  agent: string // the agent's message, with \n line breaks
  question: string
  options: DecisionOption[]
  explanation: string
}
export interface OffRailsDef { id: string; title: string; description: string; severity: 1 | 2 | 3; effect: 'slop' | 'lostProgress' | 'heat' | 'money' | 'usage' | 'jobSecurity' }
export interface PermissionDef { command: string; risky: boolean }
/**
 * A wrong turn a working agent can take mid-run (user, 2026-11-30: "if I give a prompt to my agent mid-stream, I'm
 * going to get more bang for my buck than if I had written twice as much in my initial prompt"). `turn` is the line
 * where it goes wrong, `follow` the lines it streams down the wrong path, `steered` its answer when you prompt it
 * back, `landed` what it says when nobody does. `effect`: what landing costs, wasted work or slop (a faked test).
 */
export interface WrongTurnDef { id: string; turn: string; follow: string[]; steered: string; landed: string; effect: 'waste' | 'slop' }

export interface EmailDef {
  id: string
  from: { name: string; address: string }
  subject: string
  body: string
  kind: EmailKind // what it wants follows from it (sim work EMAIL_WANTS): an ask a response, the rest Archive
  replyText?: string // an ask's own reply; the others take a decoy (work-decoys.ts)
  urgency: 1 | 2 | 3
  minDay: number
  tags: string[]
  heatMin?: number // only arrives once job.heatStage >= this (press and Congress mail follows heat, not the calendar)
  tell?: string // phish only: the giveaway, shown after a wrong action so players learn
}
export interface PersonDef { id: string; name: string; role: string }
/**
 * Your boss's texts of one kind (sim BossTextKind): `first` until you have been put on a performance improvement plan,
 * `again` once you have, `third` when there is no plan left to be put on. Each is one line of a dozen words at most.
 */
export interface BossLinesDef { first: string[]; again: string[]; third?: string[] }
/**
 * A chat message and three to five answers by grade. (user, 2026-12-22) "sometimes there are 4 or 5 options and it isn't always
 * everything but one is wrong. Like there are currently ones that are obviously wrong and you should absolutely take a big hit
 * for just slopping out a response, but if it's something reasonable either make it correct or neutral". Who is asking decides:
 * a joke is fine with the intern or your deputy, and gets you nothing with counsel or in a crisis. `leaks` is wrong too, and
 * gives away your agent habit (heat).
 */
export interface PingDef { id: string; from: string; text: string; right: [string, ...string[]]; fine?: string[]; wrong?: string[]; leaks?: string[]; urgency: 1 | 2 | 3; context: 'any' | 'incident' | 'heat' | 'away' | 'meeting' }
export interface MeetingDef { id: string; title: string; organizer: string; durationMin: 30 | 60; minDay: number; context?: 'any' | 'incident' | 'heat'; callouts: { question: string; bluff: string }[] }

/** A line you can say at their door: `friendship` is how far it moves the one number (sim NeighborState.friendship). */
export interface PitchDef { id: string; text: string; response: string; friendship: number }
export interface DemandDef { text: string; options: { text: string; effect: 'money' | 'time' | 'loseAccount' | 'friendship' }[] }

/**
 * Where an errand is done: a spot of the building (the mailboxes, the roof's planters, the laundry room's washers,
 * the vending machine, the bodega's window), their own door or spot, or right here in your doorway.
 */
export type ErrandAt = 'yours' | 'theirs' | 'mail' | 'roof' | 'laundry' | 'vending' | 'bodega'
/** A drop-in: a neighbour knocks on your door with an ask, and an errand for a "Sure" (content/asks.ts). */
export interface AskDef {
  id: string
  who: string // the neighbour's id
  text: string // what they ask, in your doorway
  errand: { at: ErrandAt; do: string; seconds: number } // `do`: the errand spot's prompt, at most two words
  yes: string // their reply to "Sure"
  thanks: string // once it is done; with `fed`, 66 characters at most: a toast out in the building is one line
  /**
   * (user, 2026-12-06) The building feeds people who go out: food with their thanks, eaten there and then. `what` is
   * named in the thanks line; `hunger` is what it is worth (25 to 40). Only an errand out in the building has it.
   */
  fed?: { what: string; hunger: number }
  no: string // their reply to "Not now"
  ignored: string // the note under your door when nobody answered
}
export interface NeighborDef {
  id: string
  name: string
  unit: string
  archetype: string
  bio: string
  doorKnock: string[]
  difficulty: 1 | 2 | 3
  pitches: PitchDef[]
  favor: { ask: string; seconds: number; doneLine: string }
  agreeLine: string
  refuseLine: string
  laterDemands: DemandDef[]
}
/** A regular: a neighbour found at a spot of the world instead of behind a hallway door (sim/world.ts). */
export interface RegularDef extends NeighborDef {
  at: SpotId
  /**
   * (user, 2026-12-06) The regulars share: once a day, with friendship at NEIGHBOR_TUNING.sharesAt, walking up to or
   * past their spot gets you `what` (worth `hunger`), eaten there and then, with `line` in their voice
   * (66 characters at most: a toast out in the building is one line).
   */
  shares: { what: string; hunger: number; line: string }
}

export interface PostDef { id: string; handle: string; name: string; text: string; category: PostCategory; heatStage?: number; minTier?: number; about?: 'breach' | 'boss' | 'meeting' | 'press' }
export interface IssueDef { id: string; title: string; body: string; kind: 'troll' | 'callout' | 'real-bug' | 'feature-request'; closingComment: string }
export interface HeadlineDef { id: string; outlet: string; text: string; trigger: 'heat-low' | 'heat-mid' | 'heat-high' | 'breach-contained' | 'breach-worse' | 'tier-up' | 'fired' | 'won' | 'quiet-day' }
