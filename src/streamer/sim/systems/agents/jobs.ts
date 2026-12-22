// Jobs as they run: stages that take work seconds, agents held out of the worker cap, money billed per worker-second,
// wrong turns the player can steer, permission prompts that stop the lit card, and what lands on the build at the end
// of each stage (harness.md 3 and 4). The system's index.ts turns actions into these calls.
import { FEATURES, FEATURE_IDS, TIERS } from '../../../builds'
import type { FeatureId } from '../../../builds'
import {
  BUILDER_LINES,
  CARD_LINES,
  EXPLOSIONS,
  FEATURE_REPLIES,
  IDLE_QUESTIONS,
  JUDGE_VERDICTS,
  MOMENTS,
  PERMISSIONS,
  RECEIPT,
  SIDE_QUESTS,
  WRONG_TURNS,
} from '../../../content/coding'
import type { MomentKind } from '../../../content/coding'
import { chance, chancePerSec, pick, rand, randInt, randRange } from '../../rng'
import type { GameState } from '../../types'
import { emit } from '../../util'
import { AUDIENCE, openMoment } from '../audience'
import {
  TOTAL_POINTS,
  addBug,
  bugsOf,
  complete,
  featureOpen,
  fixKnown,
  landPoints,
  liftPolish,
  nextFeature,
  noteTrouble,
  removeBug,
  riskWord,
  starsOf,
  testFeature,
} from '../build'
import { KINDS, onAir } from '../desk'
import { canAfford, charge } from '../money'
import { tokenPrice, workerCap } from '../upgrades'
import { guestRush } from '../guests'
import { RAW, agentShare, cardsInWords, compile, workSec } from './cards'
import { AGENTS, STRAPS } from './tuning'
import type { CardKind, Harness, Job, Pass, Rung, Stage, StageKind, TermNo, Terminal } from './types'
import {
  answerLine,
  askLine,
  eventReply,
  failure,
  featureVars,
  fill,
  fixReply,
  fresh,
  holds,
  money,
  print,
  rungReply,
  say,
  stageBanner,
  startReply,
  suggest,
  workKind,
  workLine,
} from './words'

const T = AGENTS

/** A Tester at work, without the lines that report a result (they come when the stage ends) or name the car's flag. */
const TESTER_WORK = CARD_LINES.tester.filter((l) => !/Found|Failed|\{failed\}|Passed|flag/.test(l))

/** The card a stage is, for its lines. */
const CARD_OF: Record<StageKind, CardKind> = {
  plan: 'planner',
  build: 'builder',
  test: 'tester',
  judge: 'judge',
  redo: 'builder',
}

export const termOf = (s: GameState, id: number): Terminal | undefined => s.agents.terminals.find((t) => t.id === id)

/** The harness a chip runs: 0 is raw, past the harnesses owned is raw too. */
export const harnessOf = (s: GameState, chip: number): Harness =>
  chip > 0 ? (s.agents.harnesses[chip - 1] ?? RAW) : RAW

/** A Conductor runs the job: in the head ring of a harness, owned, on a strap that has the ring. */
const conducts = (s: GameState, h: Harness): boolean =>
  h.head && s.agents.cards.includes('conductor') && STRAPS[s.agents.strap].head

export const heldAgents = (s: GameState): number => s.agents.terminals.reduce((a, t) => a + (t.job?.held ?? 0), 0)

/** Agents a stage gets: what it asks for, never more than the whole cap (a stage that could never start would hang). */
const agentsFor = (s: GameState, st: Stage): number => Math.min(st.agents, workerCap(s))

/** A wait for agents in numbers, and the terminal whose stage holds the line when it is not this one's. */
interface AgentsWanted {
  need: number
  busy: number
  cap: number
  behind: TermNo | null
}

/** Stages without their agents, the one that has waited longest first: the line the cap seats them in. */
function lineForAgents(s: GameState): Terminal[] {
  return s.agents.terminals.filter((t) => t.job && t.job.held === 0).sort((x, y) => y.waitSec - x.waitSec)
}

/**
 * What a job's lit stage needs to start and how many agents the other jobs hold now: a wait for agents, in numbers.
 * `behind` is the terminal whose stage asked first and holds the line, when that is not this job's.
 */
export function agentsWanted(s: GameState, job: Job): AgentsWanted {
  const first = lineForAgents(s)[0]
  const behind = first && first.job !== job && job.held === 0 ? first.id : null
  return { need: agentsFor(s, job.stages[job.stage]!), busy: heldAgents(s) - job.held, cap: workerCap(s), behind }
}

/**
 * The worker cap seats waiting stages first come, first served: the stage that has waited longest takes its agents
 * first, and one the free agents cannot fit holds the line, so no stage that asked later starts ahead of it.
 * Regression (fix-economy-w3e-r1): terminals took agents in their own order each tick, so a swarm that needed most
 * of the cap waited for days while Conductors on the other terminals took the agents back two seconds after a job.
 */
function seat(s: GameState): void {
  let free = workerCap(s) - heldAgents(s)
  for (const t of lineForAgents(s)) {
    const job = t.job!
    const need = agentsFor(s, job.stages[job.stage]!)
    if (need > free) return
    job.held = need
    job.wait = null
    t.waitSec = 0
    free -= need
  }
}

/**
 * Work seconds the agents do a real second: fast mode's speed in fast mode, and for everyone while a guest's rush
 * lasts (guests guestRush()).
 */
export const speedOf = (s: GameState): number => (s.agents.fast || guestRush(s) ? T.fastSpeed : 1)

/**
 * A prompt sent while a guest is on call lands as a full ramble (AGENTS.rambleBonus): the guest is in chat talking
 * about your game and your prompts, and what you send is the better for it. (user, 2026-12-15) "everyone is very
 * interested in vibe coding while that event is active." Regression (verify-money-w3g-r1): the event's gifts were
 * all money and agents, so a keys player already in fast mode with agents to spare, its hands the limit, built less
 * with a guest than without on 2 seeds of 8.
 */
export const guestBrief = (s: GameState, power: number): number =>
  guestRush(s) ? Math.max(power, 1 + T.rambleBonus) : power

/** What fast mode multiplies the price by: its cost, and nothing more than Regular while a guest's rush lasts. */
const fastPrice = (s: GameState, fast: boolean): number => (fast && !guestRush(s) ? T.fastCost : 1)

/** Dollars a second the job burns now (economy.md: per worker-second; fast mode's fastCost; prompt caching; SPEC 4). */
export function burnRate(s: GameState, job: Job, agents = job.held): number {
  const st = job.stages[job.stage]!
  const mode = fastPrice(s, s.agents.fast) * tokenPrice(s)
  const harness = (job.auto ? T.conductorCost : 1) * (job.overhead ? T.overhead : 1)
  return T.rate[st.kind] * agents * T.workerSec * mode * harness
}

/**
 * Dollars a second the busiest stage of a harness would burn if it started now: the worker cap, fast mode (as set, or
 * as asked), prompt caching, the Conductor and the 10% to coordinate, as burnRate() bills them. The terminal's own
 * start guard and a bot's budget read it.
 */
export function harnessBurn(s: GameState, h: Harness, fast = s.agents.fast): number {
  return Math.max(0, ...stageBurns(s, h, fast))
}

/**
 * What the balance needs to get building: before a terminal goes on, a job on hold back to work or a prompt started
 * (`first`), before every job on hold for money does (`all`; 0 with none on hold), and to keep one terminal at work for
 * AGENTS.resumeSec (`stretch`).
 */
export function goOnCost(s: GameState): { first: number; all: number; stretch: number } {
  const each = s.agents.terminals.map((t) => {
    const job = t.job
    if (!job) return { held: false, burn: startCost(s, harnessOf(s, t.chip)) / T.startGuardSec }
    return { held: job.wait === 'money', burn: burnRate(s, job, agentsFor(s, job.stages[job.stage]!)) }
  })
  return {
    first: Math.min(...each.map((x) => x.burn * (x.held ? T.resumeSec : T.startGuardSec))),
    all: each.reduce((sum, x) => sum + (x.held ? x.burn * T.resumeSec : 0), 0),
    stretch: Math.min(...each.map((x) => x.burn)) * T.resumeSec,
  }
}

/** Whether there is work and the money carries neither the jobs on hold nor a stretch of one terminal. */
export function outOfTokens(s: GameState): boolean {
  if (!s.agents.terminals.some((t) => t.job || ticketFor(s, t) !== null)) return false
  const { all, stretch } = goOnCost(s)
  return !canAfford(s, Math.max(all, stretch), 'tokens')
}

/** What a job on this harness needs in hand to start now: its first stage's burn for AGENTS.startGuardSec. */
export const startCost = (s: GameState, h: Harness): number =>
  (stageBurns(s, h, s.agents.fast)[0] ?? 0) * T.startGuardSec

function stageBurns(s: GameState, h: Harness, fast: boolean): number[] {
  const stages = compile(h)
  const overhead = stages.length > 1 || stages.some((st) => st.agents > 1) ? T.overhead : 1
  const mode = fastPrice(s, fast) * tokenPrice(s) * (conducts(s, h) ? T.conductorCost : 1) * overhead
  return stages.map((st) => T.rate[st.kind] * agentsFor(s, st) * T.workerSec * mode)
}

/** Real seconds until the lit stage stops at this speed: its end, or its permission prompt if that comes first. */
function untilStop(s: GameState, job: Job): number {
  const st = job.stages[job.stage]!
  const ask = job.pass?.ask
  const stop = ask?.state === 'coming' ? Math.min(st.sec, ask.at) : st.sec
  return job.reread + Math.max(0, stop - job.done) / speedOf(s)
}

/** Real seconds the lit stage has left at this speed, for the terminal's mini harness (a slam's re-read included). */
export function stageLeft(s: GameState, job: Job): number {
  const st = job.stages[job.stage]!
  return job.reread + (st.sec - job.done) / speedOf(s)
}

function poisson(s: GameState, lambda: number): number {
  const L = Math.exp(-lambda)
  let k = 0
  let p = 1
  do {
    k++
    p *= rand(s)
  } while (p > L)
  return k - 1
}

// ---------- moments ----------

/**
 * An agent moment (harness.md 13): seen only while that terminal is on stream (it holds enough of the frame), or
 * always for a notification. Chat picks its lines from the `agents/moment` event. A script plays in the terminal.
 */
export function agentMoment(
  s: GameState,
  t: Terminal | null,
  kind: MomentKind,
  valence: 1 | -1,
  size: number,
  script?: string,
): boolean {
  let seen = false
  if (t) {
    const cells = onAir(s.desk).panes[`term:${t.id}`] ?? 0
    const minShare = AUDIENCE.agentMinShare
    seen = cells >= KINDS.terminal.watchMin && openMoment(s, { kind, valence, size, source: 'terminal', minShare })
  } else seen = openMoment(s, { kind, valence, size })
  emit(s, { type: 'agents/moment', kind, term: t?.id ?? null, seen })
  if (script && t) t.script = { id: script, t: 0, beat: 0 }
  return seen
}

/** A moment script's beats, as their time comes: lines in the terminal, toasts, a suggestion. */
export function playScript(s: GameState, t: Terminal, dt: number): void {
  const sc = t.script
  if (!sc) return
  const m = MOMENTS.find((x) => x.id === sc.id)
  if (!m) return void (t.script = null)
  sc.t += dt
  const vars = { n: heldAgents(s), rate: money(s.agents.burn.perSec * 60), tier: '' }
  while (sc.beat < m.beats.length && m.beats[sc.beat]!.t <= sc.t) {
    const b = m.beats[sc.beat++]!
    const text = fill(b.text, vars)
    // A line the terminal still shows is not printed again (the 'broke' script plays at every stall for money).
    if (b.where === 'terminal') {
      if (!t.lines.slice(-T.shownLines).some((l) => l.text === text)) print(t, text, 'tool')
    }
    else if (b.where === 'banner') print(t, text, 'banner')
    else if (b.where === 'warning') print(t, text, 'warn')
    else if (b.where === 'toast' || b.where === 'notification') emit(s, { type: 'agents/notice', text })
    else if (b.where === 'suggest' && t.prompt.at === 0 && t.prompt.kind !== 'steer')
      t.prompt = { text, kind: 'event', rung: 'calm', feature: t.prompt.feature, at: 0 }
  }
  if (sc.beat >= m.beats.length) t.script = null
}

// ---------- tickets and prompts ----------

const needsWork = (s: GameState, f: FeatureId): boolean =>
  (featureOpen(s, f) && !complete(s, f)) || bugsOf(s, f, 'known').length > 0

/**
 * What the terminal's next job works on: its ticket while it needs work, else known bugs (its department's first:
 * they stand between a feature and its stamp), else open work of its department, then anywhere; features other
 * terminals are on come last.
 */
export function ticketFor(s: GameState, t: Terminal): FeatureId | null {
  if (t.feature && needsWork(s, t.feature)) return t.feature
  const taken = s.agents.terminals.filter((o) => o !== t && o.job).map((o) => o.job!.feature)
  const dept = t.feature ? FEATURES[t.feature].department : null
  const buggy = FEATURE_IDS.filter((f) => bugsOf(s, f, 'known').length > 0)
  const free = (list: FeatureId[]) => list.filter((f) => !taken.includes(f))
  const ofDept = (list: FeatureId[]) => list.filter((f) => FEATURES[f].department === dept)
  return free(ofDept(buggy))[0] ?? free(buggy)[0] ?? nextFeature(s, dept, taken) ?? buggy[0] ?? null
}

/** A fresh suggestion for the terminal's next prompt. */
export function resuggest(s: GameState, t: Terminal): void {
  const h = harnessOf(s, t.chip)
  t.prompt = suggest(s, t, ticketFor(s, t), t.chip > 0 ? h.spell : null)
  t.event = null
}

/** While nothing is typed, the suggestion follows the ticket: a new feature, a bug filed, a tier reached. */
export function freshenPrompt(s: GameState, t: Terminal): void {
  if (t.prompt.at > 0 || t.prompt.kind === 'steer' || t.prompt.kind === 'event') return
  const f = ticketFor(s, t)
  const fix = f !== null && bugsOf(s, f, 'known').length > 0
  if (f !== t.prompt.feature || fix !== (t.prompt.kind === 'fix')) resuggest(s, t)
}

// ---------- starting a job ----------

export interface JobOrder {
  chip: number
  feature: FeatureId
  power: number
  ramble: number
  auto: boolean
  rung?: Rung // the player's prompt was written at this rung: the agent answers it in kind
  kickoff?: boolean // the run's first prompt: the workspace is made
}

/**
 * Code is on now, which is what chat watches when a terminal is on stream: code being written or asked for (codeAtWork
 * or codeTyped). A terminal with no job and nothing being typed into it is no code, whatever the money: chat sees
 * nothing happen. Regressions: (play3-climb) with no money and the job refused, a terminal on stream still counted as
 * fresh code, and a floored channel climbed 2,000 to 5,033 fans in a day on it where played Deadwatch gave +712;
 * (verify-comeback-w3j-r1) with a start the money could pay, a terminal with no job and nothing typed was fresh code,
 * and from the floor with $1,000 in hand it won +6,000 fans a day where Deadwatch won +2,100 to +2,900.
 * (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again".
 */
export const canCode = (s: GameState): boolean => codeAtWork(s) || codeTyped(s)

/** Whether a terminal's next start is one the balance and credit can pay. */
const startPaid = (s: GameState, t: Terminal): boolean =>
  ticketFor(s, t) !== null && canAfford(s, startCost(s, harnessOf(s, t.chip)), 'tokens')

/**
 * Code at work: a job working, or a Conductor between tickets whose next start the money pays (it takes it in
 * AGENTS.autoGap). A job is at work unless it waits (on hold for money, or in line for agents another job holds),
 * PAUSE IT stops it, or it stopped at a permission card nobody has answered for AUDIENCE.codeGraceSec (a card being
 * answered is code; one left alone costs nothing and shows nothing happen).
 */
export function codeAtWork(s: GameState): boolean {
  const a = s.agents
  const atWork = (job: Job): boolean => {
    const ask = job.pass?.ask
    const leftAtCard = ask?.state === 'asking' && ask.waited > AUDIENCE.codeGraceSec
    return !a.paused && job.wait === null && !leftAtCard
  }
  return a.terminals.some((t) => (t.job ? atWork(t.job) : t.auto && !a.paused && startPaid(s, t)))
}

/**
 * A prompt being typed (its last key within AGENTS.typingSec) into a terminal with no job whose start the money pays,
 * within the day's AGENTS.typedCodePerJob seconds of typing for each job started and one more. A prompt typed where no
 * start can be paid for is refused, and is no code.
 */
export function codeTyped(s: GameState): boolean {
  const a = s.agents
  if (s.clock.sec - a.lastKeyAt > T.typingSec) return false
  if (a.today.typingSec > T.typedCodePerJob * (a.today.prompts + 1)) return false
  return a.terminals.some((t) => !t.job && t.prompt.at > 0 && startPaid(s, t))
}

/** What a refused start says when nothing on the terminal would start it: Deadwatch costs nothing (SPEC 3). */
export const BROKE_WAY_BACK = 'Deadwatch is free: play it on stream while the money comes back.'

/**
 * When jobs on hold for money start again, and the two ways to keep what comes in meanwhile: Regular mode's lower bill
 * (in fast mode) and PAUSE IT, which holds every job till it is pressed again.
 */
export function holdLine(s: GameState, resume: number): string {
  const regular = s.agents.fast && !guestRush(s) ? ' Regular mode costs less.' : ''
  return `Back to work at ${money(resume)}, ${T.resumeSec} s of the burn; till then the money is yours.${regular} PAUSE IT keeps it all.`
}

/**
 * Why the balance turns a start down, in the terminal's words: what the job needs and what there is, what makes it
 * dear (fast mode, the swarm), and the cheapest change that would start it now; `short` is the prompt foot's version.
 * Regression (verify-economy-w3e-r1): the line said "API balance $0.00" with $235 in the top bar, and the foot showed
 * the bare word "money".
 */
function cannotStart(s: GameState, job: Job, need: number): { line: string; short: string } {
  const have = s.money.balance + s.money.credit
  const fast = s.agents.fast
  const n = agentsFor(s, job.stages[0]!)
  // Each option at the price it has now: in a guest's rush fast mode costs what Regular does, so Regular starts
  // nothing fast mode cannot. Regression (verify-money-w3g-r1): during the rush the line offered "Regular mode starts
  // it for $119" for a start that Regular refused again at $297.
  const lone = (inFast: boolean): number =>
    T.rate.build * T.workerSec * fastPrice(s, inFast) * tokenPrice(s) * T.startGuardSec
  const options: [boolean, string, string, number][] = [
    [fast, 'Regular mode starts it for', 'Regular', need / fastPrice(s, fast)],
    [n > 1, 'One agent (RAW) starts for', 'RAW', lone(fast)],
    [fast && n > 1, 'One agent (RAW) in Regular mode starts for', 'RAW, Regular', lone(false)],
  ]
  const fits = options.find(([when, , , cost]) => when && cost <= have)
  const dear = [fast ? 'Fast mode' : null, n > 1 ? `${n} agents` : null].filter((x) => x !== null).join(' with ')
  const verb = !fast && n > 1 ? 'need' : 'needs' // "9 agents need", "Fast mode with 9 agents needs"
  const head = `${dear || 'This job'} ${verb} ${money(need)} to start; you have ${money(have)}.`
  // Nothing here starts it: the free way back is Deadwatch (verify-money-w3g-r2: broke at go-live, nothing on screen
  // but chat's odd "@xQc PLAY DEADWATCH" said so).
  const then = fits ? `${fits[1]} ${money(fits[3])}.` : `The guys are staring at you. ${BROKE_WAY_BACK}`
  const short = `Needs ${money(need)}, you have ${money(have)}${fits ? ` · ${fits[2]}: ${money(fits[3])}` : ''}`
  return { line: `${head} ${then}`, short }
}

/** Start a job on an idle terminal. False (and a line saying why) when the balance cannot cover its first 10 s. */
export function startJob(s: GameState, t: Terminal, o: JobOrder): boolean {
  const a = s.agents
  const h = harnessOf(s, o.chip)
  const stages = compile(h)
  const job: Job = {
    id: s.nextId++,
    chip: h === RAW ? 0 : o.chip,
    spell: h === RAW ? null : h.spell,
    feature: o.feature,
    power: o.power,
    ramble: o.ramble,
    auto: o.auto,
    overhead: stages.length > 1 || stages.some((st) => st.agents > 1),
    sideQuest: null,
    stages,
    stage: 0,
    done: 0,
    held: 0,
    // Not waiting yet: the next tick gives the stage its agents, or finds the cap full and says so (waitFor).
    wait: null,
    reread: 0,
    pass: null,
    pending: [],
    landed: [],
    points: 0,
    cost: 0,
    sec: 0,
    found: 0,
    fixed: 0,
    bugs: 0,
    steered: 0,
  }
  const guard = burnRate(s, job, agentsFor(s, stages[0]!)) * T.startGuardSec
  if (!canAfford(s, guard, 'tokens')) {
    const why = cannotStart(s, job, guard)
    print(t, why.line, 'error')
    emit(s, { type: 'agents/refused', term: t.id, why: why.short, cost: guard })
    return false
  }
  t.job = job
  t.feature = o.feature
  t.idleSec = 0
  t.waitSec = 0
  const vars = {
    ...featureVars(o.feature),
    n: Math.max(...stages.map((st) => st.agents)),
    cards: cardsInWords(stages),
    secs: Math.round(workSec(h, speedOf(s) > 1)),
    left: bugsOf(s, o.feature, 'known').length,
  }
  print(t, startReply(s, job.spell, CARD_OF[stages[0]!.kind], vars, t), 'reply')
  if (o.kickoff) print(t, eventReply(s, 'kickoff') ?? '', 'reply')
  else if (o.rung) print(t, rungReply(s, o.rung, vars, t), 'reply')
  emit(s, { type: 'agents/job', term: t.id, feature: o.feature, spell: job.spell, cards: vars.cards })
  if (o.auto && !a.firsts.conductor) {
    a.firsts.conductor = true
    agentMoment(s, t, 'firstConductor', 1, 3, 'first-conductor')
  } else if (stages.some((st) => st.agents >= T.swarmN) && !a.firsts.swarm) {
    a.firsts.swarm = true
    agentMoment(s, t, 'firstSwarm', 1, 3, 'first-swarm')
  }
  if (o.auto && chance(s, T.sideQuest)) {
    const row = SIDE_QUESTS.find((q) => q.from === o.feature && featureOpen(s, q.to) && !complete(s, q.to))
    const others = FEATURE_IDS.filter((f) => f !== o.feature && featureOpen(s, f) && !complete(s, f))
    job.sideQuest = row?.to ?? (others.length > 0 ? pick(s, others) : null)
  }
  beginStage(s, t, job)
  return true
}

function beginStage(s: GameState, t: Terminal, job: Job): void {
  const st = job.stages[job.stage]!
  job.done = 0
  job.held = 0
  job.wait = null
  job.pass = st.kind === 'build' ? rollPass(s, job, st, 0) : null
  // A stage that starts right under the same banner (a second redo after one that had nothing new to say) does not
  // print it twice; the mini harness shows which stage is lit.
  const banner = stageBanner(job.stages, job.stage, agentsFor(s, st))
  if (t.lines.at(-1)?.text !== banner) print(t, banner, 'banner')
  t.lineLeft = randRange(s.agents.dice, 0.6, 1.4)
}

/** The work second the lit pass ends at: the stage's own end for a pass with none (a save from before the passes). */
const passEnd = (job: Job): number => job.pass?.to ?? job.stages[job.stage]!.sec

/**
 * What a pass of a build stage rolls as it starts, `from` work seconds into the stage (harness.md 4): fixes first, each
 * agent's wrong turn, a permission prompt. With
 * the whole game built there is nothing to build after the fixes, so the pass is its fixes alone: no wrong turn, no
 * prompt. Regression (fix-economy-w3e-r1): a fix job on a finished game worked on for the rest of its 40 s, and its
 * wrong turns brought bugs back while the player was stamping the last features.
 */
function rollPass(s: GameState, job: Job, st: Stage, from: number): Pass {
  const n = agentsFor(s, st)
  const known = bugsOf(s, job.feature, 'known').length
  const fixOnly = s.build.points >= TOTAL_POINTS
  if (fixOnly) st.sec = from + Math.max(Math.min(T.passSec, (known * T.fixSec) / n), from > 0 ? 0 : T.fixOnlySec)
  const to = Math.min(st.sec, from + T.passSec)
  const fixSec = Math.min(to, from + (known * T.fixSec) / n)
  const p =
    T.turnChance * (st.planned ? T.planTurn : 1) * (st.tired > 0 ? T.tiredTurn : 1) * (1 - T.rambleTurn * job.ramble)
  const rows = WRONG_TURNS.filter((w) => w.feature === job.feature)
  const turns: Pass['turns'] = []
  // What the pass will print is drawn against its terminal's screen (verify-shell-w3e-r1: one view showed a turn's
  // whole block twice): a wrong turn it is not showing nor already taken in this pass, a prompt it is not showing.
  const term = s.agents.terminals.find((x) => x.job === job)!
  const taken: typeof rows = []
  for (let i = 0; i < (fixOnly ? 0 : n); i++) {
    if (!chance(s, p)) continue
    const at = Math.min(fixSec + T.turnAt + 0.7 * turns.length, to - 0.5)
    taken.push(fresh(s, term, rows, (w) => w.turn, taken))
    turns.push({ agent: i, id: taken.at(-1)!.id, at, state: 'coming', left: 0 })
  }
  let ask: Pass['ask'] = null
  if (!fixOnly && fixSec < to - 4 && chance(s, T.askChance)) {
    const risky = chance(s, T.riskyShare)
    const fits = PERMISSIONS.filter((q) => q.risky === risky && (!q.feature || q.feature === job.feature))
    const own = fits.filter((q) => q.feature === job.feature)
    // The feature's own prompts half the time, while the terminal is not showing them all.
    const mine = own.length > 0 && chance(s.agents.dice, 0.5) && own.some((x) => !holds(term, askLine(x.command)))
    const q = fresh(s, term, mine ? own : fits, (x) => askLine(x.command))
    ask = { at: randRange(s, fixSec + 2, to - 2), command: q.command, risky, state: 'coming', waited: 0 }
  }
  return { from, to, fixSec, fixed: known === 0, turns, ask, exploded: false }
}

// ---------- the player's hands on a running job ----------

/** The wrong turn the prompt line is offering a steer for: the first one showing. */
export const showingTurn = (job: Job | null) => job?.pass?.turns.find((x) => x.state === 'showing') ?? null

/** A steer sent in time: the agent loses a tenth of its pass instead of half (harness.md 4). */
export function steer(s: GameState, t: Terminal): void {
  const job = t.job!
  const turn = showingTurn(job)!
  turn.state = 'steered'
  job.steered++
  s.agents.today.steers++
  const row = WRONG_TURNS.find((w) => w.id === turn.id)!
  print(t, row.steered, 'reply')
  emit(s, { type: 'agents/steered', term: t.id })
  agentMoment(s, t, 'steer', 1, 2)
  nextSteerOrRestore(s, t)
}

/** After a wrong turn is steered or lands, the line offers the next one's steer, or gives back what was there. */
function nextSteerOrRestore(s: GameState, t: Terminal): void {
  const next = showingTurn(t.job)
  if (next) {
    const row = WRONG_TURNS.find((w) => w.id === next.id)!
    t.prompt = { text: row.steer, kind: 'steer', rung: 'caps', feature: t.job!.feature, at: 0 }
    return
  }
  if (t.prompt.kind === 'steer') {
    t.prompt = t.saved ?? t.prompt
    t.saved = null
    if (t.prompt.kind === 'steer') resuggest(s, t)
  }
}

/**
 * A wrong turn's line, unless the line above already says it: in a big swarm two agents can take the same wrong turn
 * at once, and the terminal says so in other words rather than print the same sentence twice.
 */
function sayTurn(t: Terminal, text: string, again: string, tag?: number): void {
  const last = t.lines[t.lines.length - 1]
  print(t, last?.text === text ? again : text, 'warn', tag)
}

function showTurn(s: GameState, t: Terminal, job: Job, turn: Pass['turns'][number]): void {
  turn.state = 'showing'
  turn.left = T.steerSec
  const row = WRONG_TURNS.find((w) => w.id === turn.id)!
  const tag = job.stages[job.stage]!.agents > 1 ? turn.agent + 1 : undefined
  sayTurn(t, row.turn, `Agent ${turn.agent + 1} is doing the same thing.`, tag)
  for (const f of row.follow) print(t, f, workKind(f))
  if (t.prompt.kind !== 'steer') {
    t.saved = t.prompt
    t.prompt = { text: row.steer, kind: 'steer', rung: 'caps', feature: job.feature, at: 0 }
  }
  emit(s, { type: 'agents/turn', term: t.id, text: row.turn, steer: row.steer })
}

function landTurn(s: GameState, t: Terminal, job: Job, turn: Pass['turns'][number]): void {
  if (turn.state === 'steered' || turn.state === 'landed') return
  const wasShowing = turn.state === 'showing'
  turn.state = 'landed'
  const row = WRONG_TURNS.find((w) => w.id === turn.id)!
  sayTurn(t, row.landed, `Agent ${turn.agent + 1} landed the same mistake.`)
  noteTrouble(s, job.feature)
  if (wasShowing) nextSteerOrRestore(s, t)
}

/** Y or N to the permission prompt (the player's, or the Conductor's after 3 s). */
export function answer(s: GameState, t: Terminal, allow: boolean): void {
  const job = t.job!
  const ask = job.pass!.ask!
  ask.state = allow ? 'allowed' : 'denied'
  print(t, answerLine(t, allow), 'reply')
  if (allow && ask.risky && chance(s, T.explodeChance)) explode(s, t, job)
  else if (!allow && !ask.risky && chance(s, T.denyBug) && addBug(s, job.feature, 'logic')) job.bugs++
}

function explode(s: GameState, t: Terminal, job: Job): void {
  const pass = job.pass!
  const row =
    EXPLOSIONS.find((x) => x.command === pass.ask!.command) ??
    EXPLOSIONS.find((x) => x.feature === job.feature) ??
    pick(s.agents.dice, EXPLOSIONS)
  pass.exploded = true
  print(t, `Ran: ${pass.ask!.command}.`, 'tool')
  print(t, row.aftermath, 'warn')
  print(t, failure('exploded'), 'error')
  if (chance(s, T.explodeBug) && addBug(s, job.feature, 'feel')) job.bugs++
  t.event = 'explosion'
  agentMoment(s, t, 'explosion', -1, 4)
}

/** The seconds the next slam of this terminal re-reads: one more interrupt than it has, up to slamMax. */
export const nextSlamSec = (t: Terminal): number => Math.min(T.slamMax, t.interrupts + 1) * T.slamSec

/** A prompt on top of a running job that is not a steer: it re-reads from the top, burning, making nothing. */
export function slam(s: GameState, t: Terminal): void {
  const job = t.job!
  const secs = nextSlamSec(t)
  t.interrupts = Math.min(T.slamMax, t.interrupts + 1)
  t.fade = T.slamFadeSec
  job.reread += secs
  s.agents.today.slams++
  // Regression (verify-economy-w3e-r1): the line was printed without its seconds, "{secs}" and all.
  print(t, eventReply(s, 'slam', { secs }) ?? failure('slam', { secs }), 'error')
  if (s.agents.fast) agentMoment(s, t, 'slam', -1, 1)
  resuggest(s, t)
}

// ---------- the tick ----------

/** One tick of every terminal: steer windows, permission prompts, the worker cap, billing, work and its lines. */
export function tickJobs(s: GameState, dt: number): void {
  const a = s.agents
  const now = s.clock.sec
  if (now - a.lastKeyAt <= T.typingSec) a.today.typingSec += dt
  let progressing: { t: Terminal; job: Job; cost: number; burn: number }[] = []
  if (!a.paused) seat(s)
  for (const t of a.terminals) {
    if (t.fade > 0 && (t.fade -= dt) <= 0 && t.interrupts > 0) {
      t.interrupts--
      t.fade = t.interrupts > 0 ? T.slamFadeSec : 0
    }
    playScript(s, t, dt)
    const job = t.job
    if (!job) {
      idle(s, t, dt)
      continue
    }
    if (a.paused) continue
    const pass = job.pass
    // Steer windows run in real seconds; a wrong turn nobody steers lands.
    for (const turn of pass?.turns ?? []) {
      if (turn.state === 'showing' && (turn.left -= dt) <= 0) landTurn(s, t, job, turn)
    }
    if (pass?.ask?.state === 'asking') {
      pass.ask.waited += dt
      // The Conductor answers its own after 3 s, right 60% of the time: allow the safe ones, deny the risky ones.
      if (!job.auto || pass.ask.waited < T.conductorAskSec) continue
      answer(s, t, chance(s, T.conductorRight) === !pass.ask.risky)
    }
    if (job.held === 0) {
      waitFor(s, t, job, 'agents', dt)
      continue
    }
    // Workers are paid by the second they work: a stage that ends, or reaches its permission prompt, within this tick
    // bills only the part of the tick it used.
    const burn = burnRate(s, job)
    progressing.push({ t, job, cost: burn * Math.min(dt, untilStop(s, job)), burn })
  }
  // Jobs on hold for money go back to work one at a time, the cheapest first, each once the balance carries it and what
  // already burns for AGENTS.resumeSec; till then what comes in stays in hand. Regression (verify-money-w3g-r3): held jobs
  // restarted at 2 s of burn and took each dollar as it came, so a broke player on Deadwatch ended the day with $59 of
  // $1,823 earned. Regression (verify-money-w3t-r1): all of them waited for the sum of all, so three terminals stood still
  // all afternoon at $1,586, $3,758 and $5,321, each of which runs one. (user, 2026-12-19) "you can pretty much always
  // recover your run"
  const total = progressing.reduce((x, p) => x + (p.job.wait === 'money' ? 0 : p.cost), 0)
  const out = total > 0 && !canAfford(s, total, 'tokens')
  const held = progressing.filter((p) => out || p.job.wait === 'money').sort((x, y) => x.burn - y.burn)
  progressing = progressing.filter((p) => !held.includes(p))
  let burning = progressing.reduce((x, p) => x + p.burn, 0)
  for (const p of held) {
    burning += p.burn
    const resume = burning * T.resumeSec
    if (!out && canAfford(s, resume, 'tokens')) progressing.push(p)
    else waitFor(s, p.t, p.job, 'money', dt, resume)
  }
  const spent = progressing.reduce((x, p) => x + p.cost, 0)
  charge(s, spent, 'tokens')
  burned(s, spent, dt)
  for (const { t, job, cost } of progressing) {
    if (job.wait === 'money') print(t, 'Balance is back. Picking up where we stopped.', 'reply')
    job.wait = null
    t.waitSec = 0
    job.cost += cost
    job.sec += dt
    a.today.cost += cost
    if (job.reread > 0) job.reread = Math.max(0, job.reread - dt)
    else work(s, t, job, dt * speedOf(s))
    if (t.job === job && (t.lineLeft -= dt) <= 0) workingLine(s, t, job)
  }
}

/** Put a job on hold; `resume` is what the balance must reach for a hold for money to end. */
function waitFor(s: GameState, t: Terminal, job: Job, why: 'agents' | 'money', dt: number, resume = 0): void {
  const first = job.wait !== why || t.waitSec === 0
  job.wait = why
  t.waitSec += dt
  if (first) {
    emit(s, { type: 'agents/stall', term: t.id, why })
    if (why === 'agents') {
      const w = agentsWanted(s, job)
      const busy = w.busy >= w.cap ? `all ${w.cap} are` : `${w.busy} of ${w.cap} ${w.busy === 1 ? 'is' : 'are'}`
      const line = w.behind && termOf(s, w.behind)?.job
      const ahead = line ? agentsWanted(s, line).need : 0
      const inLine = `Waiting in line behind terminal ${w.behind}: it asked first, for ${ahead} agents.`
      if (w.behind) print(t, inLine, 'error')
      else print(t, failure('no-agent', { need: w.need, busy }), 'error')
    } else {
      // A job on hold names the free way back too (fix-money-w3g-r2: broke at go-live with jobs running, the hold line
      // was all the screen said, and nothing pointed to Deadwatch), and when it starts again, and what keeps the money.
      print(t, `${failure('broke')} ${holdLine(s, resume)} ${BROKE_WAY_BACK}`, 'error')
      // The first terminal to stall says it on stream: the guys are staring at you.
      const others = s.agents.terminals.some((o) => o !== t && o.job?.wait === 'money')
      if (!others) agentMoment(s, t, 'broke', -1, 2, 'broke')
    }
  }
  const capMoment = t.waitSec >= T.capMomentSec && t.waitSec - dt < T.capMomentSec
  if (why === 'agents' && s.agents.fast && capMoment) agentMoment(s, t, 'agentCap', -1, 2, 'agent-cap')
}

/** The menu bar's burn, and the run's best whole minute of spend: beating it is a moment (harness.md 13). */
function burned(s: GameState, spent: number, dt: number): void {
  const b = s.agents.burn
  b.perSec += (spent / dt - b.perSec) * Math.min(1, dt / T.burnTau)
  const minute = Math.floor(s.clock.sec / 60)
  if (minute !== b.minute) {
    if (b.spent >= T.burnRecordMin && b.spent > b.record) {
      b.record = b.spent
      agentMoment(s, null, 'burnRecord', 1, 2)
    }
    b.minute = minute
    b.spent = 0
  }
  b.spent += spent
}

function idle(s: GameState, t: Terminal, dt: number): void {
  if (t.auto) {
    if (s.agents.paused) return
    t.autoSec += dt
    if ((t.autoLeft -= dt) <= 0) autoTicket(s, t)
    if (t.autoSec >= T.escapeAfterSec && chancePerSec(s, T.escapePerMin / 60, dt)) escapeOwner(s, t)
    return
  }
  t.autoSec = 0
  const was = t.idleSec
  t.idleSec += dt
  const asks = was < T.idleAskSec && t.idleSec >= T.idleAskSec && t.lines.length > 0
  if (asks) print(t, say(s, IDLE_QUESTIONS, {}, t), 'ask')
  freshenPrompt(s, t)
}

/** A Conductor on its own takes the next ticket 2 s after a job (harness.md 9), at prompt power 0.85. */
function autoTicket(s: GameState, t: Terminal): void {
  const f = ticketFor(s, t)
  if (!f || !conducts(s, harnessOf(s, t.chip))) {
    t.auto = false
    print(t, 'No open tickets in this department. Standing by.', 'reply')
    return
  }
  const power = guestBrief(s, T.autoPower)
  if (!startJob(s, t, { chip: t.chip, feature: f, power, ramble: 0, auto: true })) t.autoLeft = T.autoGap
}

function escapeOwner(s: GameState, t: Terminal): void {
  t.autoSec = 0
  agentMoment(s, null, 'escapeOwner', -1, 5)
  t.script = { id: 'escape-owner', t: 0, beat: 0 }
}

function workingLine(s: GameState, t: Terminal, job: Job): void {
  const st = job.stages[job.stage]!
  t.lineLeft = randRange(s.agents.dice, T.lineGap[0], T.lineGap[1]) / (speedOf(s) > 1 ? T.fastLines : 1)
  if (job.wait || job.pass?.ask?.state === 'asking') return
  const f = job.feature
  const x = s.build.features[f]
  const vars = {
    ...featureVars(f),
    n: job.held,
    pct: Math.round((100 * x.done) / FEATURES[f].points),
    left: bugsOf(s, f, 'known').length,
    passed: randInt(s.agents.dice, 8, 30),
    failed: 0,
  }
  // Nothing the screen still shows: a 40 s stage has more beats than a feature has lines, so once its list is all on
  // screen the beat says nothing. Regression (verify-economy-w3e-r1): only the line right above was left out, and one
  // view showed the same Write line three times. A beat takes the same draws from the agents' dice whatever it
  // prints: they also pick wrong turns and permission prompts, which a line of text must not move.
  const shown = t.lines.slice(-T.shownLines).map((l) => l.text)
  const unshown = (drawn: string, list: readonly string[]): string | null => {
    if (!shown.includes(drawn)) return drawn
    const others = list.filter((x) => !shown.includes(x))
    return others.length > 0 ? others[t.lines.length % others.length]! : null
  }
  // A progress reply the terminal is not holding among its kept lines, or a working line instead (verify-shell-w3e-r1).
  if (st.kind === 'build' && chance(s.agents.dice, 0.12)) {
    const held = t.lines.map((l) => l.text)
    const rows = FEATURE_REPLIES.filter((r) => r.feature === f && r.kind === 'progress' && !held.includes(r.text))
    if (rows.length > 0) return print(t, pick(s.agents.dice, rows).text, 'reply')
  }
  const card = job.auto && chance(s.agents.dice, 0.15) ? 'conductor' : CARD_OF[st.kind]
  // A Tester's working lines never claim a result: TEST and what it found come when the stage ends.
  const drawn = card === 'tester' ? say(s, TESTER_WORK, vars, t) : workLine(s, card, f, vars, t)
  if (t.lines[t.lines.length - 1]?.text === drawn) return
  const swarm = (st.kind === 'build' || st.kind === 'redo') && job.held > 1
  const tag = swarm ? randInt(s.agents.dice, 1, job.held) : undefined
  const list = card === 'tester' ? TESTER_WORK : card === 'builder' ? BUILDER_LINES[f] : CARD_LINES[card]
  const text = unshown(drawn, list.map((x) => fill(x, vars)))
  if (text) print(t, text, workKind(text), tag)
}

/** Work seconds go into the lit stage: fixes, wrong turns and the permission prompt as their time comes. */
function work(s: GameState, t: Terminal, job: Job, w: number): void {
  const st = job.stages[job.stage]!
  const pass = job.pass
  let to = job.done + w
  if (pass) {
    if (pass.ask?.state === 'coming' && to >= pass.ask.at) {
      to = pass.ask.at
      pass.ask.state = 'asking'
      print(t, askLine(pass.ask.command), 'ask')
      emit(s, { type: 'agents/ask', term: t.id, command: pass.ask.command })
      if (pass.ask.risky) agentMoment(s, t, 'permission', -1, 2)
    }
    if (!pass.fixed && to >= pass.fixSec) fixes(s, t, job)
    for (const turn of pass.turns) if (turn.state === 'coming' && to >= turn.at) showTurn(s, t, job, turn)
  }
  job.done = to
  if (job.done >= st.sec) return endStage(s, t, job)
  // A pass over inside its stage: its points land, and the same agents go on with the next.
  const end = passEnd(job)
  if (pass && to >= end) {
    resolvePass(s, t, job, st, Math.max(1, job.held))
    job.pass = rollPass(s, job, st, end)
    if (job.done >= st.sec) endStage(s, t, job, true)
  }
}

function fixes(s: GameState, t: Terminal, job: Job): void {
  job.pass!.fixed = true
  const { fixed, back } = fixKnown(s, job.feature)
  job.fixed += fixed.length + back.length
  // A fix that will not hold looks fixed now; it shows its true colours in a playtest.
  for (const bug of [...fixed, ...back]) print(t, fixReply(s, bug, true) ?? `Fixed: ${bug}.`, 'reply')
}

/** `landed`: the build stage's last pass has landed already, and nothing was left for another (rollPass, fixes alone). */
function endStage(s: GameState, t: Terminal, job: Job, landed = false): void {
  const st = job.stages[job.stage]!
  const n = Math.max(1, job.held)
  switch (st.kind) {
    case 'build':
      if (!landed) resolvePass(s, t, job, st, n)
      break
    case 'redo': {
      const r = st.restore!
      land(s, job, r.feature, r.points, r.polish, 0)
      if (r.bug) removeBug(s, r.bug)
      print(t, 'Redo done. Put back what the wrong turn cost.', 'reply')
      break
    }
    case 'plan':
      print(t, workLine(s, 'planner', job.feature, featureVars(job.feature), t), 'think')
      break
    case 'test': {
      const found = testFeature(s, job.feature, 1 - T.testMiss ** n)
      job.found += found.length
      const vars = { ...featureVars(job.feature), passed: randInt(s.agents.dice, 8, 40), failed: found.length }
      print(t, fill('TEST {passed} passed, {failed} failed', vars), 'banner')
      const one = 'Found a logic bug in {feature}. Filed it.'
      const many = 'Found {failed} logic bugs in {feature}. Filed them.'
      const said = `${found.length === 1 ? one : many} The next builder fixes them first.`
      if (found.length > 0) print(t, fill(said, vars), 'reply')
      break
    }
    case 'judge':
      judge(s, t, job, n)
      break
  }
  job.held = 0
  if (t.job !== job) return
  job.stage++
  if (job.stage < job.stages.length) beginStage(s, t, job)
  else finishJob(s, t, job)
}

/**
 * A new project builds fast: under the first playable build (TIERS[1], CAR GAME (1) at 300 points) the agents' points
 * count AGENTS.greenfield times, and the part of them that crosses the line counts as it is.
 */
export function greenfield(s: GameState, points: number): number {
  const line = TIERS[1]!.points
  const before = s.build.points
  if (before >= line || points <= 0) return points
  const under = (line - before) / T.greenfield // of these points, the ones that fill the build up to the line
  return points <= under ? points * T.greenfield : line - before + (points - under)
}

/**
 * The new project's start, while it lasts: how many times its points count (AGENTS.greenfield) and the build points
 * still to land before the first playable build. Null from that build on. The bench's gauges read it.
 */
export function newProject(s: GameState): { boost: number; left: number } | null {
  const left = TIERS[1]!.points - s.build.points
  return left > 0 ? { boost: T.greenfield, left } : null
}

/** Points land on the build: half on a side quest when the Conductor wandered off. */
function land(s: GameState, job: Job, f: FeatureId, made: number, polish: number, risk: number): Job['landed'] {
  const points = greenfield(s, made)
  const q = T.sideQuestShare
  const parts: [FeatureId, number][] = job.sideQuest
    ? [
        [f, points * (1 - q)],
        [job.sideQuest, points * q],
      ]
    : [[f, points]]
  const out: Job['landed'] = []
  for (const [to, p] of parts) out.push(...landPoints(s, to, p, polish, (risk * p) / Math.max(points, 1e-9)))
  for (const x of out) {
    job.points += x.points
    job.landed.push(x)
  }
  return out
}

/** A pass of a build stage ends: each agent's points, its wrong turns, an explosion, its bugs, all onto the build. */
function resolvePass(s: GameState, t: Terminal, job: Job, st: Stage, n: number): void {
  const pass = job.pass!
  for (const turn of pass.turns) landTurn(s, t, job, turn)
  const shared = s.agents.terminals.some((o) => o !== t && o.job && o.job.feature === job.feature && o.job.id < job.id)
  const buildSec = passEnd(job) - pass.fixSec
  let total = 0
  const lost: { points: number; id: string }[] = []
  for (let i = 0; i < n; i++) {
    const helped = (st.planned ? T.planPoints : 1) * (shared ? T.sharedPoints : 1)
    const strength = T.tired ** st.tired * agentShare(i) * helped
    let u = T.pointsPerSec * buildSec * job.power * strength
    const turn = pass.turns.find((x) => x.agent === i)
    if (turn?.state === 'steered') u *= 1 - T.steerLoss
    else if (turn?.state === 'landed') {
      lost.push({ points: u * T.turnLoss, id: turn.id })
      u *= 1 - T.turnLoss
    }
    total += u
  }
  if (pass.exploded) total *= 1 - T.explodeLoss
  const polish = Math.min(1, T.polishBase + T.polishPower * job.power + (st.planned ? T.planPolish : 0))
  const crowd = (n > 1 ? T.swarmBugs : 1) * (shared ? T.sharedBugs : 1)
  const bugRate = T.bugsPerPoint * (st.planned ? T.planBugs : 1) * crowd
  const landed = land(s, job, job.feature, total, polish, total * bugRate + lost.length * T.turnBug)
  const sum = landed.reduce((x, l) => x + l.points, 0)
  const where = (): FeatureId => {
    let r = rand(s) * sum
    for (const l of landed) if ((r -= l.points) < 0) return l.feature
    return job.feature
  }
  // Bugs come with the points that land: past 10,000, or on a finished feature with nothing open, the work brings
  // none. Regression (fix-economy-w3e-r1): they came with every point the agents would have made, so a swarm fixing
  // the last bug of a finished game brought new ones and a fixed bug came back.
  for (let k = poisson(s, sum * bugRate); k > 0; k--) {
    if (addBug(s, where(), chance(s, T.logicShare) ? 'logic' : 'feel')) job.bugs++
  }
  for (const l of lost) {
    const f = where()
    const bug = chance(s, T.turnBug) ? addBug(s, f, 'feel') : null
    if (bug) job.bugs++
    job.pending.push({ feature: f, points: l.points, polish, bug, turn: l.id })
  }
  // Said once a stage, however many passes land on the same feature.
  if (shared && !pass.from) {
    print(t, eventReply(s, 'mergeConflict') ?? 'Merge conflict.', 'warn')
    agentMoment(s, t, 'mergeConflict', -1, 1)
  }
}

/** A Judge: each landed wrong turn caught goes back for a redo (AGENTS.stageSec); the job's work gets polish (harness.md 3). */
function judge(s: GameState, t: Terminal, job: Job, n: number): void {
  const caught = job.pending.filter(() => chance(s, 1 - T.judgeMiss ** n))
  job.pending = []
  for (const l of job.landed) liftPolish(s, l.feature, l.points, 1 - T.judgePolish ** n)
  if (caught.length === 0) {
    const rows = JUDGE_VERDICTS.filter((v) => v.feature === job.feature && v.pass)
    print(t, rows.length > 0 ? pick(s.agents.dice, rows).text : 'JUDGE 7/10: it holds up.', 'banner')
    return
  }
  const verdict = WRONG_TURNS.find((w) => w.id === caught[0]!.turn)?.judge
  print(t, verdict ?? failure('judge-back', featureVars(job.feature)), 'banner')
  const sec = T.stageSec.redo
  print(t, `Sending it back. ${Math.round(sec / speedOf(s))} s redo, one builder.`, 'reply')
  const redos = caught.map((c): Stage => ({ kind: 'redo', agents: 1, sec, planned: false, tired: 0, restore: c }))
  job.stages.splice(job.stage + 1, 0, ...redos)
  agentMoment(s, t, 'judge', -1, 2)
}

function finishJob(s: GameState, t: Terminal, job: Job): void {
  const a = s.agents
  const f = job.feature
  const x = s.build.features[f]
  const vars = {
    spell: job.spell ?? 'JUST DO IT',
    secs: Math.round(job.sec),
    feature: FEATURES[f].name,
    points: Math.round(job.points),
    pct: Math.min(100, Math.round((100 * x.done) / FEATURES[f].points)),
    stars: '★'.repeat(starsOf(s, f)),
    risk: riskWord(s, f),
    cost: money(job.cost),
  }
  const text = fill(RECEIPT, vars)
  print(t, text, 'receipt')
  if (job.sideQuest) {
    const row = SIDE_QUESTS.find((q) => q.from === f && q.to === job.sideQuest)
    print(t, row?.line ?? eventReply(s, 'sideQuest') ?? 'Side quest.', 'warn')
    t.event = 'sideQuest'
    agentMoment(s, t, 'sideQuest', 1, 2)
  }
  if (complete(s, f)) {
    const rows = FEATURE_REPLIES.filter((r) => r.feature === f && r.kind === 'finish')
    if (rows.length > 0) print(t, fresh(s, t, rows, (r) => r.text).text, 'reply')
  }
  emit(s, { type: 'agents/receipt', term: t.id, feature: f, points: job.points, cost: job.cost, text })
  a.today.jobs++
  a.today.points += job.points
  const h = a.today.byHarness[job.chip]!
  h.jobs++
  h.points += job.points
  h.cost += job.cost
  h.bugs += job.bugs
  t.job = null
  t.idleSec = 0
  if (job.auto && t.auto) t.autoLeft = T.autoGap
  if (t.prompt.at === 0 && t.prompt.kind !== 'event') resuggest(s, t)
  else if (t.prompt.kind === 'steer') nextSteerOrRestore(s, t)
}
