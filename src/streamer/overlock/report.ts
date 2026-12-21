// What Overlock tells the simulation, about once a second: the counts since the last report, and the evidence the
// audience model needs (stream.md section 11) to tell good play from idling and from autopilot. Pure: the view calls
// makeReport, and the simulation imports these types.
import { BUCKETS, BUCKET_SEC, FRAME_W, IDLE_SEC, INTRO_SEC, timeLeft } from './engine'
import type { Bucket, MomentKind, OverlockMoment, OverlockState, Phase, Totals } from './engine'

export type { MomentKind, OverlockMoment, Totals }

/** The audience's window (stream.md 11). */
export const WINDOW_SEC = 8
export { IDLE_SEC }
/**
 * The kills a minute chat counts as full marks: perf (perfOf) rises with the window's kills to 1 at this rate, so at
 * 22.5 three kills in WINDOW_SEC are full marks. Nobody has measured where a real person's aim sits: the hands
 * (sim/systems/overlock/hand.ts) span about 5 to 29 kills a minute (the pro hand, the fastest the loop of looking and
 * acting allows with the facecam over the frame's corner), Overlock's scripted players read the state and kill 20 to
 * 52. A person's round-over card states the round's kills a minute (killsAMinute): once the owner's own round gives
 * his number, this is the line that moves the game to him (build-aim-w3k: the climb with it at 15 and 30). A
 * person's play reads by it at once. The season bots weigh Overlock by each hand's mean perf, OVERLOCK_PERF in
 * sim/bot.ts, measured at this constant: when it moves, run scripts/balance/overlock-aim.ts and put the hands' line it
 * prints there (hands.test.ts fails until then). The fixtures the expert bot plays move with it: at 15 with that line,
 * the 'agents' fixture (sim/fixtures.ts) reaches day 6 with no job running (agents/fixtures.test.ts fails; the rest of
 * the suite passes). Where it can go (fix-aim-w3k-r1, the climb from the floor, seeds
 * 1-8): sim/recover.test.ts passes with it at 10 and at 32.5. At 30 the careless hand (about 5 kills a minute) takes 8
 * to 10 days (mean 8.9) and the good hand 5, its most; at 35 the good hand takes 5.4 (the test fails) and one careless
 * seed 11; at 40 the careless hand takes 10.6 and the ordinary 6.75, past their 10 and 6. At 10 the ordinary hand
 * takes 4, its least. Past those ends, the comeback (audience tuning comebackRate) has to move with it.
 * (user, 2026-12-19) "why? explain how this happened through game mechanics; this indicates that something is
 * probably untuned. I mean we could have issues where the scripted players are either like perfect aimbots or really,
 * really, really bad"
 */
export const FULL_MARKS_KPM = 22.5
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

/** The last WINDOW_SEC seconds the keys were on the match, summed (windowOf). */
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
  /** Over the last WINDOW_SEC seconds the keys were on the match (windowOf). */
  window: OverlockWindow
  /** Skill over the window, 0..1: kills against FULL_MARKS_KPM's, times (0.5 + 0.5 x accuracy) (perfOf). */
  perf: number
  /** How the play reads, judged on the window and idleSec (statusOf). */
  status: OverlockStatus
  /** The half seconds the window keeps, settled by this report, oldest first: the evidence the next report goes on from. */
  kept: Bucket[]
  /** Engine seconds the keys left the match, while they are elsewhere; null while they are on it. */
  awayAt: number | null
  /** Engine seconds the keys came back to the match, -Infinity if they never left it; null while they are elsewhere. */
  backAt: number | null
  /** The hands have played the match since the keys came back to it. */
  playedBack: boolean
  /** And fired at it. */
  firedBack: boolean
  /** The window the keys left held a shot: the hands were shooting when they left. */
  firedBefore: boolean
  /** Seconds since the keys came back to the match, up to WINDOW_SEC (WINDOW_SEC when they never left it). */
  backSec: number
  /** The window is the kept one, the seconds the keys were on the match (makeReport): the hands play it since. */
  lent: boolean
  /** Seconds since the player last played, the seconds the game held them left out (engine Player.stillSec). */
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

/** The sums of `buckets`, oldest first, the newest `sec` seconds of play they cover. */
function sumOf(buckets: readonly Bucket[], sec: number): OverlockWindow {
  const w = { kills: 0, shots: 0, aimed: 0, hits: 0, travel: 0, up: 0, input: 0 }
  for (const b of buckets) {
    w.kills += b.kills
    w.shots += b.shots
    w.aimed += b.aimed
    w.hits += b.hits
    w.travel += b.travel
    w.up += b.up
    w.input += b.input
  }
  return {
    sec,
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

/** The last WINDOW_SEC seconds of the match, every one counted: what the window is while the keys never leave it. */
export function windowOf(s: OverlockState): OverlockWindow {
  const from = s.t - WINDOW_SEC
  const kept = s.buckets.filter((b) => b.at + BUCKET_SEC > from + 1e-9)
  return sumOf(kept, Math.max(0, s.t - Math.max(kept[0]?.at ?? s.t, from)))
}

export function perfOf(w: OverlockWindow): number {
  return Math.min(1, (w.kills * 60) / (FULL_MARKS_KPM * WINDOW_SEC)) * (0.5 + 0.5 * w.accuracy)
}

/** Seconds of the current round played: from the end of its intro to now, or to the round's end once it is over. */
export function roundPlayedSec(s: OverlockState): number {
  return Math.max(0, (s.phase === 'over' ? s.phaseAt : s.t) - s.roundAt - INTRO_SEC)
}

/**
 * The round's kills a minute: its kills x 60 / the seconds of it played, so a round cut short counts what was played;
 * 0 before a second of play. What the round-over card shows, a person's own number to set FULL_MARKS_KPM by.
 */
export function killsAMinute(s: OverlockState): number {
  const sec = roundPlayedSec(s)
  return sec > 0 ? (s.roundTotals.kills * 60) / sec : 0
}

/** The round's hits over its shots, 0 to 1; null before its first shot. */
export function roundHitRate(s: OverlockState): number | null {
  const t = s.roundTotals
  return t.shots > 0 ? t.hits / t.shots : null
}

/**
 * How the play reads: idle with the keys elsewhere or the hands still for IDLE_SEC; else judged once the gang was out
 * of cover for JUDGE_UP_SEC: a frozen aim or spraying over the window `w`; not one shot over `fresh`, the window's
 * seconds of this round, and never while the match holds the player (`now` 'held': held), when no shot is owed. A
 * round played before a trip that outlasted its end is no evidence that the hands do not shoot now; a frozen aim or a
 * spray carries across a death as it is, and the crosshair moves while down.
 */
export function statusOf(w: OverlockWindow, focused: boolean, idleSec: number, now: 'play' | 'held' = 'play', fresh = w): OverlockStatus {
  if (!focused) return { kind: 'idle', why: 'unfocused' }
  if (idleSec >= IDLE_SEC - 1e-9) return { kind: 'idle', why: 'no-input' }
  if (w.enemyUpSec >= JUDGE_UP_SEC) {
    if (w.aimTravel * FRAME_W < FROZEN_TRAVEL) return { kind: 'autopilot', why: 'frozen-aim' }
    const sprayed = w.kills <= 2 && w.shots >= SPRAY_SHOTS && w.aimedShots < SPRAY_AIMED * w.shots
    if (sprayed) return { kind: 'autopilot', why: 'spraying' }
  }
  if (now === 'play' && fresh.enemyUpSec >= JUDGE_UP_SEC && fresh.shots === 0) return { kind: 'autopilot', why: 'not-shooting' }
  return { kind: 'active' }
}

/**
 * The match holds the player: down and counting back in, just back in (Player.invulnUntil), on the round's results card,
 * or counting in the next round. No shot is owed then. Regression (verify-dip-w3o-r3, seeds 4831 and 4889): a hand that
 * hid behind the wall at 11 hp and died read "not shooting" on the seconds before its death for all 3 s of the countdown
 * and after it, worth -0.30 and "shoot at them" under the needle while no shot could be fired: interest 38 -> 9.
 */
const held = (s: OverlockState): boolean => s.phase !== 'play' || s.t < s.player.invulnUntil

const settled = (b: Bucket, t: number): boolean => b.at + BUCKET_SEC <= t + 1e-6

/**
 * A trip's first second is a glance, not a trip: the window counts it as seconds on the match with nothing pressed, so
 * that flicking away cannot hold the measure still (build-back-w3p: a hand that waved the mouse between seconds of chat
 * kept the reading of the play before them).
 */
export const GLANCE_SEC = 1
/**
 * Past this long away the trip is over as far as the window goes: the match was left, and its seconds count (with the
 * Overlock system's awaySec, after which a match the keys left reads idle on stream).
 */
export const KEEP_SEC = 20

/**
 * The half seconds the keys were on the match, kept across reports: the engine holds only the last WINDOW_SEC of the
 * match, and a trip of the hands can outlast it. A report knows where the keys are at itself and at the report before
 * (one is made the moment they move: reportNow). A half second settled between two reports that both found them
 * elsewhere counts only if it took input, or lies in the trip's first GLANCE_SEC or past its KEEP_SEC.
 */
function keptOf(s: OverlockState, prev: OverlockReport | null, focused: boolean, awayAt: number | null): Bucket[] {
  const was = prev ? prev.focused : focused
  const from = prev?.at ?? -Infinity
  const glance = (b: Bucket): boolean => awayAt !== null && b.at < awayAt + GLANCE_SEC - 1e-9
  const kept = [...(prev?.kept ?? [])]
  for (const b of s.buckets) {
    if (!settled(b, s.t) || settled(b, from)) continue
    // A glance's gang out of cover is no evidence that the hands do not shoot: they were away.
    if (was || b.input > 0) kept.push({ ...b })
    else if (glance(b)) kept.push({ ...b, up: 0 })
    else if (awayAt !== null && b.at >= awayAt + KEEP_SEC - 1e-9) kept.push({ ...b })
  }
  return kept.slice(-BUCKETS)
}

/** Took the hands' input since the report before: the engine's stillness started again, or a half second of it. */
function inputSince(s: OverlockState, prev: OverlockReport): boolean {
  if (s.player.stillSec < prev.idleSec - 1e-9) return true
  return s.buckets.some((b) => b.at + BUCKET_SEC > prev.at + 1e-9 && b.input > 0)
}

/**
 * When to report between the reports due once a second: the moment the keys leave the match or come back to it, and the
 * moment the hands first play it again after coming back, so that what the simulation reads changes when they do, not
 * up to a second later (OverlockView and the sim's headless player ask after every step).
 */
export function reportNow(s: OverlockState, prev: OverlockReport | null, focused: boolean): boolean {
  if (prev === null) return false
  if (prev.focused !== focused) return true
  return focused && !prev.playedBack && prev.backAt !== null && s.player.stillSec === 0
}

/**
 * The report for now. `prev` is the last report this view sent (null for the first), so the counts are the change
 * since then; `focused` is whether the player's keys reach Overlock, which only the view knows.
 * Back from a trip, once the hands play the match again, it is measured only on the seconds the keys were on it: the
 * window is the last WINDOW_SEC of them (kept), so the hands come back to the reading they left and it moves only with
 * what they do then, until the window holds only seconds since they came back. Hands that come back and play nothing
 * are measured on the match's every second, as they always were: the trip's seconds were no play.
 * Regression (verify-busy-w3l-r3): back from a 12 s prompt, the window was the trip's seconds (the gang out of cover,
 * no shot, the aim still), so the reports read autopilot for 3 to 4 s while the hand played: "Overlock looks like
 * autopilot" under the needle, a call-out (T) saying nothing, chat saying "wake up", and the stream worth less than an
 * empty frame. Regression (build-back-w3p): its perf was the trip's too, no kills while the keys were away, so the
 * stream sank in the seconds after the return until the window refilled, which three rounds of a timed hold in the
 * audience failed to paper over.
 */
export function makeReport(s: OverlockState, prev: OverlockReport | null, focused: boolean): OverlockReport {
  const before = prev?.totals ?? { kills: 0, headshots: 0, shots: 0, hits: 0, damageTaken: 0, deaths: 0 }
  const awayAt = focused ? null : prev && !prev.focused ? prev.awayAt : s.t
  const kept = keptOf(s, prev, focused, awayAt ?? prev?.awayAt ?? null)
  const backAt = !focused ? null : !prev ? -Infinity : prev.focused ? prev.backAt : s.t
  const playedBack = focused && prev !== null && (prev.focused ? prev.playedBack : false) || (prev !== null && focused && inputSince(s, prev))
  const firedBack = focused && backAt !== null && ((prev?.focused === true && prev.firedBack) || s.totals.shots > before.shots)
  // Hands that were shooting when they left get JUDGE_UP_SEC of the gang out to fire again before the lend ends, as
  // any hand that comes into play does; hands that were only waving the mouse get none (build-back-w3p: a flicker to
  // chat between seconds of waving, never firing, was paid as play: +2.2 to +2.7 interest over cf53a015).
  const firedBefore = focused && backAt !== null && (prev?.focused === true ? prev.firedBefore : kept.some((b) => b.shots > 0))
  const upBack = backAt === null ? 0 : s.buckets.reduce((x, b) => x + (b.at + BUCKET_SEC > backAt + 1e-9 ? b.up : 0), 0)
  const lent = focused && backAt !== null && playedBack && s.t - backAt < WINDOW_SEC && (firedBack || (firedBefore && upBack < JUDGE_UP_SEC))
  const last = s.buckets[s.buckets.length - 1]
  const open = last && !settled(last, s.t) ? [last] : []
  const secOf = (bs: Bucket[]): number => bs.reduce((x, b) => x + (settled(b, s.t) ? BUCKET_SEC : s.t - b.at), 0)
  const onMatch = [...kept, ...open].slice(-BUCKETS)
  const every = s.buckets.filter((b) => b.at + BUCKET_SEC > s.t - WINDOW_SEC + 1e-9)
  // Hands back on the match and playing it are judged on the seconds they were on it while the window still holds a
  // trip: its seconds are no evidence of how they play (verify-busy-w3l-r3). Its perf is theirs only once lent.
  const back = focused && backAt !== null && playedBack && s.t - backAt < WINDOW_SEC
  const judged = back ? onMatch : every
  const w = lent ? sumOf(onMatch, secOf(onMatch)) : windowOf(s)
  const wJudged = back ? sumOf(onMatch, secOf(onMatch)) : w
  // Not shooting is judged on this round's seconds (statusOf): build-back-w3p, a hand back on a new round read "not
  // shooting" on the old one's last seconds before a trip.
  const fresh = judged.filter((b) => b.at + BUCKET_SEC > s.roundAt + 1e-9)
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
    status: statusOf(wJudged, focused, s.player.stillSec, held(s) ? 'held' : 'play', fresh.length === judged.length ? wJudged : sumOf(fresh, secOf(fresh))),
    kept,
    awayAt,
    backAt,
    playedBack,
    firedBack,
    firedBefore,
    backSec: backAt === null ? 0 : Math.min(WINDOW_SEC, s.t - backAt),
    lent,
    idleSec: s.player.stillSec,
    focused,
    phase: s.phase,
    hp: Math.round(s.player.hp),
    score: s.score,
    timeLeft: timeLeft(s),
    totals: { ...s.totals },
  }
}
