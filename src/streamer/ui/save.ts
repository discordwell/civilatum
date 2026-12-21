// The run's save and the best scores, in localStorage under the streamer/ prefix (Civilatum's are civilatum/).
// Storage can be missing, full or blocked: every read and write is behind try/catch, and a failure only turns the
// feature off. A dev page (?fixture=, ?only=) reads but never writes or clears.
//
// The save is the whole GameState, dice and clocks included, so a reload is no way to redo a bad minute: it comes back
// to the stream at the second it left, and the same play from there plays out the same. A live stream is written
// every SAVE_EVERY_MS and when the page is hidden or closed, so a crash loses a few seconds at most. A playtest's drive
// runs in the Roblox window, outside the state: the window lends it here, and the save carries it beside the state.
import { startPlaytest, step as stepDrive } from '../builds'
import { NO_INPUT } from '../builds/types'
import type { DriveState } from '../builds/types'
import { SAVE_VERSION, createGame, dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { scoreValue } from '../sim/systems/clock'
import type { Playtest } from '../sim/systems/build/types'
import type { Score } from '../sim/systems/clock/types'
import { deskProblems } from '../sim/systems/desk'
import { TICK_SEC } from '../sim/types'
import type { GameEvent, GameState } from '../sim/types'
import { isDevSession } from './url'

export const SAVE_KEY = 'streamer/save'
export const BEST_KEY = 'streamer/best'

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/**
 * A save written before the free shooter was named Deadwatch (user, 2026-12-21: "go ahead and rename it as
 * Deadwatch!"), read as the code has it since: the old name, as a key, an id or a word at any depth, becomes the new.
 */
const deadwatchNamed = (raw: string): string =>
  raw.replace(/overlock/gi, (w) => (w === 'OVERLOCK' ? 'DEADWATCH' : w[0] === 'O' ? 'Deadwatch' : 'deadwatch'))

function readRaw(key: string): unknown {
  let raw: string | null | undefined
  try {
    raw = storage()?.getItem(key)
  } catch {
    return null // a storage that refuses to be read holds no run this page can speak of
  }
  if (!raw) return null
  try {
    return JSON.parse(deadwatchNamed(raw)) as unknown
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

export function clearSave(): void {
  if (isDevSession()) return
  try {
    storage()?.removeItem(SAVE_KEY)
  } catch {
    // nothing to do
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const kindOf = (x: unknown): string => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x)

/**
 * A fingerprint of a state's shape: a hash of its key paths, each with its value's type. Taken from this build's
 * reference states, it changes with any change to GameState's fields, so a save from a build with another shape is
 * refused without anyone remembering to bump SAVE_VERSION.
 */
export function stateShape(s: unknown): string {
  const paths = new Set<string>()
  const walk = (v: unknown, path: string): void => {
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

/**
 * A clock as the builds before the sweep after wave 3i (to 471535b) kept it: with `lostBy`, how a run was lost, a field
 * always null in those builds and gone since (user, 2026-12-19: "let's not have a time limit or fail state").
 */
type ClockBeforeSweep = Omit<GameState['clock'], 'phase'> & { phase: string; lostBy?: unknown }

let reference: string | null = null
/** This build's shape: a new run and a stream in the middle of a run, whose lists and records are filled in. */
export const buildShape = (): string => (reference ??= stateShape([createGame(1), fixtureState('midRun')]))

/** The phases a run is saved in: every one it goes on from. A published run is over and has no save. */
export type SavedPhase = 'bench' | 'live' | 'summary'

const savedPhase = (p: string): p is SavedPhase => p === 'bench' || p === 'live' || p === 'summary'

/** How often the run is written at most while it changes: what a crash can lose. */
export const SAVE_EVERY_MS = 2000
/** When the run was last written, by this page's clock. */
let lastSaveAt = -Infinity

export interface SaveInfo {
  day: number
  phase: SavedPhase
  savedAt: number
}

interface SaveFile {
  version: number
  shape: string
  info: SaveInfo
  state: GameState
  /** The running playtest's drive, as the Roblox window had it. */
  drive?: DriveState
}

/** The running playtest's drive, lent by the Roblox window while it shows one. */
let lentDrive: (() => DriveState | null) | null = null

/**
 * The Roblox window lends its playtest's drive while it runs, so a save keeps the drive at the same tick as the stream
 * and a reload comes back to that moment of it (verify-shell-w3e-r2: the drive started over). Returns the unlend.
 */
export function lendDrive(get: () => DriveState | null): () => void {
  lentDrive = get
  return () => {
    if (lentDrive === get) lentDrive = null
  }
}

/** Why a saved run was not carried on: a save version this build cannot read, or a file that cannot be read or played. */
export type Refusal = 'old' | 'corrupt'

export type SaveRead =
  | { ok: true; info: SaveInfo; state: GameState; drive: DriveState | null }
  | { ok: false; reason: 'none' }
  | { ok: false; reason: Refusal; day: number | null } // the day it had reached, when that much can be read

/** Save the run as it stands. True when saved; false when the run is over or storage refused. */
export function saveGame(s: GameState, now = Date.now()): boolean {
  const phase = s.clock.phase
  if (!savedPhase(phase)) return false
  lastSaveAt = now
  const file: SaveFile = {
    version: SAVE_VERSION,
    shape: buildShape(),
    info: { day: s.clock.day, phase, savedAt: now },
    // (privacy) No word the player said: the words heard in the stream's last seconds stay out of every save.
    state: { ...s, pending: [], outbox: [], senses: { ...s.senses, heard: [] } },
  }
  const pt = s.build.playtest
  const drive = pt ? lentDrive?.() : null
  if (pt && drive?.seed === pt.seed) file.drive = drive
  return writeRaw(SAVE_KEY, file)
}

function hasNaN(v: unknown): boolean {
  if (typeof v === 'number') return !Number.isFinite(v)
  if (Array.isArray(v)) return v.some(hasNaN)
  return isObj(v) && Object.values(v).some(hasNaN)
}

/**
 * Does a copy of the saved state stream 5 s without breaking a rule or a number? A calm screen's goes live first and
 * must still be live after; a stream's goes on from its second, and may end in those 5 s if its day was ending.
 */
function runs(st: GameState): boolean {
  try {
    const t = structuredClone(st)
    const live = t.clock.phase === 'live'
    if (t.clock.phase === 'summary') dispatch(t, { type: 'clock/nextDay' })
    if (!live) dispatch(t, { type: 'clock/goLive' })
    t.clock.paused = false
    for (let i = 0; i < 50 && t.clock.phase === 'live'; i++) step(t, TICK_SEC)
    return (live || t.clock.phase === 'live') && !hasNaN(t) && deskProblems(t.desk).length === 0
  } catch {
    return false
  }
}

/**
 * Is a saved drive this playtest's, and can it go on? It must be the playtest's build and seed, not over, have the
 * fields this build's engine has, and drive 60 ticks without breaking. Otherwise the playtest starts over.
 */
function drivable(d: unknown, pt: Playtest | null): d is DriveState {
  if (!pt || !isObj(d) || d.seed !== pt.seed || d.phase === 'over') return false
  try {
    const fresh = startPlaytest(pt)
    if (d.build !== fresh.build || Object.keys(d).sort().join() !== Object.keys(fresh).sort().join()) return false
    const t = structuredClone(d) as unknown as DriveState
    for (let i = 0; i < 60 && t.phase !== 'over'; i++) stepDrive(t, NO_INPUT)
    return !hasNaN(t)
  } catch {
    return false
  }
}

/**
 * A save the builds before the sweep after wave 3i stamped, made this build's: the clock's `lostBy` goes, and a run
 * left in the old lost phase (its channel lost to three dead streams in a row, or its season to the end of day 20) goes
 * on as the next day's bench, its money, fans, build and upgrades as they were: nothing ends a run but publishing now
 * (user, 2026-12-19: "let's not have a time limit or fail state"). False for one that cannot go on. The last build that
 * could lose (7dadefc) cleared its save at the loss.
 */
function fromBeforeSweep(st: GameState): boolean {
  const clock = st.clock as unknown as ClockBeforeSweep
  delete clock.lostBy
  if (clock.phase !== 'lost') return true
  if (clock.score !== null) return false
  st.clock.phase = 'summary'
  dispatch(st, { type: 'clock/nextDay' })
  st.pending = []
  st.outbox = []
  return (st.clock.phase as GameState['clock']['phase']) === 'bench' // nextDay moved it on from the summary
}

/** Every field `fresh` has that `saved` lacks, at any depth of the records both hold, filled in from `fresh`. */
function fillLacking(saved: Record<string, unknown>, fresh: Record<string, unknown>): void {
  for (const [k, v] of Object.entries(fresh)) {
    const was = saved[k]
    if (was === undefined) saved[k] = structuredClone(v)
    else if (isObj(was) && isObj(v)) fillLacking(was, v)
  }
}

/**
 * A save another build stamped, made this build's: (user, 2026-12-19) "you can pretty much always recover your run, at
 * least for now". Each field it lacks is filled in as a new run of its seed has it, at any depth; a field this build
 * no longer has is left, unread. A save from before the sweep loses its lost phase too (fromBeforeSweep). Regression
 * (build-back-w3p): the audience gained fields three times in a day (played, pausedAt, back), and each time every run
 * saved by the build before, the live one included, was refused as old and a new run started.
 */
function fromOtherBuild(st: GameState): boolean {
  if (!fromBeforeSweep(st)) return false
  fillLacking(st as unknown as Record<string, unknown>, createGame(st.seed) as unknown as Record<string, unknown>)
  return true
}

/** The saved run, or why there is none: nothing saved, saved by a build with another state shape, or unreadable. */
export function readSave(): SaveRead {
  const raw = readRaw(SAVE_KEY)
  if (raw === null) return { ok: false, reason: 'none' }
  const refused = (reason: Refusal): SaveRead => {
    const day = isObj(raw) && isObj(raw.info) && typeof raw.info.day === 'number' ? raw.info.day : null
    return { ok: false, reason, day }
  }
  if (!isObj(raw) || !isObj(raw.info) || !isObj(raw.state)) return refused('corrupt')
  if (raw.version !== SAVE_VERSION) return refused('old')
  const { day, phase, savedAt } = raw.info
  if (typeof day !== 'number' || typeof phase !== 'string' || typeof savedAt !== 'number') return refused('corrupt')
  const state = raw.state as unknown as GameState
  if (!isObj(state.clock) || state.clock.phase !== phase || state.clock.day !== day) return refused('corrupt')
  try {
    if (raw.shape !== buildShape() && !fromOtherBuild(state)) return refused('corrupt')
  } catch {
    return refused('corrupt')
  }
  const at = state.clock.phase
  if (!savedPhase(at) || !runs(state)) return refused('corrupt')
  const drive = at === 'live' && drivable(raw.drive, state.build.playtest) ? raw.drive : null
  return { ok: true, info: { day: state.clock.day, phase: at, savedAt }, state, drive }
}

// ---------- best scores, one per senses class: a microphone raises the ceiling (stream.md 8) ----------

export type SensesClass = 'keys' | 'mic' | 'micCamera'

export const sensesClass = (s: GameState): SensesClass =>
  s.senses.config.mic === 'off' ? 'keys' : s.senses.config.camera ? 'micCamera' : 'mic'

export function readBest(): Partial<Record<SensesClass, Score>> {
  const raw = readRaw(BEST_KEY)
  if (!isObj(raw)) return {}
  const out: Partial<Record<SensesClass, Score>> = {}
  for (const k of ['keys', 'mic', 'micCamera'] as const) {
    const v = raw[k]
    if (isObj(v) && typeof v.day === 'number' && typeof v.sec === 'number') out[k] = { day: v.day, sec: v.sec }
  }
  return out
}

/** Keep the score if it beats this senses class's best. True when it is a new best. */
export function recordBest(s: GameState): boolean {
  const score = s.clock.score
  if (!score) return false
  const best = readBest()
  const k = sensesClass(s)
  const old = best[k]
  if (old && scoreValue(old) <= scoreValue(score)) return false
  best[k] = score
  return writeRaw(BEST_KEY, best)
}

/**
 * What the store calls after every publish: keep a win's score and forget the published run, the only way a run ends;
 * save at once when a day's phase changes (the bench, going live, the stream's end), and otherwise every SAVE_EVERY_MS.
 */
export function persist(s: GameState, events: readonly GameEvent[], now = Date.now()): void {
  let due = now - lastSaveAt >= SAVE_EVERY_MS
  for (const ev of events) {
    if (ev.type === 'clock/won') {
      recordBest(s)
      return clearSave()
    }
    if (ev.type === 'clock/bench' || ev.type === 'clock/live' || ev.type === 'clock/end') due = true
  }
  if (due) saveGame(s, now)
}
