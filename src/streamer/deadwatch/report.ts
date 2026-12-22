// What Deadwatch tells the simulation, about once a second: the counts since the last report, and the evidence the
// audience model needs (stream.md section 11) to tell good play from idling and from autopilot. Pure: the view calls
// makeReport, and the simulation imports these types.
import { AIMED_RADIUS, BUCKETS, BUCKET_SEC, FRAME_W, IDLE_SEC, INTRO_SEC, RELOAD_SEC, cameraOf, enemyShape, exposed, timeLeft } from './engine'
import type { Bucket, MomentKind, DeadwatchMoment, DeadwatchState, Phase, Totals } from './engine'

export type { MomentKind, DeadwatchMoment, Totals }

/** The audience's window (stream.md 11). */
export const WINDOW_SEC = 8
export { IDLE_SEC }
/**
 * The kills a minute chat counts as full marks: perf (perfOf) rises with the window's kills to 1 at this rate, so at
 * 22.5 three kills in WINDOW_SEC are full marks. Nobody has measured where a real person's aim sits: the hands
 * (sim/systems/deadwatch/hand.ts) span about 5 to 29 kills a minute (the pro hand, the fastest the loop of looking and
 * acting allows with the facecam over the frame's corner), Deadwatch's scripted players read the state and kill 20 to
 * 52. A person's round-over card states the round's kills a minute (killsAMinute): once the owner's own round gives
 * his number, this is the line that moves the game to him (build-aim-w3k: the climb with it at 15 and 30). A
 * person's play reads by it at once. The season bots weigh Deadwatch by each hand's mean perf, DEADWATCH_PERF in
 * sim/bot.ts, measured at this constant: when it moves, run scripts/balance/deadwatch-aim.ts and put the hands' line it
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
  /** The half seconds the window keeps, settled by this report, oldest first: the evidence the next report goes on from. */
  kept: Bucket[]
  /** Engine seconds the keys left the match, while they are elsewhere (a glance or a trip); null while they are on it. */
  awayAt: number | null
  /** The keys have been off the match for GLANCE_SEC or more: a trip, not a glance. */
  trip: boolean
  /** When the keys left: the engine's stillSec, and the seconds since the hands' last shot. */
  stillAway: number
  shotAway: number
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
  /** And shot, reloaded or ducked: more than a wave of the mouse. */
  actedBack: boolean
  /** Where the crosshair was at their first input back; null till then. */
  aimBack: { x: number; y: number } | null
  /**
   * The crosshair is on someone out of cover now (aimingAt) and has moved there since the hands came back (AIM_MOVE),
   * and engine seconds it last was; null if it has not been.
   */
  aiming: boolean
  aimedAt: number | null
  /**
   * Back from a trip, the hands have not touched the match yet and have their REACT_SEC to (a countdown or the results
   * card waiting for them): the reading is what they left, and the audience pays it as a match nobody is at yet.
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
  /** The match holds the player: down, just back in, the results card, the count-in (held). */
  held: boolean
  /** Engine seconds the match last let the player go (the end of a hold), -Infinity if it never held them; now while it does. */
  freeAt: number
  /** Whether the keys reach the match, as the view said; a glance and a trip are both false. */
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
function sumOf(buckets: readonly Bucket[], sec: number): DeadwatchWindow {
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
export function windowOf(s: DeadwatchState): DeadwatchWindow {
  const from = s.t - WINDOW_SEC
  const kept = s.buckets.filter((b) => b.at + BUCKET_SEC > from + 1e-9)
  return sumOf(kept, Math.max(0, s.t - Math.max(kept[0]?.at ?? s.t, from)))
}

export function perfOf(w: DeadwatchWindow): number {
  return Math.min(1, (w.kills * 60) / (FULL_MARKS_KPM * WINDOW_SEC)) * (0.5 + 0.5 * w.accuracy)
}

/** Seconds of the current round played: from the end of its intro to now, or to the round's end once it is over. */
export function roundPlayedSec(s: DeadwatchState): number {
  return Math.max(0, (s.phase === 'over' ? s.phaseAt : s.t) - s.roundAt - INTRO_SEC)
}

/**
 * The round's kills a minute: its kills x 60 / the seconds of it played, so a round cut short counts what was played;
 * 0 before a second of play. What the round-over card shows, a person's own number to set FULL_MARKS_KPM by.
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
 * How the play reads: idle with the keys elsewhere or the hands still for IDLE_SEC; else judged once the gang was out
 * of cover for JUDGE_UP_SEC: a frozen aim or spraying over the window `w`; not one shot over `fresh`, the window's
 * seconds of this round, and never while the match holds the player (`now` 'held': held), when no shot is owed. A
 * round played before a trip that outlasted its end is no evidence that the hands do not shoot now; a frozen aim or a
 * spray carries across a death as it is, and the crosshair moves while down.
 */
export function statusOf(w: DeadwatchWindow, focused: boolean, idleSec: number, now: 'play' | 'held' = 'play', fresh = w): DeadwatchStatus {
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
 * The match holds the player: down and counting back in, just back in (Player.invulnUntil), on the round's results
 * card, or counting in the next round. No shot is owed then. Regression (verify-dip-w3o-r3, seeds 4831 and 4889): a
 * hand that hid behind the wall at 11 hp and died read "not shooting" on the seconds before its death for all 3 s of
 * the countdown and after it, worth -0.30 and "shoot at them" under the needle while no shot could be fired: interest
 * 38 -> 9.
 */
const held = (s: DeadwatchState): boolean => s.phase !== 'play' || s.t < s.player.invulnUntil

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
 * Back and playing, the hands keep the reading they left while they shoot, reload, duck or move the crosshair onto
 * someone, and for this long of the gang out of cover (and LULL_SEC of the clock) since they came into play or last
 * found someone: the hands of sim/systems/deadwatch/hand.ts do one of the four within it on 95 returns in 100
 * (notes/fix-back-w3p-r1.md). A wave of the mouse is no play: the waver of verify-back-w3p-r1 is lent no more than it.
 */
export const UP_BACK_SEC = 1
export const LULL_SEC = 2.5
/**
 * A crosshair moved at least this far since the hands came back is going somewhere: one left resting on the man the
 * hands were shooting when they left, and waved there, has found nobody.
 */
export const AIM_MOVE = 0.05 * FRAME_W

/** The gang's seconds out of cover since engine seconds `from` (a half second that straddles it, pro rata). */
function upSince(s: DeadwatchState, from: number): number {
  let up = 0
  for (const b of s.buckets) {
    const after = Math.min(BUCKET_SEC, b.at + BUCKET_SEC - from)
    if (after > 1e-9) up += (b.up * after) / BUCKET_SEC
  }
  return up
}

/**
 * The crosshair is on someone out of cover: within AIMED_RADIUS of their height from their middle, the engine's own
 * test of a shot fired at someone (engine aimedAt). A hand back on the match finds a target before it fires.
 */
export function aimingAt(s: DeadwatchState): boolean {
  const cam = cameraOf(s)
  const aim = s.player.aim
  return s.enemies.some((e) => {
    if (!exposed(e)) return false
    const sh = enemyShape(cam, e, s.t)
    const tall = sh.body.y1 - sh.head.y0
    return Math.hypot(aim.x - (sh.body.x0 + sh.body.x1) / 2, aim.y - (sh.head.y0 + sh.body.y1) / 2) < AIMED_RADIUS * tall
  })
}

/**
 * The hands shot, started a reload, hold the cover key or clicked the results card on to a new round since engine
 * seconds `from`: more than a wave of the mouse.
 */
const acted = (s: DeadwatchState, before: Totals, from: number): boolean =>
  s.totals.shots > before.shots ||
  s.player.coverHeld ||
  s.roundAt >= from - 1e-9 ||
  (s.player.reloadUntil !== null && s.player.reloadUntil - RELOAD_SEC >= from - 1e-9)

/** The crosshair has moved AIM_MOVE from `aimBack` onto someone out of cover. */
const aimedOn = (s: DeadwatchState, aimBack: { x: number; y: number } | null): boolean =>
  aimBack !== null && Math.hypot(s.player.aim.x - aimBack.x, s.player.aim.y - aimBack.y) >= AIM_MOVE && aimingAt(s)

/**
 * The keys are back on the match from time away and in the first window of it, with hands that were playing when they
 * left: any input in the PLAYING_SEC before it, a glance's second on the match aside (a Say line, a second to find the
 * mouse and then a prompt is still play: 273 of 481 playing half seconds under the floor without it), and from a glance a shot in the IDLE_SEC before it (a glance leaves the
 * window as it was, so all a return from one lends is the audience's floor: fix-back-w3p-r1, a flicker to chat after 4
 * s of waving the mouse bought it for the play after, +2.3 with 8 s, +1.7 with 6; with 3 s, an ask answered in a second
 * lost the floor on 54 playing half seconds of 1,192, 27 with 6).
 */
const backOf = (r: Pick<DeadwatchReport, 'returnAt' | 'tripBack' | 'stillAway' | 'shotAway'>, t: number): boolean =>
  t - r.returnAt < WINDOW_SEC && r.stillAway < PLAYING_SEC + GLANCE_SEC - 1e-9 && (r.tripBack || r.shotAway < IDLE_SEC)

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
 * leave the match or come back to it; the moment a glance becomes a trip; a death on a report that read autopilot, and
 * during a return each change of the match's phase and of whether it holds the player (a death, a respawn and the end
 * of its grace, the results card, the count-in); and back, the hands' first input, the end of their REACT_SEC to find
 * the mouse, their first move (a shot, a reload, a duck, the crosshair onto someone) and the end of their UP_BACK_SEC
 * to make one.
 */
export function reportNow(s: DeadwatchState, prev: DeadwatchReport | null, focused: boolean): boolean {
  if (prev === null) return false
  if (prev.focused !== focused) return true
  if (!focused) return !prev.trip && prev.awayAt !== null && s.t - prev.awayAt >= GLANCE_SEC - 1e-9
  const back = backOf(prev, s.t)
  // A change of phase or of hold matters to a report that read autopilot (no one is read so while the match holds
  // them) and to a return under way (its clocks run from the end of a hold). Elsewhere it waits for the next report:
  // a report at every death and respawn moved the best scripted player's publishing a day later on 2 seeds of 5.
  if ((held(s) !== prev.held || s.phase !== prev.phase) && (back || (held(s) && prev.status.kind === 'autopilot'))) return true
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
 * once they play it while they shoot, reload, duck or find someone, or have not yet had UP_BACK_SEC of the gang out
 * to. Hands that come back and sit, or only wave the mouse, are measured on the match's every second, as they always
 * were: the trip was no play, and its seconds count against them (cf53a015). Autopilot is judged only on what the hands
 * did since they came into play (a return, a respawn, a round's start: statusOf).
 * Regression (verify-busy-w3l-r3): back from a 12 s prompt, the window was the trip's seconds (the gang out of cover,
 * no shot, the aim still), so the reports read autopilot for 3 to 4 s while the hand played: "Deadwatch looks like
 * autopilot" under the needle, a call-out (T) saying nothing, chat saying "wake up", and the stream worth less than an
 * empty frame. Regression (build-back-w3p): its perf was the trip's too, no kills while the keys were away, so the
 * stream sank in the seconds after the return until the window refilled, which three rounds of a timed hold in the
 * audience failed to paper over. Regression (verify-back-w3p-r1): before the hands' first input the report judged the
 * trip (idle, -0.50, "he's AFK"); a hand that had been shooting got 3 s of the gang out for waving the mouse.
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
  const shotAway = leaving ? s.t - s.player.firedAt : (prev?.shotAway ?? Infinity)
  const stillLeft = trip && !prev?.trip ? s.player.stillSec : (prev?.stillLeft ?? 0)
  const returning = focused && prev !== null && !prev.focused
  const returnAt = returning ? s.t : (prev?.returnAt ?? -Infinity)
  const tripBack = returning ? prev.trip : (prev?.tripBack ?? false)
  const stillBack = returning ? s.player.stillSec : (prev?.stillBack ?? 0)
  const back = focused && backOf({ returnAt, tripBack, stillAway, shotAway }, s.t)
  const kept = keptOf(s, prev)
  // The same return as the report before, on this side of it.
  const same = back && prev !== null && prev.focused && prev.returnAt === returnAt
  const inputSince = (from: number): boolean => s.buckets.some((b) => b.at + BUCKET_SEC > from + 1e-9 && b.input > 0)
  const playedBack = back && ((same && prev.playedBack) || (same && s.player.stillSec < prev.still - 1e-9) || inputSince(Math.max(prev?.at ?? -Infinity, returnAt)))
  const playedAt = !playedBack ? null : same && prev.playedAt !== null ? prev.playedAt : s.t
  const aimBack = !playedBack ? null : same && prev.aimBack !== null ? prev.aimBack : { ...s.player.aim }
  const actedBack = playedBack && ((same && prev.actedBack) || acted(s, before, returnAt))
  const aiming = playedBack && aimedOn(s, aimBack)
  // On someone now, or until now (the report made the moment the crosshair leaves them).
  const aimedAt = aiming || (same && prev.aiming) ? s.t : same && playedBack ? prev.aimedAt : null
  const waiting = back && !playedBack && s.player.stillSec - stillBack < REACT_SEC - 1e-9
  // The gang's seconds out of cover count against the hands from the later of their first input back, the end of a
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
  // its kills from before it through each countdown). A round that ended meanwhile is no one's fault: the results card
  // and the next count-in read what the hands left.
  const w = lent && (actedBack || s.phase !== 'down') ? sumOf(onMatch, secOf(onMatch)) : windowOf(s)
  // The trip's seconds the engine counted still are not the hands' stillness on the match.
  const tripStill = tripBack ? stillBack - stillLeft : 0
  const idleSec = lent && !playedBack ? s.player.stillSec - tripStill : s.player.stillSec
  // Autopilot is judged only on seconds since the hands came into play. Not shooting: this round's (build-back-w3p: a
  // hand back on a new round read "not shooting" on the old one's last seconds before a trip). While lent, every rule
  // on their seconds since they played it again: the trip's other side, its glance and their moment to find the mouse
  // are no evidence of how they aim or shoot (verify-back-w3p-r1: not shooting on the seconds before the trip, seed
  // 4925, 52.5 -> 41.8; a frozen aim on the glance and the wait, seed 4902).
  const judged = lent ? onMatch : s.buckets.filter((b) => b.at + BUCKET_SEC > s.t - WINDOW_SEC + 1e-9)
  const since = Math.max(s.roundAt, lent ? from : -Infinity)
  const fresh = judged.filter((b) => b.at + BUCKET_SEC > since + 1e-9)
  const wFresh = fresh.length === judged.length ? w : sumOf(fresh, secOf(fresh))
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
    status: statusOf(lent ? wFresh : w, !trip, idleSec, held(s) ? 'held' : 'play', wFresh),
    kept,
    awayAt,
    trip,
    stillAway,
    shotAway,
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
    focused,
    phase: s.phase,
    hp: Math.round(s.player.hp),
    score: s.score,
    timeLeft: timeLeft(s),
    totals: { ...s.totals },
  }
}
