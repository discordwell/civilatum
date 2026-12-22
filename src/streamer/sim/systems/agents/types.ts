// The agents: terminals, the harnesses of cards that turn one prompt into a job, and the jobs that build VIBESLOP
// (harness.md 3 to 11; SPEC 5). Money buys agent time, which buys back the player's attention.
import type { BugId, FeatureId, Tier } from '../../../builds'
import type { CardKind, Form, MomentKind, Rung, SpellWord } from '../../../content/coding'
import type { UnlockId } from './shop'

export type { CardKind, Form, Rung, SpellWord }

/** The cards that sit in a strap's sleeves. The Conductor clips only into the head ring. */
export type SlotCard = Exclude<CardKind, 'conductor'>

/** The strap every harness uses: its sleeves, and whether it has the head ring (harness.md 5). */
export type StrapId = 'lanyard' | 'climbing' | 'chestRig' | 'racing' | 'exo'

/** A harness: a spell word on its tag, maybe a Conductor in the head ring, cards in sleeves run left to right. */
export interface Harness {
  spell: SpellWord
  head: boolean
  slots: (SlotCard | null)[]
}

/** What one step of a job does. redo: a Judge sent work back and one builder restores it. */
export type StageKind = 'plan' | 'build' | 'test' | 'judge' | 'redo'

export interface Stage {
  kind: StageKind
  agents: number // as the harness asks: a Swarm before it makes 3, two Swarms 9; the worker cap may give fewer
  sec: number // work seconds; fast mode does AGENTS.fastSpeed of them a second
  planned: boolean // a Planner ran before it in this job
  tired: number // Builders straight before it: each one makes it 0.75 as strong and 1.3 as wayward
  restore?: Landed // redo only
}

/** Points a landed wrong turn cost, where they would have gone, and the bug it brought: what a Judge can send back. */
export interface Landed {
  feature: FeatureId
  points: number
  polish: number
  bug: BugId | null
  turn: string // WRONG_TURNS row
}

/** A wrong turn one agent of a build stage takes (harness.md 4). */
export interface Turn {
  agent: number
  id: string // WRONG_TURNS row
  at: number // work seconds into the stage when it shows
  state: 'coming' | 'showing' | 'steered' | 'landed'
  left: number // real seconds left to steer it while it shows
}

/** A permission prompt that stops the lit card until it is answered (harness.md 4). */
export interface Ask {
  at: number // work seconds into the stage when it asks
  command: string
  risky: boolean
  state: 'coming' | 'asking' | 'allowed' | 'denied'
  waited: number // real seconds it has been asking
}

/**
 * One pass of a build stage (AGENTS.passSec work seconds of it), and what it rolled as it started: the agents' wrong
 * turns, a permission prompt, its fixes. Its points land as it ends, and the next pass begins until the stage is done.
 * Every time in it is a work second of the stage.
 */
export interface Pass {
  /** Where in the stage it began and ends. A save from before the passes has neither: one pass, the whole stage. */
  from?: number
  to?: number
  fixSec: number // the work second its fixes end at: known bugs first
  fixed: boolean
  turns: Turn[]
  ask: Ask | null
  exploded: boolean // a risky command was allowed and blew up: the pass loses 30%
}

export interface Job {
  id: number
  chip: number // 0 raw ("just do it"), 1..3 the harness it ran on
  spell: SpellWord | null
  feature: FeatureId
  power: number // prompt power, 0.4..1.25
  ramble: number // 0..1: how far past a full prompt it ran, which makes for fewer wrong turns
  auto: boolean // a Conductor runs it: it prompts itself and takes the next ticket
  overhead: boolean // more than one lone agent: coordination costs 10% (economy.md)
  sideQuest: FeatureId | null // a Conductor's side quest: half its points land here
  stages: Stage[]
  stage: number
  done: number // work seconds of the stage
  held: number // agents it holds now, out of the worker cap
  wait: 'agents' | 'money' | null
  reread: number // real seconds of re-reading after a slam: it burns and makes nothing
  pass: Pass | null
  pending: Landed[] // wrong turns that landed, for a Judge
  landed: { feature: FeatureId; points: number }[]
  points: number
  cost: number
  sec: number // real seconds it has run
  found: number // bugs its Testers found
  fixed: number
  bugs: number // bugs it switched on
  steered: number
}

/** Why a suggestion is what it is. */
export type PromptKind = 'first' | 'more' | 'finish' | 'fix' | 'steer' | 'spell' | 'event'

/** The prompt line: a suggestion in xQc's voice that the player types, and how far they are. */
export interface PromptLine {
  text: string
  kind: PromptKind
  rung: Rung
  feature: FeatureId | null // what it is about; a different ticket picks a new line while nothing is typed
  at: number // characters typed: the cursor in text
}

/** you: what the player sent, as Claude Code shows your own message above its answer. */
export type LineKind = 'you' | 'tool' | 'think' | 'banner' | 'warn' | 'ask' | 'reply' | 'receipt' | 'error'

/** One line the terminal printed. `tag` is the agent of a swarm: [1] [2] [3]. */
export interface Line {
  text: string
  kind: LineKind
  tag?: number
}

/** A terminal's number: its pane is `term:<n>` and Alt+4..7 reaches it. */
export type TermNo = 1 | 2 | 3 | 4

export interface Terminal {
  id: TermNo
  feature: FeatureId | null // its ticket, set by a click on the backlog; null takes the next one
  chip: number // the spell chip: 0 raw, 1..3 a harness
  form: Form // shouts or rambles
  prompt: PromptLine
  saved: PromptLine | null // the line a steer took over, back when the steer is done
  job: Job | null
  auto: boolean // a Conductor runs this terminal on its own
  autoLeft: number // seconds to its next ticket
  autoSec: number // seconds on its own: past two minutes it may look up how to escape its owner
  interrupts: number // slams, fading one per 20 s
  fade: number
  lines: Line[]
  lineLeft: number // seconds to its next working line
  idleSec: number
  waitSec: number // seconds its job has waited for agents or money
  script: { id: string; t: number; beat: number } | null // a moment script playing in it
  event: 'explosion' | 'sideQuest' | 'tierUp' | 'apology' | null // the next suggestion answers this
}

export interface AgentsDay {
  jobs: number
  points: number
  cost: number
  prompts: number
  chars: number // characters sent in prompts
  steers: number
  slams: number
  typingSec: number // seconds with a prompt key in the last half second: the hands the code took
  byHarness: { jobs: number; points: number; cost: number; bugs: number }[] // 0 raw, 1..3
}

export interface AgentsState {
  terminals: Terminal[]
  harnesses: Harness[] // 1 to 3; the chip's 1 is harnesses[0]
  cards: CardKind[] // owned
  strap: StrapId
  fast: boolean
  paused: boolean // PAUSE IT: every stage stops and nothing burns
  firsts: { swarm: boolean; conductor: boolean }
  /**
   * Spend: a second, averaged over about a minute (the menu bar's burn), this clock minute's so far, and the run's
   * best whole minute: beating it is a moment.
   */
  burn: { perSec: number; minute: number; spent: number; record: number }
  lastKeyAt: number // clock sec of the last prompt key
  everSent: boolean // the run's first prompt is the kickoff
  tierSeen: Tier // the last tier the prompt lines have cheered
  dice: { rng: number } // the terminals' words have their own dice, so text never moves the game's
  today: AgentsDay
  yesterday: AgentsDay | null
}

export type AgentsAction =
  | { type: 'agents/key'; term: number; key: string } // type mode: one key into the prompt line
  | { type: 'agents/mash'; term: number; keys: number } // mash mode: keys mashed into the prompt line
  | { type: 'agents/back'; term: number; to: number } // Backspace, Option+Backspace: the prompt typed only up to `to`
  | { type: 'agents/send'; term: number } // Enter
  | { type: 'agents/form'; term: number; form: Form } // a shout or a ramble
  | { type: 'agents/chip'; term: number; chip: number } // [ and ]: raw, or one of the harnesses
  | { type: 'agents/assign'; term: number; feature: FeatureId | null } // a click on the backlog; null: the next one
  | { type: 'agents/answer'; term: number; allow: boolean } // Y or N to a permission prompt
  | { type: 'agents/stop'; term: number } // a Conductor on its own stops after this job
  | { type: 'agents/fast'; on: boolean }
  | { type: 'agents/pause'; paused: boolean } // PAUSE IT
  | { type: 'agents/open' } // another terminal, up to four
  | { type: 'agents/close'; term: number } // an idle terminal goes away
  // The bench: harness i is the chip's i (1..3).
  | { type: 'agents/slot'; harness: number; slot: number; card: SlotCard | null }
  | { type: 'agents/head'; harness: number; on: boolean }
  | { type: 'agents/spell'; harness: number; spell: SpellWord; preset?: boolean } // preset: fill its cards too
  | { type: 'agents/buy'; id: UnlockId } // the shop: a card, a strap or a harness, for its price in money

export type AgentsEvent =
  | { type: 'agents/job'; term: number; feature: FeatureId; spell: SpellWord | null; cards: string }
  | { type: 'agents/receipt'; term: number; feature: FeatureId; points: number; cost: number; text: string }
  | { type: 'agents/turn'; term: number; text: string; steer: string } // a wrong turn shows: steer it
  | { type: 'agents/steered'; term: number }
  | { type: 'agents/ask'; term: number; command: string } // a permission prompt
  | { type: 'agents/stall'; term: number; why: 'agents' | 'money' }
  | { type: 'agents/moment'; kind: MomentKind; term: number | null; seen: boolean } // chat picks its lines by kind
  | { type: 'agents/notice'; text: string } // a toast or a desktop notification
  // why: what the player reads; cost: what a start needed that the balance could not cover (a refusal for money)
  | { type: 'agents/refused'; term: number | null; why: string; cost?: number }

export interface AgentsTypes {
  slice: AgentsState
  action: AgentsAction
  event: AgentsEvent
}
