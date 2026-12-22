// Runs games headless: a Player and its policy against the sim, tick by tick, to an ending or maxDays, and
// condenses a batch into the numbers the balance pass reads.
import { createGame, dispatch, step } from '../sim/core'
import { TICK_SEC } from '../sim/types'
import type { BossTextKind, Ending, GameEvent, GameState, Realism, View } from '../sim/types'
import { TIERS } from '../content/tiers'
import { headingTo } from '../sim/player'
import { isLookingAt, isWorkHours } from '../sim/util'
import { VIEW_IDS, inApartment, perView } from '../sim/world'
import { NEIGHBOR_TUNING, friendshipToAsk, neighborDef, recruitedCount } from '../sim/systems/neighbors'
import { efficiency } from '../sim/systems/agents'
import { JOB_TUNING } from '../sim/systems/job'
import { BeginnerPolicy, brainFor, type LessonId } from './beginner'
import { Player } from './player'
import type { Profile } from './policies'

export type Outcome = Ending['kind'] | 'timeout'
export const OUTCOMES: readonly Outcome[] = ['won', 'fired', 'breach', 'broke', 'timeout']
/** Share of a day out of the apartment past the hallway: the roof, the lobby, the laundry room, the street. */
const beyondHallway = (share: Record<View, number>): number => VIEW_IDS.reduce((t, v) => (v !== 'hallway' && !inApartment(v) ? t + share[v] : t), 0)

/** The state at the end of one day (bedtime, or the ending). */
export interface DayRecord {
  day: number
  minutes: number // in-game minute the day ended
  tier: number
  progress: number // units toward shipping 1.0: every finished tier's need plus progress in this one
  slop: number
  security: number
  heat: number
  breach: number
  money: number
  agentsRunning: number // mean agents working or drifting over the day's ticks
  agents: number // panes at day end
  accounts: number
  usageSpent: number // usage units spent today
  usageCap: number // today's cap across every account
  overage: number // dollars of API overage today
  share: Record<View, number> // share of the day's ticks spent on each view (a trip counts for where it ends)
  /** (user, 2026-12-22) "how much time is the sample player spending in office vs. on claude": shares of nine to five. */
  workday: { office: number; claude: number }
  handled: number
  fumbled: number
  missed: number
  signIns: number // turns to the work laptop that met the lock screen (user, 2026-11-27; a code since 2026-11-28)
  workReturns: number // turns to the work laptop from anywhere else
  grade: string
  upgrades: number // owned at day end
  cloudBoxes: number // rented at day end
  revenue: number // Civilatum sales tonight
  salary: number // pay and bonus tonight
  efficiency: number // the fleet's output per usage unit today, in percent (agents/roster efficiency)
  steered: number // wrong turns you steered today (user, 2026-11-30)
  caught: number // wrong turns the orchestrator caught
  landed: number // wrong turns nobody caught
  slams: number // messages that found a working agent still re-reading the last one
  securityBy: Record<string, number> // what moved job security today, by reason
  idle: number // share of its work hours at the work laptop with nothing on it to do
}

/**
 * A time the job was in real danger: job security under a third, or HR's second meeting still to come, until it is back
 * at JOB_TUNING.plan.pass with no meeting ahead. `gains` is what moved job security from the lowest point on.
 */
export interface Trouble {
  day: number
  sec: number // real seconds played since the start
  low: number
  gains: Record<string, number>
  out: { day: number; sec: number } | null
}

/** One improvement plan: when HR called, how her second meeting went (null: never held) and the goals met at it, and
 * whether the probation after it was seen through. */
export interface PlanRecord {
  day: number
  sec: number
  review: { day: number; passed: boolean; met: number; security: number } | null
  closed: number | null // the day HR closed the file
}

/** When the run hit the moments the balance targets talk about. `sec` is real seconds played since the start. */
export interface Milestones {
  tiers: { tier: number; day: number; sec: number }[]
  firstBuy: { id: string; day: number; sec: number } | null
  incidentDay: number | null
  phishClicks: { day: number }[]
  congressDays: number[]
  recruitDays: number[]
  firstCloudDay: number | null
  /** The reveal (every account you can open yourself spent): its day, how many people would then open an account at
   * once (friendship at their agree mark), and how many doors were shut against you (friendship at or below shutAt). */
  reveal: { day: number; agreeAtOnce: number; shut: number } | null
  mostRecruits: number // neighbour accounts held at once, at the most
  bossTexts: { day: number; kind: BossTextKind }[] // (user, 2026-11-29) each text from your boss, in order
  trouble: Trouble[]
  plans: PlanRecord[]
  calls: number[] // the days your boss rang
}

export interface GameResult {
  seed: number
  profile: string
  realism: Realism
  outcome: Outcome
  endDay: number // the day the run ended on (for 'won', the score)
  endTitle: string
  cause: string // what ended it, in the game's words
  days: DayRecord[]
  bought: { id: string; day: number }[] // research in the order it was bought
  done: { id: string; day: number }[] // and in the order it finished
  stats: GameState['stats'] & { actions: number; keys: number; violations: number }
  ticks: number
  milestones: Milestones
  learned: { id: LessonId; day: number }[] // what a beginner learned, and the first day it played by it (beginner.ts)
}

export interface RunOptions {
  seed: number
  profile: Profile
  realism: Realism
  maxDays: number
  /** Replaces the profile's research build order. */
  order?: readonly string[]
  /**
   * How deep a hole can be climbed out of: the job is held until the morning of `day` (never under HELD), starts that
   * day at `security`, and a beginner plays the best its hands can from then on.
   */
  hole?: Hole
  /** Called once with the player before the first tick, so a script can watch its actions and events. */
  instrument?: (p: Player) => void
}

export interface Hole {
  day: number
  security: number
}
const HELD = 60 // no single loss takes this much

/** Units of progress that finish each tier: CUMULATIVE[t] is what reaching tier t took. */
const CUMULATIVE: number[] = []
for (let t = 0, sum = 0; t < TIERS.length; sum += TIERS[t]!.need, t++) CUMULATIVE.push(sum)

/** Totals over one day's ticks. Reused across days so a tick allocates nothing. */
class DayTally {
  ticks = 0
  activeSum = 0
  signIns = 0
  workReturns = 0
  private lastView: View = 'work'
  private turns = { steered: 0, caught: 0, landed: 0, slams: 0 }
  private securityBy: Record<string, number> = {}
  private signingIn = false
  private workday = { ticks: 0, office: 0, claude: 0 }
  private atWork = 0
  private idle = 0
  readonly views: Record<View, number> = perView()

  tick(s: GameState): void {
    this.ticks += 1
    const view = headingTo(s) ?? s.player.view
    this.views[view] += 1
    if (isWorkHours(s)) {
      this.workday.ticks += 1
      if (view === 'work') this.workday.office += 1
      else if (view === 'home') this.workday.claude += 1
    }
    for (const a of s.agents.list) if (a.status === 'working' || a.status === 'drifting') this.activeSum += 1
    if (s.player.view === 'work' && this.lastView !== 'work') this.workReturns += 1
    this.lastView = s.player.view
    if (isWorkHours(s) && isLookingAt(s, 'work')) {
      this.atWork += 1
      if (nothingToDo(s)) this.idle += 1
    }
    const signingIn = s.work.signin !== null
    if (signingIn && !this.signingIn) this.signIns += 1
    this.signingIn = signingIn
  }

  /** Count the day's wrong turns and slams, and what moved job security. */
  event(ev: GameEvent): void {
    if (ev.type === 'security') this.securityBy[ev.reason] = (this.securityBy[ev.reason] ?? 0) + ev.delta
    if (ev.type === 'wrongTurn' && ev.stage !== 'taken') this.turns[ev.stage] += 1
    else if (ev.type === 'promptSent' && ev.kind === 'slam') this.turns.slams += 1
  }

  record(s: GameState): DayRecord {
    const t = Math.max(1, this.ticks)
    const share = perView()
    for (const v of VIEW_IDS) share[v] = this.views[v] / t
    const accts = s.compute.accounts
    const today = s.job.today
    const rec: DayRecord = {
      day: s.clock.day,
      minutes: Math.round(s.clock.minute),
      tier: s.project.tier,
      progress: Math.round((CUMULATIVE[s.project.tier] ?? 0) + s.project.progress),
      slop: round1(s.project.slop),
      security: round1(s.job.security),
      heat: round1(s.job.heat),
      breach: round1(s.incident.breach),
      money: Math.round(s.economy.money),
      agentsRunning: round1(this.activeSum / t),
      agents: s.agents.list.length,
      accounts: accts.length,
      usageSpent: Math.round(accts.reduce((sum, a) => sum + a.used, 0)),
      usageCap: Math.round(accts.reduce((sum, a) => sum + a.cap, 0)),
      overage: round1(s.compute.overageSpentToday),
      share,
      workday: { office: this.workday.office / Math.max(1, this.workday.ticks), claude: this.workday.claude / Math.max(1, this.workday.ticks) },
      handled: today.handled,
      fumbled: today.fumbled,
      missed: today.missed,
      signIns: this.signIns,
      workReturns: this.workReturns,
      grade: s.summary?.grade ?? '-',
      upgrades: s.upgrades.owned.length,
      cloudBoxes: s.compute.cloudBoxes,
      revenue: s.project.revenueToday,
      salary: (s.summary?.money ?? []).filter((m) => /salary|bonus/i.test(m.label)).reduce((sum, m) => sum + (m.amount ?? 0), 0),
      efficiency: Math.round((efficiency(s.agents.outToday, s.agents.usedToday) ?? 0) * 100),
      ...this.turns,
      securityBy: this.securityBy,
      idle: this.idle / Math.max(1, this.atWork),
    }
    this.atWork = 0
    this.idle = 0
    this.workday = { ticks: 0, office: 0, claude: 0 }
    this.securityBy = {}
    this.turns = { steered: 0, caught: 0, landed: 0, slams: 0 }
    this.ticks = 0
    this.activeSum = 0
    this.signIns = 0
    this.workReturns = 0
    this.lastView = 'work' // every morning starts at the work laptop
    this.signingIn = false
    for (const v of VIEW_IDS) this.views[v] = 0
    return rec
  }
}

const round1 = (x: number): number => Math.round(x * 10) / 10

/** How you stand with the building: people who would open an account at once, and doors shut against you. */
function standing(s: GameState): { agreeAtOnce: number; shut: number } {
  let agreeAtOnce = 0
  let shut = 0
  for (const n of s.neighbors.list) {
    if (n.status === 'recruited') continue
    if (n.friendship >= friendshipToAsk(neighborDef(n.id))) agreeAtOnce++
    if (n.friendship <= NEIGHBOR_TUNING.shutAt) shut++
  }
  return { agreeAtOnce, shut }
}

/** At the work laptop with no mail, message, call or system wanting anything. */
const nothingToDo = (s: GameState): boolean =>
  ![...s.work.emails, ...s.work.pings].some((x) => x.state === 'open') &&
  !s.work.meetings.some((m) => m.state === 'ringing' || m.callout) &&
  !s.incident.nodes.some((n) => n.state === 'probed' || n.state === 'compromised')

const facingHr = (s: GameState): boolean => s.job.plan !== null && s.job.plan.stage !== 'probation'

/** Follow the job in and out of danger (Trouble), once a tick after the sim's. */
function watchTrouble(s: GameState, list: Trouble[], sec: number): void {
  const now = s.job.security
  let t = list.at(-1)
  if (!t || t.out) {
    if (now >= 100 / 3 && !facingHr(s)) return
    list.push((t = { day: s.clock.day, sec, low: now, gains: {}, out: null }))
  }
  if (now < t.low) {
    t.low = now
    t.gains = {}
  } else {
    for (const ev of s.outbox) if (ev.type === 'security') t.gains[ev.reason] = (t.gains[ev.reason] ?? 0) + ev.delta
  }
  if (now >= JOB_TUNING.plan.pass && !facingHr(s)) t.out = { day: s.clock.day, sec }
}

/** The bot's own seed: the game's seed mixed with the profile, so two profiles on one seed roll differently. */
export function botSeed(seed: number, profileName: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < profileName.length; i++) h = Math.imul(h ^ profileName.charCodeAt(i), 0x01000193)
  return (h ^ Math.imul(seed | 0, 0x9e3779b1)) | 0
}

const MAX_TICKS_PER_DAY = 40_000 // a day is under 10 000 ticks even at the last tier; past this the sim is stuck

/** Hand the events the sim raised to the player, and empty the outbox so it never grows. */
function settle(p: Player): void {
  p.observe(p.s.outbox)
  p.s.outbox.length = 0
}

/** Play one game to an ending or to the end of day maxDays. */
export function runGame(o: RunOptions): GameResult {
  const profile = o.order ? { ...o.profile, spend: { ...o.profile.spend, order: o.order } } : o.profile
  const s = createGame(o.seed, o.realism)
  const brain = brainFor(profile)
  const p = new Player(s, brain.profile, botSeed(o.seed, profile.dice ?? profile.name), brain)
  o.instrument?.(p)
  const tally = new DayTally()
  const days: DayRecord[] = []
  const bought: GameResult['bought'] = []
  const done: GameResult['done'] = []
  const known = new Set<string>()
  let ticks = 0
  let dayTicks = 0
  let outcome: Outcome = 'timeout'
  const ms: Milestones = { tiers: [], firstBuy: null, incidentDay: null, phishClicks: [], congressDays: [], recruitDays: [], firstCloudDay: null, reveal: null, mostRecruits: 0, bossTexts: [], trouble: [], plans: [], calls: [] }
  const watch = (sec: number): void => {
    for (const ev of s.outbox) {
      tally.event(ev)
      if (ev.type === 'upgradeDone') done.push({ id: ev.id, day: s.clock.day })
      else if (ev.type === 'tierUp') ms.tiers.push({ tier: ev.tier, day: s.clock.day, sec })
      else if (ev.type === 'incidentStarted') ms.incidentDay ??= s.clock.day
      else if (ev.type === 'phishClicked') ms.phishClicks.push({ day: s.clock.day })
      else if (ev.type === 'congressLetter') ms.congressDays.push(s.clock.day)
      else if (ev.type === 'neighborRecruited') ms.recruitDays.push(s.clock.day)
      else if (ev.type === 'friendsRevealed') ms.reveal = { day: s.clock.day, ...standing(s) }
      else if (ev.type === 'bossText' && ev.kind !== 'calendar') ms.bossTexts.push({ day: s.clock.day, kind: ev.kind })
      else if (ev.type === 'callStarted' && ev.who === 'boss') ms.calls.push(s.clock.day)
      else if (ev.type === 'planCalled') ms.plans.push({ day: s.clock.day, sec, review: null, closed: null })
      else if (ev.type === 'planReviewed') ms.plans.at(-1)!.review = { day: s.clock.day, passed: ev.passed, met: ev.met, security: s.job.security }
      else if (ev.type === 'planClosed') ms.plans.at(-1)!.closed = s.clock.day
    }
    ms.mostRecruits = Math.max(ms.mostRecruits, recruitedCount(s))
    if (ms.firstCloudDay === null && s.compute.cloudBoxes > 0) ms.firstCloudDay = s.clock.day
    watchTrouble(s, ms.trouble, sec)
  }

  for (;;) {
    const phase = s.clock.phase
    if (phase === 'day') {
      if (o.hole && s.clock.day < o.hole.day) s.job.security = Math.max(HELD, s.job.security)
      p.update(TICK_SEC)
      step(s, TICK_SEC)
      tally.tick(s)
      ticks += 1
      watch(ticks * TICK_SEC)
      settle(p)
      for (const r of s.upgrades.active) {
        if (known.has(r.id)) continue
        known.add(r.id)
        bought.push({ id: r.id, day: s.clock.day })
        ms.firstBuy ??= { id: r.id, day: s.clock.day, sec: ticks * TICK_SEC }
      }
      if (++dayTicks > MAX_TICKS_PER_DAY) throw new Error(`day ${s.clock.day} never ended (seed ${o.seed}, ${profile.name})`)
    } else if (phase === 'brief') {
      p.startDay()
      if (o.hole?.day === s.clock.day) {
        s.job.security = o.hole.security
        if (brain instanceof BeginnerPolicy) brain.tryHardest(s.clock.day)
      }
      dispatch(s, { type: 'clock/startDay' })
      settle(p)
      dayTicks = 0
    } else if (phase === 'summary') {
      watch(ticks * TICK_SEC)
      days.push(tally.record(s))
      if (s.clock.day >= o.maxDays) break
      dispatch(s, { type: 'clock/nextDay' })
      settle(p)
    } else {
      watch(ticks * TICK_SEC)
      days.push(tally.record(s))
      outcome = s.ending?.kind ?? 'timeout'
      break
    }
  }

  return {
    seed: o.seed,
    profile: profile.name,
    realism: o.realism,
    outcome,
    endDay: s.clock.day,
    endTitle: s.ending?.title ?? '',
    cause: s.ending?.cause ?? '',
    days,
    bought,
    done,
    stats: { ...s.stats, actions: p.actions, keys: p.keys, violations: p.violations },
    ticks,
    milestones: ms,
    learned: brain instanceof BeginnerPolicy ? brain.learned : [],
  }
}

// ---------- a batch, condensed ----------

export interface Spread {
  min: number
  median: number
  max: number
}

/** Per-day medians across the games still running that day. */
export interface DayMedians {
  day: number
  games: number // games that played this day
  tier: number
  progress: number
  slop: number
  security: number
  heat: number
  breach: number
  money: number
  agentsRunning: number
  accounts: number
  usageSpent: number
  usageCap: number
  share: Record<View, number>
  outside: number // share of the day past the hallway (the roof, the lobby, the laundry room, the street)
  handled: number
  fumbled: number
  missed: number
  signIns: number
  workReturns: number
  upgrades: number
}

export interface UpgradeUse {
  id: string
  games: number // games that bought it
  boughtDay: number // median day bought
  doneDay: number | null // median day finished, among the games that finished it
}

export interface BatchSummary {
  games: number
  outcomes: Record<Outcome, number>
  winDays: Spread | null
  endDays: Spread // the day every run ended on, whatever the outcome
  perDay: DayMedians[]
  upgrades: UpgradeUse[]
  actionsPerGame: number
  violations: number
}

export function median(xs: readonly number[]): number {
  if (xs.length === 0) return 0
  const v = [...xs].sort((a, b) => a - b)
  const mid = v.length >> 1
  return v.length % 2 ? v[mid]! : (v[mid - 1]! + v[mid]!) / 2
}

function spread(xs: readonly number[]): Spread {
  return { min: Math.min(...xs), median: median(xs), max: Math.max(...xs) }
}

type NumericDayKey = { [K in keyof DayRecord]: DayRecord[K] extends number ? K : never }[keyof DayRecord]

export function summarize(results: readonly GameResult[]): BatchSummary {
  const outcomes = { won: 0, fired: 0, breach: 0, broke: 0, timeout: 0 } satisfies Record<Outcome, number>
  for (const r of results) outcomes[r.outcome] += 1
  const wins = results.filter((r) => r.outcome === 'won').map((r) => r.endDay)

  const lastDay = Math.max(0, ...results.map((r) => r.days.length))
  const perDay: DayMedians[] = []
  for (let d = 1; d <= lastDay; d++) {
    const recs = results.flatMap((r) => r.days.filter((x) => x.day === d))
    if (recs.length === 0) continue
    const med = (k: NumericDayKey): number => median(recs.map((x) => x[k]))
    const share = (v: View): number => median(recs.map((x) => x.share[v]))
    perDay.push({
      day: d,
      games: recs.length,
      tier: med('tier'),
      progress: med('progress'),
      slop: med('slop'),
      security: med('security'),
      heat: med('heat'),
      breach: med('breach'),
      money: med('money'),
      agentsRunning: med('agentsRunning'),
      accounts: med('accounts'),
      usageSpent: med('usageSpent'),
      usageCap: med('usageCap'),
      share: Object.fromEntries(VIEW_IDS.map((v) => [v, share(v)])) as Record<View, number>,
      outside: median(recs.map((x) => beyondHallway(x.share))),
      handled: med('handled'),
      fumbled: med('fumbled'),
      missed: med('missed'),
      signIns: med('signIns'),
      workReturns: med('workReturns'),
      upgrades: med('upgrades'),
    })
  }

  const byId = new Map<string, { bought: number[]; done: number[] }>()
  for (const r of results) {
    for (const b of r.bought) {
      const u = byId.get(b.id) ?? { bought: [], done: [] }
      u.bought.push(b.day)
      byId.set(b.id, u)
    }
    for (const x of r.done) byId.get(x.id)?.done.push(x.day)
  }
  const upgrades = [...byId.entries()]
    .map(([id, u]) => ({ id, games: u.bought.length, boughtDay: median(u.bought), doneDay: u.done.length > 0 ? median(u.done) : null }))
    .sort((a, b) => a.boughtDay - b.boughtDay || b.games - a.games)

  return {
    games: results.length,
    outcomes,
    winDays: wins.length > 0 ? spread(wins) : null,
    endDays: spread(results.map((r) => r.endDay)),
    perDay,
    upgrades,
    actionsPerGame: Math.round(median(results.map((r) => r.stats.actions))),
    violations: results.reduce((sum, r) => sum + r.stats.violations, 0),
  }
}
