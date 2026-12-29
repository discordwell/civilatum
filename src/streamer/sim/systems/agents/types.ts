// The terminals: in each the player types a prompt, and one Claude builds VIBESLOP from it in three passes. It costs
// money by the second.
import type { BugId, FeatureId } from '../../../builds'
import type { Beat, TapeOn } from '../../../content/allowed'
import type { MomentKind, Rung } from '../../../content/coding'

export type { Rung }

/** A wrong turn Claude takes in a pass. */
export interface Turn {
  id: string // WRONG_TURNS row, picked as it shows
  at: number // work second of the job it shows at
  state: 'coming' | 'showing' | 'steered' | 'landed'
  left: number // real seconds left to steer it while it shows
}

/** A permission prompt that stops the job until it is answered. */
export interface Ask {
  at: number // work second of the job it asks at
  command: string // PERMISSIONS row, picked as it asks
  risky: boolean
  state: 'coming' | 'asking' | 'allowed' | 'denied'
  waited: number // real seconds it has been asking
  since?: number // clock sec it came up at
  third?: boolean // it has the third button: settled as it asks, so that no card changes under a hand
}

/** One pass of a job and what it rolled as it began. Its points land as it ends. Every time in it is a work second of the job. */
export interface Pass {
  from: number
  to: number
  fixSec: number // its fixes end here: known bugs first
  fixed: boolean
  turn: Turn | null
  ask: Ask | null
  exploded: boolean // a risky command was allowed and blew up: the pass loses AGENTS.explodeLoss
}

/** One prompt's work. */
export interface Job {
  id: number
  feature: FeatureId
  power: number // prompt power, 0.4..1.25
  sec: number // the work seconds it takes (AGENTS.jobSec; fewer when only fixes are left)
  done: number // of them, worked
  pass: Pass
  held: boolean // on hold for money
  needs?: number // so much has to be there for it to go on
  reread: number // real seconds of re-reading after a slam: it burns and makes nothing
  points: number
  cost: number
  took: number // real seconds it has run
  steered: number
  messy: boolean // a wrong turn landed, a command blew up, or it was slammed
  own?: boolean // nobody typed it: he went on by himself (own.ts), and a prompt sent now takes its place
}

/**
 * A big moment that has the terminal for AGENTS.sceneSec, with the light behind the game (sim/systems/lights). (user,
 * 2026-12-22) "your system can crash with an error message that taunts you; if you do enough good prompts in a row or
 * something you can get an animation of the little claude code guy blowing smoke off his gun and it says "ONESHOT"".
 */
export interface Scene {
  kind: 'crash' | 'oneshot'
  pick: number // which of CRASHES (content/coding.ts) it says
  left: number // seconds of it to go
}

/** Why a suggestion is what it is. */
export type PromptKind = 'first' | 'more' | 'finish' | 'fix' | 'steer' | 'event'

/** The prompt line: a suggestion in xQc's voice that the player types, and how far they are. */
export interface PromptLine {
  text: string
  row?: string // its text as the content writes it, if that has blanks: what counts as said
  kind: PromptKind
  rung: Rung
  feature: FeatureId | null // what it is about, and what Enter works on while that needs work
  at: number // characters typed: the cursor in text
}

/** you: what the player sent, as Claude Code shows your own message above its answer. own: what he allowed himself. */
export type LineKind = 'you' | 'tool' | 'think' | 'banner' | 'warn' | 'ask' | 'reply' | 'receipt' | 'error' | 'own'

/** One line the terminal printed. */
export interface Line {
  text: string
  kind: LineKind
}

/** "Yes, and don't ask again" (own.ts): this Claude asks nothing until midnight. `next`: seconds of work to what he allows himself next. */
export interface Trust {
  at: number // clock sec
  next: number
}

/** What he has just allowed himself, as his card says it for AGENTS.slipSec. */
export interface Slip {
  text: string
  sum?: number // dollars it brought, or cost
  at: number // clock sec
}

/** Something a Claude allowed himself: a row of content/allowed.ts, each once a run. */
export interface Own {
  id: string
  day: number
  sec: number
}

/** A line of his scene in chat that is still to come. `who`: the viewer who is a, and who is b. */
export interface Cue {
  at: number
  beat: Beat
  who: { a: string; b: string }
}

/** What he typed while this Claude was at work: he does it next. */
export interface Queued {
  text: string // as far as he typed it, for his card
  feature: FeatureId
  power: number
  rung: Rung
}

/** A terminal's number: its pane is `term:<n>` and Alt+4..7 reaches it. */
export type TermNo = 1 | 2 | 3 | 4

export interface Terminal {
  id: TermNo
  feature: FeatureId | null // what it last worked on; its next job stays there while there is work
  prompt: PromptLine
  saved: PromptLine | null // the line a steer took over, back when the steer is done
  job: Job | null
  next?: Queued | null
  interrupts: number // slams, fading one per 20 s
  fade: number
  lines: Line[]
  lineLeft: number // seconds to its next working line
  idleSec: number
  script: { id: string; t: number; beat: number } | null // a moment script playing in it
  event: 'explosion' | 'tierUp' | 'apology' | null // the next suggestion answers this
  scene: Scene | null
  trust?: Trust | null
  trustedOn?: number // the last day it had that
  askedOn?: number // the last day it asked permission
  slip?: Slip | null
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
}

export interface AgentsState {
  terminals: Terminal[] // none on day 1
  fast: boolean
  paused: boolean // PAUSE IT: every job stops and nothing burns
  /**
   * Spend: a second, averaged over about a minute (the top bar's burn), this clock minute's so far, and the run's
   * best whole minute: beating it is a moment.
   */
  burn: { perSec: number; minute: number; spent: number; record: number }
  lastKeyAt: number // clock sec of the last prompt key
  everSent: boolean // the run's first prompt is the kickoff
  clean: number // prompts done in a row with nothing gone wrong
  sceneFrom: number // clock sec the next scene may start
  dice: { rng: number } // the terminals' words have their own dice, so text never moves the game's
  /** What the terminals have said, by its text as written, and when last: words.ts fresh() says nothing twice by it. */
  said: Record<string, number>
  today: AgentsDay
  yes: number // to a permission prompt, in the run
  own: Own[]
  ownBugs: BugId[] // what came in with work he did unasked
  title: { text: string | null; at: number } | null // his title for today's stream, since that clock sec; null in it: the day's own, sorted
  tape: { on: TapeOn; text: string; until: number } | null // clock sec
  guys: number // of him in the game
  acting: Cue[]
}

export type AgentsAction =
  | { type: 'agents/key'; term: number; key: string } // type mode: one key into the prompt line
  | { type: 'agents/mash'; term: number; keys: number } // mash mode: keys mashed into the prompt line
  | { type: 'agents/back'; term: number; to: number } // Backspace, Option+Backspace: the prompt typed only up to `to`
  | { type: 'agents/send'; term: number } // Enter
  | { type: 'agents/answer'; term: number; allow: boolean; always?: boolean } // to a permission prompt; always: and don't ask again
  | { type: 'agents/fast'; on: boolean }
  | { type: 'agents/pause'; paused: boolean } // PAUSE IT
  | { type: 'agents/open' } // another terminal, up to four

export type AgentsEvent =
  | { type: 'agents/receipt'; term: number; feature: FeatureId; points: number; cost: number; text: string }
  | { type: 'agents/moment'; kind: MomentKind; term: number | null; seen: boolean } // chat picks its lines by kind
  | { type: 'agents/sent'; said: string } // he has told a Claude something: the line as far as he typed it
  | { type: 'agents/notice'; text: string } // a toast or a desktop notification
  | { type: 'agents/own'; term: number; id: string } // he has allowed himself something
  // why: what the player reads; cost: what a start needed that the balance could not cover (a refusal for money)
  | { type: 'agents/refused'; term: number | null; why: string; cost?: number }

export interface AgentsTypes {
  slice: AgentsState
  action: AgentsAction
  event: AgentsEvent
}
