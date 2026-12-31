// The audience system: what the frame shows, times how the player engages, is the stream's entertainment S. Interest
// follows S within about ten seconds, viewers follow interest and leave twice as fast as they come back, and fans
// carry the channel from day to day (SPEC 4). Moments open short windows where a reaction moves interest at once.
import { afterwards } from '../../afterwards'
import { dayOne, firstDesk, inLessons, lessonUp } from '../../dayOne'
import type { GameState, System } from '../../types'
import { clamp, emit } from '../../util'
import { endingOn, titleUp } from '../build'
import { endStreamSoon } from '../clock'
import { SOURCES, noSources, onAir } from '../desk'
import type { Source } from '../desk/types'
import { faceStats, holdFace, talkShare } from '../senses'
import { AUDIENCE } from './tuning'
import { RATE_TAU_SEC } from '../../../gacha/engine'
import { GLANCE_SEC, PLAYING_SEC, REACT_SEC, WINDOW_SEC } from '../../../deadwatch/report'
import { GACHA } from '../gacha/tuning'
import { DEADWATCH } from '../deadwatch/tuning'
import { deadwatchStatus } from '../deadwatch'
import { coveredFor } from '../stuff'
import { lasts, onWorld } from '../../../builds'
import type { Tier } from '../../../builds'
import type { AudienceDay, AudienceInputs, Deed, MomentKind, MoodBand } from './types'

export { AUDIENCE }

const T = AUDIENCE

/** No channel is bigger than this. */
const fanCap = (s: GameState): number => (afterwards(s) ? T.fanCapAfter : T.fanCap)

export const DEFAULT_INPUTS: AudienceInputs = {
  progress: 0,
  tier: 0,
  playtesting: false,
  held: false,
  gacha: { rate: 1, bet: 0, auto: false },
  deadwatch: { perf: 0.5, autopilot: false, idle: false, away: false },
  answered: false,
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

export const moodOf = (interest: number): MoodBand => (interest < 25 ? 0 : interest < 50 ? 1 : interest < 75 ? 2 : 3)

/** Where viewers settle for these fans at this interest: 0.35 x fans at interest 0, 1.5 x at 100. */
export const viewerTarget = (fans: number, interest: number): number => fans * (T.viewBase + (T.viewSlope * interest) / 100)

/** Where interest settles for an entertainment S: S 0.5 gives 37, 1.0 gives 60, 1.5 gives 74. */
export const interestTarget = (ent: number): number => 100 * (1 - Math.exp(-ent / T.sScale))

export const audienceSystem: System = {
  id: 'audience',
  init(s) {
    s.audience = {
      interest: T.day1Interest,
      viewers: viewerTarget(T.startFans, T.day1Interest),
      fans: T.startFans,
      ent: 0,
      share: onAir(s.desk).share,
      novelty: { code: 1, game: 1, look: 1, gacha: 1, deadwatch: 1 },
      excitement: { level: 1, offSec: T.exciteAwaySec, backSec: 0, left: false },
      codeOpen: 1,
      codeIdleSec: T.codeGraceSec,
      played: { gacha: 0, deadwatch: 0 },
      kept: { rate: 0, machine: 0, leftAt: null, offAt: null, backRate: 0 },
      paid: { gacha: 0, deadwatch: 0 },
      tested: { worth: 0, sec: 0 },
      tier: 0,
      guestsWere: false,
      glow: 0,
      deadSec: 0,
      closing: null,
      mood: moodOf(T.day1Interest),
      moments: [],
      bursts: [],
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
    a.kept = { rate: 0, machine: 0, leftAt: null, offAt: null, backRate: 0 }
    a.paid = { gacha: 0, deadwatch: 0 }
    a.tested = { worth: 0, sec: 0 }
    a.glow = 0
    a.mood = moodOf(a.interest)
    seeFrame(s)
    a.today = freshDay(s)
  },
  tick(s, dt) {
    const a = s.audience
    const now = s.clock.sec
    seeFrame(s)
    a.codeIdleSec = a.inputs.codeCan ? 0 : a.codeIdleSec + dt
    a.glow = a.inputs.guests ? 1 : Math.max(0, a.glow - dt / T.guestsGlideSec)
    wear(s, dt)
    excite(s, dt)
    keepRate(s, dt)
    deadwatchPays(s)
    if (a.kept.leftAt !== null) a.paid.gacha = gachaTrip(s) ? T.pausedShare * a.played.gacha : 0
    notePlay(s, dt)
    noteTest(s, dt)

    // The stream's entertainment, and interest moving toward where it settles, from the floor it stands on before it moves.
    const floor = floorOf(s)
    a.ent = content(s) * talkFactor(s) * faceFactor(s) * chatFactor(s) * twoTrackFactor(s)
    // His game is out, or he has beaten the last one of them: chat has never been like this.
    const best = s.build.launch || (endingOn(s) && s.build.playtest!.beat) ? 100 : endingOn(s) ? T.endingTo : 0
    const target = Math.max(best, interestTarget(a.ent))
    a.interest += speed(s, target) * dt
    if (target < T.zeroBelow && a.interest < T.zeroBelow) a.interest = 0
    a.interest = clamp(a.interest, floor, 100)

    for (const m of a.moments) {
      if (now <= m.until) continue
      if (!m.reacted && m.size >= T.missedSize) {
        bump(s, -T.missedCost)
        a.today.missed++
        emit(s, { type: 'audience/missed', id: m.id })
      }
    }
    a.moments = a.moments.filter((m) => now <= m.until)

    // Dead chat: 15 s at 0 ends the stream, but not over his head while he hits something.
    const { hitAt } = s.deadwatch
    const dead = !a.inputs.held && a.interest < T.zeroBelow && (hitAt === null || now - hitAt >= T.hitHoldSec)
    if (dead && a.deadSec === 0) emit(s, { type: 'audience/zero' })
    a.deadSec = dead ? a.deadSec + dt : 0
    if (a.deadSec >= T.deadSec) endStreamSoon(s, 'dead')

    // Viewers follow interest, and leave twice as fast as they come back. Fans follow viewers, slowly; none leaves while Publish stands (held).
    // Until day 1 has taught him everything nobody leaves either: three newcomers saw 40,000 become 33,000 while they did what the lesson said (2026-12-29).
    const vTarget = dead ? a.fans * T.deadViewShare : Math.max(inLessons(s) ? a.today.openViewers : 0, viewerTarget(a.fans, a.interest) * (1 + T.guestsLift * a.glow))
    const tau = dead ? T.deadViewTau : vTarget > a.viewers ? T.viewTauUp : T.viewTauDown
    a.viewers += (vTarget - a.viewers) * Math.min(1, dt / tau)
    if (dead) a.fans -= a.fans * T.deadUnfollow * dt
    else if (a.viewers > a.fans) a.fans += T.followRate * (a.viewers - a.fans) * (1 - a.fans / fanCap(s)) * dt
    else if (!a.inputs.held) a.fans -= T.unfollowRate * (a.fans - a.viewers) * dt
    a.fans += comeback(s) * dt
    for (const b of a.bursts) {
      a.viewers += b.perSec * dt
      a.fans += b.perSec * dt * (b.follow ?? T.burstFollow)
    }
    a.bursts = a.bursts.filter((b) => now + dt / 2 < b.until)
    a.fans = clamp(a.fans, T.fanFloor, fanCap(s))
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
    if (ev.type === 'desk/cut') seeFrame(s) // off stream too: what goes on air when the stream starts
    if (s.clock.phase !== 'live') return
    if (ev.type === 'stream/gesture') react(s, ev.valence, ev.via)
    else if (ev.type === 'stream/twoTrackFull') {
      bump(s, T.twoTrackFullBump, 'twoTrack')
      openMoment(s, { kind: 'two-track', valence: 1, size: 2 })
    } else if (ev.type === 'chat/alert' && ev.alert === 'donation') openMoment(s, { kind: 'donation', valence: 1, size: 1 })
  },
  onDayEnd(s) {
    const a = s.audience
    const before = a.fans
    a.fans = Math.min(fanCap(s), a.fans * (1 + a.fanBonus))
    a.today.bonusFans = a.fans - before
    // (user, 2026-12-19) "If you really run dead streams and burn yourself into poverty you just lose audience each
    // time": a stream chat left costs a share of the fans at once, every time, down to the floor. It is the whole
    // penalty of a dead stream; it is taken before the close is recorded, so openFans - closeFans is the day's loss.
    if (s.clock.endedBy === 'dead') a.fans = Math.max(T.fanFloor, a.fans * (1 - T.deadStreamFans))
    a.fanBonus = 0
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
  s.audience.share = onAir(s.desk).share
}

/**
 * Day 1 is the tutorial: chat's interest rises and falls, and never far. No stream falls under where it opened in
 * its first seconds, on day 2 for as long as it takes to read a desk seen for the first time, and that day it cannot
 * reach 0 at all. While Publish stands on the stream (held), or a lesson, the floor is wherever interest is.
 */
export function floorOf(s: GameState): number {
  if (s.audience.inputs.held || lessonUp(s)) return s.audience.interest
  if (dayOne(s)) return T.day1Floor
  if (opening(s)) return s.audience.today.openInterest
  return firstDesk(s) ? T.firstDeskFloor : 0
}

/** The first seconds of the first desk of his own (AUDIENCE.firstDeskGraceSec). */
export const reading = (s: GameState): boolean => firstDesk(s) && s.clock.sec < T.firstDeskGraceSec

/** The first seconds of a stream, in which chat takes its seat and none of it leaves. */
export const opening = (s: GameState): boolean => reading(s) || s.clock.sec < T.openHoldSec

/** How fast interest moves toward `target`, points a second: with its lag, and under AUDIENCE.fine no faster down than fallMost. */
function speed(s: GameState, target: number): number {
  const { interest } = s.audience
  const over = Math.max(0, interest - T.fine)
  return Math.max((target - interest) / T.interestTau, -over / T.interestTau - T.fallMost)
}

/**
 * Where interest is heading, points a second, now: toward the entertainment's target at its speed; nowhere on a floor it
 * cannot fall under. The reading grace only holds it up, so there it reads how fast interest starts to fall the
 * moment the grace ends, and a dull stream shows before it costs (verify-desk-w3e-r1: the bar read "55 +0.0/s"
 * whatever was on air, and then interest fell 33 points in 9 s). The top bar's arrow.
 */
export function interestRate(s: GameState): number {
  if (s.clock.phase !== 'live') return 0
  const a = s.audience
  const r = speed(s, interestTarget(a.ent))
  if (a.interest > floorOf(s) + 1e-6 || r >= 0) return r
  return reading(s) ? r : 0
}

/** Novelty wears while a source is on stream, in proportion to its share, and recovers while it is off (stream.md 3). */
function wear(s: GameState, dt: number): void {
  const a = s.audience
  const n = a.novelty
  const sh = a.share
  if (a.inputs.tier !== a.tier) {
    a.tier = a.inputs.tier
    n.game = 1
    n.look = 1 + (T.gameLookLaps * lasts(a.tier as Tier)) / T.gameLookWearSec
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

/**
 * The hands play Deadwatch on stream now, as its report reads them: they shot in its window, and are not paused, waiting,
 * idle or on autopilot. The shot is asked for because a match just opened reads as active for the seconds before the
 * report can call still hands idle. In a match's ending they watch.
 */
export function playsDeadwatch(s: GameState): boolean {
  const o = s.audience.inputs.deadwatch
  if (s.audience.share.deadwatch <= 0 || !s.deadwatch.last?.fired || s.deadwatch.last.phase === 'ended') return false
  return !o.idle && !o.away && !o.autopilot && !deadwatchWaiting(s)
}

/**
 * The Deadwatch excitement: playing it on stream wears it, by its share of the frame, to nothing in about a stream day.
 * It builds only once Deadwatch has been off the stream a good while, and faster the longer it has been, so a player
 * who pops in and out earns next to none, and one who only plays Deadwatch has it once. On stream with nobody playing,
 * it stands still.
 */
function excite(s: GameState, dt: number): void {
  const e = s.audience.excitement
  const share = s.audience.share.deadwatch
  if (s.deadwatch.awayFrom !== null) e.left = true
  if (playsDeadwatch(s)) {
    if (e.offSec >= T.exciteAwaySec) {
      e.backSec = 0
      e.left = e.level < T.exciteHello
      if (!e.left) emit(s, { type: 'audience/deadwatchBack' })
    }
    e.offSec = 0
    e.backSec += dt
    e.level = Math.max(0, e.level - (share * dt) / T.exciteWearSec)
  } else if (share <= 0) {
    e.offSec += dt
    const missed = Math.max(0, e.offSec - T.exciteAwaySec) / T.exciteBuildSec
    e.level = Math.min(1, e.level + (2 * missed * dt) / T.exciteBuildSec)
  }
}

/**
 * How big a ball of `bet` dollars is to the channel that watches it, 0 (pocket change) to 1 (a show): $20 is a show to
 * two thousand fans and pocket change to a hundred thousand.
 */
export function stakeHeat(s: GameState, bet: number = s.gacha.bet): number {
  const x = (bet / ((s.audience.fans / 1000) * T.gachaStake)) ** T.gachaStakePower
  return x / (1 + x)
}

/** How much of a show a ball of `bet` dollars is here, 0 to 1: big for the channel, and a crowd to see it. */
export const stakeShow = (s: GameState, bet: number = s.gacha.bet): number =>
  stakeHeat(s, bet) * Math.min(1, Math.sqrt(s.audience.fans / T.gachaCrowdFans))

/** What a second of balls at this stake is worth to chat before their pace, novelty and whose hands drop them. */
export const stakeValue = (s: GameState, bet: number = s.gacha.bet): number =>
  T.gachaSmall + (T.gachaBig - T.gachaSmall) * stakeShow(s, bet)

/** What a ball is to the channel, in a word; wasted: the bet under it does about as much for this crowd. */
export type StakeSize = 'small' | 'fair' | 'big' | 'wasted'

/** The size of the ball on the machine to this channel, for the words that name it. */
export function stakeSize(s: GameState): StakeSize {
  const { bet } = s.gacha
  const heat = stakeHeat(s, bet)
  if (heat < GACHA.smallHeat) return 'small'
  const under = GACHA.bets[GACHA.bets.indexOf(bet) - 1]
  if (under !== undefined && stakeValue(s, under) > GACHA.wastedAt * stakeValue(s, bet)) return 'wasted'
  return heat < GACHA.bigHeat ? 'fair' : 'big'
}

/** He plays his own game himself, one of the open world's engine: the grey plate of day 2 has nothing to play. */
const inHand = (s: GameState): boolean => onWorld(s.audience.inputs.tier as Tier) && s.clock.sec - s.senses.playedAt <= T.gamePlayedSec

/** What one source on stream is worth a second at full share, now (stream.md 3). Chat's demands name the best. */
export function sourceValue(s: GameState, src: Source): number {
  const a = s.audience
  const n = a.novelty
  const i = a.inputs
  switch (src) {
    case 'terminal':
      return codeValue(s, codeShows(s))
    case 'roblox': {
      // (user, 2026-12-31) "a version of the mouse game that is super polished and people like watching": it wears off neither in a day nor over many.
      if (afterwards(s)) return i.playtesting && inHand(s) ? T.finishedPlayed : T.finishedWatched
      // (user, 2026-12-20) "honestly if you move towards playtests when your game is actually getting good THIS IS
      // TOTALLY FINE AND GOOD EMERGENT GAMEPLAY". Measured (notes/build-busy-w3l.md, item 2): a late build (7,000
      // points and up) played well by a talking player settles chat above code with a job at work, and level with or
      // above Deadwatch, at its first test and its third; past the third nothing wears further.
      const shown = T.gameBase + T.gameBuilt * i.progress ** 2 * (i.playtesting ? 1 : T.gameWatched)
      const built = shown * (0.5 + 0.5 * n.game)
      if (i.playtesting) return Math.max(built, T.gameLook * Math.min(1, n.look), inHand(s) ? T.gamePlayed : 0)
      return Math.max(built, (a.tested.worth * a.tested.sec) / T.gameAfterSec)
    }
    case 'gacha':
    case 'deadwatch': {
      const read = gameRead(s, src)
      if (tripPaused(s, src)) return Math.max(read, T.pausedShare * s.audience.played[src])
      if (src === 'gacha') return gachaBack(s) ? Math.max(read, s.audience.paid.gacha) : read
      return backPaused(s) ? Math.max(read, s.audience.paid.deadwatch) : read
    }
    case 'chat':
      return T.chatValue
    case 'inbox':
      return T.inboxValue
    case 'shop':
      return T.shopValue
    case 'empty':
      return 0
  }
}

/** What a game is worth by its own measure of the hands' play now, a pause aside (sourceValue). */
function gameRead(s: GameState, src: 'gacha' | 'deadwatch'): number {
  const n = s.audience.novelty
  const i = s.audience.inputs
  if (src === 'gacha') {
    const rate = gachaRate(s)
    if (rate < T.gachaIdleRate) return T.gachaIdle
    const spin = 1 - Math.exp(-rate / T.gachaRateScale)
    return stakeValue(s) * spin * (0.7 + 0.3 * n.gacha) * (i.gacha.auto ? T.gachaAuto : 1)
  }
  const o = i.deadwatch
  if (o.idle) return T.deadwatchIdle
  if (o.away || deadwatchWaiting(s)) return T.deadwatchAway
  if (o.autopilot) return T.deadwatchAutopilot
  return deadwatchWorth(s, o.perf)
}

/** What Deadwatch played this well is worth, with the excitement there is for it. */
function deadwatchWorth(s: GameState, perf: number): number {
  const { novelty, excitement } = s.audience
  const played = (T.deadwatchBase + T.deadwatchSkill * perf) * (0.35 + 0.65 * novelty.deadwatch)
  return played * (1 + T.exciteLift * excitement.level)
}

/**
 * Whether a terminal on stream shows code now: code at work, or at work AUDIENCE.codeGraceSec ago, or a prompt being
 * typed (no grace after that: fix-comeback-w3j-r1, a key every 9 s held fresh code all day).
 */
const codeShows = (s: GameState): boolean => codeOn(s) || s.audience.codeIdleSec < T.codeGraceSec

/** Code on now, with no grace: at work, or a prompt being typed (agents codeAtWork, codeTyped). */
const codeOn = (s: GameState): boolean => s.audience.inputs.codeCan || s.audience.inputs.codeTyping

/**
 * Code on stream: fresh code (0.25 + 1.0 x novelty) while it shows, no more than just chatting while it does not (a
 * terminal where no job is at work and no prompt is being typed), and while a guest is on call AUDIENCE.guestsCode
 * whatever the terminals do (user, 2026-12-15), which runs out slowly once they have gone (glow).
 */
function codeValue(s: GameState, shows: boolean): number {
  const code = T.codeBase + T.codeFresh * s.audience.novelty.code
  const own = shows ? code : Math.min(code, T.chatValue)
  if (afterwards(s)) return T.chatValue // somebody lies there in a deck chair
  return own + (T.guestsCode - own) * s.audience.glow
}

/**
 * What a source would be worth put on stream now, for a line that names it and a bot's choice: as sourceValue, except
 * that code counts as fresh only while it is on (a job at work, or a prompt being typed that the money can start), not
 * in the grace after. (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again": a
 * player is never sent to a terminal that cannot run, nor to one where nothing happens. Deadwatch off the stream has
 * nobody at it, and is weighed as ordinary hands would play it, its excitement and all.
 */
export function worthOnAir(s: GameState, src: Source): number {
  if (src === 'deadwatch' && s.audience.share.deadwatch <= 0) return deadwatchWorth(s, DEADWATCH.typicalPerf)
  return src === 'terminal' ? codeValue(s, codeOn(s)) : sourceValue(s, src)
}

/**
 * What chat wants when it demands a source not on stream: as sourceValue, except that code is wanted fresh whether or
 * not a job can run. Viewers do not see the balance (the line that tells the player what would do better does:
 * worthOnAir); a terminal on stream with nothing at work is worth what it shows (sourceValue), so chat watching one
 * asks for something else.
 */
export function wantedOnAir(s: GameState, src: Source): number {
  return src === 'terminal' ? codeValue(s, true) : worthOnAir(s, src)
}

/** He types over his face, the game under it as good as left for a moment. */
const typesOver = (s: GameState): boolean => s.senses.line.open !== null

/**
 * The keys are on a short trip of the hands: in the line over his face, in chat (an ask, a Say line, a name) or the inbox (a mail read), or in a
 * terminal with a prompt key in the last AUDIENCE.tripKeySec (a prompt or a steer typed, with a person's pauses), or as
 * long since the hands left Deadwatch (the prompt read before the first key; Gacha Gamblor's machine running down
 * covers its first seconds). Keys that sit in a terminal typing nothing are not on one: there the agents work, not the
 * hands.
 */
export function onTrip(s: GameState): boolean {
  const f = s.desk.focus
  if (f === 'chat' || f === 'inbox' || f === 'shop' || typesOver(s)) return true
  const since = Math.max(s.agents.lastKeyAt, s.deadwatch.awayFrom ?? -Infinity)
  return f.startsWith('term:') && s.clock.sec - since <= T.tripKeySec
}

/**
 * A game left on stream while the hands are on a short trip is paused, not dead: worth AUDIENCE.pausedShare of what it
 * was worth played (AudienceState.played), for as long as the trip lasts and no longer than DEADWATCH.awaySec from
 * leaving it, the same grace for every game. Gacha Gamblor: a ball dropped by hand within that long (the grace runs
 * from the last ball); Deadwatch: the Deadwatch system's away, its reports "unfocused" for under DEADWATCH.awaySec,
 * until a report has seen the keys back on the match (a report comes once a second). After the grace, or with the keys
 * on no trip, the game is as it always was: a machine running down and then idle, a Deadwatch nobody is at worth
 * nothing and then idle. A game the hands did not play today has nothing to pause. Each game's own measure of the
 * hands' play leaves the trip's seconds out (Deadwatch's report: the seconds its keys were on the match; Gacha Gamblor:
 * gachaRate), so the hands come back to the reading they left.
 * Regression (play3-first, its one major): with Gacha Gamblor on stream, 12 s of a prompt typed took interest from
 * 48.8 to 18.6, because a machine nobody spins was an abandoned game at once, while the same 12 s with the code on
 * stream gained 3; a keys player who did as the screen said spent about a third of day 1 under 20. (user, 2026-12-14)
 * "if you're just sitting around in Overlock or if you're just playing on autopilot, people are just going to be so
 * annoyed": a trip is not sitting around, and the grace is short.
 */
export function pausedGame(s: GameState, src: Source): boolean {
  if (src === 'deadwatch') return tripPaused(s, src) || backPaused(s)
  return src === 'gacha' && tripPaused(s, src)
}

/**
 * The hands may be playing Deadwatch though its report cannot say so yet: the trip's pause holds it, or the keys came
 * back to it under a second ago and its report has not seen the hands since (senses handsPlaying: a call-out pressed
 * the moment the keys come back is heard; verify-busy-w3l-r3).
 */
export function deadwatchReturning(s: GameState): boolean {
  if (pausedGame(s, 'deadwatch')) return true
  const r = s.deadwatch.last
  if (r === null || s.desk.focus !== 'deadwatch') return false
  const stale = r.status.kind === 'idle' && r.status.why === 'unfocused'
  return stale || (!r.lent && r.backSec + (s.clock.sec - r.at) < 1)
}

/**
 * Back from a trip, the hands have still to touch Deadwatch (its report's waiting: their REACT_SEC to find the mouse):
 * a match nobody is at yet, worth AUDIENCE.deadwatchAway, neither idle nor autopilot, and it costs no more than that.
 * Regression (verify-back-w3p-r1): read on its every second, the stillness of the trip made it idle (-0.50, "he's
 * AFK") before a hand a second late had moved; paid the reading the hands left instead, a trip and then sitting still
 * earned 3 to 6 points of interest over cf53a015 (fix-back-w3p-r1, return.test's play 9, chat 4, still 4: +5.8).
 */
function deadwatchWaiting(s: GameState): boolean {
  const r = s.deadwatch.last
  return r !== null && r.waiting === true && s.desk.focus === 'deadwatch' && s.clock.sec - r.at <= DEADWATCH.staleSec
}

/**
 * What Deadwatch is paid while the keys are off it, the floor of a return (AudienceState.paid): its paused worth while
 * a trip pauses it or in the trip's first second; nothing once it is off the stream, left past DEADWATCH.awaySec, or
 * left for anything but a trip. Between (a prompt's last key more than AUDIENCE.tripKeySec ago) it keeps what it was
 * paid. Regression (fix-back-w3p-r1): back from a minute of Gacha Gamblor on stream, nothing paused, the floor lifted
 * Deadwatch on 86 of 100 ticks of its first 6 s, by 0.15 on the mean.
 */
function deadwatchPays(s: GameState): void {
  const a = s.audience
  if (s.deadwatch.last?.focused !== false) return
  const from = s.deadwatch.awayFrom // null in the trip's first second, a glance to the report
  const glance = from === null && (onTrip(s) || s.desk.focus.startsWith('term:'))
  if (a.share.deadwatch > 0 && (glance || tripPaused(s, 'deadwatch'))) a.paid.deadwatch = T.pausedShare * a.played.deadwatch
  else if (a.share.deadwatch <= 0 || from === null || s.clock.sec - from >= DEADWATCH.awaySec) a.paid.deadwatch = 0
}

/** The keys came back to Deadwatch under WINDOW_SEC ago by its report: its window may still hold the trip's other side. */
function backWithin(s: GameState): boolean {
  const r = s.deadwatch.last
  return r !== null && s.desk.focus === 'deadwatch' && r.backSec + (s.clock.sec - r.at) <= WINDOW_SEC + 1e-9
}

/**
 * Back from time away, Deadwatch stays paused at what leaving it paid (AudienceState.paid) while the hands play it for
 * the first WINDOW_SEC: its report reads active play with an input within PLAYING_SEC and lends them the reading they
 * left (DeadwatchReport lent: back from a trip or a glance they were playing at, and they shoot, reload, swap guns or
 * find someone, or have not yet had UP_BACK_SEC of someone to shoot; not while they have still to touch it). Its perf is the
 * kills of 8 s, which swing by a third from one second to the next whatever the hands do (on the practised hand's
 * steady play with no trip at all, 201 of 597 half seconds read under the paused worth; build-back-w3p). Hands that
 * come back and do not play it, only wave the mouse, or play it on autopilot, get what the report reads; so does a
 * player who is down: what the match did while the keys were away is its own cost (verify-back-w3p-r1: a hand that
 * waved the mouse and died on every trip was paid the floor through each countdown).
 */
function backPaused(s: GameState): boolean {
  const r = s.deadwatch.last
  if (r === null || s.desk.focus !== 'deadwatch' || s.audience.paid.deadwatch <= 0) return false
  if (r.phase === 'down' || r.waiting) return false
  return r.lent && deadwatchStatus(s).kind === 'active' && backWithin(s) && r.idleSec < PLAYING_SEC
}

/**
 * The trip pauses the game now (pausedGame). A glance is no trip: keys off a game for under GLANCE_SEC are seconds on
 * it with nothing pressed (Deadwatch's report never says "unfocused" in one; verify-back-w3p-r1, a flick to chat
 * between still seconds was paid the paused worth).
 */
function tripPaused(s: GameState, src: 'gacha' | 'deadwatch'): boolean {
  if (src === 'deadwatch') return s.audience.inputs.deadwatch.away && onTrip(s)
  const at = s.gacha.handAt
  const left = s.audience.kept.leftAt
  const now = s.clock.sec
  // Hands that go on dropping balls never left it (the scripted players spin while they type): no glance to wait out.
  const glanced = left !== null && (now - left >= GLANCE_SEC - 1e-9 || at! >= left)
  return at !== null && now - at < DEADWATCH.awaySec && glanced && onTrip(s)
}

/**
 * Gacha Gamblor's drop rate as chat reads it (gameRead): the machine's own (inputs.gacha.rate), except back from a trip
 * (keepRate's return): the rate its measure kept through the trip, so the hands come back to the reading they left.
 */
export function gachaRate(s: GameState): number {
  const lent = backLent(s)
  return lent ? s.audience.inputs.gacha.rate + s.audience.kept.rate : s.audience.inputs.gacha.rate
}

/**
 * The hands are back on Gacha Gamblor from a trip and its kept rate is theirs: before their first ball, for REACT_SEC
 * (a person's moment to find the key; verify-back-w3p-r1, the machine read idle until then, -3.5 in 0.9 s); after it,
 * while each ball keeps the rhythm of what the measure read when they came back (the next within half again the gap it
 * implies). One ball late and the return is over (keepRate): hands that come back and drop a ball now and then get the
 * machine as it ran down (verify-back-w3p-r1: a ball every 3 s was lent the kept rate for 1.5 s after each, +2.5).
 */
function backLent(s: GameState): boolean {
  const k = s.audience.kept
  // Where the keys are now, not where keepRate last saw them: the line redraws the moment they land, before the next
  // tick (fix-back-w3p-r1, on the page: "Gacha Gamblor sits idle" from the return to the first ball).
  if (s.desk.focus !== 'gacha' || typesOver(s) || k.offAt === null) return false
  const now = s.clock.sec
  const hand = s.gacha.handAt
  if (hand === null || hand < k.offAt) return now - k.offAt < REACT_SEC - 1e-9
  return now - hand <= 1.5 / k.backRate
}

/**
 * Back from a trip, the hands drop balls again in the rhythm of the measure (backLent, a ball since they came back):
 * the machine is worth no less than the trip paid (AudienceState.paid) while they do, as Deadwatch is (backPaused). The
 * kept rate runs down with the machine's own time constant while they find the key, so a hand a second late came back
 * under it (verify-back-w3p-r1's drivers, the hands 1 s late: 0.88 against 0.89 on 40 seeds of 40). What it was worth
 * played goes on following the play meanwhile: frozen, a ball after every 18 s of typing kept a machine nobody spun
 * paid as a spun one (fix-back-w3p-r1, gacha term 18, touch 2: 18.1 against 6.6 on cf53a015). Only a trip that kept the
 * machine on stream has a return (gachaTrip): back from a playtest, with nothing paused, there is no floor.
 */
function gachaBack(s: GameState): boolean {
  const k = s.audience.kept
  if (s.audience.paid.gacha <= 0) return false
  return backLent(s) && s.gacha.handAt !== null && k.offAt !== null && s.gacha.handAt >= k.offAt
}

/**
 * The hands are off Gacha Gamblor on a trip that leaves it on stream, its first second included: no ball since the keys
 * left, the last within the pause's grace, and the keys on a trip (onTrip) or in a terminal whose prompt has not had
 * its first key yet (AUDIENCE.tripKeySec). Keys gone to a playtest, or a machine off the stream, are on none.
 * Regression (fix-back-w3p-r1, the season's scripted players): the first ball after every playtest was paid the
 * return's floor, 0.85 where the machine read 0.45, for up to 50 s: its rate had run down to 0.03, so any ball kept
 * that rhythm. Four profiles published up to two days off.
 */
function gachaTrip(s: GameState): boolean {
  const left = s.audience.kept.leftAt
  const hand = s.gacha.handAt
  if (left === null || hand === null || hand >= left || s.audience.share.gacha <= 0) return false
  const now = s.clock.sec
  const reading = s.desk.focus.startsWith('term:') && now - left <= T.tripKeySec
  return now - hand < DEADWATCH.awaySec && (onTrip(s) || reading)
}

/**
 * The measure of Gacha Gamblor's play counts only the seconds the keys were on it (gachaRate): while the hands are on a
 * trip with the machine on stream, what its own rate loses each second is put back, from the trip's first GLANCE_SEC
 * (a glance away is a second at the machine with nothing pressed) until the pause's grace ends; what is put back runs
 * down with the machine's own time constant on every other second, as the machine's rate does. A ball dropped by hand
 * meanwhile means the hands never left (gachaTrip). Back on it, the return lasts while its rate is lent (backLent) and
 * is over for good the first tick it is not (offAt null).
 */
function keepRate(s: GameState, dt: number): void {
  const k = s.audience.kept
  const now = s.clock.sec
  const rate = s.audience.inputs.gacha.rate
  const off = s.desk.focus !== 'gacha' || typesOver(s)
  if (off) {
    k.leftAt ??= now
    k.offAt = now
  } else if (k.leftAt !== null) {
    k.leftAt = null
    k.backRate = rate + k.rate
  }
  if (!off && k.offAt !== null && !backLent(s)) k.offAt = null
  const away = k.leftAt !== null && now - k.leftAt >= GLANCE_SEC - 1e-9 && gachaTrip(s)
  k.rate = away ? k.rate + k.machine - rate : k.rate * Math.exp(-dt / RATE_TAU_SEC)
  k.machine = rate
}

/**
 * What the hands' games are worth while played, kept for when they pause (AudienceState.played): their own measure
 * (gameRead) followed with a lag of AUDIENCE.playedTau, so a trip holds a share of how the game was going and not of
 * its last second (a Deadwatch report's perf swings with the kills of its 8 s). Not while paused.
 */
function notePlay(s: GameState, dt: number): void {
  const a = s.audience
  const i = a.inputs
  const follow = (g: 'gacha' | 'deadwatch'): void => {
    const was = a.played[g]
    const now = gameRead(s, g)
    a.played[g] = was === 0 ? now : was + (now - was) * Math.min(1, dt / T.playedTau)
  }
  // A trip's glance is no play either (report.ts GLANCE_SEC): what the trip pays is what the hands played, not the glance
  // (verify-back-w3p-r1 drivers: played ran down 1% in the glance, and a hand back on the machine a second late read
  // under the paused worth of the leave on 40 seeds of 40), nor is the moment back before the first ball.
  const hand = s.gacha.handAt
  const { offAt } = a.kept
  const finding = a.paid.gacha > 0 && offAt !== null && hand !== null && hand < offAt
  const spun = hand !== null && s.clock.sec - hand <= GACHA.handSec && gachaRate(s) >= T.gachaIdleRate
  if (spun && !finding && !gachaTrip(s) && !tripPaused(s, 'gacha')) follow('gacha')
  const o = i.deadwatch
  const glance = s.deadwatch.last?.focused === false
  if (!o.idle && !o.away && !o.autopilot && !glance && !deadwatchWaiting(s) && !pausedGame(s, 'deadwatch')) follow('deadwatch')
}

/** A playtest: what it is worth, built up as it is played, and once it is over the seconds chat still stays with it. */
function noteTest(s: GameState, dt: number): void {
  const t = s.audience.tested
  if (!s.audience.inputs.playtesting) t.sec = Math.max(0, t.sec - dt)
  else {
    if (t.sec < T.gameAfterSec) t.worth = 0
    t.sec = T.gameAfterSec
    t.worth += (sourceValue(s, 'roblox') - t.worth) * Math.min(1, dt / T.playedTau)
  }
}

/** The frame's content: each source's share times its value. */
function content(s: GameState): number {
  const a = s.audience
  let sum = 0
  for (const src of SOURCES) if (a.share[src] > 0) sum += a.share[src] * sourceValue(s, src)
  // A new build's title is over all of it, whatever it is: everybody sees it come.
  if (titleUp(s)) sum = Math.max(sum, T.gameLook)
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
 * leaves every second, and none the moment the player talks again, nor while he looks at Publish (held).
 */
function leaveInSilence(s: GameState, dt: number): void {
  const a = s.audience
  const over = dayOne(s) || s.audience.inputs.held || coveredFor(s) ? 0 : Math.min(dt, s.senses.silentSec - T.silenceFansSec) // nobody has told him yet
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
 * worth watching: more of them the more fans there are to bring them and the better chat likes it (the square root, so
 * that a rough hand climbs too, only slower), none while chat has all but left (AUDIENCE.comebackFrom), and nearly all
 * of them for Deadwatch (tuning.ts comebackRate). Over AUDIENCE.startFans it is nothing.
 */
export function comeback(s: GameState): number {
  const a = s.audience
  const sh = a.share
  const draw = sh.deadwatch + T.comebackGacha * sh.gacha + T.comebackElse * (sh.terminal + sh.roblox + sh.chat)
  const liked = Math.sqrt(clamp((a.interest - T.comebackFrom) / (100 - T.comebackFrom), 0, 1))
  return Math.max(0, T.comebackRate * a.fans * (1 - a.fans / T.startFans) * liked * draw)
}

/** Face: mostly happy with swings is best, bored is worst. */
export function faceFactor(s: GameState): number {
  const f = faceStats(s)
  const raw = T.faceBase + T.faceHappy * f.happy + T.faceSwing * Math.min(f.swings, T.faceSwingCap) - T.faceBored * f.bored - T.faceFrustrated * Math.max(0, f.frustrated - 0.5)
  return clamp(raw, T.faceMin, T.faceMax)
}

/** Chat: whether you have answered anybody lately. */
export const chatFactor = (s: GameState): number => (s.audience.inputs.answered ? T.chatAnswered : T.chatQuiet)

/** Two-track: talking about one thing while typing another, up to x1.25. */
export const twoTrackFactor = (s: GameState): number => 1 + T.twoTrackGain * s.senses.twoTrack.combo * s.senses.twoTrack.credit

function react(s: GameState, valence: 1 | -1 | 0, via: 'camera' | 'voice' | 'speech' | 'keys'): void {
  const a = s.audience
  const m = a.moments.find((x) => !x.reacted)
  if (!m) return
  const matched = valence === 0 || valence === m.valence
  m.reacted = true
  bump(s, matched ? m.size : m.size / 2, 'face')
  a.today.reacted++
  const shown = valence === 0 ? m.valence : valence
  const expr = shown > 0 ? 'happy' : 'frustrated'
  holdFace(s, expr, T.holdSec)
  if (a.today.clip?.sec === m.at && a.today.clip.kind === m.kind) a.today.clip.expr = expr
  emit(s, { type: 'audience/reacted', id: m.id, matched, via })
}

// ---------- for other systems ----------

/** Set what this system reads from another (see AudienceInputs for who sets what). */
export function feedAudience(s: GameState, patch: Partial<AudienceInputs>): void {
  Object.assign(s.audience.inputs, patch)
}

/**
 * His game's next round is another one (the build's `reached`), which chat has not seen played: a first look, held for part of it.
 * Nothing ends a playtest of these games but the goal and him, and chat stays with whoever goes on winning.
 */
export function newRound(s: GameState): void {
  const n = s.audience.novelty
  n.look = Math.max(n.look, 1 + (T.roundLookLaps * lasts(s.audience.tier as Tier)) / T.gameLookWearSec)
}

/**
 * A burst of viewers: `share` of today's viewers arrive over `sec` seconds (a raid, gift subs, the guests' visit), and
 * a quarter of them follow, or as many as `follow` says. Viewers then drift back toward what interest holds; the followers stay.
 */
export function viewerBurst(s: GameState, share: number, sec: number, follow?: number): void {
  if (s.clock.phase !== 'live' || !(share > 0) || !(sec > 0)) return
  const a = s.audience
  a.bursts.push({ perSec: (a.viewers * share) / sec, until: s.clock.sec + sec, ...(follow !== undefined && { follow }) })
}

/** So many follow the channel now. */
export const gainFans = (s: GameState, n: number): void => void (s.audience.fans = Math.min(fanCap(s), s.audience.fans + n))

/** Fans grow by `share` when today's stream ends (the guests' +10%); the biggest bonus asked for today counts. */
export function fanBonusTonight(s: GameState, share: number): void {
  s.audience.fanBonus = Math.max(s.audience.fanBonus, share)
}

/** Move interest at once: an answer, a shout-out, a miss. */
export function bump(s: GameState, points: number, what?: Deed): void {
  const a = s.audience
  a.interest = clamp(a.interest + points, floorOf(s), 100)
  if (what && points > 0) a.gain = { what, points, at: s.clock.sec }
}

/**
 * Something viewers see happen. With a `source`, only if that source holds at least `minShare` of the frame (agent
 * moments: AUDIENCE.agentMinShare of terminals); without one, always (a donation, a rainbow name). `about` names which
 * one of its kind it was, for chat and the night: the bug a playtest showed, the crash a terminal had; `n` its number, for
 * chat to shout. Returns whether viewers saw it.
 */
export function openMoment(
  s: GameState,
  m: { kind: MomentKind; valence: 1 | -1; size: number; source?: Source; minShare?: number; about?: string; n?: number },
): boolean {
  if (s.clock.phase !== 'live') return false
  const a = s.audience
  if (m.source && a.share[m.source] < (m.minShare ?? Number.MIN_VALUE)) return false
  const id = s.nextId++
  a.moments.push({ id, kind: m.kind, valence: m.valence, size: m.size, at: s.clock.sec, until: s.clock.sec + T.reactSec, reacted: false })
  a.today.moments++
  const { kind, valence, size, source, about } = m
  const more = { ...(source && { source }), ...(about && { about }) }
  const worth = size + (T.clip[kind] ?? 0), was = a.today.clip
  if (!was || worth >= (was.worth ?? was.size)) {
    const { playtest } = s.build
    a.today.clip = { kind, size, worth, sec: s.clock.sec, expr: s.senses.expr, ...more, ...(source === 'roblox' && playtest && { tier: playtest.tier }) }
  }
  emit(s, { type: 'audience/moment', id, kind, valence, size, ...more, ...(m.n !== undefined && { n: m.n }) })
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
