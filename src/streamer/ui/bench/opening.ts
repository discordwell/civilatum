// The desk as each day's bench opened. Yesterday's pace was made with it, so whatever changed since (a lever pulled on
// the bench, Fast turned on live) shows as today's: on the bench as "With today's changes", and live in the top bar's
// forecast, which runs the rest of the day at the changed desk's speed. verify-teach-w3g-r2: after the bench said "With
// today's changes: about day 13", the top bar read yesterday's pace, day 39 in red, for two minutes; and a bench
// reloaded after a lever took the lever's desk for yesterday's, said day 39 again and advised a third terminal.
//
// Kept per state while the page lives, and in localStorage under the streamer/ prefix for a reload, for the run (its
// seed) and day it belongs to. Storage can be missing or blocked: every read and write is behind try/catch, and without
// it a reload counts the desk as it stands as the one the day opened with. A dev page never writes it.
import type { GameState } from '../../sim/types'
import { isDevSession } from '../url'
import { deskPace, handsOf, setupOf } from './levers'
import type { Setup } from './levers'
import { forecast } from './pace'
import type { Forecast } from './pace'

export const OPENING_KEY = 'streamer/opening'

interface Opening {
  seed: number
  day: number
  setup: Setup
}

const byState = new WeakMap<GameState, Opening>()

const storage = (): Storage | null => {
  try {
    return typeof window === 'undefined' || typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

const isSetup = (x: unknown): x is Setup => {
  const v = x as Setup | null
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof v.terms === 'number' &&
    typeof v.fast === 'boolean' &&
    typeof v.cap === 'number' &&
    typeof v.price === 'number' &&
    typeof v.conductor === 'boolean' &&
    typeof v.h === 'object' &&
    v.h !== null &&
    Array.isArray(v.h.slots)
  )
}

function read(): Opening | null {
  try {
    const raw = storage()?.getItem(OPENING_KEY)
    const o = raw ? (JSON.parse(raw) as Opening) : null
    return o && typeof o.seed === 'number' && typeof o.day === 'number' && isSetup(o.setup) ? o : null
  } catch {
    return null
  }
}

function write(o: Opening): void {
  if (isDevSession()) return
  try {
    storage()?.setItem(OPENING_KEY, JSON.stringify(o))
  } catch {
    // nothing to do: a reload then counts the desk as it stands
  }
}

const isFor = (o: Opening | null | undefined, s: GameState): o is Opening =>
  !!o && o.seed === s.seed && o.day === s.clock.day

/**
 * The desk as today's bench opened. The bench's first look records it; after that, and live, it is what was recorded.
 * Live with nothing recorded (a stream reloaded with no storage), the desk as it stands.
 */
export function openingOf(s: GameState): Setup {
  const mine = byState.get(s)
  if (isFor(mine, s)) return mine.setup
  const saved = read()
  if (isFor(saved, s)) {
    byState.set(s, saved)
    return saved.setup
  }
  const setup = setupOf(s)
  if (s.clock.phase === 'bench') {
    const o = { seed: s.seed, day: s.clock.day, setup }
    byState.set(s, o)
    write(o)
  }
  return setup
}

/** Today's desk against the one the day opened with, as the levers measure it: 1 when nothing changed. */
export const todayRatio = (s: GameState): number =>
  deskPace(setupOf(s), handsOf(s)) / Math.max(deskPace(openingOf(s), handsOf(s)), 1e-9)

/** The forecast the top bar prints while live: the rest of the day at today's desk (pace.ts forecast). */
export const liveForecast = (s: GameState): Forecast | null => forecast(s, todayRatio(s))
