// What Deadwatch tells the simulation, about once a second: the counts since the last report, and the evidence the
// audience model needs (stream.md section 11) to tell good play from idling and from autopilot. Pure: the view calls
// makeReport, and the simulation imports these types.
import { BUCKET_SEC, IDLE_SEC, nextWaveIn } from './engine'
import type { MomentKind, DeadwatchMoment, DeadwatchState, Phase, Totals } from './engine'

export type { MomentKind, DeadwatchMoment, Totals }

/** The audience's window (stream.md 11). */
export const WINDOW_SEC = 8
/** One width of the view, in radians (look.ts fovFor): how far the view turned is counted in them. */
export const VIEW_RAD = (76 * Math.PI) / 180
export { IDLE_SEC }
/**
 * The kills a minute chat counts as full marks: perf (perfOf) rises with the window's kills to 1 at this rate, so at
 * 22.5 three kills in WINDOW_SEC are full marks. Nobody has measured where a real person's aim sits: the hands
 * (sim/systems/deadwatch/hand.ts) span about 4 to 32 kills a minute, and were set so that each scores what the hand of
 * its name scored in the shooter this one replaced (build-fps-w3s). A person's scoreboard states the round's kills a
 * minute (killsAMinute): once the owner's own round gives his number, this is the line that moves the game to him. A
 * person's play reads by it at once. The season bots weigh Deadwatch by each hand's mean perf, DEADWATCH_PERF in
 * sim/bot.ts, measured at this constant: when it moves, run scripts/balance/deadwatch-aim.ts and put the hands' line it
 * prints there (hands.test.ts fails until then).
 * (user, 2026-12-19) "why? explain how this happened through game mechanics; this indicates that something is
 * probably untuned. I mean we could have issues where the scripted players are either like perfect aimbots or really,
 * really, really bad"
 */
export const FULL_MARKS_KPM = 22.5
/** A frozen aim is judged only over a window with someone to shoot (engine owed) for at least this long. */
export const JUDGE_UP_SEC = 3
/** Someone to shoot for this long since the last shot, the time the keys were elsewhere left out: not shooting. */
export const SHOT_OWED_SEC = 7
/** Under this many widths of the view turned in a whole window, the aim is frozen: one spot held (stream.md 11). */
export const FROZEN_TRAVEL = 0.1
/** And with less than this of any input: a player on the keys aims by side-stepping, and turns nothing. */
export const PARKED_SEC = 1
/**
 * Whoever hits this share of SPRAY_SHOTS shots or more was aiming, however little or much the view turned: down an
 * aisle the dead walk straight into the crosshair, and a player on the arrow keys looks round by holding one down.
 */
export const AIMED_HITS = 0.4
/** At least this many shots, fewer than SPRAY_AIMED of them near anyone, and at most two lucky kills: spraying. */
export const SPRAY_SHOTS = 6
export const SPRAY_AIMED = 0.3
/**
 * Or this many shots with under SPRAY_HITS of them hits, however near they passed: a crowd is no aim (360 days of
 * honest hands: never under 20%; a sprayer: 13% or less, nine times in ten).
 */
export const SPRAY_MANY = 10
export const SPRAY_HITS = 0.18
/** Or shooting while the view turns this many times round, all one way. */
export const SPIN_TURNS = 2.2

export type IdleWhy = 'no-input' | 'unfocused'
/**
 * Why play reads as autopilot:
 * - frozen-aim: the view barely turned with someone to shoot, whatever was fired (a lucky kill does not excuse it);
 * - spraying: shooting a lot at nobody, or hitting next to nothing, or spinning on the spot (two lucky kills do not
 *   excuse it);
 * - not-shooting: input, but not one shot at the dead in front of the player (walking about, waving the mouse).
 */
export type AutopilotWhy = 'frozen-aim' | 'spraying' | 'not-shooting'

export type DeadwatchStatus =
  | { kind: 'active' }
  | { kind: 'idle'; why: IdleWhy }
  | { kind: 'autopilot'; why: AutopilotWhy }

/** The last WINDOW_SEC seconds, summed. */
export interface DeadwatchWindow {
  /** Seconds the window covers: less than WINDOW_SEC in the first seconds of a session. */
  sec: number
  kills: number
  shots: number
  /** Shots that passed near one of the dead in the clear, hit or miss: the player was aiming at someone. */
  aimedShots: number
  hits: number
  /** Hits over shots, or 1 with no shots. */
  accuracy: number
  /** How far the crosshair travelled, in widths of the frame. */
  aimTravel: number
  /** Times round the view turned, left taken from right. */
  spin: number
  /** Seconds there was someone to shoot (engine owed). */
  enemyUpSec: number
  /** Seconds with any input. */
  inputSec: number
}

export interface DeadwatchReport {
  /** Engine seconds at this report. */
  at: number
  /** Seconds since the previous report. */
  span: number
  /** Since the previous report. */
  kills: number
  headshots: number
  shots: number
  hits: number
  damageTaken: number
  deaths: number
  moments: DeadwatchMoment[]
  /** Over the last WINDOW_SEC. */
  window: DeadwatchWindow
  /** Skill over the window, 0..1: kills against FULL_MARKS_KPM's, times (0.5 + 0.5 x accuracy) (perfOf). */
  perf: number
  /** How the play reads, judged on the window's seconds outside `away` (statusOf). */
  status: DeadwatchStatus
  /**
   * The stretches of the window, in engine seconds, in which the keys were elsewhere as far as the reports know: each
   * from the last report that found them on the match to the first that found them back. Oldest first.
   */
  away: [number, number][]
  /**
   * The engine's count of seconds a shot is owed (Player.owedSec), and how many of them ran while the keys were away.
   */
  owedSec: number
  owedAway: number
  /** Seconds since the player last played, the seconds the game held them left out (engine Player.stillSec). */
  idleSec: number
  focused: boolean
  phase: Phase
  hp: number
  score: number
  /** Seconds until the next wave, or null while one is on. */
  timeLeft: number | null
  /** Since the view started. */
  totals: Totals
}

/**
 * The last WINDOW_SEC seconds, leaving out each half second that touches a stretch in `away` and took no input: the
 * keys were elsewhere then. A half second with input was played, whenever in the stretch the keys came back.
 */
export function windowOf(s: DeadwatchState, away: readonly (readonly [number, number])[] = []): DeadwatchWindow {
  const from = s.t - WINDOW_SEC
  const w = { kills: 0, shots: 0, aimed: 0, hits: 0, travel: 0, spin: 0, up: 0, input: 0 }
  let start = s.t
  for (const b of s.buckets) {
    if (b.at + BUCKET_SEC <= from + 1e-9) continue
    if (b.input === 0 && away.some(([f, t]) => b.at < t && b.at + BUCKET_SEC > f)) continue
    start = Math.min(start, b.at)
    w.kills += b.kills
    w.shots += b.shots
    w.aimed += b.aimed
    w.hits += b.hits
    w.travel += b.travel
    w.spin += b.spin
    w.up += b.up
    w.input += b.input
  }
  return {
    sec: Math.max(0, s.t - Math.max(start, from)),
    kills: w.kills,
    shots: w.shots,
    aimedShots: w.aimed,
    hits: w.hits,
    accuracy: w.shots > 0 ? w.hits / w.shots : 1,
    aimTravel: w.travel / VIEW_RAD,
    spin: Math.abs(w.spin) / (2 * Math.PI),
    enemyUpSec: w.up,
    inputSec: w.input,
  }
}

export function perfOf(w: DeadwatchWindow): number {
  return Math.min(1, (w.kills * 60) / (FULL_MARKS_KPM * WINDOW_SEC)) * (0.5 + 0.5 * w.accuracy)
}

/** Seconds of the current round played: from its wave's start to now, or to its end once it is cleared. */
export function roundPlayedSec(s: DeadwatchState): number {
  return s.phase === 'intro' ? 0 : Math.max(0, (s.phase === 'over' ? s.phaseAt : s.t) - s.roundAt)
}

/**
 * The round's kills a minute: its kills x 60 / the seconds of it played, so a round cut short counts what was played;
 * 0 before a second of play. What its scoreboard shows, a person's own number to set FULL_MARKS_KPM by.
 */
export function killsAMinute(s: DeadwatchState): number {
  const sec = roundPlayedSec(s)
  return sec > 0 ? (s.roundTotals.kills * 60) / sec : 0
}

/** The round's hits over its shots, 0 to 1; null before its first shot. */
export function roundHitRate(s: DeadwatchState): number | null {
  const t = s.roundTotals
  return t.shots > 0 ? t.hits / t.shots : null
}

export function statusOf(s: DeadwatchState, w: DeadwatchWindow, focused: boolean, owedSec = s.player.owedSec): DeadwatchStatus {
  if (!focused) return { kind: 'idle', why: 'unfocused' }
  if (s.player.stillSec >= IDLE_SEC - 1e-9) return { kind: 'idle', why: 'no-input' }
  const onTarget = w.shots >= SPRAY_SHOTS && w.hits >= AIMED_HITS * w.shots
  const parked = w.aimTravel < FROZEN_TRAVEL && w.inputSec < PARKED_SEC
  if (w.enemyUpSec >= JUDGE_UP_SEC && parked && !onTarget) return { kind: 'autopilot', why: 'frozen-aim' }
  const wild = w.shots >= SPRAY_SHOTS && w.aimedShots < SPRAY_AIMED * w.shots
  const missing = w.shots >= SPRAY_MANY && w.hits < SPRAY_HITS * w.shots
  const spinning = w.shots >= SPRAY_SHOTS && w.spin >= SPIN_TURNS
  if (!onTarget && w.kills <= 2 && (wild || missing || spinning)) return { kind: 'autopilot', why: 'spraying' }
  if (owedSec >= SHOT_OWED_SEC) return { kind: 'autopilot', why: 'not-shooting' }
  return { kind: 'active' }
}

/**
 * The stretches the keys were elsewhere, with the seconds since `prev`: the keys away now, or away at `prev` (back in
 * between), count the whole of them, since they left or came back somewhere between two reports.
 */
function awayOf(s: DeadwatchState, prev: DeadwatchReport | null, focused: boolean): [number, number][] {
  const kept = (prev?.away ?? []).filter(([, to]) => to > s.t - WINDOW_SEC)
  if (focused && (prev === null || prev.focused)) return kept
  const from = prev?.at ?? 0
  const last = kept[kept.length - 1]
  return last && last[1] >= from ? [...kept.slice(0, -1), [last[0], s.t]] : [...kept, [from, s.t]]
}

/**
 * The report for now. `prev` is the last report this view sent (null for the first), so the counts are the change
 * since then; `focused` is whether the player's keys reach Deadwatch, which only the view knows.
 * The play is judged only on the seconds the keys were on the match: seconds they were elsewhere are no evidence of how
 * the hands play. Regression (verify-busy-w3l-r3): back from a 12 s prompt, the window was the trip's seconds (someone
 * to shoot, no shot, the aim still), so the reports read autopilot for 3 to 4 s while the hand played: "Deadwatch
 * looks like autopilot" under the needle, a call-out (T) saying nothing, chat saying "wake up", and the stream worth
 * less than an empty frame. Perf still counts the whole window: chat saw no kills while the keys were away.
 */
export function makeReport(s: DeadwatchState, prev: DeadwatchReport | null, focused: boolean): DeadwatchReport {
  const before = prev?.totals ?? { kills: 0, headshots: 0, shots: 0, hits: 0, damageTaken: 0, deaths: 0 }
  const w = windowOf(s)
  const away = awayOf(s, prev, focused)
  const since = prev?.at ?? -1
  // No shot is owed for the seconds the keys were elsewhere; a shot wipes the count, and those seconds with it.
  const owedSec = s.player.owedSec
  const shot = prev !== null && owedSec < prev.owedSec
  const off = !focused || (prev !== null && !prev.focused)
  const owedAway = (shot ? 0 : (prev?.owedAway ?? 0)) + (off ? owedSec - (shot ? 0 : (prev?.owedSec ?? 0)) : 0)
  return {
    at: s.t,
    span: prev ? s.t - prev.at : s.t,
    kills: s.totals.kills - before.kills,
    headshots: s.totals.headshots - before.headshots,
    shots: s.totals.shots - before.shots,
    hits: s.totals.hits - before.hits,
    damageTaken: s.totals.damageTaken - before.damageTaken,
    deaths: s.totals.deaths - before.deaths,
    moments: s.moments.filter((m) => m.at > since),
    window: w,
    perf: perfOf(w),
    status: statusOf(s, away.length > 0 ? windowOf(s, away) : w, focused, owedSec - owedAway),
    away,
    owedSec,
    owedAway,
    idleSec: s.player.stillSec,
    focused,
    phase: s.phase,
    hp: Math.round(s.player.hp),
    score: s.score,
    timeLeft: nextWaveIn(s),
    totals: { ...s.totals },
  }
}

