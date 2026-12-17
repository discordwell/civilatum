// The run's save and the best scores, in localStorage under the streamer/ prefix (Civilatum's are civilatum/).
// Storage can be missing, full or blocked: every read and write is behind try/catch, and a failure only turns the
// feature off. A dev page (?fixture=, ?only=) reads but never writes or clears.
//
// The save is the whole GameState, dice and clocks included, so a reload is no way to redo a bad minute: it comes back
// to the stream at the second it left, and the same play from there plays out the same. A live stream is written
// every SAVE_EVERY_MS and when the page is hidden or closed, so a crash loses a few seconds at most.
import { SAVE_VERSION, createGame, dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { scoreValue } from '../sim/systems/clock'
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

let reference: string | null = null
/** This build's shape: a new run and a stream in the middle of a run, whose lists and records are filled in. */
export function buildShape(): string {
  reference ??= stateShape([createGame(1), fixtureState('midRun')])
  return reference
}

/** The phases a run is saved in: every one it goes on from. A won or lost run is over and has no save. */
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
}

/** Why a saved run was not carried on: another build's state shape, or a file that cannot be read or played. */
export type Refusal = 'old' | 'corrupt'

export type SaveRead =
  | { ok: true; info: SaveInfo; state: GameState }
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
    state: { ...s, pending: [], outbox: [] },
  }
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

/** The saved run, or why there is none: nothing saved, saved by a build with another state shape, or unreadable. */
export function readSave(): SaveRead {
  const raw = readRaw(SAVE_KEY)
  if (raw === null) return { ok: false, reason: 'none' }
  const refused = (reason: Refusal): SaveRead => {
    const day = isObj(raw) && isObj(raw.info) && typeof raw.info.day === 'number' ? raw.info.day : null
    return { ok: false, reason, day }
  }
  if (!isObj(raw) || !isObj(raw.info) || !isObj(raw.state)) return refused('corrupt')
  if (raw.version !== SAVE_VERSION || raw.shape !== buildShape()) return refused('old')
  const { day, phase, savedAt } = raw.info
  if (typeof day !== 'number' || typeof phase !== 'string' || !savedPhase(phase) || typeof savedAt !== 'number')
    return refused('corrupt')
  const state = raw.state as unknown as GameState
  const matches = isObj(state.clock) && state.clock.phase === phase && state.clock.day === day
  if (!matches || !runs(state)) return refused('corrupt')
  return { ok: true, info: { day, phase, savedAt }, state }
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
 * What the store calls after every publish: keep a win's score and forget an ended run; save at once when a day's
 * phase changes (the bench, going live, the stream's end), and otherwise every SAVE_EVERY_MS.
 */
export function persist(s: GameState, events: readonly GameEvent[], now = Date.now()): void {
  let due = now - lastSaveAt >= SAVE_EVERY_MS
  for (const ev of events) {
    if (ev.type === 'clock/won') {
      recordBest(s)
      return clearSave()
    }
    if (ev.type === 'clock/lost') return clearSave()
    if (ev.type === 'clock/bench' || ev.type === 'clock/live' || ev.type === 'clock/end') due = true
  }
  if (due) saveGame(s, now)
}
