// The audience system: what the frame shows, times how the player engages, is the stream's entertainment S. Interest
// follows S within about ten seconds, viewers follow interest and leave twice as fast as they come back, and fans
// carry the channel from day to day (SPEC 4). Moments open short windows where a reaction moves interest at once.
import type { GameState, System } from '../../types'
import { clamp, emit } from '../../util'
import { endStreamSoon } from '../clock'
import { SOURCES, noSources, onAir } from '../desk'
import type { Source } from '../desk/types'
import { faceStats, holdFace, talkShare } from '../senses'
import { AUDIENCE } from './tuning'
import { GACHA } from '../gacha/tuning'
import { DEADWATCH } from '../deadwatch/tuning'
import { buildOfTier } from '../../../builds'
import type { Tier } from '../../../builds'
import type { AudienceDay, AudienceInputs, GameBack, MoodBand } from './types'

export { AUDIENCE }

const T = AUDIENCE

export const DEFAULT_INPUTS: AudienceInputs = {
  progress: 0,
  tier: 0,
  playtesting: false,
  gacha: { rate: 1, bet: 0, auto: false },
  deadwatch: { perf: 0.5, autopilot: false, idle: false, away: false },
  asksAnswered: null,
  codeCan: false,
  codeTyping: false,
  guests: false,
  adRead: false,
}

function freshDay(s: GameState): AudienceDay {
  const a = s.audience
  return {
    openInterest: a.interest,
    openViewers: a.viewers,
    openFans: a.fans,
    closeInterest: a.interest,
    closeViewers: a.viewers,
    closeFans: a.fans,
    peakViewers: a.viewers,
    liveSec: 0,
    interestSec: 0,
    viewerSec: 0,
    shareSec: noSources(),
    moments: 0,
    reacted: 0,
    missed: 0,
    clip: null,
    trace: { interest: [a.interest], viewers: [a.viewers] },
    openProgress: a.inputs.progress,
    bonusFans: 0,
    silenceFans: 0,
  }
}

const noBack = (): GameBack => ({ pausedAt: null, holdSec: 0, lagSec: 0, goneAt: null, playSec: 0, level: 0 })

export const moodOf = (interest: number): MoodBand => (interest < 25 ? 0 : interest < 50 ? 1 : interest < 75 ? 2 : 3)

/** Where viewers settle for these fans at this interest: 0.35 x fans at interest 0, 1.5 x at 100. */
export const viewerTarget = (fans: number, interest: number): number => fans * (T.viewBase + (T.viewSlope * interest) / 100)

/** Where interest settles for an entertainment S: S 0.5 gives 37, 1.0 gives 60, 1.5 gives 74. */
export const interestTarget = (ent: number): number => 100 * (1 - Math.exp(-ent / T.sScale))

export const audienceSystem: System = {
  id: 'audience',
  init(s) {
    const air = onAir(s.desk)
    s.audience = {
      interest: T.day1Interest,
      viewers: viewerTarget(T.startFans, T.day1Interest),
      fans: T.startFans,
      ent: 0,
      share: air.share,
      faceOnAir: air.faceOnAir,
      novelty: { code: 1, game: 1, look: 1, gacha: 1, deadwatch: 1 },
      codeOpen: 1,
      codeIdleSec: T.codeGraceSec,
      played: { gacha: 0, deadwatch: 0 },
      back: { gacha: noBack(), deadwatch: noBack() },
      tier: 0,
      guestsWere: false,
      deadSec: 0,
      closing: null,
      mood: moodOf(T.day1Interest),
      moments: [],
      bursts: [],
      lifts: {},
      fanBonus: 0,
      silenceLoss: 0,
      inputs: structuredClone(DEFAULT_INPUTS),
      today: undefined as unknown as AudienceDay, // onDayStart sets it
      yesterday: null,
    }
  },
  onDayStart(s) {
    const a = s.audience
    if (s.clock.day > 1) a.yesterday = a.today
    a.today = freshDay(s)
  },
  onGoLive(s) {
    const a = s.audience
    a.interest = s.clock.day === 1 ? T.day1Interest : clamp(50 + T.carry * ((a.closing ?? 50) - 50), T.openMin, T.openMax)
    a.viewers = viewerTarget(a.fans, a.interest)
    a.deadSec = 0
    a.silenceLoss = 0
    a.moments = []
    a.bursts = []
    a.novelty.gacha = 1
    a.novelty.deadwatch = 1
    a.codeOpen = a.novelty.code
    a.codeIdleSec = a.inputs.codeCan ? 0 : T.codeGraceSec
    a.played = { gacha: 0, deadwatch: 0 }
    a.back = { gacha: noBack(), deadwatch: noBack() }
    a.mood = moodOf(a.interest)
    seeFrame(s)
    a.today = freshDay(s)
  },
  tick(s, dt) {
    const a = s.audience
    const now = s.clock.sec
    seeFrame(s)
    a.codeIdleSec = a.inputs.codeCan ? 0 : a.codeIdleSec + dt
    wear(s, dt)
    noteBack(s, dt)
    notePlay(s, dt)

    // The stream's entertainment, and interest moving toward where it settles.
    a.ent = content(s) * talkFactor(s) * faceFactor(s) * chatFactor(s) * twoTrackFactor(s)
    const target = interestTarget(a.ent)
    a.interest += (target - a.interest) * Math.min(1, dt / lagOf(s, target))
    if (target < T.zeroBelow && a.interest < T.zeroBelow) a.interest = 0
    a.interest = clamp(a.interest, floorOf(s), 100)

    for (const m of a.moments) {
      if (now <= m.until) continue
      if (!m.reacted && m.size >= T.missedSize) {
        bump(s, -T.missedCost)
        a.today.missed++
        emit(s, { type: 'audience/missed', id: m.id })
      }
    }
    a.moments = a.moments.filter((m) => now <= m.until)

    // Dead chat: 15 s at 0 ends the stream.
    const dead = a.interest < T.zeroBelow
    if (dead && a.deadSec === 0) emit(s, { type: 'audience/zero' })
    a.deadSec = dead ? a.deadSec + dt : 0
    if (a.deadSec >= T.deadSec) endStreamSoon(s, 'dead')

    // Viewers follow interest, and leave twice as fast as they come back. Fans follow viewers, slowly.
    const vTarget = dead ? a.fans * T.deadViewShare : viewerTarget(a.fans, a.interest) * liftOf(s)
    const tau = dead ? T.deadViewTau : vTarget > a.viewers ? T.viewTauUp : T.viewTauDown
    a.viewers += (vTarget - a.viewers) * Math.min(1, dt / tau)
    if (dead) a.fans -= a.fans * T.deadUnfollow * dt
    else if (a.viewers > a.fans) a.fans += T.followRate * (a.viewers - a.fans) * (1 - a.fans / T.fanCap) * dt
    else a.fans -= T.unfollowRate * (a.fans - a.viewers) * dt
    a.fans += comeback(s) * dt
    for (const b of a.bursts) {
      a.viewers += b.perSec * dt
      a.fans += b.perSec * dt * T.burstFollow
    }
    a.bursts = a.bursts.filter((b) => now + dt / 2 < b.until)
    a.fans = clamp(a.fans, T.fanFloor, T.fanCap)
    leaveInSilence(s, dt)

    const d = a.today
    d.liveSec += dt
    d.interestSec += a.interest * dt
    d.viewerSec += a.viewers * dt
    d.peakViewers = Math.max(d.peakViewers, a.viewers)
    for (const src of SOURCES) d.shareSec[src] += a.share[src] * dt
    if (Math.floor(d.liveSec / T.traceSec) >= d.trace.viewers.length) {
      d.trace.interest.push(a.interest)
      d.trace.viewers.push(a.viewers)
    }
    const band = moodOf(a.interest)
    if (band !== a.mood) {
      a.mood = band
      emit(s, { type: 'audience/mood', band })
    }
  },
  onEvent(s, ev) {
    if (ev.type === 'desk/cut') seeFrame(s) // on the bench too: what goes on air when the stream starts
    if (s.clock.phase !== 'live') return
    if (ev.type === 'stream/gesture') react(s, ev.valence, ev.via)
    else if (ev.type === 'stream/twoTrackFull') {
      bump(s, T.twoTrackFullBump)
      openMoment(s, { kind: 'two-track', valence: 1, size: 2 })
    } else if (ev.type === 'money/in' && ev.kind === 'donations') openMoment(s, { kind: 'donation', valence: 1, size: 1 })
  },
  onDayEnd(s) {
    const a = s.audience
    const before = a.fans
    a.fans = Math.min(T.fanCap, a.fans * (1 + a.fanBonus))
    a.today.bonusFans = a.fans - before
    // (user, 2026-12-19) "If you really run dead streams and burn yourself into poverty you just lose audience each
    // time": a stream chat left costs a share of the fans at once, every time, down to the floor. It is the whole
    // penalty of a dead stream; it is taken before the close is recorded, so openFans - closeFans is the day's loss.
    if (s.clock.endedBy === 'dead') a.fans = Math.max(T.fanFloor, a.fans * (1 - T.deadStreamFans))
    a.fanBonus = 0
    a.lifts = {}
    a.closing = s.clock.endedBy === 'dead' ? 0 : a.interest
    a.today.closeInterest = a.closing
    a.today.closeViewers = a.viewers
    a.today.closeFans = a.fans
    a.moments = []
    a.bursts = []
  },
}

/** What the frame shows now (the desk's onAir). */
function seeFrame(s: GameState): void {
  const air = onAir(s.desk)
  s.audience.share = air.share
  s.audience.faceOnAir = air.faceOnAir
}

/** Day 1 never falls under its floor, nor in its first AUDIENCE.day1GraceSec under where it opened (play-w3d). */
export const floorOf = (s: GameState): number =>
  s.clock.day !== 1 ? 0 : s.clock.sec < T.day1GraceSec ? T.day1Interest : T.day1Floor

/**
 * The lag, in seconds, with which interest moves toward `target`: AUDIENCE.interestTau, except that on day 1 a fall
 * starts slow as the reading grace ends and eases to the usual lag over AUDIENCE.day1EaseSec (tuning.ts says why).
 */
function lagOf(s: GameState, target: number): number {
  if (s.clock.day !== 1 || target >= s.audience.interest) return T.interestTau
  const eased = Math.min(1, Math.max(0, s.clock.sec - T.day1GraceSec) / T.day1EaseSec)
  return T.interestTau * (T.day1EaseSlow - (T.day1EaseSlow - 1) * eased)
}

/**
 * Where interest is heading, points a second, now: toward the entertainment's target at its lag; nowhere on a floor it
 * cannot fall under. Day 1's reading grace only holds it up, so there it reads how fast interest starts to fall the
 * moment the grace ends, and a dull stream shows before it costs (verify-desk-w3e-r1: the bar read "55 +0.0/s"
 * whatever was on air, and then interest fell 33 points in 9 s). The top bar's arrow.
 */
export function interestRate(s: GameState): number {
  if (s.clock.phase !== 'live') return 0
  const a = s.audience
  const target = interestTarget(a.ent)
  const r = (target - a.interest) / lagOf(s, target)
  if (a.interest > floorOf(s) + 1e-6 || r >= 0) return r
  return s.clock.day === 1 && s.clock.sec < T.day1GraceSec ? r : 0
}

/** Novelty wears while a source is on stream, in proportion to its share, and recovers while it is off (stream.md 3). */
function wear(s: GameState, dt: number): void {
  const a = s.audience
  const n = a.novelty
  const sh = a.share
  if (a.inputs.tier !== a.tier) {
    a.tier = a.inputs.tier
    n.game = 1
    n.look = 1 + (T.gameLookLaps * buildOfTier(a.tier as Tier).seconds) / T.gameLookWearSec
  }
  if (a.guestsWere && !a.inputs.guests) n.code = Math.min(1, n.code + T.guestsLeaveCode)
  a.guestsWere = a.inputs.guests
  if (a.inputs.guests) {
    // While the guests are here code does not wear.
  } else if (sh.terminal > 0 && codeShows(s)) n.code *= Math.exp((-sh.terminal * dt) / T.codeWearSec)
  else if (n.code < a.codeOpen) n.code = Math.min(a.codeOpen, n.code + T.codeRecoverPerSec * dt)
  if (sh.roblox > 0) n.game = Math.max(T.gameFloor, n.game * Math.exp((-sh.roblox * dt) / T.gameWearSec))
  // Above 1 the first look is held whole (the build's first laps) and wears by the second; below, as a novelty does.
  if (sh.roblox > 0 && a.inputs.playtesting) {
    const worn = (sh.roblox * dt) / T.gameLookWearSec
    n.look = n.look > 1 ? Math.max(1, n.look - worn) : n.look * Math.exp(-worn)
  }
  if (sh.gacha > 0) n.gacha = Math.max(T.gachaFloor, n.gacha * Math.exp((-sh.gacha * dt) / T.gachaWearSec))
  else n.gacha = Math.min(1, n.gacha + T.gachaRecoverPerSec * dt)
  if (sh.deadwatch > 0) n.deadwatch = Math.max(T.deadwatchFloor, n.deadwatch * Math.exp((-sh.deadwatch * dt) / T.deadwatchWearSec))
  else n.deadwatch = Math.min(1, n.deadwatch + T.deadwatchRecoverPerSec * dt)
}

/** What one source on stream is worth a second at full share, now (stream.md 3). Chat's demands name the best. */
export function sourceValue(s: GameState, src: Source): number {
  const a = s.audience
  const n = a.novelty
  const i = a.inputs
  switch (src) {
    case 'terminal':
      return codeValue(s, codeShows(s))
    case 'roblox': {
      // (user, 2026-12-20) "honestly if you move towards playtests when your game is actually getting good THIS IS
      // TOTALLY FINE AND GOOD EMERGENT GAMEPLAY". Measured (notes/build-busy-w3l.md, item 2): a late build (7,000
      // points and up) played well by a talking player settles chat above code with a job at work, and level with or
      // above Deadwatch, at its first test and its third; past the third nothing wears further.
      const shown = T.gameBase + T.gameBuilt * i.progress ** 2 * (i.playtesting ? 1 : T.gameWatched)
      const built = shown * (0.5 + 0.5 * n.game)
      return i.playtesting ? Math.max(built, T.gameLook * Math.min(1, n.look)) : built
    }
    case 'gacha':
    case 'deadwatch': {
      const paused = pausedWorth(s, src)
      return paused === null ? gameRead(s, src) : Math.max(gameRead(s, src), paused)
    }
    case 'chat':
      return T.chatValue
    case 'inbox':
      return T.inboxValue
    case 'other':
      return T.otherValue
    case 'empty':
      return 0
  }
}

/** What a game is worth by its own measure of the hands' play now, a pause aside (sourceValue). */
function gameRead(s: GameState, src: 'gacha' | 'deadwatch'): number {
  const n = s.audience.novelty
  const i = s.audience.inputs
  if (src === 'gacha') {
    if (i.gacha.rate < T.gachaIdleRate) return T.gachaIdle
    const spin = 1 - Math.exp(-i.gacha.rate / T.gachaRateScale)
    return T.gachaTop * spin * (1 + T.gachaBetBonus * i.gacha.bet) * (0.7 + 0.3 * n.gacha) * (i.gacha.auto ? T.gachaAuto : 1)
  }
  const o = i.deadwatch
  if (o.idle) return T.deadwatchIdle
  if (o.away) return T.deadwatchAway
  if (o.autopilot) return T.deadwatchAutopilot
  return (T.deadwatchBase + T.deadwatchSkill * o.perf) * (0.35 + 0.65 * n.deadwatch)
}

/**
 * Whether a terminal on stream shows code now: code at work, or at work AUDIENCE.codeGraceSec ago, or a prompt being
 * typed (no grace after that: fix-comeback-w3j-r1, a key every 9 s held fresh code all day).
 */
const codeShows = (s: GameState): boolean => codeOn(s) || s.audience.codeIdleSec < T.codeGraceSec

/** Code on now, with no grace: at work, or a prompt being typed (agents canCode). */
const codeOn = (s: GameState): boolean => s.audience.inputs.codeCan || s.audience.inputs.codeTyping

/**
 * Code on stream: fresh code (0.25 + 1.0 x novelty) while it shows, no more than just chatting while it does not (a
 * terminal where no job is at work and no prompt is being typed), and while a guest is on call at least
 * AUDIENCE.guestsCode whatever the terminals do (user, 2026-12-15).
 */
function codeValue(s: GameState, shows: boolean): number {
  const code = T.codeBase + T.codeFresh * s.audience.novelty.code
  if (s.audience.inputs.guests) return Math.max(T.guestsCode, code)
  return shows ? code : Math.min(code, T.chatValue)
}

/**
 * What a source would be worth put on stream now, for a line that names it and a bot's choice: as sourceValue, except
 * that code counts as fresh only while it is on (a job at work, or a prompt being typed that the money can start), not
 * in the grace after. (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again": a
 * player is never sent to a terminal that cannot run, nor to one where nothing happens.
 */
export function worthOnAir(s: GameState, src: Source): number {
  return src === 'terminal' ? codeValue(s, codeOn(s)) : sourceValue(s, src)
}

/**
 * What chat wants when it demands a source not on stream: as sourceValue, except that code is wanted fresh whether or
 * not a job can run. Viewers do not see the balance (the line that tells the player what would do better does:
 * worthOnAir); a terminal on stream with nothing at work is worth what it shows (sourceValue), so chat watching one
 * asks for something else.
 */
export function wantedOnAir(s: GameState, src: Source): number {
  return src === 'terminal' ? codeValue(s, true) : sourceValue(s, src)
}

/**
 * The keys are on a short trip of the hands: in chat (an ask, a Say line, a name) or the inbox (a mail read), or in a
 * terminal with a prompt key in the last AUDIENCE.tripKeySec (a prompt or a steer typed, with a person's pauses), or as
 * long since the hands left Deadwatch (the prompt read before the first key; Gacha Gamblor's machine running down
 * covers its first seconds). Keys that sit in a terminal typing nothing are not on one: there the agents work, not the
 * hands.
 */
export function onTrip(s: GameState): boolean {
  const f = s.desk.focus
  if (f === 'chat' || f === 'inbox') return true
  const since = Math.max(s.agents.lastKeyAt, s.deadwatch.awayFrom ?? -Infinity)
  return f.startsWith('term:') && s.clock.sec - since <= T.tripKeySec
}

/**
 * A game left on stream while the hands are on a short trip is paused, not dead: worth AUDIENCE.pausedShare of what it
 * was worth played (AudienceState.played), for as long as the trip lasts and no longer than DEADWATCH.awaySec from
 * leaving it, the same grace for every game. Gacha Gamblor: a ball dropped by hand within that long (the grace runs
 * from the last ball); Deadwatch: the Deadwatch system's away, its reports "unfocused" for under DEADWATCH.awaySec.
 * After the grace, or with the keys on no trip, the game is as it always was: a machine running down and then idle, a
 * Deadwatch nobody is at worth nothing and then idle. A game the hands did not play today has nothing to pause.
 * Back on it, the game stays paused while the hands play it again (resumed), at all of what it was worth played, until
 * its own measure of play has caught up with the return.
 * Regression (play3-first, its one major): with Gacha Gamblor on stream, 12 s of a prompt typed took interest from
 * 48.8 to 18.6, because a machine nobody spins was an abandoned game at once, while the same 12 s with the code on
 * stream gained 3; a keys player who did as the screen said spent about a third of day 1 under 20. (user, 2026-12-14)
 * "if you're just sitting around in Overlock or if you're just playing on autopilot, people are just going to be so
 * annoyed": a trip is not sitting around, and the grace is short.
 */
export function pausedGame(s: GameState, src: Source): boolean {
  if (src !== 'gacha' && src !== 'deadwatch') return false
  return tripPaused(s, src) || resumed(s, src)
}

/**
 * At least what a paused game is worth (pausedGame): AUDIENCE.pausedShare of what it was worth played while the trip
 * lasts, and all of what it was worth when the trip took the hands from it once they play it again (they do; only its
 * measure lags: GameBack.level); null while it is not paused.
 */
function pausedWorth(s: GameState, src: 'gacha' | 'deadwatch'): number | null {
  if (tripPaused(s, src)) return T.pausedShare * s.audience.played[src]
  return resumed(s, src) ? s.audience.back[src].level : null
}

/** The trip itself pauses the game now: the keys away on a short trip, within the grace (pausedGame). */
function tripPaused(s: GameState, src: 'gacha' | 'deadwatch'): boolean {
  if (src === 'deadwatch') return s.audience.inputs.deadwatch.away && onTrip(s)
  const at = s.gacha.handAt
  return at !== null && s.clock.sec - at < DEADWATCH.awaySec && onTrip(s)
}

/**
 * The keys came straight back from a trip that paused the game, its hold is not used up, the game's measure still
 * holds the trips (noteBack: GameBack.lagSec), and the hands play it again. Until then what tells chat the hands play
 * it still holds the trip, so the pause goes on rather than end in a cliff, and no longer than it holds it: back from
 * a flick of a second, the measure lags about a second, not resumeSec. Deadwatch: its report reads active play; or the
 * keys came back AUDIENCE.resumeGraceSec ago at most and it reads anything but autopilot (a report a second, which may
 * still say "unfocused", and a hand that takes a moment to find the match: it may say nothing was pressed). Gacha
 * Gamblor: balls dropped by hand since, the last within GACHA.handSec, and the machine busier than one ball makes it
 * (AUDIENCE.resumeRate): the hands spin it again, not once on their way past; in the grace one ball is enough, since
 * the second cannot have come yet. A game the hands come back to and do not play is as it always was: idle, or on
 * autopilot judged on the seconds the keys were on it.
 * Regression (verify-dip-w3o-r2): the hold was resumeSec whatever the trip, so a second of chat between 8 s of a ball a
 * second and 8 s of a ball every 2 s showed the full rate's worth through the slow 8 s: mean interest 41.30 -> 45.38
 * over 120 s (seeds 4709-4716), where the same play with no flick was the same before and after.
 */
function resumed(s: GameState, src: 'gacha' | 'deadwatch'): boolean {
  const b = s.audience.back[src]
  const at = b.pausedAt
  if (at === null || b.holdSec <= 0 || b.lagSec <= 0 || s.desk.focus !== src) return false
  const i = s.audience.inputs
  const o = i.deadwatch
  if (src === 'deadwatch') return !o.autopilot && (s.clock.sec - at <= T.resumeGraceSec || (!o.idle && !o.away))
  const hand = s.gacha.handAt
  const busy = i.gacha.rate >= T.resumeRate || s.clock.sec - at <= T.resumeGraceSec
  return hand !== null && hand >= at && s.clock.sec - hand <= GACHA.handSec && busy
}

/**
 * Each game's way back (GameBack). A trip that pauses the game arms its hold only when it took the hands from play the
 * game's own measure had scored for AUDIENCE.resumeSec in that stretch (notePlay): what it was worth played is then
 * fresh, and the hold bridges the measure's lag back to it. A trip that does not arm one leaves what is left of the
 * last (an ask, a few seconds back, then a prompt: the prompt's return gets the rest). The keys back on the game use
 * the hold up. Each second paused the measure holds a second more of the trips, and each second it sees the keys back
 * one less (GameBack.lagSec; Deadwatch's not while its last report still says "unfocused"). The keys off the game on no
 * trip for longer than a trip takes to show (AUDIENCE.tripKeySec) end the way back; the moments before it shows do not.
 * Regression (verify-dip-w3o-r1): every trip re-armed a full hold, so a player who flicked to chat 2 s in every 5 and
 * never played kept a still Deadwatch at the worth of the play he had stopped: no stream died, where before every one
 * did (mean interest 4.85 -> 9.24 over 120 s, seeds 4601-4608); a Gacha Gamblor spun at half the rate gained 2.85 by
 * flicking to chat, where the flick gained nothing before.
 * Regression (verify-dip-w3o-r2): the way back ended on every tick the keys were off the game and onTrip was false,
 * which a person's prompt always has: the keys land in the terminal, the first letter follows a moment later, and
 * Deadwatch's first "unfocused" report up to a second later. So the trip found no play to arm a hold with and the hands
 * came back to the old cliff: held 0 s on 96 of 96 seeds with the first letter 0.3 s late, and 31 of 55 practised
 * keys streams at 45 or more under 30 in the 20 s back, where the letter on the focus tick held 8 s.
 */
function noteBack(s: GameState, dt: number): void {
  const now = s.clock.sec
  for (const g of ['gacha', 'deadwatch'] as const) {
    const b = s.audience.back[g]
    if (tripPaused(s, g)) {
      // playSec is summed from ticks: 80 of 0.1 s add up to 7.9999999 (verify-dip-w3o-r2).
      if (b.playSec >= T.resumeSec - 1e-6) {
        b.holdSec = T.resumeSec
        b.level = s.audience.played[g]
      }
      b.playSec = 0
      b.pausedAt = now
      b.goneAt = null
      b.lagSec = Math.min(T.resumeSec, b.lagSec + dt)
    } else if (s.desk.focus === g) {
      b.goneAt = null
      b.holdSec = Math.max(0, b.holdSec - dt)
      if (g === 'gacha' || !s.audience.inputs.deadwatch.away) b.lagSec = Math.max(0, b.lagSec - dt)
    } else {
      b.pausedAt = null
      b.goneAt ??= now
      if (now - b.goneAt > T.tripKeySec) s.audience.back[g] = { ...noBack(), goneAt: b.goneAt }
    }
  }
}

/**
 * What the hands' games are worth while played, kept for when they pause (AudienceState.played): their own measure
 * (gameRead) followed with a lag of AUDIENCE.playedTau, so a trip holds a share of how the game was going and not of
 * its last second (a Deadwatch report's perf swings with the kills of its 8 s). Not on a trip, and the measure, never
 * the hold, after one: a return's hold shows the worth of the play the trip took the hands from (GameBack.level), and
 * what the hands do after it is followed as before, so it is no memory a player can keep by leaving again and again
 * (verify-dip-w3o-r1). The seconds the measure scores the hands' play with the keys on the game count toward the hold
 * the next trip arms (GameBack.playSec): balls dropped by hand; for Deadwatch, active play with kills in its window,
 * since a hand that only waves the mouse where nobody is out of cover, or on the round's results card, reads active too.
 */
function notePlay(s: GameState, dt: number): void {
  const a = s.audience
  const i = a.inputs
  const follow = (g: 'gacha' | 'deadwatch', scored: boolean): void => {
    const was = a.played[g]
    const now = gameRead(s, g)
    a.played[g] = was === 0 ? now : was + (now - was) * Math.min(1, dt / T.playedTau)
    if (scored && s.desk.focus === g) a.back[g].playSec += dt
  }
  const hand = s.gacha.handAt
  if (hand !== null && s.clock.sec - hand <= GACHA.handSec && i.gacha.rate >= T.gachaIdleRate && !tripPaused(s, 'gacha'))
    follow('gacha', true)
  const o = i.deadwatch
  if (!o.idle && !o.away && !o.autopilot && !tripPaused(s, 'deadwatch')) follow('deadwatch', o.perf > 0)
}

/** The frame's content: each source's share times its value. */
function content(s: GameState): number {
  const a = s.audience
  let sum = 0
  for (const src of SOURCES) if (a.share[src] > 0) sum += a.share[src] * sourceValue(s, src)
  if (a.inputs.adRead) sum *= s.senses.expr === 'happy' ? T.adReadGrin : T.adRead
  return sum
}

/**
 * Talk: 0.45 in silence, up to 1.09 at three quarters of the time. (user, 2026-12-15) "Silence doesn't end a stream":
 * however long it lasts, silence holds it at 0.45 and no lower, so only what is on stream can take interest to 0.
 */
export const talkFactor = (s: GameState): number => T.talkSilent + T.talkGain * Math.min(talkShare(s), T.talkCap)

/**
 * (user, 2026-12-15) "You'll start losing followers": past AUDIENCE.silenceFansSec with no talk, a share of the fans
 * leaves every second, and none the moment the player talks again.
 */
function leaveInSilence(s: GameState, dt: number): void {
  const a = s.audience
  const over = Math.min(dt, s.senses.silentSec - T.silenceFansSec)
  if (over <= 0) {
    a.silenceLoss = 0
    return
  }
  const lost = Math.min(a.fans * T.silenceFanRate * over, a.fans - T.fanFloor)
  if (lost <= 0) return
  a.fans -= lost
  a.silenceLoss += lost
  a.today.silenceFans += lost
}

/**
 * Fans a live second who come back to a channel that has fallen under the size it started at, while its stream is
 * worth watching. (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again. but you can
 * do that": the people who left still know the name, and a played stream wins them back, more of them the more fans
 * there are to bring them and the better chat likes it, none while chat has all but left (interest under
 * AUDIENCE.comebackFrom), so an idle or autopiloted Deadwatch, a silent stream or an empty frame wins none back. How
 * much chat likes it is the square root of how far interest is over that line: a rough hand that keeps chat in the
 * twenties climbs too, only slower (play3-climb, by hand in Chrome: a careless aim at interest 21, an ordinary one at
 * 25 to 28). Over AUDIENCE.startFans it is nothing: growth past that is the ordinary follow. Chosen in build-rules-w3i;
 * its line and rate retuned in build-comeback-w3j (tuning.ts).
 */
export function comeback(s: GameState): number {
  const a = s.audience
  const liked = Math.sqrt(clamp((a.interest - T.comebackFrom) / (100 - T.comebackFrom), 0, 1))
  return Math.max(0, T.comebackRate * a.fans * (1 - a.fans / T.startFans) * liked)
}

/** Face: mostly happy with swings is best, bored is worst; a face off stream earns no more than a neutral one. */
export function faceFactor(s: GameState): number {
  const f = faceStats(s)
  const raw = T.faceBase + T.faceHappy * f.happy + T.faceSwing * Math.min(f.swings, T.faceSwingCap) - T.faceBored * f.bored - T.faceFrustrated * Math.max(0, f.frustrated - 0.5)
  const face = clamp(raw, T.faceMin, T.faceMax)
  return s.audience.faceOnAir ? face : Math.min(face, T.faceHidden)
}

/** Chat: how many of its recent asks you answered. */
export const chatFactor = (s: GameState): number => T.chatBase + T.chatGain * (s.audience.inputs.asksAnswered ?? T.chatNoAsks)

/** Two-track: talking about one thing while typing another, up to x1.25. */
export const twoTrackFactor = (s: GameState): number => 1 + T.twoTrackGain * s.senses.twoTrack.combo * s.senses.twoTrack.credit

function react(s: GameState, valence: 1 | -1 | 0, via: 'camera' | 'voice' | 'speech' | 'keys'): void {
  const a = s.audience
  const m = a.moments.find((x) => !x.reacted)
  if (!m) return
  const matched = valence === 0 || valence === m.valence
  m.reacted = true
  bump(s, matched ? m.size : m.size / 2)
  a.today.reacted++
  const shown = valence === 0 ? m.valence : valence
  const expr = shown > 0 ? 'happy' : 'frustrated'
  holdFace(s, expr, T.holdSec)
  if (!a.today.clip || m.size > a.today.clip.size) a.today.clip = { kind: m.kind, size: m.size, sec: m.at, expr }
  emit(s, { type: 'audience/reacted', id: m.id, matched, via })
}

// ---------- for other systems ----------

/** Set what this system reads from another (see AudienceInputs for who sets what). */
export function feedAudience(s: GameState, patch: Partial<AudienceInputs>): void {
  Object.assign(s.audience.inputs, patch)
}

/**
 * A burst of viewers: `share` of today's viewers arrive over `sec` seconds (a raid, gift subs, the guests' visit), and
 * a quarter of them follow. Viewers then drift back toward what interest holds; the followers stay.
 */
export function viewerBurst(s: GameState, share: number, sec: number): void {
  if (s.clock.phase !== 'live' || !(share > 0) || !(sec > 0)) return
  const a = s.audience
  a.bursts.push({ perSec: (a.viewers * share) / sec, until: s.clock.sec + sec })
}

/** Viewers settle this much above where interest puts them while any lift is on: 1 + every lift. */
const liftOf = (s: GameState): number => 1 + Object.values(s.audience.lifts).reduce((x, y) => x + y, 0)

/**
 * More viewers come while `by` holds it: where viewers settle is raised by `share` (0.2 is a fifth more), and they
 * arrive with the usual 20 s lag. The guests' visit holds one; dropLift() ends it, and every lift ends at midnight.
 */
export function liftViewers(s: GameState, by: string, share: number): void {
  s.audience.lifts[by] = share
}

export function dropLift(s: GameState, by: string): void {
  delete s.audience.lifts[by]
}

/** Fans grow by `share` when today's stream ends (the guests' +10%); the biggest bonus asked for today counts. */
export function fanBonusTonight(s: GameState, share: number): void {
  s.audience.fanBonus = Math.max(s.audience.fanBonus, share)
}

/** Move interest at once: an answer, a shout-out, a miss. */
export function bump(s: GameState, points: number): void {
  const a = s.audience
  a.interest = clamp(a.interest + points, floorOf(s), 100)
}

/**
 * Something viewers see happen. With a `source`, only if that source holds at least `minShare` of the frame (agent
 * moments: AUDIENCE.agentMinShare of terminals); without one, always (a donation, a rainbow name). Returns whether
 * viewers saw it.
 */
export function openMoment(s: GameState, m: { kind: string; valence: 1 | -1; size: number; source?: Source; minShare?: number }): boolean {
  if (s.clock.phase !== 'live') return false
  const a = s.audience
  if (m.source && a.share[m.source] < (m.minShare ?? Number.MIN_VALUE)) return false
  const id = s.nextId++
  a.moments.push({ id, kind: m.kind, valence: m.valence, size: m.size, at: s.clock.sec, until: s.clock.sec + T.reactSec, reacted: false })
  a.today.moments++
  const { kind, valence, size, source } = m
  emit(s, { type: 'audience/moment', id, kind, valence, size, ...(source && { source }) })
  return true
}

/** The factors of S, for a readout and for bots: S = content x talk x face x chat x twoTrack. */
export function engagement(s: GameState): { content: number; talk: number; face: number; chat: number; twoTrack: number } {
  return { content: content(s), talk: talkFactor(s), face: faceFactor(s), chat: chatFactor(s), twoTrack: twoTrackFactor(s) }
}

/** Today's averages so far. */
export function dayAverages(d: AudienceDay): { interest: number; viewers: number } {
  const sec = Math.max(d.liveSec, 1e-9)
  return { interest: d.interestSec / sec, viewers: d.viewerSec / sec }
}

/**
 * The channel's size in viewers, for what it is paid by the piece (mail's payouts and sponsors): those watching now
 * while live, and off stream yesterday's average, so the morning's mail does not hang on how the last minute went.
 */
export function channelViewers(s: GameState): number {
  const y = s.audience.yesterday
  if (s.clock.phase === 'live' || !y || y.liveSec <= 0) return s.audience.viewers
  return dayAverages(y).viewers
}
