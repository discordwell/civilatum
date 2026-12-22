// What Deadwatch tells the simulation, about once a second: the counts since the last report, and the evidence the
// audience model needs (stream.md section 11) to tell good play from idling and from autopilot. Pure: the view calls
// makeReport, and the simulation imports these types.
import { BUCKETS, BUCKET_SEC, GUNS, IDLE_SEC, aimingAt, nextWaveIn, wrap } from './engine'
import type { Bucket, DeadwatchMoment, DeadwatchState, MomentKind, Phase, Totals } from './engine'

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
 * prints there.
 * (user, 2026-12-19) "why? explain how this happened through game mechanics; this indicates that something is
 * probably untuned. I mean we could have issues where the scripted players are either like perfect aimbots or really,
 * really, really bad"
 */
export const FULL_MARKS_KPM = 22.5
/** A frozen aim is judged only over a window with someone to shoot (engine owed) for at least this long. */
export const JUDGE_UP_SEC = 3
/** Someone to shoot for this long since the last shot, the time the keys were elsewhere left out: not shooting. */
export const SHOT_OWED_SEC = 7
/** The share of a trip's seconds still excused once hands that came back have had their moment and made no move. */
export const TRIP_EXCUSED = 0.5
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
 * But not on fewer than SPRAY_MANY shots from a view that went to and fro this many widths: a hand after someone, and
 * missing. Regression (verify-fps-w3s-r1): backed into a corner and side-stepping, an honest hand put seven shots 0.5 to
 * 0.8 m wide of one at arm's length, near nobody by aimedWithin, and read as autopilot. In every such window of 3,000
 * honest matches the view had gone to and fro 2.8 widths or more; a spinner's and a side-stepper's never does
 * (notes/fix-fps-w3s-r1.md).
 */
export const FOLLOWING = 1.5
/**
 * Or this many shots with under SPRAY_HITS of them hits and under MISS_AIMED of them near anyone: a crowd is no aim. An
 * honest hand that misses a crowd ten times running still shot at somebody each time (no window of his had under 90% of
 * its shots near anyone, no sprayer's over 73%: notes/build-fps-w3s, evidence.ts, 960 honest days).
 */
export const SPRAY_MANY = 10
export const SPRAY_HITS = 0.18
export const MISS_AIMED = 0.8
/**
 * Or this many shots while the view turns this many times round, all one way. A player on the arrow keys turns as much
 * looking for someone, but that takes most of the window, and leaves him eight shots at the most (keysonly.mjs).
 */
export const SPIN_TURNS = 2.2
export const SPIN_SHOTS = 12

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

/** The last WINDOW_SEC seconds the keys were on the match, summed (windowOf). */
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
  /** How far the view turned, in widths of it. */
  aimTravel: number
  /** Times round it turned, left taken from right. */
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
  /** Over the last WINDOW_SEC seconds the keys were on the match (windowOf). */
  window: DeadwatchWindow
  /** Skill over the window, 0..1: kills against FULL_MARKS_KPM's, times (0.5 + 0.5 x accuracy) (perfOf). */
  perf: number
  /** How the play reads, judged on the window and idleSec (statusOf). */
  status: DeadwatchStatus
  /**
   * The half seconds the window keeps, settled by this report, oldest first: the evidence the next report goes on from.
   */
  kept: Bucket[]
  /**
   * Engine seconds the keys left the match, while they are elsewhere (a glance or a trip); null while they are on it.
   */
  awayAt: number | null
  /** The keys have been off the match for GLANCE_SEC or more: a trip, not a glance. */
  trip: boolean
  /** When the keys left: the engine's stillSec, and the seconds a shot had been owed (owedSec less owedAway). */
  stillAway: number
  owedLeft: number
  /** The engine's stillSec when the trip began: the stillness the hands left with, the glance's second in it. */
  stillLeft: number
  /** Engine seconds the keys last came back to the match, -Infinity if they never left it. */
  returnAt: number
  /** And whether from a trip (else a glance), and the engine's stillSec then. */
  tripBack: boolean
  stillBack: number
  /** The engine's own stillSec now: seconds since the last input, the seconds the game held the player left out. */
  still: number
  /** Back, the hands have played the match since (any input), and when they first did; null till then. */
  playedBack: boolean
  playedAt: number | null
  /** And shot, reloaded or swapped guns: more than a wave of the mouse. */
  actedBack: boolean
  /** Where the view pointed at their first input back; null till then. */
  aimBack: Pointing | null
  /**
   * The crosshair is on one of the dead now (engine aimingAt) and has moved there since the hands came back (AIM_MOVE),
   * and engine seconds it last was; null if it has not been.
   */
  aiming: boolean
  aimedAt: number | null
  /**
   * Back from a trip, the hands have not touched the match yet and have their REACT_SEC to (the breather between waves,
   * or the wait on the floor): the reading is what they left, and the audience pays it as a match nobody is at yet.
   */
  waiting: boolean
  /** Seconds since the keys came back, up to WINDOW_SEC; 0 while they are off the match. */
  backSec: number
  /**
   * The match is measured on the seconds the keys were on it and the stillness theirs: back, the hands are lent the
   * reading they left (makeReport). The audience's floor after a return holds only while it is.
   */
  lent: boolean
  /** The stillness the status judged: the seconds on the match since the hands last played while lent, else still. */
  idleSec: number
  /** The match holds the player: down, between waves, the count-in (held). */
  held: boolean
  /**
   * Engine seconds the match last let the player go (the end of a hold), -Infinity if it never held them; now while it
   * does.
   */
  freeAt: number
  /**
   * The engine's count of seconds a shot is owed (Player.owedSec), and how many of them ran on trips since that shot.
   */
  owedSec: number
  owedAway: number
  /** Whether the keys reach the match, as the view said; a glance and a trip are both false. */
  focused: boolean
  phase: Phase
  /** Seconds into the match's ending while one plays, else null: `at` and all the play above stand still for it. */
  ending: number | null
  /** Matches won in a row. */
  streak: number
  hp: number
  score: number
  /** Seconds until the next wave, or null while one is on. */
  timeLeft: number | null
  /** Since the view started. */
  totals: Totals
}

/** The sums of `buckets`, oldest first, the newest `sec` seconds of play they cover. */
function sumOf(buckets: readonly Bucket[], sec: number): DeadwatchWindow {
  const w = { kills: 0, shots: 0, aimed: 0, hits: 0, travel: 0, spin: 0, up: 0, input: 0 }
  for (const b of buckets) {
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
    sec,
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

/** The last WINDOW_SEC seconds of the match, every one counted: what the window is while the keys never leave it. */
export function windowOf(s: DeadwatchState): DeadwatchWindow {
  const from = s.t - WINDOW_SEC
  const kept = s.buckets.filter((b) => b.at + BUCKET_SEC > from + 1e-9)
  return sumOf(kept, Math.max(0, s.t - Math.max(kept[0]?.at ?? s.t, from)))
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

/**
 * How the play reads: idle with the keys elsewhere or the hands still for IDLE_SEC; else autopilot for a frozen aim or
 * spraying over the window `w`, or once a shot has been owed for SHOT_OWED_SEC. None is owed while the match holds the
 * player (held), but one owed before he went down still is: he who never fires is on the floor a third of the time, and
 * read as playing there he held a stream to midnight (build-fps-w3s). Honest hands never owe one that long.
 */
export function statusOf(w: DeadwatchWindow, focused: boolean, idleSec: number, owedSec: number): DeadwatchStatus {
  if (!focused) return { kind: 'idle', why: 'unfocused' }
  if (idleSec >= IDLE_SEC - 1e-9) return { kind: 'idle', why: 'no-input' }
  // A window cut short by a return has turned less: a hand shooting one who walks straight at it is not frozen.
  // Nor is one who let three walk into the crosshair and shot each: a parked aim never has every shot land.
  const onTarget = (w.shots >= SPRAY_SHOTS && w.hits >= AIMED_HITS * w.shots) || (w.shots >= 2 && w.hits === w.shots)
  const parked = w.aimTravel < FROZEN_TRAVEL * Math.min(1, w.sec / WINDOW_SEC) && w.inputSec < PARKED_SEC
  if (w.enemyUpSec >= JUDGE_UP_SEC && parked && !onTarget) return { kind: 'autopilot', why: 'frozen-aim' }
  const following = w.shots < SPRAY_MANY && w.aimTravel - (w.spin * 2 * Math.PI) / VIEW_RAD >= FOLLOWING
  const wild = w.shots >= SPRAY_SHOTS && w.aimedShots < SPRAY_AIMED * w.shots && !following
  const missing = w.shots >= SPRAY_MANY && w.hits < SPRAY_HITS * w.shots && w.aimedShots < MISS_AIMED * w.shots
  const spinning = w.shots >= SPIN_SHOTS && w.spin >= SPIN_TURNS
  if (!onTarget && w.kills <= 2 && (wild || missing || spinning)) return { kind: 'autopilot', why: 'spraying' }
  if (owedSec >= SHOT_OWED_SEC) return { kind: 'autopilot', why: 'not-shooting' }
  return { kind: 'active' }
}

/** The match holds the player: down, between two waves, or in the count-in. No new shot is owed then. */
const held = (s: DeadwatchState): boolean => s.phase !== 'play'

const settled = (b: Bucket, t: number): boolean => b.at + BUCKET_SEC <= t + 1e-6

/** Hands that took the match's input this recently are playing it. */
export const PLAYING_SEC = 2
/**
 * Keys off the match for under this long are a glance, not a trip: their seconds are the match's with nothing pressed,
 * judged as if the keys were on it (never "unfocused", so nothing pauses it). Regression (verify-back-w3p-r1): reported
 * the moment the keys left, half a second in chat with nothing typed was a trip paid the paused worth, and a flicker of
 * them between still seconds earned 4.4 more interest than sitting still.
 */
export const GLANCE_SEC = 1
/**
 * Past this long away the trip is over as far as the window goes: the match was left, and its seconds count (with the
 * Deadwatch system's awaySec, after which a match the keys left reads idle on stream).
 */
export const KEEP_SEC = 20
/**
 * Back on the match, the hands have this many seconds of its play (the engine's stillness: a countdown does not use
 * them up) to touch it before it is measured on its every second: a person's moment to find the mouse (a hand a second
 * late on the page, its first input up to half a second after: fix-back-w3p-r1). Until then it reads what they left.
 * Regression (verify-back-w3p-r1): the report made the moment the keys came back judged the trip's stillness, idle, and
 * chat said "he's AFK" before the hand had moved (on the page with 0.8 s to find the mouse: 31.1 -> 27.5).
 */
export const REACT_SEC = 2
/**
 * Back and playing, the hands keep the reading they left while they shoot, reload, swap guns or move the crosshair onto
 * someone, and for this long with someone to shoot (and LULL_SEC of the clock) since they came into play or last
 * found someone: the hands of sim/systems/deadwatch/hand.ts do one of the four within it on 95 returns in 100
 * (notes/fix-back-w3p-r1.md). A wave of the mouse is no play: the waver of verify-back-w3p-r1 is lent no more than it.
 */
export const UP_BACK_SEC = 1
export const LULL_SEC = 2.5
/**
 * A view turned at least this far (radians) since the hands came back is going somewhere: one left resting on the one
 * the hands were shooting when they left, and waved there, has found nobody.
 */
export const AIM_MOVE = 0.05 * VIEW_RAD

/** Where the view points. */
export interface Pointing {
  yaw: number
  pitch: number
}

/** The seconds with someone to shoot since engine seconds `from` (a half second that straddles it, pro rata). */
function upSince(s: DeadwatchState, from: number): number {
  let up = 0
  for (const b of s.buckets) {
    const after = Math.min(BUCKET_SEC, b.at + BUCKET_SEC - from)
    if (after > 1e-9) up += (b.up * after) / BUCKET_SEC
  }
  return up
}

/** The hands shot, started a reload or swapped guns since engine seconds `from`: more than a wave of the mouse. */
function acted(s: DeadwatchState, before: Totals, from: number): boolean {
  const { gun, reloadUntil, drawnAt } = s.player
  return s.totals.shots > before.shots || drawnAt >= from - 1e-9 || (reloadUntil !== null && reloadUntil - GUNS[gun].reload >= from - 1e-9)
}

/** The view has turned AIM_MOVE from `aimBack` onto one of the dead. */
const aimedOn = (s: DeadwatchState, aimBack: Pointing | null): boolean =>
  aimBack !== null && Math.hypot(wrap(s.player.yaw - aimBack.yaw), s.player.pitch - aimBack.pitch) >= AIM_MOVE && aimingAt(s)

/** Hands that had left someone standing in front of them this long without a shot were not playing: they waved. */
export const OWED_LEFT_SEC = 3
/**
 * The keys are back on the match from time away and in the first window of it, with hands that were playing when they
 * left: any input in the PLAYING_SEC before it, a glance's second on the match aside (a Say line, a second to find the
 * mouse and then a prompt is still play: 273 of 481 playing half seconds under the floor without it), and from a glance
 * no shot owed for OWED_LEFT_SEC. A glance leaves the window as it was, so all a return from one lends is the
 * audience's floor, and a flicker to chat after 4 s of waving the mouse bought it for the play after (fix-back-w3p-r1).
 * There it asked for a shot in the last 6 s; here the hall is empty for longer than that between two waves
 * (build-fps-w3s).
 */
const backOf = (r: Pick<DeadwatchReport, 'returnAt' | 'tripBack' | 'stillAway' | 'owedLeft'>, t: number): boolean =>
  t - r.returnAt < WINDOW_SEC && r.stillAway < PLAYING_SEC + GLANCE_SEC - 1e-9 && (r.tripBack || r.owedLeft < OWED_LEFT_SEC)

/**
 * The half seconds the keys were on the match, kept across reports: the engine holds only the last WINDOW_SEC of the
 * match, and a trip of the hands can outlast it. A report knows where the keys were at the report before (one is made
 * the moment they move and the moment a glance becomes a trip: reportNow). A half second settled since a report on a
 * trip counts only if it took input, began in the glance, or lies past the trip's KEEP_SEC.
 */
function keptOf(s: DeadwatchState, prev: DeadwatchReport | null): Bucket[] {
  const from = prev?.at ?? -Infinity
  const away = prev?.trip ? prev.awayAt! : null
  const kept = [...(prev?.kept ?? [])]
  for (const b of s.buckets) {
    if (!settled(b, s.t) || settled(b, from)) continue
    const tripped = away !== null && b.at >= away + GLANCE_SEC - 1e-9 && b.at < away + KEEP_SEC - 1e-9
    if (!tripped || b.input > 0) kept.push({ ...b })
  }
  return kept.slice(-BUCKETS)
}

/**
 * When to report between the reports due once a second, so that what the simulation reads changes when the hands do,
 * not up to a second later (DeadwatchView and the sim's headless player ask after every step): the moment the keys
 * leave the match or come back to it; the moment a glance becomes a trip; and during a return each change of the
 * match's phase and of whether it holds the player (a death, a respawn and the end of its grace, the end of a wave, the
 * next); and back, the hands' first input, the end of their REACT_SEC to find the mouse, their first move (a shot, a
 * reload, a swap, the crosshair onto someone) and the end of their UP_BACK_SEC to make one. A match's ending is told as
 * it begins, every second of it (the clock the reports are due by stands still), and as it ends.
 */
export function reportNow(s: DeadwatchState, prev: DeadwatchReport | null, focused: boolean): boolean {
  if (prev === null) return s.ending !== null
  if (prev.focused !== focused) return true
  if (s.ending || prev.ending !== null) return !s.ending || prev.ending === null || Math.floor(s.ending.sec) !== Math.floor(prev.ending)
  if (!focused) return !prev.trip && prev.awayAt !== null && s.t - prev.awayAt >= GLANCE_SEC - 1e-9
  const back = backOf(prev, s.t)
  // A change of phase or of hold matters to a return under way (its clocks run from the end of a hold). Elsewhere it
  // waits for the next report: one at every death and respawn moved the best scripted player's publishing a day later
  // on 2 seeds of 5.
  if (back && (held(s) !== prev.held || s.phase !== prev.phase)) return true
  if (!back) return false
  if (!prev.playedBack) return s.player.stillSec === 0 || (prev.lent && s.player.stillSec - prev.stillBack >= REACT_SEC - 1e-9)
  if (!prev.lent || prev.actedBack) return false
  if (acted(s, prev.totals, prev.returnAt) || aimedOn(s, prev.aimBack) !== prev.aiming) return true
  const from = Math.max(prev.playedAt!, prev.freeAt, prev.aimedAt ?? -Infinity)
  return upSince(s, from) >= UP_BACK_SEC - 1e-9 || s.t - from >= LULL_SEC - 1e-9
}

/**
 * The report for now. `prev` is the last report this view sent (null for the first), so the counts are the change
 * since then; `focused` is whether the player's keys reach Deadwatch, which only the view knows.
 * Back from time away, the match is measured only on the seconds the keys were on it (lent: the window the last
 * WINDOW_SEC of them, the stillness theirs), so the hands come back to the reading they left and it moves only with
 * what they do then: from the moment the keys land until they touch it or REACT_SEC of the match's play goes by, and
 * once they play it while they shoot, reload, swap guns or find someone, or have not yet had UP_BACK_SEC of someone to
 * shoot. Hands that come back and sit, or only wave the mouse, are measured on the match's every second, as they always
 * were: the trip was no play, and its seconds count against them (cf53a015). Autopilot is judged only on what the hands
 * did since they came into play (a return, a respawn, a round's start: statusOf).
 * Regression (verify-busy-w3l-r3): back from a 12 s prompt, the window was the trip's seconds (someone to shoot,
 * no shot, the aim still), so the reports read autopilot for 3 to 4 s while the hand played: "Deadwatch looks like
 * autopilot" under the needle, a call-out (T) saying nothing, chat saying "wake up", and the stream worth less than an
 * empty frame. Regression (build-back-w3p): its perf was the trip's too, no kills while the keys were away, so the
 * stream sank in the seconds after the return until the window refilled, which three rounds of a timed hold in the
 * audience failed to paper over. Regression (verify-back-w3p-r1): before the hands' first input the report judged the
 * trip (idle, -0.50, "he's AFK"); a hand that had been shooting got 3 s of the match for waving the mouse.
 */
export function makeReport(s: DeadwatchState, prev: DeadwatchReport | null, focused: boolean): DeadwatchReport {
  const before = prev?.totals ?? { kills: 0, headshots: 0, shots: 0, hits: 0, damageTaken: 0, deaths: 0 }
  const leaving = !focused && (prev === null || prev.focused)
  const awayAt = focused ? null : leaving ? s.t : prev!.awayAt
  const trip = awayAt !== null && s.t - awayAt >= GLANCE_SEC - 1e-9
  // The stillness on the match: keys that leave again while the hands have still to touch it after a trip left it
  // with the stillness they had on it, the trip's seconds not in it (fix-back-w3p-r1: a Say line, a second to find the
  // mouse and then a prompt read as hands that were not playing, 273 of 481 playing half seconds under the floor).
  const onMatchStill = prev !== null && prev.waiting ? s.player.stillSec - (prev.stillBack - prev.stillLeft) : s.player.stillSec
  const stillAway = leaving ? onMatchStill : (prev?.stillAway ?? Infinity)
  const owedLeft = leaving ? s.player.owedSec - (prev?.owedAway ?? 0) : (prev?.owedLeft ?? Infinity)
  const stillLeft = trip && !prev?.trip ? s.player.stillSec : (prev?.stillLeft ?? 0)
  const returning = focused && prev !== null && !prev.focused
  const returnAt = returning ? s.t : (prev?.returnAt ?? -Infinity)
  const tripBack = returning ? prev.trip : (prev?.tripBack ?? false)
  const stillBack = returning ? s.player.stillSec : (prev?.stillBack ?? 0)
  const back = focused && backOf({ returnAt, tripBack, stillAway, owedLeft }, s.t)
  const kept = keptOf(s, prev)
  // The same return as the report before, on this side of it.
  const same = back && prev !== null && prev.focused && prev.returnAt === returnAt
  const inputSince = (from: number): boolean => s.buckets.some((b) => b.at + BUCKET_SEC > from + 1e-9 && b.input > 0)
  const playedBack = back && ((same && prev.playedBack) || (same && s.player.stillSec < prev.still - 1e-9) || inputSince(Math.max(prev?.at ?? -Infinity, returnAt)))
  const playedAt = !playedBack ? null : same && prev.playedAt !== null ? prev.playedAt : s.t
  const aimBack = !playedBack ? null : same && prev.aimBack !== null ? prev.aimBack : { yaw: s.player.yaw, pitch: s.player.pitch }
  const actedBack = playedBack && ((same && prev.actedBack) || acted(s, before, returnAt))
  const aiming = playedBack && aimedOn(s, aimBack)
  // On someone now, or until now (the report made the moment the crosshair leaves them).
  const aimedAt = aiming || (same && prev.aiming) ? s.t : same && playedBack ? prev.aimedAt : null
  const waiting = back && !playedBack && s.player.stillSec - stillBack < REACT_SEC - 1e-9
  // The seconds with someone to shoot count against the hands from the later of their first input back, the end of a
  // hold and the last time the crosshair found someone: a hand a second late to the mouse, or back in from a death in
  // the trip, is not owed a shot before it can fire (seed 4908: respawned as the keys came back, read not shooting
  // through the respawn's grace).
  const freeAt = held(s) || prev?.held ? s.t : (prev?.freeAt ?? -Infinity)
  const from = Math.max(playedAt ?? Infinity, freeAt)
  const aimFrom = Math.max(from, aimedAt ?? -Infinity)
  // Lent until the hands' time to make a move is up; once it is, only a move lends it again (a death after it re-arms
  // nothing: verify-back-w3p-r1's waver, who died with the mouse waving, was lent the window again after each respawn).
  // A first input after REACT_SEC still gets its time: a person slow to the mouse is no waver.
  const waved = !same || prev.lent || !prev.playedBack
  const lent = back && (waiting || (playedBack && (actedBack || (waved && upSince(s, aimFrom) < UP_BACK_SEC - 1e-9 && s.t - aimFrom < LULL_SEC - 1e-9))))
  const last = s.buckets[s.buckets.length - 1]
  const open = last && !settled(last, s.t) ? [last] : []
  const secOf = (bs: Bucket[]): number => bs.reduce((x, b) => x + (settled(b, s.t) ? BUCKET_SEC : s.t - b.at), 0)
  const onMatch = [...kept, ...open].slice(-BUCKETS)
  // A player down from a shot taken while the keys were away reads as the match's every second until the hands make a
  // move: the death is what the match did, its own cost (verify-back-w3p-r1: a hand that died on every trip was read on
  // its kills from before it through each countdown). A wave that ended meanwhile is no one's fault: the breather
  // reads what the hands left.
  const w = lent && (actedBack || s.phase !== 'down') ? sumOf(onMatch, secOf(onMatch)) : windowOf(s)
  // The trip's seconds the engine counted still are not the hands' stillness on the match.
  const tripStill = tripBack ? stillBack - stillLeft : 0
  const idleSec = lent && !playedBack ? s.player.stillSec - tripStill : s.player.stillSec
  // Autopilot is judged only on what the hands did. While lent, on their seconds since they played it again: the trip's
  // other side, its glance and their moment to find the mouse are no evidence of how they aim (verify-back-w3p-r1: a
  // frozen aim on the glance and the wait, seed 4902).
  const mine = onMatch.filter((b) => b.at + BUCKET_SEC > from + 1e-9)
  const wJudged = lent ? sumOf(mine, secOf(mine)) : w
  // No shot is owed for the seconds of a trip while its return is lent; to hands that came back and have still not made a
  // move, half of them are: with none, a wave of the mouse after a prompt paid 4 points more than the same wave without
  // leaving. A shot wipes the count, and those seconds with it.
  const owedSec = s.player.owedSec
  const shot = prev !== null && owedSec < prev.owedSec
  const owedAway = (shot ? 0 : (prev?.owedAway ?? 0)) + (trip || prev?.trip ? owedSec - (shot ? 0 : (prev?.owedSec ?? 0)) : 0)
  return {
    at: s.t,
    span: prev ? s.t - prev.at : s.t,
    kills: s.totals.kills - before.kills,
    headshots: s.totals.headshots - before.headshots,
    shots: s.totals.shots - before.shots,
    hits: s.totals.hits - before.hits,
    damageTaken: s.totals.damageTaken - before.damageTaken,
    deaths: s.totals.deaths - before.deaths,
    moments: s.moments.filter((m) => m.at > (prev?.at ?? -1)),
    window: w,
    perf: perfOf(w),
    status: statusOf(wJudged, !trip, idleSec, owedSec - owedAway * (lent ? 1 : TRIP_EXCUSED)),
    kept,
    awayAt,
    trip,
    stillAway,
    owedLeft,
    stillLeft,
    returnAt,
    tripBack,
    stillBack,
    still: s.player.stillSec,
    playedBack,
    playedAt,
    actedBack,
    aimBack,
    aiming,
    aimedAt,
    waiting: waiting && tripBack,
    backSec: !focused ? 0 : Math.min(WINDOW_SEC, s.t - returnAt),
    lent,
    idleSec,
    held: held(s),
    freeAt,
    owedSec,
    owedAway,
    focused,
    phase: s.phase,
    ending: s.ending?.sec ?? null,
    streak: s.streak,
    hp: Math.round(s.player.hp),
    score: s.score,
    timeLeft: nextWaveIn(s),
    totals: { ...s.totals },
  }
}
