// The whole game state and every way to change it.
// The sim is pure and deterministic: no DOM, no Date, no Math.random. UI reads GameState and sends Actions.
// Each system owns one slice (see docs/DESIGN.md, "Ownership"). A system writes only its own slice and
// reaches other slices through the functions their owner exports from `systems/<name>/index.ts`.

// ---------- time ----------
export const TICK_SEC = 0.1 // fixed sim step, in real seconds
export const SIM_MIN_PER_SEC = 2 // in-game minutes per real second
export const DAY_START_MIN = 9 * 60 // 09:00
export const WORK_END_MIN = 17 * 60 // 17:00, work hours end
export const BASE_BEDTIME_MIN = 18 * 60 // 18:00 at tier 0; mods.bedtimeBonusMin extends it

export type Phase = 'brief' | 'day' | 'summary' | 'won' | 'lost'
/** The places you can stand in (sim/world.ts has the map). 'room' is your apartment, 4E. */
export type Place = 'room' | 'hallway' | 'roof' | 'lobby' | 'laundry' | 'street'
/** The two laptops you can sit at: the work one on the desk, the home one on the bed. Both are in the room. */
export type Seat = 'work' | 'home'
/** Where you are: at a laptop while you sit at it, else the place you stand in (with PlayerState.x). */
export type View = Seat | Place
/** A spot on the map: its place and its name there, 'room/desk' or 'hallway/1A' (sim/world.ts SPOTS). */
export type SpotId = `${Place}/${string}`
export type HomeTab = 'agents' | 'research' | 'cloud' | 'feed'
export type Realism = 'vibes' | 'standard' | 'staff' // how often re-prompting demands a real engineering decision

export interface ClockState {
  day: number // 1-based
  minute: number // in-game minutes since midnight; runs past 1440 on late nights
  bedtime: number // minute the day ends
  phase: Phase
  paused: boolean
  elapsedSec: number // real seconds played today
}

/**
 * Your hands are busy. sitting: down at a laptop (world.ts SIT_SEC). door: through a door (DOOR_SEC). stairs: one
 * flight (STAIRS_SEC). The others keep you where you stand: eating, a favour, taking a delivery at your door.
 */
export interface Busy {
  kind: 'eating' | 'favor' | 'delivery' | 'sitting' | 'door' | 'stairs'
  label: string
  remaining: number // seconds
  total: number
  then: View // where you are when it ends
  thenX: number // and where in it, in paces
}

/**
 * What a goTo does when you get there. use: Up at the spot (player/goTo). stand: nothing, you stand there
 * (player/goTo with use: false, player/look). sleep: the day ends, at the bed (clock/sleep from away from it).
 */
export type OnArrival = 'use' | 'stand' | 'sleep'

/** Where a goTo is walking you (player/goTo, player/look, clock/sleep), and what happens when you get there. */
export interface GoTo {
  spot: SpotId
  onArrival: OnArrival
}

/**
 * (user, 2026-11-28) "You're like an actual avatar and you walk around your apartment." Where you are is `view` plus
 * `x`: nothing else stores the place. Walking is `walk` (the held arrow) or `goTo` (a click, the bot, player/look).
 */
export interface PlayerState {
  view: View // the laptop you sit at, else the place you stand in
  x: number // paces from the left end of the place (the room's, at a laptop: the seat's spot)
  walk: -1 | 0 | 1 // the held arrow: left, none, right
  goTo: GoTo | null // walking somewhere by the shortest route; hands on nothing until you get there
  busy: Busy | null // away from the keyboard; no actions land
  homeTab: HomeTab
  focusAgentId: string | null // which terminal has the keyboard
}

// ---------- job (owner: job) ----------
export interface JobState {
  security: number // 0..100. 0 = fired.
  heat: number // 0..100 public snark. Feeds on visible commits in work hours and on neglecting the job.
  salaryPerDay: number
  today: {
    handled: number // work items done right
    fumbled: number // done wrong
    missed: number // timed out
    secAtWork: number // real seconds looking at the work laptop during work hours
    secAtHome: number // real seconds looking at the home laptop during work hours
    visibleCommits: number // output units that became public commits during work hours
    letters: number // congressional letters received today
    start: { security: number; heat: number; breach: number } // snapshot at the morning brief, for the day-end review
  }
  lastGrade: string // 'A'..'F', yesterday's performance review
  heatStage: number // 0..4, which snark tier the internet has reached (drives feed and work pings)
  heatKnown: boolean // the internet has noticed you (heat stage 1, once a run): from then the UI shows public heat
  boss: BossState // your boss texting your phone as job security falls (job/boss.ts)
  record: DayRecord[] // HR's record: today last, and the JOB_TUNING.plan.lookBackDays before it (job/record.ts)
  from: { day: number; security: number } // where HR's chart of you starts: day 1, then the night your last file was closed
  plan: ImprovementPlan | null // the file HR has open on you (job/plan.ts)
  call: JobCall | null // somebody is talking to you: the day stands still until it ends (job/endCall)
}

// (user, 2026-12-22) "With the performance improvement plan, that can be a cutscene. It's a video conference and you
// have to call in and then when you click, this is just like somebody talking to you. ... This is kind of a good chance
// to explain game mechanics that the player might have been missing. You should be like, 'Here are the causes,' and sort
// of, 'Here's how much they matter.'"
/**
 * What takes job security, as HR sorts it (job/record.ts): every reason it falls belongs to one.
 * away: showing as Away. mail, chat: left to run out. meetings: skipped, or silent when called on. mistakes: a wrong
 * call on mail, a bad reply. systems: fallen, or offline. Nothing the public does is one.
 * review: a night's D or F. agents: something one of your agents did on its own.
 */
export type JobCause = 'away' | 'mail' | 'chat' | 'meetings' | 'mistakes' | 'systems' | 'review' | 'agents'
/** What one cause took: points of job security, and how many things took them (for away, in-game minutes). */
export interface Loss { points: number; count: number; example?: string } // example: the last one's name, for HR to mention
export interface Finding extends Loss { cause: JobCause }

/** What HR can ask of you: the causes a player can do something about today. */
export type GoalKind = Extract<JobCause, 'away' | 'mail' | 'chat' | 'meetings' | 'mistakes' | 'systems'>
/** How one of them went: `ok` of `all` (away: in-game minutes of the workday; the others count things). */
export interface Tally { ok: number; all: number }
/** One day on HR's record: what took job security, by cause, and how each thing she can ask of you went. */
export interface DayRecord {
  day: number
  lost: Partial<Record<JobCause, Loss>>
  went: Partial<Record<GoalKind, Tally>>
}
/**
 * (user, 2026-12-22) "be on time to 75% of your meetings. respond to 75% of your emails within 3 business hours. Be
 * available at least 75% of the workday ... The three goals are simply a means to boost your score ... You only get the
 * benefit once you've done a couple of meetings. After your first day it assesses if you're on track or off track."
 */
export interface PlanGoal {
  kind: GoalKind
  before: number | null // the share her record showed when she asked for it, 0..1; null: nothing to go by
  went: Tally // since her call
  texted: ('on' | 'off')[] // what HR has texted about it: each once
  early: boolean // too early to say: her first day is not over, or there is not enough of it yet. Never on track while it is
  onTrack: boolean // JOB_TUNING.plan.need or better: it holds JOB_TUNING.plan.hold points of job security, which go the moment it is not
}
/**
 * The file HR has open on you.
 * called: job security fell to PLAN_AT, HR waits on Conferral, and until you call in it cannot fall further ("You can
 *   pause further declines until that starts").
 * on: her call is over. (user, 2026-12-22) "They schedule a meeting exactly 3 days from the unskippable one. ... At the
 *   meeting it literally is just: Are you at that 40% mark?"
 * probation: you passed. (user, 2026-12-22) "you are on probation for another week. If you get down to 20 again at the
 *   end of any day, they will fire you." The goals are over ("The three goals end once the pip is over ... Whatever your
 *   score is on the goal, that's just what you keep"), so there are none.
 * Two files a run. A third time you are called in, and she fires you ("If somehow you get on a third one, they just fire
 * you"). At 0 you are fired on the spot, file or no file.
 */
export interface ImprovementPlan {
  nth: number // 1 for the first of the run
  stage: 'called' | 'on' | 'probation'
  day: number // the day job security fell to it
  since: { day: number; minute: number } | null // when her call was: the goals count from then, and the second meeting is JOB_TUNING.plan.reviewDays later to the minute
  until: number | null // probation: its last day
  findings: Finding[] // what took the most, biggest first: the slices of her pie, and the rest of it goes to Other. Set as the call starts
  goals: PlanGoal[] // the biggest cause's first. Set as the call starts; none on probation
}
/**
 * A call you are on. hr: a video conference, about the plan, the second meeting three days later (review), or the third
 * time, when there is no plan. boss: (user, 2026-12-22) "If you're on a rapidly decreasing trajectory, I even think it
 * would be fine to have a call from your manager or from somebody where they're like, 'Hey what's going on?'": on your
 * phone, wherever you are, about today's worst cause.
 */
export type JobCall = { who: 'hr'; about: 'plan' | 'review' | 'third' } | { who: 'boss'; finding: Finding }

/**
 * What a text from your boss is about: falling through one of the rungs of job security (JOB_TUNING.boss.rungs, top
 * down; the last puts you on a performance improvement plan), or HR closing your file. The rest are from HR. low: at the
 * line on probation, or on the way to 0 before her second meeting. gone: nobody has seen you at work for hours, on a plan.
 * hr: how a goal is going, or what cost you the most yesterday.
 */
export type HrTextKind = 'low' | 'gone' | 'hr'
export type BossTextKind = 'noticed' | 'concerned' | 'talk' | 'pip' | 'offPip' | 'letter' | 'letterLate' | 'calendar' | HrTextKind
export interface BossText {
  id: number
  kind: BossTextKind
  text: string
  day: number
  minute: number // the clock minute it arrived
  sec: number // clock.elapsedSec it arrived: the phone shows it for a few seconds from then
}
export interface BossState {
  rung: number // how many rungs your boss has texted about, top down: 0 none; all of them is the PIP
  pips: number // times you were put on a performance improvement plan this run: the texts after one know it
  lately: number[] // job security at the end of each of the last seconds of play today (JOB_TUNING.bossCall.inSec of them)
  calls: number[] // the days your boss rang you, one entry a call
  texts: BossText[] // newest last, the last JOB_TUNING.boss.keep: the phone's message history
}

// ---------- work laptop (owner: work) ----------
/**
 * (user, 2026-11-30) "Approve/deny/reply/archive/phish = confusing. Respond or archive. Responding to something you
 * should have archived costs little but time." What an email wants: an `ask` wants a response; an `fyi` and a `phish`
 * want Archive, and responding to a phish is engaging with it.
 */
export type EmailKind = 'ask' | 'fyi' | 'phish'
export type EmailAction = 'respond' | 'archive'
/** Who acted on an email: you, your deputy on its own (mods.delegationsPerDay a day), or the auto-reply at the buzzer. */
export type EmailHand = 'you' | 'deputy' | 'auto'
export interface Email {
  id: string
  contentId: string
  fromName: string
  fromAddress: string
  subject: string
  body: string
  kind: EmailKind
  replyText: string // what you type to respond: every kind has one (a decoy on emails that want Archive)
  replyTyped: number // chars typed so far
  urgency: 1 | 2 | 3
  timeLeft: number // seconds until it counts as missed; once resolved, seconds until it drops off the list
  timeTotal: number
  state: 'open' | 'done' | 'wrong' | 'missed' // done: the right call, or a response nobody needed (no credit)
  handled: { by: EmailHand; action: EmailAction } | null // what was done to it, once anyone acted; null while open or missed
  letter?: Letter // it is from Congress: questions to answer, and no reply to type
}
/** The boss of emails (work/letter.ts): questions in a row, each with three answers of which one is proper. */
export interface Letter {
  opener: string // what the feed is quoting
  questions: { id: string; order: number[] }[] // content/letter.ts, and which of its three answers stands where (0: the proper one)
  at: number // the question in front
  struck: number[] // places already tried, and wrong, on the question in front
  wrong: number // slips so far
  said: { ok: boolean; text: string; sec: number } | null // what came back to the last answer, at clock.elapsedSec
  nagged: number // the last day your boss asked after it, once it is late
}
/** (user, 2026-11-30) Chat lives in its own app, Slacker: the work laptop shows mail or chat, one at a time. */
export type WorkApp = 'mail' | 'chat'
export type ReplyGrade = 'right' | 'fine' | 'wrong'
export interface PingReply { text: string; grade: ReplyGrade; leak?: true } // leak: a wrong one that gives away your agent habit (adds heat)
export interface Ping {
  id: string
  contentId: string
  fromName: string
  fromRole: string
  text: string
  replies: PingReply[]
  timeLeft: number // seconds to answer; once resolved, seconds until it drops off the list
  timeTotal: number
  state: 'open' | 'done' | 'wrong' | 'missed'
}
export interface Callout { question: string; bluff: string; timeLeft: number; timeTotal: number }
export interface Meeting {
  id: string
  contentId: string
  title: string
  organizer: string
  startMin: number
  endMin: number
  state: 'scheduled' | 'ringing' | 'joined' | 'skipped' | 'over'
  ringLeft: number // seconds left to join once ringing
  callout: Callout | null // your name was just called
  calloutsLeft: number
  pendingCallouts: { question: string; bluff: string }[]
  nextCalloutIn: number // while joined: seconds until your name comes up again
}
export interface WorkState {
  emails: Email[] // newest first; done ones linger briefly then drop
  pings: Ping[]
  meetings: Meeting[] // today's calendar, known at the morning brief
  presence: 'active' | 'away'
  awaySec: number // seconds since you last looked at the work laptop
  app: WorkApp // the app in front on the work laptop: mail is worked only in mail, chat answered only in Slacker
  deputyLeft: number // emails your deputy will still answer on its own today (mods.delegationsPerDay each morning)
  nextEmailIn: number
  nextPingIn: number
  nextPingUrgency: 1 | 2 | 3 // the urgency of the ping on its way, drawn when the last one landed
  seenContent: string[] // content ids already used this run
  missStreak: number // items missed in a row while you are away from the work laptop; each costs WORK.awayMissGrowth (35%) more than the last
  signin: SignIn | null // sat down at the locked work laptop: its lock screen, until the code is typed (work/presence.ts)
}
/** (user, 2026-11-28) "it locks and you have to sit down and unlock it ... until you get a code." */
export interface SignIn {
  code: string // the four digits texted to your phone, drawn when you sat down
  codeIn: number // seconds until the text reaches your phone; 0 once it has
  typed: number // how many of its digits you have typed right, in order
}

// ---------- the breach (owner: incident) ----------
export type NodeState = 'ok' | 'probed' | 'compromised' | 'isolated'
export interface SystemNode {
  id: string
  name: string
  state: NodeState
  timer: number // seconds until a probed node falls, or until an isolated node can be restored
}
export interface IncidentState {
  active: boolean // hackers are in play (starts on mods-independent schedule, see DESIGN)
  attacker: string
  stage: number // 0..4 escalation
  breach: number // 0..100. 100 = catastrophe.
  nodes: SystemNode[]
  alerts: { id: string; text: string; minute: number }[] // newest first, capped
  containing: { nodeId: string; remaining: number; total: number } | null // you must stay on the work laptop
  publicKnown: boolean // the press has the story
  nextProbeIn: number
  warning: number // 0..1, rising over the last seconds before the next probe: the SOC's pre-glow
}

// ---------- agents (owner: agents) ----------
export type AgentStatus =
  | 'idle' // stopped, waiting for a prompt ("Should I proceed?")
  | 'working' // productive
  | 'drifting' // autonomous mode past its run: negative output
  | 'blocked' // waiting on a permission prompt
  | 'deciding' // waiting on a decision card
  | 'limited' // its account hit the usage limit
  | 'offline' // no machine slot for it
/**
 * What a sent prompt did: started a run, steered a working agent off a wrong turn, nudged one on course, or slammed
 * one still re-reading the last message (it gains nothing and re-reads longer).
 */
export type PromptKind = 'start' | 'steer' | 'nudge' | 'slam'
/**
 * Who started the run: your prompt, a decision card, or the orchestrator's ticket. A card's run ends in a plain stop (a
 * card never follows a card); a ticket's run is a workflow's to its end, and burns the workflow's usage
 * (lifecycle `inWorkflow`) even with long-running mode turned off part way.
 */
export type RunFrom = 'prompt' | 'card' | 'ticket'
export type AgentTarget = { kind: 'game' } | { kind: 'refactor' } | { kind: 'upgrade'; id: string }
export interface TermLine { text: string; tone: 'out' | 'good' | 'warn' | 'bad' | 'user' | 'dim' }
export interface Agent {
  id: string
  name: string
  accountId: string | null
  status: AgentStatus
  target: AgentTarget
  momentum: number // 0..~1.6 output multiplier from the last prompt; decays over the run
  momentumStart: number // momentum the current run started at; it falls linearly to AGENT_TUNING.momentumEndShare of this
  runLeft: number // seconds of productive run left
  runTotal: number
  sincePrompt: number // seconds
  drift: number // 0..1 how far off the rails
  autonomous: boolean // long-running mode: never stops to ask, drifts instead
  draft: string // prompt typed so far
  draftGoal: string // the full prompt being typed
  permission: { command: string; risky: boolean; waited: number } | null
  decision: { cardId: string; waited: number } | null
  lastOutcome: string // one-line result of the last decision, shown in the pane
  runFrom: RunFrom // who started this run
  cold: boolean // a new session that has not read the codebase yet: its first prompt starts with the read
  // (user, 2026-11-30) "if I give a prompt to my agent mid-stream, I'm going to get more bang for my buck than if I
  // had written twice as much in my initial prompt." A run can take one wrong turn, which shows in its stream.
  course: { turnId: string; sec: number } | null // the wrong turn it is on, nobody has steered it back yet: seconds since
  turned: boolean // this run took its wrong turn already
  interrupts: number // messages sent it mid-run, fading (AGENT_TUNING.interruptFadeSec); each makes it re-read more
  rereadLeft: number // seconds re-reading its context after a message mid-run: it burns usage and makes nothing
  effOut: number // its recent output and usage, each fading (AGENT_TUNING.effWindowSec): efficiency is their ratio
  effUse: number
  lines: TermLine[] // recent terminal output, capped
  rate: number // current signed output units per second
  totalOutput: number
  lineIn: number // seconds until the next terminal line
  resumeTo: AgentStatus | null // what a limited or offline agent goes back to when the hold ends
}
export interface AgentsState {
  list: Agent[]
  nextId: number
  seenCards: string[] // decision cards already shown this run
  seenPrompts: number // index into the prompt corpus
  offRailsToday: number
  effOut: number // the fleet's recent output and usage, fading like each agent's
  effUse: number
  outToday: number // the fleet's output and usage since this morning
  usedToday: number
}

// ---------- compute (owner: compute) ----------
export type PlanId = 'pro' | 'max5' | 'max20'
export interface Account {
  id: string
  label: string
  owner: string // 'self' or a neighbor id
  plan: PlanId
  used: number // usage units spent this window
  cap: number // usage units per window (resets each morning)
  suspended: boolean // unpaid: true exactly while money is below zero
  note?: string // one line of flavor shown under the label
  pendingPlan?: PlanId // a downgrade that takes effect at the next morning reset
}
export interface ComputeState {
  accounts: Account[]
  cloudBoxes: number // rented right now; billed per day at day end
  cloudPeakToday: number // most boxes rented at once today; what the day-end bill charges for
  overage: boolean // pay-as-you-go API when every account is spent
  overageSpentToday: number
  nextAccountId: number
}

// ---------- the game you are building (owner: project) ----------
export interface ProjectState {
  tier: number // 0..FINAL_TIER. Your main-tower level.
  progress: number // units toward the next tier
  slop: number // 0..100 tech debt from off-the-rails agents; taxes all output
  totalOutput: number
  outputToday: number
  wishlists: number
  revenueToday: number
  tierHistory: { tier: number; day: number; minute: number }[]
  screenshotsToday: number
  wishlistsToday: number
  lostToday: number // progress agents destroyed today
  lastScreenshotTier: number // highest tier you have posted a screenshot of (0 = none yet)
  outputBatch: { units: number; visible: number; reportIn: number } // output not yet reported in an 'output' event
  patreon: { page: PatreonPage; settled: boolean } // settled: you have told Claude which rewrite of it to keep (patreonAsks)
}
/** Who your Patreon says you are (content/patreon.ts). placeholder: whoever the form says, because you clicked Skip. */
export type PatreonPage = 'placeholder' | 'claire' | 'studio' | 'claude'

// ---------- money and body (owner: economy) ----------
export interface LedgerEntry { label: string; amount: number }
export interface EconomyState {
  money: number
  ledger: LedgerEntry[] // today's
  hunger: number // 100 = full, 0 = hangry
  fridge: Record<string, number> // food id -> count
  // eta: seconds; eta <= 0 means it is at the door. window: the in-game minutes it was promised between (the phone and
  // the order's toast show these, never the minute eta lands on).
  delivery: { foodId: string; eta: number; window: { from: number; to: number } } | null
  brokeDays: number
  caffeineSec: number // seconds of coffee buzz left; typing is faster while > 0
}

// ---------- research (owner: upgrades) ----------
export type UpgradeCategory = 'agents' | 'visibility' | 'compute' | 'accounts' | 'opsec' | 'work' | 'life' | 'revenue'
export interface ModDelta { key: keyof Mods; op: 'add' | 'mul' | 'set'; value: number | boolean }
export interface UpgradeDef {
  id: string
  name: string
  flavor: string
  effect: string // one line, plain words, shown on the card
  category: UpgradeCategory
  tier: number // project tier that unlocks it
  cost: number // money, paid when you start it
  agentWork: number // output units an agent must spend on it
  requires: string[]
  mods: ModDelta[]
}
export interface Research { id: string; agentDone: number }
export interface UpgradesState {
  owned: string[]
  active: Research[]
  doneToday: string[] // finished since this morning, for the day summary
}

// Every tunable an upgrade can touch. Systems read state.mods, never the upgrade list.
export interface Mods {
  // agents
  agentBaseRate: number // output units/sec at momentum 1
  promptBoost: number // momentum given by a full-quality prompt
  runLengthSec: number // how long a prompt keeps an agent productive
  multiAgentFalloff: number // output share of the nth active agent on the same target = falloff^(n-1)
  minPromptChars: number
  fullPromptChars: number
  charsPerKey: number // prompt chars per keystroke
  autonomousUnlocked: boolean // long-running mode
  workflowUsageMult: number // usage a long-running agent burns, times a steered one's: workflows are less efficient
  orchestrated: boolean // a long-running agent past its run gets its next task from an orchestrator instead of drifting
  wrongTurnRate: number // multiplier on how often a working agent takes a wrong turn; 0 = never
  driftRate: number // how fast an autonomous agent goes off the rails
  driftFloor: number // most negative momentum a drifting agent reaches
  offRailsRate: number // multiplier on off-the-rails incidents
  permissionRate: number // multiplier on how often permission prompts appear
  skipPermissionsUnlocked: boolean
  decisionBonus: number // extra momentum and run length for a correct decision
  puntAccuracy: number // chance "you decide" picks the right option
  usagePerOutput: number // usage units burned per second of agent work
  modelMult: number // output multiplier of the model tier
  slopTax: number // share of output lost at slop 100
  slopDecay: number // slop removed per second (tests, CI)
  // visibility: what the terminals tell you without reading them
  agentVisibility: number // 0 raw terminals, 1 status lights, 2 momentum bars and chimes, 3 fleet dashboard
  effMeter: boolean // each pane and the fleet show their efficiency, output per usage unit
  crossAlerts: boolean // the laptop you are not looking at shows a labelled alert instead of a glow
  feedRadar: number // 0..1 chance a feed post about a live work emergency is tagged so it stands out
  // compute
  localSlots: number // agents your own laptop can run
  maxSelfAccounts: number // accounts you can hold without a neighbor
  autoSwitchAccounts: boolean // agents move to another account when one is spent
  cloudBoxCost: number // per box per day
  planDiscount: number // multiplier on subscription prices
  // opsec
  commitVisibility: number // share of work-hours output the public can see as commits
  heatGain: number // multiplier on heat gained
  heatDecay: number // heat lost per second
  issueRate: number // multiplier on GitHub issue arrivals
  // work
  awayGraceSec: number // seconds off the work laptop before you show as Away
  autoPresence: boolean // mouse jiggler
  emailTimeMult: number
  pingTimeMult: number
  delegationsPerDay: number
  autoReplyChance: number // chance a missed ping or email answers itself
  phishFilter: number // 0..1 chance an arriving phishing email is quarantined (reported) before it reaches you
  calloutAutoChance: number // chance the notetaker answers for you
  replyCharsPerKey: number
  workLoad: number // multiplier on how much work arrives; 0 = no mail, pings or meetings at all
  probeRate: number // multiplier on how fast hackers probe; 0 = the hackers never move
  containSpeed: number // multiplier on containment speed
  salaryMult: number
  // life
  bedtimeBonusMin: number // extra minutes awake; tiers add to this too
  hungerRate: number
  typingMult: number // multiplies both charsPerKey values
  dropInRate: number // multiplier on how many neighbours drop in a day with an ask; 0 = nobody does
  // revenue
  revenuePerDay: number // flat income from the game
  wishlistRate: number
  patreonPerDay: number // what patrons pay a night, for a page worth reading
}

/**
 * (user, 2026-11-28) "He has to befriend his neighbors and they'll knock on his door and do stuff." One number per
 * person, `friendship`, kept for the whole run: the account conversation starts from it, its pitches move it, an
 * errand done raises it, a knock ignored or a promise broken lowers it. Nothing draws it until `revealed`.
 */
export interface NeighborState {
  id: string
  friendship: number // -3..6, from 0 (NEIGHBOR_TUNING)
  status: 'stranger' | 'talking' | 'recruited' | 'refused' | 'lost'
  favorDone: boolean
  usedPitches: string[] // said this visit
  cooldownDays: number // days until they will talk to you again
  accountId: string | null
  asked: number // drop-ins so far: the next one makes their ask number `asked` (content/asks.ts, in turn)
}
export interface Conversation {
  neighborId: string
  stage: 'greeting' | 'pitching' | 'favor' | 'agreed' | 'refused'
  line: string // what they just said
  pitchIds: string[] // the pitches on offer right now
  pitchesLeft: number
}
/** Why someone is at your door: a drop-in with an ask (content/asks.ts), or someone you recruited with a demand. */
export type KnockWhy = { kind: 'ask'; askId: string } | { kind: 'demand'; demandIdx: number }
/**
 * Someone knocking at your door. It rings for `timeTotal` seconds; go to your door and open it (Up) and they stand in
 * the doorway and ask, and the clock stops while you stay there. Walk off and the door shuts: they knock on.
 */
export interface Knock {
  neighborId: string
  why: KnockWhy
  timeLeft: number
  timeTotal: number
  open: boolean // you opened the door: they are in the doorway, waiting for your answer
}
/**
 * A "Sure" you owe: the ask's errand, at `spot` (Up there does it: the ask's seconds, hands busy). `doing` once
 * you have started it, after which it counts as done. One at a time.
 */
export interface Errand {
  neighborId: string
  askId: string
  spot: SpotId
  doing: boolean
}
/** A note under your door from someone whose knock nobody answered. */
export interface DoorNote { neighborId: string; askId: string; day: number }
export interface NeighborsState {
  list: NeighborState[]
  convo: Conversation | null
  knock: Knock | null // someone at your door
  nextDemandIn: number
  dropIns: number[] // today's drop-ins still to come: seconds of play (clock.elapsedSec) each knocks at, soonest first
  errand: Errand | null
  notes: DoorNote[] // under your door, newest last
  revealed: boolean // the game has said that other people have accounts: from then the UI may show friendship
  sharedToday: string[] // the regulars who have shared their food with you today (NEIGHBOR_TUNING.sharesAt)
}

// ---------- feed (owner: feed) ----------
export type PostCategory = 'snark' | 'incident' | 'hype' | 'neutral' | 'radar'
export interface Post {
  id: string
  handle: string
  name: string
  text: string
  category: PostCategory
  day: number
  minute: number
  likes: number
  // radar posts are about a work emergency happening right now; `tagged` ones stand out (mods.feedRadar)
  about?: 'breach' | 'boss' | 'meeting' | 'press'
  tagged?: boolean
}
export interface Issue {
  id: string
  contentId: string
  title: string
  body: string
  kind: 'troll' | 'callout' | 'real-bug' | 'feature-request'
  state: 'open' | 'closed-coc' | 'fixed'
  closingComment: string
  ageSec: number
}
export interface FeedState {
  posts: Post[] // newest first, capped
  issues: Issue[]
  unread: number
  nextPostIn: number
  nextIssueIn: number
  seenContent: string[]
  signaled: string[] // keys of the live work emergencies the feed has already posted about
  cocCloses: number // callouts closed by citing the Code of Conduct, this run
}

// ---------- end of day ----------
export interface SummaryLine { label: string; amount?: number; tone: 'good' | 'bad' | 'neutral' }
export interface DaySummary {
  day: number
  grade: string
  money: SummaryLine[] // income and expenses
  notes: SummaryLine[] // what happened
  headlines: { outlet: string; text: string }[]
  progressGained: number
  tier: number
}
export interface Ending {
  kind: 'won' | 'fired' | 'breach' | 'broke'
  title: string
  text: string
  days: number
  rank: string
  cause?: string // what ended the run, in plain words: a firing says what got you fired
  achievement?: Achievement // what this ending earned
}
/** (user, 2026-12-22) "Maybe there's even an achievement for it." */
export interface Achievement { id: string; title: string; text: string }

export interface Toast { id: number; text: string; tone: 'good' | 'bad' | 'info' | 'hype'; side: 'work' | 'home' | 'room'; ttl: number }

export interface GameState {
  version: number
  seed: number
  rng: number // mulberry32 state
  realism: Realism
  clock: ClockState
  player: PlayerState
  job: JobState
  work: WorkState
  incident: IncidentState
  agents: AgentsState
  compute: ComputeState
  project: ProjectState
  economy: EconomyState
  upgrades: UpgradesState
  mods: Mods // derived from owned upgrades and tier; recomputed by upgrades.recomputeMods
  neighbors: NeighborsState
  feed: FeedState
  toasts: Toast[]
  nextId: number // for ids of runtime entities
  summary: DaySummary | null // the day just ended (phase 'summary')
  ending: Ending | null
  pending: GameEvent[] // events raised this tick, delivered to systems at tick end
  outbox: GameEvent[] // events the UI has not consumed yet (sound, juice)
  stats: { prompts: number; decisionsRight: number; decisionsWrong: number; emailsDone: number; nodesContained: number; offRails: number }
}

// ---------- actions: everything the player can do ----------
export type Action =
  // core
  | { type: 'clock/startDay' }
  | { type: 'clock/sleep' } // go to bed early: at the bed the day ends; from anywhere else it walks you there first
  | { type: 'clock/nextDay' }
  | { type: 'clock/pause'; paused: boolean }
  | { type: 'player/look'; view: View } // shorthand: work/home go to that seat, room stands you up, hallway outside your door
  | { type: 'player/walk'; dir: -1 | 0 | 1 } // the held arrow; 0 when it is let go
  | { type: 'player/use'; way?: 1 | -1 } // Up: the nearest spot in reach. At the stairs, way -1 (Down) descends
  | { type: 'player/goTo'; spot: SpotId; use?: boolean } // walk there by the shortest route and use it on arrival (unless use: false)
  | { type: 'player/homeTab'; tab: HomeTab }
  | { type: 'player/focusAgent'; agentId: string | null }
  // work laptop (need view 'work')
  | { type: 'work/typeReply'; emailId: string; keys: number }
  | { type: 'work/typeReplyText'; emailId: string; chars: number } // type mode: characters typed one for one
  | { type: 'work/respond'; emailId: string } // send the typed reply (one email at a time)
  | { type: 'work/letter'; emailId: string; choice: number } // an answer to Congress, by its place on the page
  | { type: 'work/archive'; emailIds: string[] } // archive one email or several at once
  | { type: 'work/app'; app: WorkApp } // bring mail or Slacker to the front
  | { type: 'work/ping'; pingId: string; reply: number } // in Slacker
  | { type: 'work/joinMeeting'; meetingId: string }
  | { type: 'work/answerCallout'; meetingId: string }
  | { type: 'work/codeDigit'; digit: number } // one key typed at the lock screen (0-9)
  // the improvement plan's call (job/plan.ts)
  | { type: 'job/joinCall' } // HR is waiting: at the work laptop, or from the morning brief, where it starts the day
  | { type: 'job/endCall' } // hang up, on HR (the plan is on) or on your boss: the day goes on
  | { type: 'incident/contain'; nodeId: string }
  | { type: 'incident/restore'; nodeId: string }
  // home laptop (need view 'home')
  | { type: 'agents/spawn' }
  | { type: 'agents/kill'; agentId: string }
  | { type: 'agents/type'; agentId: string; keys: number }
  | { type: 'agents/typeText'; agentId: string; chars: number } // type mode: characters typed one for one, no dice
  | { type: 'agents/send'; agentId: string }
  | { type: 'agents/permission'; agentId: string; allow: boolean }
  | { type: 'agents/decide'; agentId: string; optionId: string }
  | { type: 'agents/punt'; agentId: string } // "you decide"
  | { type: 'agents/setTarget'; agentId: string; target: AgentTarget }
  | { type: 'agents/setAutonomous'; agentId: string; on: boolean }
  | { type: 'agents/reset'; agentId: string } // git reset --hard a drifting agent
  | { type: 'agents/switchAccount'; agentId: string }
  | { type: 'compute/addAccount' } // one of your own, up to mods.maxSelfAccounts
  | { type: 'compute/setPlan'; accountId: string; plan: PlanId }
  | { type: 'compute/rentCloud'; boxes: number } // absolute count
  | { type: 'compute/setOverage'; on: boolean }
  | { type: 'upgrades/buy'; id: string }
  | { type: 'feed/read' }
  | { type: 'feed/closeIssue'; issueId: string } // cite the Code of Conduct
  | { type: 'feed/fixIssue'; issueId: string }
  | { type: 'feed/postScreenshot' }
  | { type: 'project/patreon'; page: PatreonPage } // answer Claude about your Patreon (patreonAsks)
  // food
  | { type: 'economy/eat'; foodId: string } // at the fridge
  | { type: 'economy/order'; foodId: string } // Hungr on the phone, anywhere you stand, only while you are hangry
  | { type: 'economy/shop'; foodId: string; qty?: number } // at a shop spot that stocks it (world.ts SPOTS stock): the only way to stock the fridge
  | { type: 'economy/takeDelivery' } // at your door, once it has come
  // hallway
  | { type: 'neighbors/knock'; neighborId: string }
  | { type: 'neighbors/pitch'; pitchId: string }
  | { type: 'neighbors/favor' }
  | { type: 'neighbors/leave' }
  | { type: 'neighbors/openDoor' } // to whoever is knocking: at your door (Up there sends it)
  | { type: 'neighbors/answer'; option: number } // in your open doorway: an ask's 0 Sure, 1 Not now; a demand's options
  | { type: 'neighbors/errand' } // at the errand's spot (Up there sends it): do it

// ---------- events: what happened, for other systems and for the UI's sound and juice ----------
export type GameEvent =
  | { type: 'dayStart'; day: number }
  | { type: 'dayEnd'; day: number }
  | { type: 'workHoursEnd' }
  | { type: 'emailArrived'; emailId: string; urgency: number }
  // unneeded: a response to mail that wanted Archive. waited: in-game minutes since it landed
  | { type: 'emailHandled'; emailId: string; action: EmailAction; by: EmailHand; result: 'right' | 'wrong' | 'unneeded'; waited: number }
  | { type: 'letterAnswered'; emailId: string; ok: boolean } // one question of a letter from Congress, properly or not
  | { type: 'emailMissed'; emailId: string; waited: number }
  | { type: 'phishClicked'; emailId: string }
  | { type: 'pingArrived'; pingId: string }
  | { type: 'pingHandled'; pingId: string; grade: ReplyGrade; auto: boolean } // auto: the auto-reply, not you
  | { type: 'pingMissed'; pingId: string }
  | { type: 'meetingRinging'; meetingId: string }
  | { type: 'meetingJoined'; meetingId: string }
  | { type: 'meetingSkipped'; meetingId: string }
  | { type: 'meetingOver'; meetingId: string } // one you joined has ended
  | { type: 'calledOn'; meetingId: string }
  | { type: 'calloutAnswered'; meetingId: string; auto: boolean }
  | { type: 'calloutMissed'; meetingId: string }
  | { type: 'presence'; presence: 'active' | 'away' }
  | { type: 'signIn'; step: 'code' | 'wrong' | 'in' } // the code reached your phone, a wrong digit, unlocked
  | { type: 'incidentStarted' }
  | { type: 'nodeProbed'; nodeId: string }
  | { type: 'nodeCompromised'; nodeId: string }
  | { type: 'nodeContained'; nodeId: string }
  | { type: 'breachStage'; stage: number }
  | { type: 'breachPublic' }
  // kind: a new run, a steer back off a wrong turn, or a nudge to an agent on course (user, 2026-11-30)
  | { type: 'promptSent'; agentId: string; quality: number; kind: PromptKind }
  // steered by you, caught by the orchestrator (a long-running agent it runs), or landed: nobody caught it
  | { type: 'wrongTurn'; agentId: string; turnId: string; stage: 'taken' | 'steered' | 'caught' | 'landed' }
  | { type: 'agentStatus'; agentId: string; status: AgentStatus; from: AgentStatus }
  | { type: 'agentOffRails'; agentId: string; contentId: string; title: string; severity: number }
  | { type: 'decisionMade'; agentId: string; cardId: string; correct: boolean; punted: boolean }
  | { type: 'usageLimit'; accountId: string }
  // Agent output, batched about once a second: one event for the share that became public commits
  // (visible: true, units = work-hours output * commitVisibility) and one for the rest (visible: false).
  | { type: 'output'; units: number; visible: boolean }
  | { type: 'tierUp'; tier: number }
  | { type: 'screenshotPosted'; tier: number }
  | { type: 'upgradeDone'; id: string }
  | { type: 'money'; delta: number; label: string }
  | { type: 'heat'; delta: number; reason: string }
  | { type: 'heatStage'; stage: number; rising: boolean }
  | { type: 'congressLetter' } // heat hit 100 and went back to 70: the feed posts the letter, and it lands in your inbox
  // How far job security moved, after any floor, and what for. running: one second's worth of something that goes on
  // taking it (showing as Away, a system down): the meter adds those up (ui/shell/changes.ts)
  | { type: 'security'; delta: number; reason: string; cause: JobCause; running: boolean }
  | { type: 'bossText'; id: number; kind: BossTextKind } // a text from your boss reached your phone (job.boss.texts)
  | { type: 'callStarted'; who: JobCall['who'] }
  | { type: 'callEnded'; who: JobCall['who'] }
  | { type: 'planCalled'; nth: number } // job security fell to it: HR is waiting on Conferral
  | { type: 'planGoal'; kind: GoalKind; onTrack: boolean } // one of the plan's goals came on track or fell off it: the 'security' event after it says what that moved
  | { type: 'planReviewed'; passed: boolean; met: number } // the second meeting is over: probation, or you are fired. met: the goals that were on track
  | { type: 'planClosed' } // the probation is over, and so is the file
  | { type: 'spotUsed'; spot: SpotId } // Up at a spot with nothing of the sim's behind it (the fridge, a shop's window, the mailboxes): the UI opens it
  | { type: 'hungry' }
  | { type: 'ate'; foodId: string }
  | { type: 'fed'; neighborId: string; hunger: number } // a neighbour handed you food, eaten there and then (an errand's thanks, a regular's share)
  | { type: 'deliveryArrived'; foodId: string }
  | { type: 'neighborRecruited'; neighborId: string }
  | { type: 'neighborRefused'; neighborId: string }
  | { type: 'neighborKnock'; neighborId: string; why: KnockWhy['kind'] } // someone at your door (heard from anywhere)
  | { type: 'doorOpened'; neighborId: string }
  | { type: 'askAnswered'; neighborId: string; answer: 'sure' | 'notNow' | 'ignored' | 'busy' } // busy: a Sure while you owe an errand
  | { type: 'errandDone'; neighborId: string; askId: string }
  | { type: 'friendship'; neighborId: string; delta: number } // the one number moved (the UI shows it only once revealed)
  | { type: 'friendsRevealed' } // once a run: your own accounts are all spent, and the game says other people have accounts
  | { type: 'accountAdded'; accountId: string }
  | { type: 'accountLost'; accountId: string }
  | { type: 'postAdded'; postId: string; category: PostCategory }
  | { type: 'issueOpened'; issueId: string }
  | { type: 'issueClosed'; issueId: string; how: 'coc' | 'fixed' }
  | { type: 'toast'; toastId: number }
  | { type: 'ended'; kind: Ending['kind'] }

// One system = one slice. The core calls these in registry order.
export interface System {
  id: string
  init(state: GameState): void // set your slice for a new game
  onDayStart?(state: GameState): void // phase is 'brief'; set up today (calendar, resets)
  tick?(state: GameState, dt: number): void // dt real seconds; only called in phase 'day' while unpaused
  handle?(state: GameState, action: Action): boolean // return true if this action was yours
  onEvent?(state: GameState, ev: GameEvent): void
  onDayEnd?(state: GameState, summary: DaySummary): void // add your lines to the summary
}
