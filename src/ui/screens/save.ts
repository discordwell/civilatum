// The run's save file, the best score per realism mode and input mode, and the last modes picked, all in localStorage.
// Storage can be missing, full or blocked (private windows, previews): every read and write is behind
// try/catch, and a failure only means the feature quietly does nothing. A dev page (?fixture=, ?only=) reads
// but never writes or clears.
import { CAUSES, GOALS } from '../../content/hr'
import { TIERS } from '../../content/tiers'
import { SAVE_VERSION, createGame, dispatch, step } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { JOB_TUNING, resumeOldPlan } from '../../sim/systems/job'
import { WORK } from '../../sim/systems/work'
import { SIM_MIN_PER_SEC, TICK_SEC } from '../../sim/types'
import type { Achievement, GameState, Loss, PingReply, Realism } from '../../sim/types'
import { REALISMS, inputMode, isDevSession, isRealism, loadState } from '../store'
import { isInputMode } from '../typing/model'
import type { InputMode } from '../typing/model'

const SAVE_KEY = 'civilatum/save'
const BEST_KEY = 'civilatum/best'
const REALISM_KEY = 'civilatum/realism'
const INPUT_KEY = 'civilatum/input'

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function readRaw(key: string): unknown {
  try {
    const raw = storage()?.getItem(key)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return undefined // present but unreadable
  }
}

function writeRaw(key: string, value: unknown): boolean {
  if (isDevSession()) return false
  try {
    const st = storage()
    if (!st) return false
    st.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function removeRaw(key: string): void {
  if (isDevSession()) return
  try {
    storage()?.removeItem(key)
  } catch {
    // nothing to do
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const kindOf = (x: unknown): string => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x)

// ---------- the run ----------

/** The phases a run is saved in: the morning brief and the night summary, the two calm screens. */
export type SavedPhase = 'brief' | 'summary'

/** What the title screen shows on the Continue button, without parsing the whole state again. */
export interface SaveInfo {
  day: number
  realism: Realism
  /** (user, 2026-11-30: "type the words") The run's input mode: Continue plays on in it. Older saves are mash. */
  input: InputMode
  tier: number
  money: number
  savedAt: number
  phase: SavedPhase
}
interface SaveFile {
  version: number
  shape: string
  info: SaveInfo
  state: GameState
}

export type SaveRead = { ok: true; info: SaveInfo; state: GameState } | { ok: false; reason: 'none' | 'old' | 'corrupt' }

/**
 * A fingerprint of a state's shape: a hash of its key paths, each with its value's type. Taken from this build's
 * reference states, it changes with any change to GameState's fields, so a save from a build with another shape
 * is refused without anyone remembering to bump SAVE_VERSION.
 */
export function stateShape(s: unknown): string {
  const paths = new Set<string>()
  const walk = (v: unknown, path: string) => {
    paths.add(`${path}:${kindOf(v)}`)
    if (Array.isArray(v)) for (const x of v) walk(x, `${path}[]`)
    else if (isObj(v)) for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`)
  }
  walk(s, '')
  let h = 0x811c9dc5 // FNV-1a, 32 bits
  for (const ch of [...paths].sort().join('\n')) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

/** What a value at one key path may be: the kinds seen there, and for an object the keys every one seen had. */
interface PathRule {
  kinds: Set<string>
  keys?: Set<string>
}
type Rules = Map<string, PathRule>

// Objects that map ids to values (food id -> count, a cause -> what it took) rather than holding fields.
const MAPS = new Set(['.economy.fridge', '.job.record[].lost', '.job.record[].went'])

/** Learn the rules from one reference value. A key that holds undefined is absent, as it is after JSON. */
function learn(rules: Rules, v: unknown, path = ''): void {
  if (v === undefined) return
  let rule = rules.get(path)
  if (!rule) rules.set(path, (rule = { kinds: new Set() }))
  rule.kinds.add(kindOf(v))
  if (Array.isArray(v)) return v.forEach((x) => learn(rules, x, `${path}[]`))
  if (!isObj(v)) return
  const keys = Object.keys(v).filter((k) => v[k] !== undefined)
  const seen = rule.keys
  if (!MAPS.has(path)) rule.keys = new Set(seen ? keys.filter((k) => seen.has(k)) : keys)
  for (const k of keys) learn(rules, v[k], `${path}.${k}`)
}

/**
 * Does `saved` keep the rules: each value one of the kinds the references held at its path, and each object
 * every key all of them had? A path the references never filled (always null, or a list always empty) may hold
 * anything. Keys only some of them had (an optional field, one side of a union) may be missing.
 */
function keepsRules(rules: Rules, saved: unknown, path = ''): boolean {
  const rule = rules.get(path)
  if (!rule || (rule.kinds.size === 1 && rule.kinds.has('null'))) return true
  if (!rule.kinds.has(kindOf(saved))) return false
  if (Array.isArray(saved)) return saved.every((x) => keepsRules(rules, x, `${path}[]`))
  if (!isObj(saved)) return true
  if (rule.keys && [...rule.keys].some((k) => !(k in saved))) return false
  return Object.entries(saved).every(([k, x]) => keepsRules(rules, x, `${path}.${k}`))
}

/** The summary fixture with the fields every fixture leaves empty filled in too, so the rules see inside them. */
function filledFixture(): GameState {
  const s = fixtureState('summary')
  const loss: Loss = { points: 1, count: 1 }
  s.job.record = [{ day: 4, lost: Object.fromEntries(Object.keys(CAUSES).map((cause) => [cause, loss])), went: Object.fromEntries(Object.keys(GOALS).map((kind) => [kind, { ok: 1, all: 2 }])) }]
  s.job.plan = fixtureState('planOn').job.plan
  s.job.boss.lately = [58]
  s.job.boss.calls = [2]
  s.work.emails[3]!.handled = { by: 'you', action: 'archive' }
  const agent = s.agents.list[0]!
  agent.course = { turnId: 'turn', sec: 1 }
  agent.permission = { command: 'rm -rf node_modules', risky: true, waited: 1 }
  agent.decision = { cardId: 'card', waited: 1 }
  s.agents.seenCards = ['card']
  s.player.busy = { kind: 'eating', label: 'Eating', remaining: 1, total: 2, then: 'home', thenX: 88 }
  s.player.goTo = { spot: 'room/bed', onArrival: 'use' }
  s.work.signin = { code: '0000', codeIn: 0, typed: 1 }
  s.incident.containing = { nodeId: s.incident.nodes[0]!.id, remaining: 1, total: 2 }
  s.economy.delivery = { foodId: 'delivery_burrito', eta: 1, window: { from: 600, to: 630 } }
  s.neighbors.sharedToday = ['pax']
  s.neighbors.knock = { neighborId: s.neighbors.list[0]!.id, why: { kind: 'demand', demandIdx: 0 }, timeLeft: 1, timeTotal: 2, open: false }
  s.neighbors.errand = { neighborId: s.neighbors.list[1]!.id, askId: 'walter-rerail', spot: 'hallway/2C', doing: false }
  s.neighbors.notes = [{ neighborId: s.neighbors.list[2]!.id, askId: 'bea-look', day: 1 }]
  s.neighbors.dropIns = [120]
  return s
}

let reference: { shape: string; rules: Rules } | null = null
/**
 * This build's reference states, as a shape and as rules: a fresh game, the night summary with every list and
 * every nullable field filled in, a hallway talk, and HR's file at each of its stages, whose dates fill in as it goes. A fresh game alone starts with the summary null and most
 * lists empty, and would say nothing about what goes in them.
 */
function referenceOf(): { shape: string; rules: Rules } {
  if (!reference) {
    const states = [createGame(1, 'standard'), filledFixture(), fixtureState('hallway'), fixtureState('calledBrief'), fixtureState('probationBrief')]
    const rules: Rules = new Map()
    for (const s of states) learn(rules, s)
    reference = { shape: stateShape(states), rules }
  }
  return reference
}
const saveShape = (): string => referenceOf().shape

// ---------- runs saved by the build before ----------

/**
 * The shapes of builds whose saves this one takes, and what makes each one's save this build's. 858047d1 is the page
 * from 2026-12-06 to the improvement plan (2026-12-22), d41909d1 the one from there to the graded replies (2026-12-22),
 * ca939938 the one from there to the Patreon (2026-12-27): the owner may have a run in progress on any of them.
 */
const UPGRADES: Partial<Record<string, (s: GameState) => void>> = {
  '858047d1': (s) => (beforePlans(s), withGrades(s), withPatreon(s)),
  d41909d1: (s) => (withoutPublic(s), withGrades(s), withPatreon(s)),
  ca939938: withPatreon,
}

/** Until 2026-12-27 there was no Patreon. */
function withPatreon(s: GameState): void {
  s.project.patreon = { page: 'placeholder', settled: false }
  s.mods.patreonPerDay = 0
}

/** Until 2026-12-22 a reply was good or it was not. */
function withGrades(s: GameState): void {
  for (const { replies } of s.work.pings) {
    for (const r of replies as (PingReply & { good?: boolean })[]) {
      r.grade ??= r.good ? 'right' : 'wrong'
      delete r.good
    }
  }
}

/** Until 2026-12-22 the public took job security. HR has no words for that line of her record any more: it goes. */
function withoutPublic(s: GameState): void {
  for (const { lost } of s.job.record) delete (lost as Record<string, unknown>).public
  const { plan } = s.job
  if (plan) plan.findings = plan.findings.filter((f) => (f.cause as string) !== 'public')
}

function beforePlans(s: GameState): void {
  const { job } = s
  const wasOnPlan = job.boss.rung === JOB_TUNING.boss.rungs.length
  Object.assign(job, { record: [], from: { day: 1, security: JOB_TUNING.startSecurity }, plan: null, call: null })
  Object.assign(job.boss, { lately: [], calls: [] })
  if (!wasOnPlan) return
  resumeOldPlan(s)
  // HR reads her record out on the call, and that build kept none: she has all of it down to being Away, which costs
  // most players the most.
  const points = JOB_TUNING.startSecurity - job.security
  job.record = [{ day: s.clock.day, lost: { away: { points, count: (points / WORK.presence.awayDrainPerSec) * SIM_MIN_PER_SEC } }, went: {} }]
}

/**
 * Save the whole run, at the morning brief or the night summary. True when saved, false when the browser would
 * not, null on a dev page, which never saves.
 */
export function saveGame(s: GameState, now = Date.now()): boolean | null {
  if (isDevSession()) return null
  const phase = s.clock.phase
  if (phase !== 'brief' && phase !== 'summary') return false
  const state: GameState = { ...s, pending: [], outbox: [] }
  const file: SaveFile = {
    version: SAVE_VERSION,
    shape: saveShape(),
    info: { day: s.clock.day, realism: s.realism, input: inputMode(), tier: s.project.tier, money: s.economy.money, savedAt: now, phase },
    state,
  }
  return writeRaw(SAVE_KEY, file)
}

function readInfo(x: unknown): SaveInfo | null {
  if (!isObj(x)) return null
  const { day, realism, tier, money, savedAt, phase, input = 'mash' } = x
  if (typeof day !== 'number' || !Number.isInteger(day) || day < 1) return null
  if (typeof tier !== 'number' || !Number.isInteger(tier) || tier < 0 || tier >= TIERS.length) return null
  if (typeof money !== 'number' || !Number.isFinite(money) || typeof savedAt !== 'number' || !Number.isFinite(savedAt)) return null
  if (!isRealism(realism) || !isInputMode(input) || (phase !== 'brief' && phase !== 'summary')) return null
  return { day, realism, input, tier, money, savedAt, phase }
}

function hasNaN(v: unknown): boolean {
  if (typeof v === 'number') return Number.isNaN(v)
  if (Array.isArray(v)) return v.some(hasNaN)
  return isObj(v) && Object.values(v).some(hasNaN)
}

/**
 * Does the saved state run? A copy of it clocks in (after sleeping, from a summary) and plays a few seconds.
 * A state that throws, or that turns a number into NaN, would freeze the clock or poison a meter.
 */
function runs(st: GameState): boolean {
  try {
    const t = structuredClone(st)
    if (t.clock.phase === 'summary') dispatch(t, { type: 'clock/nextDay' })
    dispatch(t, { type: 'clock/startDay' })
    dispatch(t, { type: 'job/endCall' }) // the morning HR waits, the day starts on her call
    for (let i = 0; i < 50; i++) step(t, TICK_SEC)
    return t.clock.phase !== 'brief' && !hasNaN(t)
  } catch {
    return false
  }
}

/**
 * The saved run, or why there is none: nothing saved, saved by a build with another state shape, or unreadable.
 * Everything the title and the loader use is checked here, so the title can render whatever storage holds.
 */
export function readSave(): SaveRead {
  const raw = readRaw(SAVE_KEY)
  if (raw === null) return { ok: false, reason: 'none' }
  if (!isObj(raw)) return { ok: false, reason: 'corrupt' }
  const upgrade = raw.shape === saveShape() ? withoutPublic : UPGRADES[String(raw.shape)]
  if (raw.version !== SAVE_VERSION || !upgrade) return { ok: false, reason: 'old' }
  const info = readInfo(raw.info)
  const st = raw.state
  if (!info || !isObj(st)) return { ok: false, reason: 'corrupt' }
  try {
    upgrade(st as unknown as GameState)
  } catch {
    return { ok: false, reason: 'corrupt' }
  }
  if (!keepsRules(referenceOf().rules, st)) return { ok: false, reason: 'corrupt' }
  const state = st as unknown as GameState
  if (state.version !== SAVE_VERSION || state.realism !== info.realism) return { ok: false, reason: 'corrupt' }
  if (!isObj(state.clock) || state.clock.phase !== info.phase || state.clock.day !== info.day) return { ok: false, reason: 'corrupt' }
  if (!runs(state)) return { ok: false, reason: 'corrupt' }
  return { ok: true, info, state }
}

// A run Continue loaded is on trial until its day has drawn: every screen up to there follows from the save
// alone, so one that cannot draw means the save cannot be played.
let onTrial = false

/** Load the saved run into the store. False, with the save discarded, when it cannot be loaded. */
export function loadSavedGame(): boolean {
  const save = readSave()
  if (save.ok) {
    try {
      loadState(save.state, save.info.input)
      onTrial = true
      return true
    } catch {
      // fall through: a save that cannot load is no save
    }
  }
  if (save.ok || save.reason === 'corrupt') clearSave()
  return false
}

/** The loaded run's day has drawn: its save plays. */
export function endTrial(): void {
  onTrial = false
}

/** A screen crashed. If it was the loaded run's, before its day drew, discard that save and say so (true). */
export function failTrial(): boolean {
  if (!onTrial) return false
  onTrial = false
  clearSave()
  return true
}

export function clearSave(): void {
  removeRaw(SAVE_KEY)
}

// ---------- best scores ----------

/**
 * Where each input mode keeps its records. Mash keeps the key it always had, so records set before type mode stand.
 * (user, 2026-11-30: "type the words ... slow the game progression down proportionately") Score is still days, and
 * a typed run is kept apart from a mashed one.
 */
const bestKey = (input: InputMode): string => (input === 'mash' ? BEST_KEY : `${BEST_KEY}/${input}`)

/** The fastest win on one realism mode. Score is days: fewer is better. */
export interface BestScore {
  days: number
  rank: string
  seed: number // which run set it
  at: number
  prevDays?: number // the record this one beat
}
export type BestTable = Partial<Record<Realism, BestScore>>

/** The records of one input mode, per realism mode. */
export function readBest(input: InputMode = 'mash'): BestTable {
  const raw = readRaw(bestKey(input))
  if (!isObj(raw)) return {}
  const out: BestTable = {}
  for (const r of REALISMS) {
    const b = raw[r]
    if (!isObj(b) || typeof b.days !== 'number' || !(b.days >= 1)) continue
    out[r] = { days: b.days, rank: String(b.rank ?? ''), seed: Number(b.seed ?? 0), at: Number(b.at ?? 0), prevDays: typeof b.prevDays === 'number' ? b.prevDays : undefined }
  }
  return out
}

/** What recording a win did. */
export type WinRecord =
  | { kind: 'first' } // the first win on the mode, and now the record
  | { kind: 'faster'; prevDays: number } // beat the record
  | { kind: 'tied'; days: number } // equalled it: the record stands
  | { kind: 'slower'; days: number } // the record stands
  | { kind: 'unsaved' } // a new record this browser would not keep

/** Record a win and say what it did. Call it once per run (the ending screen memoizes it per run). */
export function recordWin(realism: Realism, days: number, rank: string, seed: number, now = Date.now(), input: InputMode = 'mash'): WinRecord {
  const table = readBest(input)
  const old = table[realism]
  if (old && old.days === days) return { kind: 'tied', days: old.days }
  if (old && old.days < days) return { kind: 'slower', days: old.days }
  const best: BestScore = { days, rank, seed, at: now, prevDays: old?.days }
  if (!writeRaw(bestKey(input), { ...table, [realism]: best })) return { kind: 'unsaved' }
  return old ? { kind: 'faster', prevDays: old.days } : { kind: 'first' }
}

// ---------- achievements ----------

const ACHIEVEMENTS_KEY = 'civilatum/achievements'
const isAchievement = (x: unknown): x is Achievement => isObj(x) && [x.id, x.title, x.text].every((v) => typeof v === 'string')

/** What this browser's endings have earned, the first first. */
export function readAchievements(): Achievement[] {
  const raw = readRaw(ACHIEVEMENTS_KEY)
  return Array.isArray(raw) ? raw.filter(isAchievement) : []
}
/** Keep one. True when this browser had not earned it before. */
export function keepAchievement({ id, title, text }: Achievement): boolean {
  const had = readAchievements()
  if (had.some((a) => a.id === id)) return false
  writeRaw(ACHIEVEMENTS_KEY, [...had, { id, title, text }])
  return true
}

// ---------- the laptops this browser has looked at ----------

// (user, 2026-11-28) "Having words at the beginning makes it hard." Play teaches instead: the arrow on the edge tab
// toward a laptop this browser has never looked at pulses until the player has been at it once.
const LOOKED_KEY = 'civilatum/looked'
// Looks this tab made, for a browser that keeps nothing and for dev pages, which never write.
const lookedHere = new Set<string>()

function storedLooks(): string[] {
  const raw = readRaw(LOOKED_KEY)
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []
}

/** Has the player ever looked at this laptop in this browser? */
export function hasLooked(side: 'work' | 'home'): boolean {
  return lookedHere.has(side) || storedLooks().includes(side)
}
/** The player is at this laptop. */
export function markLooked(side: 'work' | 'home'): void {
  if (lookedHere.has(side)) return
  lookedHere.add(side)
  const stored = storedLooks()
  if (!stored.includes(side)) writeRaw(LOOKED_KEY, [...stored, side])
}

// ---------- the mode picker remembers ----------

export function readRealismPref(): Realism | null {
  const r = readRaw(REALISM_KEY)
  return isRealism(r) ? r : null
}
export function writeRealismPref(r: Realism): void {
  writeRaw(REALISM_KEY, r)
}

export function readInputPref(): InputMode | null {
  const m = readRaw(INPUT_KEY)
  return isInputMode(m) ? m : null
}
export function writeInputPref(m: InputMode): void {
  writeRaw(INPUT_KEY, m)
}
