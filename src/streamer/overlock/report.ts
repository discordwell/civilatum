// What Overlock tells the simulation, about once a second: the counts since the last report, and the evidence the
// audience model needs (stream.md section 11) to tell good play from idling and from autopilot. Pure: the view calls
// makeReport, and the simulation imports these types.
import { BUCKET_SEC, FRAME_W, timeLeft } from './engine'
import type { MomentKind, OverlockMoment, OverlockState, Phase, Totals } from './engine'

export type { MomentKind, OverlockMoment, Totals }

/** The audience's window (stream.md 11). */
export const WINDOW_SEC = 8
/** No input for this long reads as idle. */
export const IDLE_SEC = 3
/** Autopilot is judged only over a window where the gang was out of cover at least this long. */
export const JUDGE_UP_SEC = 3
/** Under this much crosshair travel in the window, the aim is frozen: one spot held (stream.md 11: 10% of a width). */
export const FROZEN_TRAVEL = 0.1 * FRAME_W
/** At least this many shots, fewer than SPRAY_AIMED of them aimed at anyone, and at most two lucky kills: spraying. */
export const SPRAY_SHOTS = 6
export const SPRAY_AIMED = 0.5

export type IdleWhy = 'no-input' | 'unfocused'
/**
 * Why play reads as autopilot:
 * - frozen-aim: the crosshair barely moved while the gang was up, whatever was fired (a lucky kill does not excuse it);
 * - spraying: shooting a lot, mostly nowhere near anyone (a lucky kill or two does not excuse it);
 * - not-shooting: input, but not one shot while the gang was up (hiding behind the wall, waving the mouse).
 */
export type AutopilotWhy = 'frozen-aim' | 'spraying' | 'not-shooting'

export type OverlockStatus =
  | { kind: 'active' }
  | { kind: 'idle'; why: IdleWhy }
  | { kind: 'autopilot'; why: AutopilotWhy }

/** The last WINDOW_SEC seconds, summed. */
export interface OverlockWindow {
  /** Seconds the window covers: less than WINDOW_SEC in the first seconds of a session. */
  sec: number
  kills: number
  shots: number
  /** Shots that landed near an enemy out of cover, hit or miss: the player was aiming at someone. */
  aimedShots: number
  hits: number
  /** Hits over shots, or 1 with no shots. */
  accuracy: number
  /** How far the crosshair travelled, in widths of the frame. */
  aimTravel: number
  /** Seconds at least one enemy was out of cover. */
  enemyUpSec: number
  /** Seconds with any input. */
  inputSec: number
}

export interface OverlockReport {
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
  moments: OverlockMoment[]
  /** Over the last WINDOW_SEC. */
  window: OverlockWindow
  /** Skill over the window, 0..1: min(1, kills / 3) x (0.5 + 0.5 x accuracy) (stream.md 11). */
  perf: number
  status: OverlockStatus
  /** Seconds since the player's last input. */
  idleSec: number
  focused: boolean
  phase: Phase
  hp: number
  score: number
  /** Seconds left in the round, or null in an endless match. */
  timeLeft: number | null
  /** Since the view started. */
  totals: Totals
}

export function windowOf(s: OverlockState): OverlockWindow {
  const from = s.t - WINDOW_SEC
  const w = { kills: 0, shots: 0, aimed: 0, hits: 0, travel: 0, up: 0, input: 0 }
  let start = s.t
  for (const b of s.buckets) {
    if (b.at + BUCKET_SEC <= from + 1e-9) continue
    start = Math.min(start, b.at)
    w.kills += b.kills
    w.shots += b.shots
    w.aimed += b.aimed
    w.hits += b.hits
    w.travel += b.travel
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
    aimTravel: w.travel / FRAME_W,
    enemyUpSec: w.up,
    inputSec: w.input,
  }
}

export function perfOf(w: OverlockWindow): number {
  return Math.min(1, w.kills / 3) * (0.5 + 0.5 * w.accuracy)
}

export function statusOf(s: OverlockState, w: OverlockWindow, focused: boolean): OverlockStatus {
  if (!focused) return { kind: 'idle', why: 'unfocused' }
  if (s.t - s.player.lastInputAt >= IDLE_SEC) return { kind: 'idle', why: 'no-input' }
  if (w.enemyUpSec < JUDGE_UP_SEC) return { kind: 'active' }
  if (w.aimTravel * FRAME_W < FROZEN_TRAVEL) return { kind: 'autopilot', why: 'frozen-aim' }
  if (w.shots === 0) return { kind: 'autopilot', why: 'not-shooting' }
  const sprayed = w.kills <= 2 && w.shots >= SPRAY_SHOTS && w.aimedShots < SPRAY_AIMED * w.shots
  if (sprayed) return { kind: 'autopilot', why: 'spraying' }
  return { kind: 'active' }
}

/**
 * The report for now. `prev` is the last report this view sent (null for the first), so the counts are the change
 * since then; `focused` is whether the player's keys reach Overlock, which only the view knows.
 */
export function makeReport(s: OverlockState, prev: OverlockReport | null, focused: boolean): OverlockReport {
  const before = prev?.totals ?? { kills: 0, headshots: 0, shots: 0, hits: 0, damageTaken: 0, deaths: 0 }
  const w = windowOf(s)
  const since = prev?.at ?? -1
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
    status: statusOf(s, w, focused),
    idleSec: Math.max(0, s.t - s.player.lastInputAt),
    focused,
    phase: s.phase,
    hp: Math.round(s.player.hp),
    score: s.score,
    timeLeft: timeLeft(s),
    totals: { ...s.totals },
  }
}

