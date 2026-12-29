// Claude at work: one prompt is a job of three passes, each landing its points on the build as it ends, with wrong
// turns the player can steer, permission prompts that stop it, and money billed by the second. index.ts turns the
// player's actions into these calls.
import { FEATURES, FEATURE_IDS, PIVOT, TIERS } from '../../../builds'
import type { BugId, FeatureId } from '../../../builds'
import {
  ALLOW_REPLIES,
  BACK_UP,
  CRASHES,
  DENY_REPLIES,
  EVENT_REPLIES,
  FIXED_AGAIN,
  FIX_REPLIES,
  IDLE_QUESTIONS,
  MOMENTS,
  MONEY_BACK,
  OUT_OF_MONEY,
  PASS_LINE,
  PERMISSIONS,
  RECEIPT,
  RESTORED,
  RUNG_REPLIES,
  WORK_LINES,
  WRONG_TURNS,
} from '../../../content/coding'
import { HIS_PRICE, KEPT_BACK, NOT_ASKED } from '../../../content/allowed'
import type { MomentKind } from '../../../content/coding'
import { chance, pick, rand, randRange } from '../../rng'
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
  gone,
  landPoints,
  nextFeature,
  noteTrouble,
} from '../build'
import { onAir } from '../desk'
import { canAfford, charge } from '../money'
import { guestRush } from '../guests'
import { light } from '../lights'
import { came, handsFull, handsOnGame, roomFor } from '../senses'
import { goesOn, mayTrust, slip, tickOwn, trust } from './own'
import { AGENTS } from './tuning'
import type { Job, Pass, Queued, Rung, Scene, Terminal, Turn } from './types'
import {
  askAbout,
  askLine,
  featureVars,
  fill,
  finished,
  fresh,
  heard,
  justSaid,
  mergeLine,
  money,
  plainEdit,
  print,
  say,
  suggest,
  turnAbout,
  unsaid,
  workKind,
} from './words'

const T = AGENTS

export const termOf = (s: GameState, id: number): Terminal | undefined => s.agents.terminals.find((t) => t.id === id)

/** Terminals with a job. */
export const working = (s: GameState): number => s.agents.terminals.filter((t) => t.job).length

/** Work seconds a real second: Fast's speed in Fast, and in either while a guest's rush lasts (guests guestRush()). */
export const speedOf = (s: GameState): number => (s.agents.fast || guestRush(s) ? T.fastSpeed : 1)

/**
 * A prompt sent while a guest is on call lands stronger than any other (AGENTS.guestPower): the guest is in chat talking
 * about your game and your prompts, and what you send is the better for it. (user, 2026-12-15) "everyone is very
 * interested in vibe coding while that event is active."
 */
export const guestBrief = (s: GameState, power: number): number =>
  guestRush(s) ? T.guestPower : power

/** Dollars a second one working terminal burns: Fast costs more, and no more than Regular while a guest's rush lasts. */
export const burnRate = (s: GameState, fast = s.agents.fast): number =>
  T.costPerSec * (fast && !guestRush(s) ? T.fastCost : 1)

/** What a job needs in hand to start now. */
export const startCost = (s: GameState): number => burnRate(s) * T.startGuardSec

/** Real seconds until the job stops at this speed: its end, or its permission prompt if that comes first and he asks. */
function untilStop(s: GameState, t: Terminal, job: Job): number {
  const ask = job.pass.ask
  // One that waits for his hands (roomFor) stops nothing yet.
  const stop = !t.trust && ask?.state === 'coming' && ask.at > job.done ? Math.min(job.sec, ask.at) : job.sec
  return job.reread + Math.max(0, stop - job.done) / speedOf(s)
}

/** Real seconds of work the job has left at this speed, a slam's re-read included. */
export const jobLeft = (s: GameState, job: Job): number => job.reread + (job.sec - job.done) / speedOf(s)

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
 * A moment of Claude's: seen only while that terminal is on stream (it holds enough of it), or always for a
 * notification. Chat picks its lines from the `agents/moment` event. A script gives him something to type.
 */
export function agentMoment(
  s: GameState,
  t: Terminal | null,
  kind: MomentKind,
  valence: 1 | -1,
  size: number,
  script?: 'broke' | 'pause',
  about?: string,
): void {
  let seen = false
  if (t) {
    const shown = (onAir(s.desk).panes[`term:${t.id}`] ?? 0) > 0
    const minShare = AUDIENCE.agentMinShare
    seen = shown && openMoment(s, { kind, valence, size, source: 'terminal', minShare, about })
  } else seen = openMoment(s, { kind, valence, size })
  emit(s, { type: 'agents/moment', kind, term: t?.id ?? null, seen })
  if (script && t) t.script = { id: script, t: 0, beat: 0 }
}

/** The terminal goes down, or Claude shows off: the scene has it for AGENTS.sceneSec, and the light behind the game says how to feel. */
function play(s: GameState, t: Terminal, kind: Scene['kind']): boolean {
  const a = s.agents
  if (s.clock.phase !== 'live' || s.clock.sec < a.sceneFrom) return false
  // He plays his own game: a light for what Claude does beside it would lie over that, and his grown face over its ending.
  if (handsOnGame(s) === 'roblox') return false
  a.sceneFrom = s.clock.sec + T.sceneGapSec
  const crash = kind === 'crash'
  // Each of them once, before one comes again.
  const pick = crash ? CRASHES.indexOf(fresh(s, CRASHES, (c) => c.head)) : 0
  t.scene = { kind, pick, left: T.sceneSec }
  agentMoment(s, t, kind, crash ? -1 : 1, 4, undefined, String(pick))
  // On stream or not: they always see his face. But what they see on the stream comes first: the machine shouted LEGENDARY, and he was to be furious (2026-12-29).
  if (!s.lights.on || (onAir(s.desk).panes[`term:${t.id}`] ?? 0) > 0) light(s, crash ? 'angry' : 'happy', kind)
  return true
}

/** What a moment gives him to type, as its time comes: once a run. */
function playScript(s: GameState, t: Terminal, dt: number): void {
  const sc = t.script
  if (!sc) return
  const m = MOMENTS.find((x) => x.kind === sc.id)
  if (!m) return void (t.script = null)
  sc.t += dt
  while (sc.beat < m.beats.length && m.beats[sc.beat]!.t <= sc.t) {
    const { text } = m.beats[sc.beat++]!
    if (t.prompt.at > 0 || t.prompt.kind === 'steer' || !unsaid(s, text)) continue
    heard(s, text)
    t.prompt = { text, kind: 'event', rung: 'calm', feature: t.prompt.feature, at: 0 }
  }
  if (sc.beat >= m.beats.length) t.script = null
}

// ---------- tickets and prompts ----------

/**
 * The car games were just deleted under the terminals, or a save knows a feature or a wrong turn this version has not:
 * whoever was on one goes on with what there is. A wrong turn of it and its steer go with it, and so does a suggestion
 * about it, but not one the player is typing: that is sent for the next ticket as it stands.
 */
export function leaveGone(s: GameState): void {
  const off = (f: FeatureId | null): f is FeatureId => f !== null && (!FEATURES[f] || gone(s, f))
  for (const t of s.agents.terminals) {
    const turn = t.job?.pass.turn
    if (t.job && turn && (off(t.job.feature) || (turn.state !== 'coming' && !rowOf(turn)))) t.job.pass.turn = null
    if (t.job && off(t.job.feature)) {
      const next = nextFor(s, t)
      if (next) t.job.feature = next
      else t.job = null
    }
    if (off(t.feature)) t.feature = t.job?.feature ?? null
    if (t.next && off(t.next.feature)) t.next = null
    if (!showingTurn(t.job)) promptBack(s, t)
    if (!off(t.prompt.feature)) continue
    if (t.prompt.at > 0) t.prompt.feature = ticketFor(s, t)
    else resuggest(s, t)
  }
}

/** What a terminal at work goes on with when its feature is over: its department's first, and nobody else's. */
function nextFor(s: GameState, t: Terminal): FeatureId | null {
  const others = s.agents.terminals.flatMap((o) => (o !== t && o.job ? [o.job.feature] : []))
  return nextFeature(s, FEATURES[t.job!.feature]?.department ?? null, others)
}

const needsWork = (s: GameState, f: FeatureId): boolean =>
  (featureOpen(s, f) && !complete(s, f)) || bugsOf(s, f, 'known').length > 0

/**
 * What the terminal's next job works on: a bug he has found (its own feature's first, then its department's: they stand
 * between a feature and its stamp), else what it was on while that needs work, else open work of its department, then
 * anywhere; features other terminals are on, or whose prompts are about, come last.
 */
export function ticketFor(s: GameState, t: Terminal): FeatureId | null {
  const taken = s.agents.terminals.flatMap((o) => (o === t ? [] : (o.job?.feature ?? o.prompt.feature ?? [])))
  const own = t.feature !== null && needsWork(s, t.feature) ? t.feature : null
  const dept = t.feature ? FEATURES[t.feature].department : null
  const buggy = FEATURE_IDS.filter((f) => bugsOf(s, f, 'known').length > 0)
  if (own && buggy.includes(own)) return own
  const free = (list: FeatureId[]) => list.filter((f) => !taken.includes(f))
  const ofDept = (list: FeatureId[]) => list.filter((f) => FEATURES[f].department === dept)
  // What he has found broken comes before what is not finished: he has just seen it, and so has chat.
  return free(ofDept(buggy))[0] ?? free(buggy)[0] ?? own ?? nextFeature(s, dept, taken) ?? buggy[0] ?? null
}

/** What Enter starts: what the prompt on the screen is about, while that needs work, else the ticket. */
export const nextUp = (s: GameState, t: Terminal): FeatureId | null =>
  t.prompt.feature && needsWork(s, t.prompt.feature) ? t.prompt.feature : ticketFor(s, t)

/** A fresh suggestion for the terminal's next prompt. */
export function resuggest(s: GameState, t: Terminal): void {
  t.prompt = suggest(s, t, ticketFor(s, t))
  t.event = null
}

/**
 * While nothing is typed, the suggestion follows the ticket to a bug just filed, or on once its own feature needs no more
 * work. Anything else leaves it be: it changed twice while a tester read it (2026-12-28).
 */
function freshenPrompt(s: GameState, t: Terminal): void {
  const p = t.prompt
  if (p.at > 0 || p.kind === 'steer' || p.kind === 'event') return
  const f = ticketFor(s, t)
  const fix = f !== null && bugsOf(s, f, 'known').length > 0
  const about = p.feature
  const stands = f === null || about === null ? f === about : p.kind === 'fix' ? bugsOf(s, about, 'known').length > 0 : !fix && needsWork(s, about)
  if (!stands) resuggest(s, t)
}

// ---------- starting a job ----------

export interface JobOrder {
  feature: FeatureId
  power: number
  rung: Rung // the player's prompt was written at this rung: Claude answers it in kind
  kickoff: boolean // the run's first prompt: the workspace is made
  own?: boolean // nobody typed it
}

/** The balance and credit cover the first seconds of a job. */
export const canStart = (s: GameState): boolean => canAfford(s, startCost(s), 'tokens')

/** Whether a terminal's next start is one the balance and credit can pay. */
const startPaid = (s: GameState, t: Terminal): boolean => ticketFor(s, t) !== null && canStart(s)

/**
 * Code at work, which is what chat watches when a terminal is on stream: a job is, unless it is on hold for money,
 * PAUSE IT stops it, or it stopped at a permission prompt nobody has answered for AUDIENCE.codeGraceSec (one being
 * answered is code; one left alone shows nothing happen). (user, 2026-12-19) "you do have to play deadwatch to build up
 * a critical audience again".
 */
export const codeAtWork = (s: GameState): boolean =>
  !s.agents.paused &&
  s.agents.terminals.some(({ job }) => {
    if (!job || job.held) return false
    const ask = job.pass.ask
    return !(ask?.state === 'asking' && ask.waited > AUDIENCE.codeGraceSec)
  })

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

/** What to do with no money: Deadwatch costs nothing. */
const BROKE_WAY_BACK = 'Deadwatch is free: play it on stream while the money comes back.'

/** Why the balance turns a start down, and what would start it, as Claude says it; `short` stands over the prompt. */
function cannotStart(s: GameState, need: number): { line: string; short: string } {
  const have = s.money.balance + s.money.credit
  const regular = burnRate(s, false) * T.startGuardSec
  const saves = regular < need && regular <= have // in a guest's rush Fast costs what Regular does
  const head = `${s.agents.fast ? 'Fast' : 'A prompt'} needs ${money(need)} to start; you have ${money(have)}.`
  const then = saves ? `Regular starts it for ${money(regular)}.` : BROKE_WAY_BACK
  return { line: `${head} ${then}`, short: `Needs ${money(need)}, you have ${money(have)}` }
}

/** Start a job on an idle terminal. False (and a line saying why) when the balance cannot cover its first seconds. */
export function startJob(s: GameState, t: Terminal, o: JobOrder): boolean {
  if (!canStart(s)) {
    const need = startCost(s)
    const why = cannotStart(s, need)
    print(t, why.line, 'error')
    emit(s, { type: 'agents/refused', term: t.id, why: why.short, cost: need })
    return false
  }
  const { pass, sec } = rollPass(s, t, o, 0, T.jobSec)
  t.job = {
    id: s.nextId++,
    feature: o.feature,
    power: o.power,
    sec,
    done: 0,
    pass,
    held: false,
    reread: 0,
    points: 0,
    cost: 0,
    took: 0,
    steered: 0,
    messy: false,
    ...(o.own && { own: true }),
  }
  t.feature = o.feature
  t.idleSec = 0
  t.lineLeft = randRange(s.agents.dice, 0.6, 1.4)
  if (o.own) goesOn(s, t)
  else print(t, say(s, o.kickoff ? EVENT_REPLIES.kickoff : RUNG_REPLIES[o.rung], featureVars(o.feature)), 'reply')
  return true
}

/**
 * With his job done, a Claude who need not ask begins the next by himself while your hands are elsewhere: whoever played two games
 * for two minutes came back to three sleeping ones (sheet `allow`, 2026-12-29). He only does it with the money for all of it in
 * hand, over what the others have still to do, so that nobody comes back to a job on hold.
 */
function goOn(s: GameState, t: Terminal): void {
  const a = s.agents
  if (!t.trust || t.scene || a.paused) return
  const here = s.desk.focus === `term:${t.id}`
  const since = here ? Math.max(t.trust.at, a.lastKeyAt) : t.trust.at
  if (Math.min(t.idleSec, s.clock.sec - since) < (here ? T.goOnHereSec : T.goOnSec)) return
  // One after the other, so that each can be read.
  if (a.terminals.some((o) => o.job?.own && o.job.took < T.goOnSec)) return
  const feature = nextUp(s, t)
  if (!feature) return
  const left = a.terminals.reduce((sec, o) => sec + (o.job ? jobLeft(s, o.job) : 0), T.jobSec / speedOf(s))
  const need = left * burnRate(s)
  if (canAfford(s, need, 'tokens')) startJob(s, t, { feature, power: T.goOnPower, rung: 'calm', kickoff: false, own: true })
  else if (!justSaid(s, KEPT_BACK, T.keptBackSec)) print(t, say(s, KEPT_BACK, { need: money(need) }), 'reply')
}

/** You have typed something after all: what he has made by himself lands as far as it is, and he is free. */
export function breakOff(s: GameState, t: Terminal): void {
  const job = t.job!
  job.pass.to = Math.max(job.pass.fixSec, job.done)
  landPass(s, t, job)
  t.job = null
}

/**
 * What a pass rolls as it begins, `from` work seconds into a job of `sec`: fixes first, a wrong turn, a permission
 * prompt. From the day a prompt has the third button each Claude asks something early in his first pass of the day: on one day the
 * button first stood there at 5:15 PM (2026-12-29). With the whole game built there is nothing to build after the fixes, so the job ends with them, and has no
 * wrong turn and no prompt (its wrong turns brought bugs back while the player was stamping the last features).
 */
function rollPass(
  s: GameState,
  t: Terminal,
  o: { feature: FeatureId },
  from: number,
  sec: number,
): { pass: Pass; sec: number } {
  const known = bugsOf(s, o.feature, 'known').length
  const fixing = known * T.fixSec
  const fixOnly = s.build.points >= TOTAL_POINTS
  if (fixOnly) sec = from + Math.max(Math.min(T.passSec, fixing), from > 0 ? 0 : T.fixOnlySec)
  const to = Math.min(sec, from + T.passSec)
  const pass: Pass = { from, to, fixSec: Math.min(to, from + fixing), fixed: known === 0, turn: null, ask: null, exploded: false }
  if (fixOnly) return { pass, sec }
  if (chance(s, T.turnChance))
    pass.turn = { id: '', at: Math.min(pass.fixSec + T.turnAt, to - 0.5), state: 'coming', left: 0 }
  const asked = t.askedOn === s.clock.day
  const first = !asked && !t.trust && mayTrust(s)
  if (pass.fixSec < to - 4 && chance(s, first ? 1 : asked && mayTrust(s) ? T.askAgainChance : T.askChance)) {
    const risky = chance(s, T.riskyShare)
    pass.ask = { at: randRange(s, pass.fixSec + 2, Math.min(to - 2, first ? pass.fixSec + T.firstAskSec : Infinity)), command: '', risky, state: 'coming', waited: 0 }
  }
  return { pass, sec }
}

// ---------- the player's hands on a running job ----------

/** The wrong turn the prompt line is offering a steer for. */
export function showingTurn(job: Job | null): Turn | null {
  const turn = job?.pass.turn
  return turn?.state === 'showing' ? turn : null
}

/** A wrong turn's words. A save can hold one these words no longer have: leaveGone lets it go as the save is read. */
const rowOf = (turn: Turn) => WRONG_TURNS.find((w) => w.id === turn.id)!

/** A steer sent in time: the pass loses a tenth instead of half. */
export function steer(s: GameState, t: Terminal): void {
  const job = t.job!
  const turn = showingTurn(job)!
  turn.state = 'steered'
  job.steered++
  s.agents.today.steers++
  print(t, rowOf(turn).steered, 'reply')
  agentMoment(s, t, 'steer', 1, 2)
  promptBack(s, t)
}

/** After a wrong turn is steered, lands or is gone, the line gives back what the steer took over. */
function promptBack(s: GameState, t: Terminal): void {
  if (t.prompt.kind !== 'steer') return
  if (t.saved) t.prompt = t.saved
  else resuggest(s, t)
  t.saved = null
}

function showTurn(s: GameState, t: Terminal, job: Job, turn: Turn): void {
  turn.state = 'showing'
  turn.left = T.steerSec
  const row = turnAbout(s, job.feature)
  turn.id = row.id
  print(t, row.turn, 'warn')
  for (const f of row.follow) print(t, f, workKind(f))
  t.saved = t.prompt
  t.prompt = { text: row.steer, kind: 'steer', rung: 'caps', feature: job.feature, at: 0 }
}

function landTurn(s: GameState, t: Terminal, job: Job): void {
  const turn = showingTurn(job)
  if (!turn) return
  turn.state = 'landed'
  print(t, rowOf(turn).landed, 'warn')
  noteTrouble(s, job.feature)
  promptBack(s, t)
  job.messy = true
  if (chance(s, T.crashChance)) play(s, t, 'crash')
}

/** Yes or no to the permission prompt, or a yes to all of them till midnight (`always`, where the prompt has that button). */
export function answer(s: GameState, t: Terminal, allow: boolean, always = false): void {
  const job = t.job!
  const ask = job.pass.ask!
  ask.state = allow ? 'allowed' : 'denied'
  if (allow) s.agents.yes++
  if (allow && always && ask.third) {
    trust(s, t)
    agentMoment(s, t, 'trust', 1, 2)
  } else print(t, say(s, allow ? ALLOW_REPLIES : DENY_REPLIES), 'reply')
  if (allow && ask.risky && chance(s, T.explodeChance)) explode(s, t, job)
  else if (!allow && !ask.risky && chance(s, T.denyBug)) addBug(s, job.feature, 'logic')
}

/**
 * "Same again today", to his letter: all who had it yesterday. Whoever has asked his first question while you read that has his answer: he
 * said "Thank you" and stood there with it for two hours (2026-12-29).
 */
export function trustAgain(s: GameState): void {
  for (const t of s.agents.terminals) {
    if (t.trust || t.trustedOn !== s.clock.day - 1) continue
    if (t.job?.pass.ask?.state === 'asking') answer(s, t, true, true)
    else trust(s, t)
  }
}

/** Nobody has to be asked: he does it, and if it is risky it may go wrong. */
function unasked(s: GameState, t: Terminal, job: Job): void {
  const ask = job.pass.ask!
  ask.state = 'allowed'
  if (!ask.risky) return
  ask.command = askAbout(s, job.feature, true).command
  slip(s, t, fill(NOT_ASKED, { command: ask.command }))
  if (chance(s, T.ownExplodes)) explode(s, t, job)
}

function explode(s: GameState, t: Terminal, job: Job): void {
  const { command } = job.pass.ask!
  job.pass.exploded = true
  print(t, PERMISSIONS.find((q) => q.command === command)?.boom ?? 'It is gone. All of it.', 'warn')
  print(t, say(s, RESTORED), 'error')
  if (chance(s, T.explodeBug)) addBug(s, job.feature, 'feel')
  t.event = 'explosion'
  job.messy = true
  if (!play(s, t, 'crash')) agentMoment(s, t, 'explosion', -1, 4)
}

/** The seconds the next slam of this terminal re-reads: one more interrupt than it has, up to slamMax. */
export const nextSlamSec = (t: Terminal): number => Math.min(T.slamMax, t.interrupts + 1) * T.slamSec

/** A prompt on top of a running job that is not a steer: it re-reads from the top, burning, making nothing. */
export function slam(s: GameState, t: Terminal): void {
  const secs = nextSlamSec(t)
  t.interrupts = Math.min(T.slamMax, t.interrupts + 1)
  t.fade = T.slamFadeSec
  t.job!.reread += secs
  t.job!.messy = true
  s.agents.today.slams++
  print(t, say(s, EVENT_REPLIES.slam, { secs }), 'error')
  if (s.agents.fast) agentMoment(s, t, 'slam', -1, 1)
  resuggest(s, t)
}

// ---------- the tick ----------

/** One tick of every terminal: steer windows, permission prompts, billing, work and its lines. */
export function tickJobs(s: GameState, dt: number): void {
  const a = s.agents
  const full = handsFull(s)
  if (s.clock.sec - a.lastKeyAt <= T.typingSec) a.today.typingSec += dt
  const ready: { t: Terminal; job: Job }[] = []
  for (const t of a.terminals) {
    if (t.fade > 0 && (t.fade -= dt) <= 0 && t.interrupts > 0) {
      t.interrupts--
      t.fade = t.interrupts > 0 ? T.slamFadeSec : 0
    }
    playScript(s, t, dt)
    if (t.scene && (t.scene.left -= dt) <= 0) {
      if (t.scene.kind === 'crash') print(t, say(s, BACK_UP), 'reply')
      t.scene = null
    }
    if (t.scene?.kind === 'crash') continue // down: no work, no bill
    const job = t.job
    if (!job) {
      idle(s, t, dt)
      continue
    }
    if (a.paused) continue
    // Steer windows run in real seconds; a wrong turn nobody steers lands. While a game has both his hands Claude stands
    // where he turned, and nobody is late with an answer.
    const turn = showingTurn(job)
    if (turn && full) continue
    if (turn && (turn.left -= dt) <= 0) landTurn(s, t, job)
    if (job.pass.ask?.state === 'asking') job.pass.ask.waited += full ? 0 : dt
    else ready.push({ t, job })
  }
  // A job that ends, or reaches its permission prompt, within this tick bills only the part of the tick it used.
  const burn = burnRate(s)
  const costOf = (x: { t: Terminal; job: Job }): number => burn * Math.min(dt, untilStop(s, x.t, x.job))
  let on = ready.filter((x) => !x.job.held)
  const bill = (): number => on.reduce((sum, x) => sum + costOf(x), 0)
  const out = on.length > 0 && !canAfford(s, bill(), 'tokens')
  if (out) on = []
  // Jobs on hold for money go on one at a time, each once the balance carries it and what already burns for
  // AGENTS.resumeSec; till then what comes in stays in hand. (user, 2026-12-19) "you can pretty much always recover
  // your run"
  let burning = on.length
  for (const x of ready) {
    if (on.includes(x)) continue
    const resume = ++burning * burn * T.resumeSec
    if (!out && canAfford(s, resume, 'tokens')) on.push(x)
    else hold(s, x.t, x.job, resume)
  }
  const spent = bill()
  charge(s, spent, 'tokens')
  burned(s, spent, dt)
  for (const { t, job } of on) {
    if (job.held) print(t, say(s, MONEY_BACK), 'reply')
    job.held = false
    const cost = costOf({ t, job })
    job.cost += cost
    job.took += dt
    a.today.cost += cost
    if (job.reread > 0) job.reread = Math.max(0, job.reread - dt)
    else work(s, t, job, dt * speedOf(s))
    tickOwn(s, t, dt)
    if (job.took >= T.priceSec && job.took - dt < T.priceSec && unsaid(s, HIS_PRICE)) slip(s, t, say(s, [HIS_PRICE], { cost: T.costPerSec }))
    if (t.job === job && (t.lineLeft -= dt) <= 0) workingLine(s, t, job)
  }
}

/** Put a job on hold for money; `resume` is what the balance must reach for it to go on. */
function hold(s: GameState, t: Terminal, job: Job, resume: number): void {
  job.needs = resume
  if (job.held) return
  job.held = true
  // What it needs stands on its card, and changes with how many are before it: the line had gone on saying $6,480 under "Needs $4,320" (a newcomer, 2026-12-29).
  // The run's first says how to keep the money that comes in meanwhile, and the free way back.
  let line = say(s, OUT_OF_MONEY)
  if (unsaid(s, BROKE_WAY_BACK)) {
    if (burnRate(s) > burnRate(s, false)) line += ' Regular costs less.'
    line += ` PAUSE IT keeps what comes in. ${say(s, [BROKE_WAY_BACK])}`
  }
  print(t, line, 'error')
  // The first terminal to stall says it on stream: the guys are staring at you.
  if (!s.agents.terminals.some((o) => o !== t && o.job?.held)) agentMoment(s, t, 'broke', -1, 2, 'broke')
}

/** The top bar's burn, and the run's best whole minute of spend: beating it is a moment. */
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
  const was = t.idleSec
  t.idleSec += dt
  // And after a while something else: "Are you at the slot machine again?" had stood there from one evening to the next afternoon.
  const round = (sec: number): number => (sec < T.idleAskSec ? 0 : 1 + Math.floor((sec - T.idleAskSec) / T.idleAgainSec))
  const asks = round(t.idleSec) > round(was) && t.lines.length > 0
  if (asks) print(t, say(s, IDLE_QUESTIONS), 'ask')
  freshenPrompt(s, t)
  if (t.next) return goNext(s, t, t.next)
  goOn(s, t)
}

/** What he typed ahead is next, once one has seen what this job came to, and when the money is there for it. */
function goNext(s: GameState, t: Terminal, next: Queued): void {
  if (t.scene || s.agents.paused || t.idleSec < T.nextSec || !canStart(s)) return
  t.next = null
  const feature = needsWork(s, next.feature) ? next.feature : ticketFor(s, t)
  if (feature) startJob(s, t, { ...next, feature, kickoff: false })
}

/**
 * Claude's next line as he works. The feature's own lines come in their order, spread over all of its building, so each
 * is said once and the last as it is nearly done; between them stand plain edits. A wrong turn or a permission prompt on
 * the screen has the last word.
 */
function workingLine(s: GameState, t: Terminal, job: Job): void {
  const { dice } = s.agents
  const quick = speedOf(s) > 1 ? T.fastLines : 1
  t.lineLeft = randRange(dice, T.lineGap[0], T.lineGap[1]) / quick
  if (job.pass.ask?.state === 'asking' || showingTurn(job)) return
  const f = job.feature
  const lines = WORK_LINES[f]
  const left = lines.filter((x) => unsaid(s, x))
  // What should be said by the end of this pass, and how many times he speaks till then.
  const made = greenfield(s, T.pointsPerSec[s.build.tier]! * T.passSec)
  const then = Math.min(1, (s.build.features[f].done + made) / FEATURES[f].points)
  const due = left.length - lines.length * (1 - then)
  const beats = ((job.pass.to - job.done) / speedOf(s) / (T.lineGap[0] + T.lineGap[1])) * 2 * quick
  if (!chance(dice, due / Math.max(1, beats)) && plainEdit(s, t, f)) return
  if (left.length > 0) print(t, say(s, left.slice(0, 1)), workKind(left[0]!))
}

/** A finished feature is left alone: with nothing in it to fix, the job goes on with the next one. */
function moveOn(s: GameState, t: Terminal, job: Job): void {
  if (!complete(s, job.feature) || bugsOf(s, job.feature, 'known').length > 0) return
  const next = nextFor(s, t)
  if (!next) return
  finished(s, t, job.feature)
  job.feature = next
  t.feature = next
  // What he was about to say of the finished one is stale, unless he has begun to type it.
  if (t.prompt.at === 0 && t.prompt.kind !== 'steer' && t.prompt.kind !== 'event') resuggest(s, t)
}

/**
 * Work seconds go into the job: fixes, the wrong turn and the permission prompt as their time comes, and its passes. A turn
 * or a prompt whose time comes while a game has his hands waits for them, and is gone with its pass.
 */
function work(s: GameState, t: Terminal, job: Job, sec: number): void {
  moveOn(s, t, job)
  const pass = job.pass
  let to = job.done + sec
  if (pass.ask?.state === 'coming' && to >= pass.ask.at && roomFor(s) && t.trust) unasked(s, t, job)
  else if (pass.ask?.state === 'coming' && to >= pass.ask.at && roomFor(s)) {
    came(s)
    to = Math.max(job.done, pass.ask.at)
    pass.ask.state = 'asking'
    pass.ask.since = s.clock.sec
    pass.ask.third = mayTrust(s)
    t.askedOn = s.clock.day
    pass.ask.command = askAbout(s, job.feature, pass.ask.risky).command
    print(t, askLine(pass.ask.command), 'ask')
    if (pass.ask.risky) agentMoment(s, t, 'permission', -1, 2)
  }
  if (!pass.fixed && to >= pass.fixSec) fixes(s, t, job)
  if (pass.turn?.state === 'coming' && to >= pass.turn.at && roomFor(s)) {
    came(s)
    showTurn(s, t, job, pass.turn)
  }
  job.done = Math.min(to, job.sec)
  if (job.done < pass.to) return
  const landed = landPass(s, t, job)
  if (job.done < job.sec) {
    const next = rollPass(s, t, job, pass.to, job.sec)
    // With the last point in and nothing left to fix, there is no next pass.
    if (next.sec > pass.to) {
      print(t, landed, 'banner')
      job.pass = next.pass
      job.sec = next.sec
      return
    }
  }
  finishJob(s, t, job)
}

function fixes(s: GameState, t: Terminal, job: Job): void {
  job.pass.fixed = true
  const { fixed, back } = fixKnown(s, job.feature)
  // A fix that will not hold looks fixed now; it shows its true colours in a playtest.
  for (const bug of [...fixed, ...back]) {
    const line = FIX_REPLIES[bug].fixed
    print(t, say(s, unsaid(s, line) ? [line] : FIXED_AGAIN), 'reply')
  }
}

/**
 * A new project builds fast: under the first playable build (TIERS[1], Trail West at 300 points) points count
 * AGENTS.greenfield times, and the part of them that crosses the line counts as it is.
 */
function greenfield(s: GameState, points: number): number {
  const line = TIERS[1]!.points
  const before = s.build.points
  if (before >= line || points <= 0) return points
  const under = (line - before) / T.greenfield // of these points, the ones that fill the build up to the line
  return points <= under ? points * T.greenfield : line - before + (points - under)
}

/** The words of a pass and of the receipt: 100% only once there is nothing left to build of it. */
const progressOf = (s: GameState, f: FeatureId): { feature: string; pct: number } => ({
  feature: FEATURES[f].name,
  pct: complete(s, f) ? 100 : Math.floor((100 * s.build.features[f].done) / FEATURES[f].points),
})

/** A pass ends: its points, its wrong turn, an explosion and its bugs, all onto the build. Returns what to say of it. */
function landPass(s: GameState, t: Terminal, job: Job): string {
  const pass = job.pass
  landTurn(s, t, job)
  const shared = s.agents.terminals.some((o) => o !== t && o.job && o.job.feature === job.feature && o.job.id < job.id)
  const strayed = pass.turn?.state === 'landed'
  const steered = pass.turn?.state === 'steered'
  const kept = (strayed ? 1 - T.turnLoss : steered ? 1 - T.steerLoss : 1) * (pass.exploded ? 1 - T.explodeLoss : 1)
  const rate = T.pointsPerSec[s.build.tier]! * (shared ? T.sharedPoints : 1)
  const made = greenfield(s, rate * (pass.to - pass.fixSec) * job.power * kept)
  const bugRate = T.bugsPerPoint * (shared ? T.sharedBugs : 1) * (t.trust ? T.ownBugs : 1)
  const polish = Math.min(1, T.polishBase + T.polishPower * job.power)
  const was = s.build.tier
  const landed = landPoints(s, job.feature, made, polish, made * bugRate + (strayed ? T.turnBug : 0), t.id)
  const sum = landed.reduce((x, l) => x + l.points, 0)
  job.points += sum
  const where = (): FeatureId => {
    let r = rand(s) * sum
    for (const l of landed) if ((r -= l.points) < 0) return l.feature
    return job.feature
  }
  // Bugs come with the points that land: past 10,000, or on a finished feature with nothing open, the work brings none.
  const brought = (bug: BugId | null): void => {
    if (bug && t.trust && !s.agents.ownBugs.includes(bug)) s.agents.ownBugs.push(bug)
  }
  for (let k = poisson(s, sum * bugRate); k > 0; k--) brought(addBug(s, where(), chance(s, T.logicShare) ? 'logic' : 'feel'))
  if (strayed && chance(s, T.turnBug)) brought(addBug(s, where(), 'feel'))
  // Said once a job, however many passes land on the same feature.
  if (shared && pass.from === 0) {
    print(t, mergeLine(s, job.feature), 'warn')
    agentMoment(s, t, 'mergeConflict', -1, 1)
  }
  const said = fill(PASS_LINE, progressOf(s, job.feature))
  if (was < PIVOT && s.build.tier >= PIVOT) leaveGone(s)
  return said
}

function finishJob(s: GameState, t: Terminal, job: Job): void {
  const f = job.feature
  const text = fill(RECEIPT, { ...progressOf(s, f), cost: money(job.cost) })
  print(t, text, 'receipt')
  if (complete(s, f)) finished(s, t, f)
  emit(s, { type: 'agents/receipt', term: t.id, feature: f, points: job.points, cost: job.cost, text })
  s.agents.today.jobs++
  s.agents.today.points += job.points
  t.job = null
  t.idleSec = 0
  if (t.prompt.at === 0 && t.prompt.kind !== 'event') resuggest(s, t)
  if (job.own) return
  s.agents.clean = job.messy ? 0 : s.agents.clean + 1
  if (s.agents.clean >= T.oneshotAfter && play(s, t, 'oneshot')) s.agents.clean = 0
}
