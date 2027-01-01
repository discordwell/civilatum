// The run's save and the best scores, in localStorage under the streamer/ prefix (Civilatum's are civilatum/).
// Storage can be missing, full or blocked: every read and write is behind try/catch, and a failure only turns the
// feature off. A dev page (?fixture=, ?only=) reads but never writes or clears.
//
// The save is the whole GameState, dice and clocks included, so a reload is no way to redo a bad minute: it comes back
// to the stream at the second it left, and the same play from there plays out the same. A live stream is written
// every SAVE_EVERY_MS and when the page is hidden or closed, so a crash loses a few seconds at most. A playtest's drive
// runs in the Roblox window, outside the state: the window lends it here, and the save carries it beside the state. While
// another window is on the stream it waits here.
import { buildOfTier, isWorld, onWorld, packed, savedTest, startPlaytest, stepAlone } from '../builds'
import type { PlayState } from '../builds'
import { fillLacking, isObj } from '../builds/json'
import { SAVE_VERSION, createGame, dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { OLD_LADDER, countBack, letGo, toNewLadder, toTheShop } from '../sim/oldSaves'
import { scoreValue } from '../sim/systems/clock'
import type { Playtest } from '../sim/systems/build/types'
import type { Phase, Score } from '../sim/systems/clock/types'
import { deskProblems } from '../sim/systems/desk'
import { fromOldDesk, isOldDesk } from '../sim/systems/desk/old'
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

function readRaw(key: string): unknown {
  let raw: string | null | undefined
  try {
    raw = storage()?.getItem(key)
  } catch {
    return null // a storage that refuses to be read holds no run this page can speak of
  }
  if (!raw) return null
  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined // present but unreadable
  }
}

function writeRaw(key: string, value: unknown): boolean {
  if (isDevSession()) return false
  try {
    const st = storage()
    if (!st) return false
    const text = JSON.stringify(value)
    st.setItem(key, text)
    if (key === SAVE_KEY) knew = text
    return true
  } catch {
    return false
  }
}

function textOf(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null
  } catch {
    return null
  }
}
/** The run as this page last read or wrote it, and by which every page signs what it writes: two may write the very same. */
let knew: string | null = null
const ME = Math.random().toString(36).slice(2)
/** Another one lies there: he has streamed on in another tab since. That one counts. An old tab had written its own over it as it was shut (2026-12-31; the cheese page has the same, cheese/save.ts). */
export const elsewhere = (): boolean => {
  if (isDevSession()) return false
  const now = textOf(SAVE_KEY)
  return now !== null && now !== knew
}

export function clearSave(): void {
  if (isDevSession()) return
  knew = null
  try {
    storage()?.removeItem(SAVE_KEY)
  } catch {
    // nothing to do
  }
}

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

let reference: string | null = null
/** This build's shape: a new run and a stream in the middle of a run, whose lists and records are filled in. */
export const buildShape = (): string => (reference ??= stateShape([createGame(1), fixtureState('midRun')]))

/** The phases a run is saved in: all of them. A published run keeps its page until a new one starts. */
export type SavedPhase = Phase

const savedPhase = (p: string): p is SavedPhase => p === 'offline' || p === 'live' || p === 'summary' || p === 'won'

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
  drive?: PlayState
  /** Which page has written it. */
  by?: string
}

/** The running playtest's drive: the Roblox window's while it shows one, and else as that left it. */
let lentDrive: () => PlayState | null = () => null

/**
 * The Roblox window lends its playtest's drive while it runs, so a save keeps the drive at the same tick as the stream
 * and a reload comes back to that moment of it (verify-shell-w3e-r2: the drive started over). Returns what gives it back
 * when the window goes from the stream: the drive stands still then, until the window is there again.
 */
export function lendDrive(get: () => PlayState | null): () => void {
  lentDrive = get
  return () => {
    const left = get()
    if (lentDrive === get) lentDrive = () => left
  }
}

/** The drive of this playtest, if one has begun: it goes on from there, after a reload or a look at another window. */
export function begunDrive(pt: Playtest): PlayState | null {
  const drive = lentDrive()
  return drive?.seed === pt.seed && drive.phase !== 'over' ? drive : null
}

export type SaveRead =
  | { ok: true; info: SaveInfo; state: GameState; drive: PlayState | null; beforeMouse: boolean } // of the old ladder
  // Nothing saved, a save version this build cannot read, or a file that cannot be read or played.
  | { ok: false; reason: 'none' | 'old' | 'corrupt' }

/** Save the run as it stands. True when saved; false when storage refused, or when it was played on elsewhere. `sure`: this is the window somebody plays in just now, and whatever lies there is of one nobody looks at. */
export function saveGame(s: GameState, now = Date.now(), sure = false): boolean {
  const { phase } = s.clock
  lastSaveAt = now
  if (!sure && elsewhere()) return false
  const file: SaveFile = {
    version: SAVE_VERSION,
    shape: buildShape(),
    info: { day: s.clock.day, phase, savedAt: now },
    // (privacy) No word the player said: the words heard in the stream's last seconds stay out of every save.
    state: { ...s, pending: [], outbox: [], senses: { ...s.senses, heard: [] } },
    by: ME,
  }
  const pt = s.build.playtest
  const drive = pt && begunDrive(pt)
  if (drive) file.drive = isWorld(drive) ? packed(drive) : drive
  return writeRaw(SAVE_KEY, file)
}

function hasNaN(v: unknown): boolean {
  if (typeof v === 'number') return !Number.isFinite(v)
  if (Array.isArray(v)) return v.some(hasNaN)
  return isObj(v) && Object.values(v).some(hasNaN)
}

/**
 * Does a copy of the saved state stream 5 s without breaking a rule or a number? A calm screen's goes live first and
 * must still be live after; a stream's goes on from its second, and may end in those 5 s if its day was ending. A published
 * run has nothing left to play.
 */
function runs(st: GameState): boolean {
  if (st.clock.phase === 'won') return st.clock.score !== null && st.build.launch !== null && !hasNaN(st)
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
 * The saved drive, if it is this playtest's and can go on. It must be the playtest's build and seed, not over, have the
 * fields this build's engine has, and drive 60 ticks without breaking. Otherwise the playtest starts over. The open world's
 * engine is not there yet as a save is read: the Roblox window tries those ticks once it is (builds/worldGame.ts takeUp).
 */
function drivable(d: unknown, pt: Playtest | null): PlayState | null {
  if (!pt) return null
  if (onWorld(pt.tier)) return savedTest(d, buildOfTier(pt.tier), pt)
  if (!isObj(d) || d.seed !== pt.seed || d.phase === 'over') return null
  try {
    const fresh = startPlaytest(pt)
    if (d.build !== fresh.build || Object.keys(d).sort().join() !== Object.keys(fresh).sort().join()) return null
    const t = structuredClone(d) as unknown as typeof fresh
    for (let i = 0; i < 60 && t.phase !== 'over'; i++) stepAlone(t, false)
    return hasNaN(t) ? null : (d as unknown as PlayState)
  } catch {
    return null
  }
}

/** The saved run, or why there is none: nothing saved, saved by a build with another state shape, or unreadable. */
export function readSave(): SaveRead {
  knew = textOf(SAVE_KEY)
  const raw = readRaw(SAVE_KEY)
  if (raw === null) return { ok: false, reason: 'none' }
  const refused = (reason: 'old' | 'corrupt'): SaveRead => ({ ok: false, reason })
  if (!isObj(raw) || !isObj(raw.info) || !isObj(raw.state)) return refused('corrupt')
  if (raw.version !== SAVE_VERSION && raw.version !== OLD_LADDER) return refused('old')
  const { day, phase, savedAt } = raw.info
  if (typeof day !== 'number' || typeof phase !== 'string' || typeof savedAt !== 'number') return refused('corrupt')
  const state = raw.state as unknown as GameState
  if (!isObj(state.clock) || state.clock.phase !== phase || state.clock.day !== day) return refused('corrupt')
  const beforeMouse = raw.version === OLD_LADDER
  try {
    if (isOldDesk(raw.state.desk)) raw.state.desk = fromOldDesk(raw.state.desk)
    if (beforeMouse) toNewLadder(state)
    // A run another build saved gets each field it lacks as a new run has it. (user, 2026-12-19) "you can pretty much
    // always recover your run, at least for now".
    const counted = state.build.run !== undefined
    if (raw.shape !== buildShape()) fillLacking(raw.state, createGame(state.seed))
    if (!counted) countBack(state)
    toTheShop(state)
    letGo(state)
  } catch {
    return refused('corrupt')
  }
  const at = state.clock.phase
  if (!savedPhase(at) || !runs(state)) return refused('corrupt')
  const drive = at === 'live' ? drivable(raw.drive, state.build.playtest) : null
  return { ok: true, info: { day: state.clock.day, phase: at, savedAt }, state, drive, beforeMouse }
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
 * What the store calls after every publish: keep the score the moment the game is out, before its show; save at once then and
 * when a day's phase changes (a new day, going live, the stream's end), and otherwise every SAVE_EVERY_MS.
 */
export function persist(s: GameState, events: readonly GameEvent[], now = Date.now()): void {
  let due = now - lastSaveAt >= SAVE_EVERY_MS
  for (const ev of events) {
    if (ev.type === 'build/published') recordBest(s)
    if (ev.type === 'build/published' || ev.type === 'clock/offline' || ev.type === 'clock/live' || ev.type === 'clock/end') due = true
  }
  if (due) saveGame(s, now, typeof document !== 'undefined' && document.hasFocus())
}
