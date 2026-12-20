// The build system: VIBESLOP's points, tiers, features, polish and named bugs, the playtests that find what testers
// cannot, and publishing. Agents reach it only through the functions exported below; the Roblox window's view starts
// the driving engine from `build.playtest` and reports back through actions, so a bot can play every part of it.
import { BUGS, BUG_IDS, FEATURES, FEATURE_IDS, TIERS, bugsThatCanShow, buildOfTier, tierAt } from '../../../builds'
import type { BugId, Department, FeatureId, Moment as DriveMoment, PlaytestInput, PlaytestReport, Tier } from '../../../builds'
import { chance, pick, randInt } from '../../rng'
import type { Action, GameState, System } from '../../types'
import { clamp, emit } from '../../util'
import { feedAudience, openMoment } from '../audience'
import { publish } from '../clock'
import { addPane, onAir, windowOf } from '../desk'
import { BUILD } from './tuning'
import type { BugStatus, BuildAction, BuildDay, FeatureState, Playtest, TestEnd } from './types'

export { BUILD }

/** Every build point there is: the last tier's threshold. */
export const TOTAL_POINTS = TIERS[TIERS.length - 1]!.points

/** Each feature's named bugs (builds.md 2.3): what its dice can switch on. */
export const BUGS_OF: Record<FeatureId, BugId[]> = Object.fromEntries(
  FEATURE_IDS.map((f) => [f, BUG_IDS.filter((b) => BUGS[b].feature === f)]),
) as Record<FeatureId, BugId[]>

const isBuild = (a: Action): a is BuildAction => a.type.startsWith('build/')

const freshFeature = (): FeatureState => ({
  done: 0,
  polishSum: 0,
  riskEst: 0,
  stamped: false,
  trouble: [],
  praisedAt: null,
})

function freshDay(tier: Tier): BuildDay {
  return { points: 0, filed: 0, fixed: 0, stamped: 0, playtests: 0, testSec: 0, tierFrom: tier, tierTo: tier }
}

export const buildSystem: System = {
  id: 'build',
  init(s) {
    s.build = {
      points: 0,
      tier: 0,
      features: Object.fromEntries(FEATURE_IDS.map((f) => [f, freshFeature()])) as Record<FeatureId, FeatureState>,
      bugs: Object.fromEntries(BUG_IDS.map((b) => [b, 'absent'])) as Record<BugId, BugStatus>,
      back: [],
      playtest: null,
      lastTest: null,
      played: [],
      published: false,
      today: freshDay(0),
      yesterday: null,
      testSec: 0,
      testPoints: 0,
    }
  },
  onDayStart(s) {
    const b = s.build
    if (s.clock.day > 1) b.yesterday = b.today
    b.today = freshDay(b.tier)
  },
  onGoLive(s) {
    // Clock seconds start again at 0: yesterday's trouble and praise are forgotten overnight.
    for (const f of FEATURE_IDS) {
      s.build.features[f].trouble = []
      s.build.features[f].praisedAt = null
    }
    feed(s)
  },
  tick(s, dt) {
    const b = s.build
    if (b.playtest) {
      b.playtest.sec += dt
      b.today.testSec += dt
      b.testSec += dt
    }
    const now = s.clock.sec
    for (const f of FEATURE_IDS) {
      const t = b.features[f].trouble
      while (t.length > 0 && now - t[0]! > BUILD.troubleSec) t.shift()
    }
    feed(s)
  },
  handle(s, a) {
    if (!isBuild(a)) return false
    if (s.clock.phase !== 'live') {
      if (a.type === 'build/playtest' || a.type === 'build/publish') refuse(s, 'Only on stream.')
      return true
    }
    switch (a.type) {
      case 'build/playtest':
        startPlaytest(s)
        break
      case 'build/moment':
        if (s.build.playtest) playtestMoment(s, a.moment)
        break
      case 'build/report':
        fileReport(s, a.report)
        break
      case 'build/publish':
        tryPublish(s)
        break
    }
    return true
  },
  // (play3-season: tests cut at midnight on days 5 and 11 filed nothing, and on day 13 a test was skipped for fear of
  // it.) A playtest the stream ends under keeps what it had earned, exactly as Esc at that moment would: the bugs filed
  // and, with its goal reached, the stamps, from the moments it has sent.
  onDayEnd(s) {
    const pt = s.build.playtest
    if (pt) fileReport(s, cutShort(pt), 'stream')
    s.build.playtest = null
    s.build.today.tierTo = s.build.tier
    feed(s)
  },
}

function refuse(s: GameState, why: string): void {
  emit(s, { type: 'build/refused', why })
}

/** The audience reads the build's progress, tier and whether it is being played (stream.md 3). */
function feed(s: GameState): void {
  const b = s.build
  const i = s.audience.inputs
  const progress = b.points / TOTAL_POINTS
  const playtesting = b.playtest !== null
  if (i.progress !== progress || i.tier !== b.tier || i.playtesting !== playtesting)
    feedAudience(s, { progress, tier: b.tier, playtesting })
}

// ---------- features ----------

const bandOf = (f: FeatureId): number => FEATURES[f].tier
const bandNeed = (band: number): number =>
  FEATURE_IDS.filter((f) => bandOf(f) === band).reduce((a, f) => a + FEATURES[f].points, 0)
const bandDone = (s: GameState, band: number): number =>
  FEATURE_IDS.filter((f) => bandOf(f) === band).reduce((a, f) => a + s.build.features[f].done, 0)

/** A band's features open when the band before it is half built (harness.md 2); the first band from the start. */
export function featureOpen(s: GameState, f: FeatureId): boolean {
  const band = bandOf(f)
  return band <= 1 || bandDone(s, band - 1) >= BUILD.openAt * bandNeed(band - 1)
}

export const complete = (s: GameState, f: FeatureId): boolean => s.build.features[f].done >= FEATURES[f].points

/** Open features still being built, in band order: what a terminal can take a ticket on. */
export function openFeatures(s: GameState): FeatureId[] {
  return FEATURE_IDS.filter((f) => featureOpen(s, f) && !complete(s, f))
}

/**
 * The feature a terminal takes next: one of the department's open ones, else any open one, preferring features no
 * other terminal is on (`taken`). Null when every feature is built.
 */
export function nextFeature(s: GameState, dept: Department | null, taken: readonly FeatureId[] = []): FeatureId | null {
  const open = openFeatures(s)
  const free = open.filter((f) => !taken.includes(f))
  const ofDept = (list: FeatureId[]) => (dept ? list.filter((f) => FEATURES[f].department === dept) : [])
  return ofDept(free)[0] ?? free[0] ?? ofDept(open)[0] ?? open[0] ?? null
}

/** Polish 0..1: the points-weighted mean of the work that built it. */
export function polishOf(s: GameState, f: FeatureId): number {
  const x = s.build.features[f]
  return x.done > 0 ? x.polishSum / x.done : 0
}

/** Polish as 1 to 5 stars (harness.md 2): round(polish x 5), at least one once anything is built. */
export const starsOf = (s: GameState, f: FeatureId): number =>
  s.build.features[f].done > 0 ? clamp(Math.round(polishOf(s, f) * 5), 1, 5) : 0

/** What the backlog says of a feature's hidden bugs: never the real count. */
export function riskWord(s: GameState, f: FeatureId): 'low' | 'medium' | 'high' {
  const r = s.build.features[f].riskEst
  return r < BUILD.riskLow ? 'low' : r < BUILD.riskMedium ? 'medium' : 'high'
}

export const bugsOf = (s: GameState, f: FeatureId, status: BugStatus): BugId[] =>
  BUGS_OF[f].filter((b) => s.build.bugs[b] === status)

/** The register a feature's prompts are written at (harness.md 4): its trouble in the last 120 s, or praise. */
export function register(s: GameState, f: FeatureId): 'calm' | 'problem' | 'crisis' | 'caps' | 'praise' {
  const x = s.build.features[f]
  if (x.praisedAt !== null && s.clock.sec - x.praisedAt <= BUILD.praiseSec) return 'praise'
  const n = x.trouble.length
  return n === 0 ? 'calm' : n <= 2 ? 'problem' : n === 3 ? 'crisis' : 'caps'
}

/** A wrong turn landed, or a bug was filed: the feature's prompts get angrier for two minutes. */
export function noteTrouble(s: GameState, f: FeatureId): void {
  if (s.clock.phase === 'live') s.build.features[f].trouble.push(s.clock.sec)
}

// ---------- what agents do to the build ----------

/**
 * Build points reach the project. Points past a feature's need spill into the next open feature of its department,
 * else the next open feature (harness.md 2). `risk` is the expected hidden bugs this work brings, spread with the
 * points. Returns where the points went; points past 10,000 go nowhere.
 */
export function landPoints(
  s: GameState,
  feature: FeatureId,
  points: number,
  polish: number,
  risk = 0,
): { feature: FeatureId; points: number }[] {
  const b = s.build
  const out: { feature: FeatureId; points: number }[] = []
  let left = points
  let at: FeatureId | null = feature
  while (left > 1e-9 && at) {
    const here: boolean = featureOpen(s, at) && !complete(s, at)
    const target: FeatureId | null = here ? at : nextFeature(s, FEATURES[at].department)
    if (!target) break
    const x = b.features[target]
    const take = Math.min(left, FEATURES[target].points - x.done)
    x.done += take
    x.polishSum += take * clamp(polish, 0, 1)
    if (points > 0) x.riskEst += (risk * take) / points
    out.push({ feature: target, points: take })
    emit(s, { type: 'build/landed', feature: target, points: take })
    left -= take
    at = target
  }
  b.points = FEATURE_IDS.reduce((a, f) => a + b.features[f].done, 0)
  b.today.points += points - left
  if (b.playtest) b.testPoints += points - left
  if (b.points > 0) ensureProject(s)
  const tier = tierAt(b.points)
  if (tier > b.tier) tierUp(s, tier)
  feed(s)
  return out
}

/** Raise the polish of work already landed by `share` of what it lacks (a Judge's pass, harness.md 3). */
export function liftPolish(s: GameState, f: FeatureId, points: number, share: number): void {
  const x = s.build.features[f]
  const p = Math.min(points, x.done)
  if (p <= 0) return
  const q = polishOf(s, f)
  x.polishSum += p * (1 - q) * clamp(share, 0, 1)
}

function setBug(s: GameState, bug: BugId, status: BugStatus): void {
  const was = s.build.bugs[bug]
  if (was === status) return
  s.build.bugs[bug] = status
  // A bug found on a stamped feature takes its stamp away. One that slips back in hidden is what a stamp can miss.
  if (status === 'known') s.build.features[BUGS[bug].feature].stamped = false
  emit(s, { type: 'build/bug', bug, status, was })
}

/**
 * The dice say a feature gets a bug (builds.md 2.4): one of its named bugs of that kind that is not on yet, else any
 * that is not, else one that was fixed comes back. A feature with every bug on gets no worse. Returns the bug, if any.
 */
export function addBug(s: GameState, f: FeatureId, kind: 'logic' | 'feel'): BugId | null {
  const absent = bugsOf(s, f, 'absent')
  const ofKind = absent.filter((b) => BUGS[b].kind === kind)
  const fresh = ofKind.length > 0 ? ofKind : absent
  if (fresh.length > 0) {
    const bug = pick(s, fresh)
    setBug(s, bug, 'hidden')
    return bug
  }
  const fixed = bugsOf(s, f, 'fixed')
  if (fixed.length === 0) return null
  const bug = pick(s, fixed)
  setBug(s, bug, 'hidden')
  if (!s.build.back.includes(bug)) s.build.back.push(bug)
  return bug
}

/** A Judge's redo undoes the bug a wrong turn brought, if nobody has found it yet. */
export function removeBug(s: GameState, bug: BugId): void {
  if (s.build.bugs[bug] !== 'hidden') return
  setBug(s, bug, s.build.back.includes(bug) ? 'fixed' : 'absent')
  s.build.back = s.build.back.filter((b) => b !== bug)
}

/** Found bugs become known: a fix job takes them first. Each one found takes one off the feature's risk. */
function file(s: GameState, bugs: readonly BugId[]): void {
  for (const bug of bugs) {
    if (s.build.bugs[bug] !== 'hidden') continue
    setBug(s, bug, 'known')
    const f = BUGS[bug].feature
    s.build.features[f].riskEst = Math.max(0, s.build.features[f].riskEst - 1)
    s.build.today.filed++
    noteTrouble(s, f)
  }
}

/** A Tester: each hidden logic bug of the feature is found with `p` (harness.md 3). Returns what it found. */
export function testFeature(s: GameState, f: FeatureId, p: number): BugId[] {
  const found = bugsOf(s, f, 'hidden').filter((b) => BUGS[b].kind === 'logic' && chance(s, p))
  file(s, found)
  return found
}

/**
 * A Builder fixes the feature's known bugs first (harness.md 3): each fix holds 90%, else the bug is hidden again and
 * comes back later. Returns what it fixed and what will be back.
 */
export function fixKnown(s: GameState, f: FeatureId): { fixed: BugId[]; back: BugId[] } {
  const fixed: BugId[] = []
  const back: BugId[] = []
  for (const bug of bugsOf(s, f, 'known')) {
    if (chance(s, BUILD.fixHolds)) {
      setBug(s, bug, 'fixed')
      fixed.push(bug)
    } else {
      setBug(s, bug, 'hidden')
      if (!s.build.back.includes(bug)) s.build.back.push(bug)
      back.push(bug)
    }
    s.build.today.fixed++
  }
  return { fixed, back }
}

// ---------- tiers ----------

function tierUp(s: GameState, tier: Tier): void {
  s.build.tier = tier
  s.build.today.tierTo = tier
  emit(s, { type: 'build/tier', tier })
  // A new build is news wherever you look; with the game window on stream it is the reveal (harness.md 13).
  openMoment(s, { kind: 'tier', valence: 1, size: robloxOnAir(s) ? 5 : 4 })
}

const robloxOnAir = (s: GameState): boolean => (onAir(s.desk).panes.roblox ?? 0) > 0 && s.audience.share.roblox > 0

/** The project exists once any work has landed: the Roblox window shows its Baseplate from then on. */
export function ensureProject(s: GameState): void {
  if (windowOf(s.desk, 'roblox')) return
  addPane(s, 'roblox')
  emit(s, { type: 'build/window' })
}

// ---------- playtests ----------

/** Every bug a playtest switches on: the unfixed ones of the features the current tier's build has. */
export function unfixedBugs(s: GameState): BugId[] {
  const on = BUG_IDS.filter((b) => s.build.bugs[b] === 'hidden' || s.build.bugs[b] === 'known')
  return bugsThatCanShow(s.build.tier, on)
}

function startPlaytest(s: GameState): void {
  const b = s.build
  if (b.playtest) return refuse(s, 'Already playing.')
  ensureProject(s)
  const seed = randInt(s, 1, 2_000_000_000)
  const bugs = unfixedBugs(s)
  const known = bugs.filter((x) => b.bugs[x] === 'known')
  b.playtest = { tier: b.tier, seed, bugs, known, sec: 0, moments: 0, returned: [], showed: [], filed: [], kept: null }
  b.today.playtests++
  emit(s, { type: 'build/playtest', tier: b.tier, seed, bugs })
  feed(s)
  if (!b.played.includes(b.tier)) {
    b.played.push(b.tier)
    // The first look at a build (harness.md 12): bigger the more polished its features are.
    const fs = buildOfTier(b.tier).features
    const polish = fs.length > 0 ? fs.reduce((a, f) => a + polishOf(s, f), 0) / fs.length : 0
    const size = clamp(Math.round(5 * (BUILD.firstLookBase + polish)), 2, 5)
    openMoment(s, { kind: 'firstLook', valence: 1, size, source: 'roblox' })
  }
}

/** How the stream takes each kind of thing that happens in a playtest. */
const MOMENT_VALENCE: Record<DriveMoment['kind'], 1 | -1> = {
  gag: -1,
  filed: 1,
  falseReport: -1,
  trick: 1,
  crash: -1,
  goal: 1,
  nearMiss: 1,
  emptyBaseplate: 1,
}

function playtestMoment(s: GameState, m: DriveMoment): void {
  const pt = s.build.playtest!
  pt.moments++
  if (m.kind === 'gag' && !pt.showed.includes(m.bug)) pt.showed.push(m.bug)
  if (m.kind === 'filed' && !pt.filed.includes(m.bug)) pt.filed.push(m.bug)
  if (m.kind === 'goal' && pt.kept === null) {
    const showed = new Set(pt.showed.map((x) => BUGS[x].feature))
    pt.kept = buildOfTier(pt.tier).features.filter((f) => !showed.has(f))
  }
  openMoment(s, { kind: m.kind, valence: MOMENT_VALENCE[m.kind], size: clamp(m.weight, 1, 5), source: 'roblox' })
  if (m.kind === 'gag') itsBack(s, m.bug)
}

/** A bug whose fix did not hold shows again: "IT'S BACK" (harness.md 11). Said once per return. */
function itsBack(s: GameState, bug: BugId): void {
  const b = s.build
  if (!b.back.includes(bug)) return
  b.back = b.back.filter((x) => x !== bug)
  b.playtest?.returned.push(bug)
  openMoment(s, { kind: 'itsBack', valence: -1, size: 3, source: 'roblox' })
}

/**
 * The features of a build a clean goal stamps now: complete, not stamped yet, nothing filed (known) on them. The rule
 * fileReport stamps by; the Roblox window hands it to the drive while it runs (playtestInput, BuildView stampable), so
 * the clock's words at the goal are true of what the report will stamp.
 */
export function stampable(s: GameState, tier: Tier): FeatureId[] {
  return buildOfTier(tier).features.filter(
    (f) => complete(s, f) && bugsOf(s, f, 'known').length === 0 && !s.build.features[f].stamped,
  )
}

/** What the Roblox window starts the drive of a playtest with: its build, seed and bugs, and what a goal stamps now. */
export function playtestInput(s: GameState, pt: Playtest): PlaytestInput {
  return { tier: pt.tier, seed: pt.seed, bugs: pt.bugs, known: pt.known, stampable: stampable(s, pt.tier) }
}

/** The report Esc would hand in now, from what the playtest's moments have told the sim. */
function cutShort(pt: Playtest): PlaytestReport {
  const cfg = buildOfTier(pt.tier)
  return {
    tier: pt.tier,
    build: cfg.id,
    seed: pt.seed,
    seconds: Math.round(pt.sec * 10) / 10,
    endReason: 'quit',
    heldBy: null,
    goalReached: pt.kept !== null,
    goalSec: null,
    stamped: pt.kept ?? [],
    distance: 0,
    progress: { have: 0, need: 0 },
    score: 0,
    stats: { distance: 0, topSpeed: 0, airtime: 0, tricks: 0, crashes: 0, respawns: 0, falls: 0 },
    bugs: pt.bugs.map((id) => ({ id, sightings: pt.showed.includes(id) ? 1 : 0, found: pt.filed.includes(id) })),
    moments: [],
  }
}

function fileReport(s: GameState, r: PlaytestReport, ended: TestEnd = r.endReason): void {
  const b = s.build
  const pt = b.playtest
  if (!pt || r.tier !== pt.tier) return
  const on = new Set(pt.bugs)
  const showed = r.bugs.filter((x) => on.has(x.id) && x.sightings > 0)
  for (const x of showed) itsBack(s, x.id) // what the view did not say live
  b.playtest = null
  const back = pt.returned
  const found = showed.filter((x) => x.found).map((x) => x.id)
  file(s, found)
  for (const x of showed) if (!x.found) b.features[BUGS[x.id].feature].riskEst += BUILD.seenRisk
  // A stamp: the build's goal reached with nothing of the feature showing, the feature at 100%, nothing known on it.
  const clean = stampable(s, pt.tier)
  const stamped = r.stamped.filter((f) => clean.includes(f))
  for (const f of stamped) {
    const x = b.features[f]
    x.stamped = true
    x.praisedAt = s.clock.sec
    x.trouble = []
    b.today.stamped++
    const polish = polishOf(s, f)
    const fire = polish >= BUILD.fireAt && chance(s, polish * polish) // "this is actually fire"
    if (fire) openMoment(s, { kind: 'fire', valence: 1, size: 3, source: 'roblox' })
    else if (polish < BUILD.slopUnder) openMoment(s, { kind: 'slop', valence: -1, size: 2, source: 'roblox' })
  }
  b.lastTest = {
    tier: pt.tier,
    ended,
    heldBy: r.heldBy,
    goalReached: r.goalReached,
    goalSec: r.goalSec,
    seconds: r.seconds,
    progress: { ...r.progress },
    distance: r.distance,
    falls: r.stats.falls,
    found,
    missed: showed.filter((x) => !x.found).map((x) => x.id),
    stamped,
    back,
    day: s.clock.day,
    at: s.clock.sec,
  }
  emit(s, { type: 'build/report', found, stamped, back, ended })
  feed(s)
}

// ---------- publishing ----------

/** Features without a clean stamp: what stands between the project and publishing, besides points. */
export const unstamped = (s: GameState): FeatureId[] => FEATURE_IDS.filter((f) => !s.build.features[f].stamped)

/** What stands between the build and publishing, in words: "1 feature still needs a clean playtest". */
export const stillNeed = (left: number): string =>
  left === 1 ? '1 feature still needs a clean playtest' : `${left} features still need a clean playtest`

/** 10,000 points and a clean playtest stamp on every feature (SPEC 5). */
export const publishable = (s: GameState): boolean => s.build.points >= TOTAL_POINTS && unstamped(s).length === 0

function tryPublish(s: GameState): void {
  const b = s.build
  if (b.published) return
  if (b.points < TOTAL_POINTS) return refuse(s, `VIBESLOP is ${Math.floor((100 * b.points) / TOTAL_POINTS)}% built.`)
  const left = unstamped(s).length
  if (left > 0) return refuse(s, `${stillNeed(left)}.`)
  b.published = true
  emit(s, { type: 'build/published' })
  publish(s)
}

/** What ships: hidden bugs left in it and its mean polish, for the launch's reviews and payout. */
export function launchQuality(s: GameState): { hidden: number; polish: number } {
  const hidden = BUG_IDS.filter((b) => s.build.bugs[b] === 'hidden').length
  const polish = FEATURE_IDS.reduce((a, f) => a + polishOf(s, f) * FEATURES[f].points, 0) / TOTAL_POINTS
  return { hidden, polish }
}

// ---------- for fixtures and tests ----------

/**
 * Build the project to `points` in feature order at this polish, as earlier days of play would have: a fixture's
 * shortcut, not a rule. No moments, no dice.
 */
export function buildTo(s: GameState, points: number, polish = 0.65): void {
  const b = s.build
  let left = clamp(points, 0, TOTAL_POINTS) - b.points
  for (const f of FEATURE_IDS) {
    if (left <= 0) break
    const x = b.features[f]
    const take = Math.min(left, FEATURES[f].points - x.done)
    x.done += take
    x.polishSum += take * polish
    left -= take
  }
  b.points = FEATURE_IDS.reduce((a, f) => a + b.features[f].done, 0)
  b.tier = tierAt(b.points)
  b.today.tierTo = b.tier
  if (b.points > 0 && !windowOf(s.desk, 'roblox')) addPane(s, 'roblox') // as if it had been there for days: no news
  feed(s)
}

/** Switch named bugs to a status by hand: a fixture's shortcut. */
export function setBugs(s: GameState, bugs: readonly BugId[], status: BugStatus): void {
  for (const bug of bugs) s.build.bugs[bug] = status
}

/** Stamp features by hand: a fixture's shortcut. */
export function stamp(s: GameState, features: readonly FeatureId[]): void {
  for (const f of features) s.build.features[f].stamped = true
}
