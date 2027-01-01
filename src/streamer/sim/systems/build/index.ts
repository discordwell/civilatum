// The build system: VIBESLOP's points, tiers, features, polish and named bugs, the playtests that find the
// bugs, and publishing. The terminals reach it only through the functions exported below; the Roblox window's view starts
// the driving engine from `build.playtest` and reports back through actions, so a bot can play every part of it.
import {
  BUGS,
  BUG_IDS,
  CAR_FEATURES,
  FINISHED_TIER,
  FEATURES,
  FEATURE_IDS,
  ISLAND,
  MOUSE_FEATURES,
  PIVOT,
  PLAYABLE_BUGS,
  RIVALS,
  TIERS,
  bugsThatCanShow,
  buildOfTier,
  onWorld,
  tierAt,
} from '../../../builds'
import type { BugId, Carried, Department, FeatureId, Moment as DriveMoment, PlaytestInput, PlaytestReport, Tier } from '../../../builds'
import { afterwards } from '../../afterwards'
import { chance, pick, randInt } from '../../rng'
import type { Action, GameState, System } from '../../types'
import { clamp, emit } from '../../util'
import { bump, feedAudience, newRound, openMoment, viewerBurst } from '../audience'
import { endStreamSoon, takeScore } from '../clock'
import { addPane, hasPane, onAir } from '../desk'
import { light } from '../lights'
import { seenInGame, standsAt, startsOver, stoodIn } from '../shop'
import { comesOf, hungUntil, launch, showAt } from '../../../launch/timing'
import { ceremony, reveal, shownTier, tickArrival, titleUp } from './arrival'
import { BUILD } from './tuning'
import type { BugStatus, BuildAction, BuildDay, BuildState, FeatureState, Playtest, TestEnd } from './types'

export { BUILD }
export { ceremony, lineAt, onlyWon, shownTier, stampTimes, titleUp, unopened } from './arrival'

/** Every build point there is: the last tier's threshold. */
export const TOTAL_POINTS = TIERS[TIERS.length - 1]!.points

/** Each feature's named bugs that a playtest can show: what its dice can switch on. */
export const BUGS_OF: Record<FeatureId, BugId[]> = Object.fromEntries(
  FEATURE_IDS.map((f) => [f, PLAYABLE_BUGS.filter((b) => BUGS[b].feature === f)]),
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
  return { points: 0, filed: 0, fixed: 0, stamped: 0, playtests: 0, tierFrom: tier, tierTo: tier, deleted: null }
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
      reached: {},
      memory: {},
      hats: [],
      stood: null,
      arrival: null,
      opened: 0,
      launch: null,
      run: { fall: 0, bugs: 0 },
      today: freshDay(0),
    }
  },
  onDayStart(s) {
    const b = s.build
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
    if (b.launch) {
      const { t } = showAt(b.launch, s.clock.sec), was = showAt(b.launch, s.clock.sec - dt).t
      if (was < launch.rolls && t >= launch.rolls) viewerBurst(s, BUILD.launchViewers, launch.slam - launch.rolls)
      // Until then nobody knows which face it wants.
      if (was < launch.slam && t >= launch.slam) light(s, 'happy', 'launch')
      if (t >= launch.end) endStreamSoon(s, 'won')
      return
    }
    if (b.playtest) {
      b.playtest.sec += dt
      passes(s, b.playtest)
    }
    const now = s.clock.sec
    for (const f of FEATURE_IDS) {
      const t = b.features[f].trouble
      while (t.length > 0 && now - t[0]! > BUILD.troubleSec) t.shift()
    }
    tickArrival(s)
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
        tryPublish(s, !!a.loads)
        break
      case 'build/loaded': {
        const l = s.build.launch
        if (l?.loads === null) l.loads = hungUntil(l, s.clock.sec)
        break
      }
      case 'build/press': {
        const l = s.build.launch, { asks, waited } = l ? showAt(l, s.clock.sec) : { asks: null, waited: 0 }
        if (l && asks) l[asks] = waited
        break
      }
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
    if (titleUp(s)) s.build.arrival = null // one still waiting opens the next stream
    s.build.today.tierTo = s.build.tier
    feed(s)
  },
}

function refuse(s: GameState, why: string): void {
  emit(s, { type: 'build/refused', why })
}

/** The audience reads the build's progress, the build it sees and whether it is being played (stream.md 3). */
function feed(s: GameState): void {
  const b = s.build
  const i = s.audience.inputs
  const progress = b.points / TOTAL_POINTS
  const tier = shownTier(s)
  const playtesting = b.playtest !== null
  const held = b.launch !== null || readyShown(s) || endingOn(s) || !!ceremony(s)?.goalReached
  if (i.progress !== progress || i.tier !== tier || i.playtesting !== playtesting || i.held !== held)
    feedAudience(s, { progress, tier, playtesting, held })
}

// ---------- features ----------

const bandOf = (f: FeatureId): number => FEATURES[f].tier
const bandNeed = (band: number): number =>
  FEATURE_IDS.filter((f) => bandOf(f) === band).reduce((a, f) => a + FEATURES[f].points, 0)
const bandDone = (s: GameState, band: number): number =>
  FEATURE_IDS.filter((f) => bandOf(f) === band).reduce((a, f) => a + s.build.features[f].done, 0)

/** A band's features open when the band before it is half built; the first band from the start. */
export function featureOpen(s: GameState, f: FeatureId): boolean {
  const band = bandOf(f)
  return band <= 1 || bandDone(s, band - 1) >= BUILD.openAt * bandNeed(band - 1)
}

/** A car game's feature, once the car games are deleted: nothing about it counts any more. */
export const gone = (s: GameState, f: FeatureId): boolean => s.build.tier >= PIVOT && FEATURES[f].tier < PIVOT

export const complete = (s: GameState, f: FeatureId): boolean => s.build.features[f].done >= FEATURES[f].points

/** Open features still being built, in band order: what a terminal can take a ticket on. */
export function openFeatures(s: GameState): FeatureId[] {
  return FEATURE_IDS.filter((f) => featureOpen(s, f) && !complete(s, f))
}

/**
 * The feature a terminal takes next: of the open ones the fewest other terminals are on (`taken`, one entry for each of
 * them), one of the department's if it can. Null when every feature is built.
 */
export function nextFeature(s: GameState, dept: Department | null, taken: readonly FeatureId[] = []): FeatureId | null {
  const open = openFeatures(s)
  const on = (f: FeatureId): number => taken.filter((x) => x === f).length
  const least = Math.min(...open.map(on))
  const free = open.filter((f) => on(f) === least)
  return free.find((f) => FEATURES[f].department === dept) ?? free[0] ?? null
}

/** Polish 0..1: the points-weighted mean of the work that built it. */
export function polishOf(s: GameState, f: FeatureId): number {
  const x = s.build.features[f]
  return x.done > 0 ? x.polishSum / x.done : 0
}

/** He has reported two in this run: nobody has to tell him any more what a bug is, and which key it is. */
export const knowsBugs = (s: GameState): boolean => s.build.run.bugs + (s.build.playtest?.filed.length ?? 0) >= 2

export const bugsOf = (s: GameState, f: FeatureId, status: BugStatus): BugId[] =>
  BUGS_OF[f].filter((b) => s.build.bugs[b] === status)

/** The register a feature's prompts are written at: its trouble in the last 120 s, or praise. */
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

// ---------- what Claude does to the build ----------

/**
 * Build points reach the project. Points past a feature's need spill into the next open feature of its department,
 * else the next open feature. `risk` is the expected hidden bugs this work brings, spread with the
 * points. Returns where the points went; points past 10,000 go nowhere.
 */
export function landPoints(
  s: GameState,
  feature: FeatureId,
  points: number,
  polish: number,
  risk = 0,
  term?: number, // the terminal that made them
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
    emit(s, { type: 'build/landed', feature: target, points: take, ...(term !== undefined && { term }) })
    left -= take
    at = target
  }
  b.points = madeSoFar(s)
  b.today.points += points - left
  if (b.points > 0) ensureProject(s)
  const tier = tierAt(b.points)
  if (tier > b.tier) tierUp(s, tier)
  feed(s)
  return out
}

const madeSoFar = (s: GameState): number => FEATURE_IDS.reduce((a, f) => a + s.build.features[f].done, 0)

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
 * that is not, else one that was fixed comes back. A feature with every bug on gets no worse, and none comes that another
 * would hide. Returns the bug, if any.
 */
export function addBug(s: GameState, f: FeatureId, kind: 'logic' | 'feel'): BugId | null {
  if (gone(s, f)) return null
  const on = (b: BugId): boolean => s.build.bugs[b] === 'hidden' || s.build.bugs[b] === 'known'
  const couldShow = (b: BugId): boolean => !RIVALS.some((pair) => pair.includes(b) && pair.some((x) => x !== b && on(x)))
  const absent = bugsOf(s, f, 'absent').filter(couldShow)
  const ofKind = absent.filter((b) => BUGS[b].kind === kind)
  const fresh = ofKind.length > 0 ? ofKind : absent
  if (fresh.length > 0) {
    const bug = pick(s, fresh)
    setBug(s, bug, 'hidden')
    return bug
  }
  const fixed = bugsOf(s, f, 'fixed').filter(couldShow)
  if (fixed.length === 0) return null
  const bug = pick(s, fixed)
  setBug(s, bug, 'hidden')
  if (!s.build.back.includes(bug)) s.build.back.push(bug)
  return bug
}

/** Found bugs become known: a fix job takes them first. Each one found takes one off the feature's risk. */
function file(s: GameState, bugs: readonly BugId[]): void {
  for (const bug of bugs) {
    if (s.build.bugs[bug] !== 'hidden') continue
    setBug(s, bug, 'known')
    const f = BUGS[bug].feature
    s.build.features[f].riskEst = Math.max(0, s.build.features[f].riskEst - 1)
    s.build.today.filed++
    s.build.run.bugs++
    noteTrouble(s, f)
  }
}

/**
 * Claude fixes the feature's known bugs first: each fix holds 90%, else the bug is hidden again and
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

/**
 * "new idea. delete everything." The mouse gets a cheese and the car games go, with every open bug in them: the cleanest
 * code is deleted code. A playtest of one ends there, mid-drive: there is no game under it any more, nothing in it to
 * file. What was still to build of them counts as built, so the project's points still add up to all of them. Returns
 * how many bugs went.
 */
export function deleteCarGames(s: GameState): number {
  const b = s.build
  let closed = 0
  for (const f of CAR_FEATURES) {
    b.features[f] = { ...freshFeature(), done: FEATURES[f].points }
    for (const bug of BUGS_OF[f]) {
      if (b.bugs[bug] === 'hidden' || b.bugs[bug] === 'known') closed++
      if (b.bugs[bug] !== 'absent') b.bugs[bug] = 'fixed'
    }
  }
  b.back = b.back.filter((x) => !gone(s, BUGS[x].feature))
  b.playtest = null
  b.points = madeSoFar(s)
  return closed
}

function tierUp(s: GameState, tier: Tier): void {
  const b = s.build
  const pivot = b.tier < PIVOT && tier >= PIVOT
  const playing = b.playtest !== null
  const from = shownTier(s)
  b.arrival = { tier, from, closed: b.arrival?.closed ?? 0, at: null }
  b.tier = tier
  b.stood = null
  b.today.tierTo = tier
  emit(s, { type: 'build/tier', tier })
  if (pivot) {
    const closed = deleteCarGames(s)
    b.arrival.closed = closed
    b.today.fixed += closed
    b.today.deleted = closed
    // The game went from under his hands: he sees at once what became of it.
    if (playing) reveal(s, b.arrival)
  }
}

/**
 * A game he has played to its goal shows its ending, and he has nothing to press or to say: nobody leaves, and chat has never been so awake. The finale of
 * the last game had emptied the house, from 73,000 to 60,000 (a newcomer, 2026-12-29).
 */
export const endingOn = (s: GameState): boolean => {
  const at = s.build.playtest?.goalAt
  return at !== undefined && s.clock.sec - at < BUILD.endingSec && robloxOnAir(s)
}
const robloxOnAir = (s: GameState): boolean => (onAir(s.desk).panes.roblox ?? 0) > 0 && s.audience.share.roblox > 0

/** The project exists once any work has landed: the Roblox window shows its Baseplate from then on. */
export function ensureProject(s: GameState): void {
  if (hasPane(s.desk, 'roblox')) return
  addPane(s, 'roblox')
  emit(s, { type: 'build/window' })
}

// ---------- playtests ----------

/** Every bug a playtest switches on: the unfixed ones of the features the current tier's build has. */
export function unfixedBugs(s: GameState): BugId[] {
  const on = BUG_IDS.filter((b) => s.build.bugs[b] === 'hidden' || s.build.bugs[b] === 'known')
  return bugsThatCanShow(s.build.tier, on)
}

/** Publish is behind him: the show is over, and nothing is left of a playtest, a title or a stamp. */
export function goesOnBuilt(s: GameState): void {
  Object.assign(s.build, { launch: null, playtest: null, arrival: null, lastTest: null, stood: null, opened: s.build.tier } satisfies Partial<BuildState>)
}

/** The finished game, once it is out: he simply plays it, for as long as he likes. */
function playFinished(s: GameState): void {
  const b = s.build
  const seed = randInt(s, 1, 2_000_000_000)
  b.playtest = { tier: FINISHED_TIER, seed, bugs: [], known: [], sec: 0, moments: 0, returned: [], showed: [], filed: [], kept: null }
  b.today.playtests++
  emit(s, { type: 'build/playtest', tier: FINISHED_TIER, seed, bugs: [] })
  feed(s)
}

function startPlaytest(s: GameState): void {
  const b = s.build
  if (b.playtest) return refuse(s, 'Already playing.')
  if (afterwards(s)) return playFinished(s)
  // A new build was waiting for its title: that comes first, and Play once more starts it.
  if (b.arrival && b.arrival.at === null) return reveal(s, b.arrival)
  b.arrival = null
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
    // The first look at a build: bigger the more polished its features are.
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
  mark: 1,
  beat: 1,
  nearMiss: 1,
  emptyBaseplate: 1,
  fall: -1,
  act: 1,
  save: 1,
  thunk: 1,
  hat: 1,
  place: 1,
  wow: 1,
  memory: 1,
  stands: 1,
  bell: 1,
}

function playtestMoment(s: GameState, m: DriveMoment): void {
  const pt = s.build.playtest!
  pt.moments++
  if (m.kind === 'mark') {
    pt.marks = (pt.marks ?? 0) + 1
    return
  }
  if (m.kind === 'beat') {
    pt.beat = { beat: m.beat, at: s.clock.sec }
    return
  }
  if (m.kind === 'stands') {
    if (afterwards(s)) standsAt(s, m.at, m.got)
    return
  }
  if (m.kind === 'memory') {
    s.build.memory[buildOfTier(pt.tier).id] = m.memory
    return
  }
  if (m.kind === 'gag' && !pt.showed.includes(m.bug)) pt.showed.push(m.bug)
  if (m.kind === 'filed' && !pt.filed.includes(m.bug)) pt.filed.push(m.bug)
  if (m.kind === 'goal' && pt.kept === null) {
    pt.goalAt = s.clock.sec
    const showed = new Set(pt.showed.map((x) => BUGS[x].feature))
    pt.kept = buildOfTier(pt.tier).features.filter((f) => !showed.has(f))
  }
  const size = clamp(m.weight, 1, 5)
  const about = m.kind === 'gag' || m.kind === 'filed' ? m.bug : m.kind === 'trick' ? m.name : m.kind === 'place' ? m.file : m.kind === 'act' || m.kind === 'fall' ? m.act : m.kind === 'bell' ? m.bell : undefined
  const n = m.kind === 'fall' ? m.metres : m.kind === 'trick' ? m.points : undefined
  if (m.kind === 'fall' && !afterwards(s)) s.build.run.fall = Math.max(s.build.run.fall, m.metres)
  if (m.kind === 'hat' && !s.build.hats.includes(m.hat)) s.build.hats.push(m.hat)
  if (m.kind === 'place' && pt.tier >= PIVOT && !afterwards(s)) s.build.stood = m.at
  const seen = openMoment(s, { kind: m.kind, valence: MOMENT_VALENCE[m.kind], size, source: 'roblox', about, n })
  // A fall is the show whatever he does about it: chat loves it at once, and his reaction comes on top.
  if (seen && m.kind === 'fall') bump(s, size, 'fell')
  if (seen && afterwards(s)) seenInGame(s, m)
  if (m.kind === 'gag') itsBack(s, m.bug)
}

/**
 * On the island each place he gets to, and each part of the climb, tests a feature: at once, and whatever comes after. The last there is to test in
 * the whole game is for the button on the top. (A newcomer had played the last game for a day and a half, got nowhere near the one place that
 * counted, and nothing said so: 2026-12-29.)
 */
function passes(s: GameState, pt: Playtest): void {
  const passed = pt.passed ?? []
  if (passed.length >= (pt.marks ?? 0) || pt.kept !== null || unstamped(s).length <= 1) return
  const showed = new Set(pt.showed.map((x) => BUGS[x].feature))
  const feature = stampable(s, pt.tier).find((f) => !showed.has(f))
  if (!feature) return
  pt.passed = [...passed, { feature, at: s.clock.sec }]
  stampOne(s, feature)
  openMoment(s, { kind: 'mark', valence: 1, size: 3, source: 'roblox' })
}

/** A bug whose fix did not hold shows again: "IT'S BACK". Said once per return. */
function itsBack(s: GameState, bug: BugId): void {
  const b = s.build
  if (!b.back.includes(bug)) return
  b.back = b.back.filter((x) => x !== bug)
  b.playtest?.returned.push(bug)
  openMoment(s, { kind: 'itsBack', valence: -1, size: 3, source: 'roblox' })
}

/**
 * The features of a build a clean goal stamps now: complete, not stamped yet, nothing filed (known) on them. The rule
 * fileReport stamps by; the Roblox window hands it to the drive while it runs (playtestInput, BuildView stampable).
 */
export function stampable(s: GameState, tier: Tier): FeatureId[] {
  return buildOfTier(tier).features.filter(
    (f) => complete(s, f) && bugsOf(s, f, 'known').length === 0 && !s.build.features[f].stamped,
  )
}

/** What the Roblox window starts the drive of a playtest with: its build, seed and bugs, and what a goal stamps now. */
export function playtestInput(s: GameState, pt: Playtest): PlaytestInput {
  return { tier: pt.tier, seed: pt.seed, bugs: pt.bugs, known: pt.known, stampable: stampable(s, pt.tier), ...carried(s, pt.tier) }
}

/** How many of him stand in the game, by how often Claude has put himself in (agents/own.ts `guy`). */
const UNASKED = [0, 1, 3, 5] as const

/** Eight of those who typed last: somebody has to stand at the finish line. */
function inChat(s: GameState): string[] {
  const names = s.chat.log.flatMap((l) => (l.kind === 'msg' && l.paint !== 'guest' ? [l.from] : []))
  return [...new Set(names.reverse())].slice(0, 8)
}

/** How often he has reached a small game's goal: each time there is an update of it. The two that are the island have no rounds. */
export const roundOf = (s: GameState, tier: Tier): number => (onWorld(tier) && tier <= PIVOT ? (s.build.reached[tier] ?? 0) : 0)

/**
 * What the run brings into its game: which round it is; and on the island his hats, where he goes on, and which places are in
 * colour. MOUSE GAME (1) begins grey, each feature tested paints one place more, and 1.0 has them all.
 */
export function carried(s: GameState, tier: Tier): Carried {
  const { reached, hats, stood, features } = s.build
  if (afterwards(s)) {
    // Nobody stands in it whom he has not asked for, and all of it is painted.
    const own = { level: reached[tier] ?? 0, memory: s.build.memory[buildOfTier(tier).id], names: inChat(s), hats: [...hats], at: stoodIn(s, tier)?.at ?? null }
    return { ...own, finish: Object.fromEntries([...ISLAND, 'ring'].map((place) => [place, 1])) }
  }
  const every = { level: reached[tier] ?? 0, memory: s.build.memory[buildOfTier(tier).id], names: inChat(s), unasked: UNASKED[Math.min(s.agents.guys, UNASKED.length - 1)] }
  if (tier < PIVOT) return every
  // It is the same island: 1.0 knows where he has been in the beta.
  every.memory ??= s.build.memory[buildOfTier((tier - 1) as Tier).id]
  const n = tier === TIERS.at(-1)!.tier ? ISLAND.length : MOUSE_FEATURES.filter((f) => features[f].stamped).length
  const finish = Object.fromEntries(ISLAND.map((place, i) => [place, i < n ? 1 : 0]))
  return { ...every, hats: [...hats], at: stood, finish: { ...finish, ring: Math.min(1, n / ISLAND.length) } }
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
    falls: 0,
    longestFall: 0,
    bugs: pt.bugs.map((id) => ({ id, sightings: pt.showed.includes(id) ? 1 : 0, found: pt.filed.includes(id) })),
    moments: [],
  }
}

function stampOne(s: GameState, f: FeatureId): void {
  const b = s.build, x = b.features[f]
  x.stamped = true
  x.praisedAt = s.clock.sec
  x.trouble = []
  b.today.stamped++
  const polish = polishOf(s, f)
  const fire = polish >= BUILD.fireAt && chance(s, polish * polish) // "this is actually fire"
  if (fire) openMoment(s, { kind: 'fire', valence: 1, size: 3, source: 'roblox' })
  else if (polish < BUILD.slopUnder) openMoment(s, { kind: 'slop', valence: -1, size: 2, source: 'roblox' })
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
  for (const f of stamped) stampOne(s, f)
  b.lastTest = {
    tier: pt.tier,
    ended,
    heldBy: r.heldBy,
    goalReached: r.goalReached,
    goalSec: r.goalSec,
    seconds: r.seconds,
    progress: { ...r.progress },
    distance: r.distance,
    falls: r.falls,
    longestFall: r.longestFall,
    found,
    missed: showed.filter((x) => !x.found).map((x) => x.id),
    stamped: [...(pt.passed ?? []).map((x) => x.feature), ...stamped],
    back,
    ships: stamped.length > 0 && publishable(s),
    ...(ended === 'quit' && b.arrival?.at === null && { next: b.arrival.tier }),
    day: s.clock.day,
    at: s.clock.sec,
  }
  emit(s, { type: 'build/report', found, stamped, back, ended })
  if (afterwards(s)) {
    if (r.goalReached) {
      b.reached[pt.tier] = (b.reached[pt.tier] ?? 0) + 1
      startsOver(s)
    }
    return feed(s)
  }
  const first = r.goalReached && !b.reached[pt.tier]
  if (r.goalReached) {
    b.reached[pt.tier] = (b.reached[pt.tier] ?? 0) + 1
    if (pt.tier >= PIVOT) b.stood = null
    if (onWorld(pt.tier)) newRound(s)
  }
  if ((first || b.lastTest.ships) && robloxOnAir(s)) light(s, 'happy', 'finish')
  feed(s)
}

// ---------- publishing ----------

/** The published game's features without a clean stamp: what stands between the project and publishing, besides points. */
export const unstamped = (s: GameState): FeatureId[] => MOUSE_FEATURES.filter((f) => !s.build.features[f].stamped)

/** What stands between the build and publishing, in words: "1 feature still needs a clean playtest". */
export const stillNeed = (left: number): string =>
  left === 1 ? '1 feature still needs a clean playtest' : `${left} features still need a clean playtest`

/** Not out yet, every build point, and a clean playtest stamp on every feature of the mouse game; or it would be so with `these` stamped too. */
export const publishable = (s: GameState, these: readonly FeatureId[] = []): boolean =>
  !afterwards(s) && s.build.launch === null && s.build.points >= TOTAL_POINTS && unstamped(s).every((f) => these.includes(f))

/** Publish stands on the stream, alone in its window: nothing asks for anything else now, and nobody leaves. */
export const readyShown = (s: GameState): boolean =>
  publishable(s) && s.build.playtest === null && s.build.arrival === null && ceremony(s) === null && robloxOnAir(s)

/** The second P. The score is this moment, whatever the clock does during the show. */
function tryPublish(s: GameState, loads: boolean): void {
  const b = s.build
  if (b.launch || afterwards(s)) return
  if (b.points < TOTAL_POINTS) return refuse(s, `VIBESLOP is ${Math.floor((100 * b.points) / TOTAL_POINTS)}% built.`)
  const left = unstamped(s).length
  if (left > 0) return refuse(s, `${stillNeed(left)}.`)
  const viewers = Math.round(s.audience.viewers)
  b.launch = { at: s.clock.sec, viewers, ...comesOf(viewers), take: null, release: null, ...(loads && { loads: null }) }
  b.playtest = null
  b.arrival = null
  takeScore(s)
  feed(s)
  emit(s, { type: 'build/published' })
}

// ---------- for fixtures ----------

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
  b.points = madeSoFar(s)
  b.tier = tierAt(b.points)
  b.opened = b.tier
  if (b.tier >= PIVOT) deleteCarGames(s)
  b.today.tierTo = b.tier
  if (b.points > 0 && !hasPane(s.desk, 'roblox')) addPane(s, 'roblox') // as if it had been there for days: no news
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
