// Why chat's interest is falling, or held at day 1's floor, read off the audience system's own factors (play-first10:
// a keys player typed a prompt with Gacha Gamblor idle on stream and lost 10-40 interest each time, and nothing on
// screen said why or what to do; day 1 sat on its floor of 10 for five minutes with no word). Pure: the top bar words
// it, a test or a bot reads it. Nothing here moves interest: S = content x talk x face x chat x two-track is index.ts's.
import type { GameState } from '../../types'
import { afterwards } from '../../afterwards'
import { shownTier, stampable, titleUp } from '../build'
import { CHAT } from '../chat/tuning'
import { GACHA } from '../gacha/tuning'
import { breaksDeal } from '../inbox'
import { hasPane } from '../desk'
import type { PaneId, Source } from '../desk/types'
import { handsOnGame, talkShare } from '../senses'
import {
  AUDIENCE as T,
  chatFactor,
  engagement,
  faceFactor,
  floorOf,
  interestRate,
  interestTarget,
  opening,
  pausedGame,
  sourceValue,
  stakeSize,
  stakeValue,
  talkFactor,
  worthOnAir,
} from '.'

/**
 * What holds the stream back most, as one thing the player can change; and, while interest falls fast, whatever costs it
 * most, changeable or not (WHY_FAST):
 * - idle: a game sits on stream worth less than an empty frame (Gacha Gamblor with no ball dropping, Deadwatch idle or
 *   on autopilot). Nothing else counts until it goes: a stream's content under 0 takes its target to 0 whatever else.
 * - empty: half the stream or more shows nothing.
 * - drive: his own game drives itself on stream, and there is something in it to play: played, it is worth more.
 * - quiet: the talk factor sits near its silent value, and nobody talks now.
 * - bored: the face reads bored now (a face left neutral drifts there), and its factor sits short of what a grin makes.
 * - stake: Gacha Gamblor drops balls that are small for the channel, and a bigger bet is open that the money can stand.
 * - better: another source would be clearly worth more on stream than what is on played by hand (by chat's own demand
 *   edge), counting the talk the keys lose on the way there.
 * - half: the duller of the two things on stream has a share that the other would fill better.
 * - asks: chat's questions go unanswered.
 * - guest: the guest has gone, and what they lifted goes down.
 * Only while interest falls fast:
 * - blank: a neutral face, which is worth less than a grin.
 * - worn: chat has seen a lot of what is on.
 * - calm: none of these; interest comes down from something that went well.
 */
export type WhyKind = 'idle' | 'empty' | 'drive' | 'quiet' | 'bored' | 'blank' | 'stake' | 'better' | 'half' | 'asks' | 'guest' | 'worn' | 'calm'

/** Where the keys are: on the game the reason names, in a terminal, or elsewhere (chat, the inbox, another game). */
export type Hands = 'game' | 'terminal' | 'other'

export interface Why {
  kind: WhyKind
  /** idle: the idle game; better: the source worth more; half: the duller one; else the one with most of the stream. */
  source: Source
  /** The share of the stream that source has. */
  share: number
  /** The source with most of the stream. */
  main: Source
  hands: Hands
  /** idle Gacha Gamblor: the balance is under one ball's bet, so a press cannot drop one. */
  broke: boolean
  /** Day 1's floor holds interest here; without it the stream would fall further. Null when no floor holds it. */
  floor: number | null
}

/** Interest falling at least this fast, points a second, reads as falling (the top bar's arrow shows from 0.05). */
export const WHY_FALLING = 0.25

/**
 * Falling faster than this it is seen to fall, so the line always has a reason: the largest, however small. Regression (a
 * tester, 2026-12-28): "Chat was leaving, I was doing everything right, and the game did not say why."
 */
export const WHY_FAST = 0.5

/**
 * With a line up, falling stops being a reason only once interest rises this fast, the top bar's up arrow
 * (verify-day1-w3h-r2: a rate that dipped to -0.3/s and back while interest crept up 38 to 41 took "Questions go
 * unanswered" off and on every 2-6 s).
 */
export const WHY_RISING = 0.05

/**
 * Interest under this, heading to under WHY_STUCK_TARGET, is stuck low even when it no longer falls (play-first10, A
 * t277-289: Gacha Gamblor spun, T and = the whole time, and interest sat at 13-19 with nothing said).
 */
export const WHY_LOW = 25
export const WHY_STUCK_TARGET = 35

/** A factor this far under what a press makes it is a reason; nearer than this it is not worth a line in a slow fall. */
const SHORT = 0.85
/** Chat is tired of a thing once this little of its first worth is left; a minute of it is nothing to be tired of. */
const WORN = 0.9
/** A thing worth less than this has no business on half a stream, however well it goes otherwise. */
const DULL = 0.7
/** He has said nothing for this long: a pause for breath is no reason. */
const BREATH_SEC = 2

/**
 * What the games and the code would be worth on stream played by hand now: Gacha Gamblor at a ball a second while the
 * balance pays a show of them (GACHA.showBalls), idle while it does not; code fresh only while a job is at work or a
 * prompt the money can start is being typed (worthOnAir). Regression (play3-climb): on the floor, with $22 to $104 and
 * every start refused, "Code would hold chat better" was the most shown line of the day, 100 to 240 s of 360, and sent
 * the player away from Deadwatch to a terminal that said "Deadwatch is free". (verify-comeback-w3j-r1) With $465 to
 * $1,402 in hand and the terminal idle, it was the most shown line on the climb's stream days 2 to 6, for a terminal
 * where nothing happened. (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again".
 */
function worth(s: GameState, src: Source): number {
  if (src === 'roblox' && afterwards(s)) return T.finishedPlayed
  if (src !== 'gacha') return worthOnAir(s, src)
  const i = s.audience.inputs
  const rate = s.money.balance < s.gacha.bet * GACHA.showBalls ? 0 : 1
  const played = { ...i, gacha: { ...i.gacha, rate, auto: false } }
  return sourceValue({ ...s, audience: { ...s.audience, inputs: played } }, 'gacha')
}

/** The next bet up, while the money pays enough balls at it to be a show and not a farewell; else null. */
function nextStake(s: GameState): number | null {
  const up = GACHA.bets.slice(0, s.gacha.open).find((b) => b > s.gacha.bet)
  return up !== undefined && s.money.balance >= up * GACHA.showBalls ? up : null
}

/**
 * The talk factor once the keys go to `src`: a player with no microphone talks by call-out (T) on a game or by a Say
 * line from chat, and in a terminal his keys type, so keys moved into one take the talk to its silent value
 * (verify-day1-w3h-r1: "Code would hold chat better" while Gacha Gamblor was spun and called out; following it, the
 * code filling the stream and the keys in a terminal, took interest from 57 to 37 in a minute).
 */
function talkWith(s: GameState, src: Source): number {
  const keysMove = src === 'terminal' && !s.desk.focus.startsWith('term:')
  return keysMove && s.senses.config.mic === 'off' ? T.talkSilent : talkFactor(s)
}

/** His game stands there with something in it: a build nobody has played, or a feature to test. */
function toPlay(s: GameState): boolean {
  if (afterwards(s)) return !s.audience.inputs.playtesting
  const tier = shownTier(s)
  return !s.audience.inputs.playtesting && tier > 0 && (!s.build.played.includes(tier) || stampable(s, tier).length > 0)
}

const PANE_OF: Partial<Record<Source, PaneId>> = { gacha: 'gacha', deadwatch: 'deadwatch', roblox: 'roblox', terminal: 'term:1' }

export function mainSource(s: GameState): Source {
  const sh = s.audience.share
  return (Object.keys(sh) as Source[]).reduce((a, b) => (sh[b] > sh[a] ? b : a))
}

/**
 * How fresh what is on still is to chat, 1 when it is new: the part of its worth that wears (index.ts wear). Nobody has
 * seen enough code with a guest on call.
 */
function freshness(s: GameState, src: Source): number {
  const n = s.audience.novelty
  if ((src === 'roblox' || src === 'terminal') && afterwards(s)) return 1 // nobody has ever seen enough of the one, and the other was never news
  if (src === 'terminal') return s.audience.inputs.guests ? 1 : (T.codeBase + T.codeFresh * n.code) / (T.codeBase + T.codeFresh)
  return src === 'gacha' ? 0.7 + 0.3 * n.gacha : src === 'deadwatch' ? 0.35 + 0.65 * n.deadwatch : src === 'roblox' ? 0.5 + 0.5 * n.game : 1
}

function handsFor(s: GameState, src: Source): Hands {
  const f = s.desk.focus
  if (f.startsWith('term:')) return 'terminal'
  return handsOnGame(s) === src || (src === 'roblox' && f === 'roblox') ? 'game' : 'other'
}

/**
 * Why interest is falling, held at a floor or stuck low now, live; null when it is not, or when it falls slowly and nothing
 * in reach would lift it (interest easing back down after a bump toward a target that is still good). `up`: a line is up
 * now, so falling stays a reason until interest rises (WHY_RISING). `newOn`: what is on has only just come on, so nobody is sent to something better yet.
 */
export function interestWhy(s: GameState, up = false, newOn = false): Why | null {
  if (s.clock.phase !== 'live' || s.clock.paused) return null
  // A stream's first seconds hold the needle where it opened whatever is on air: nothing falls yet (verify-day1-w3h-r1:
  // five reasons came and went while interest never moved).
  if (opening(s) || s.audience.inputs.held || titleUp(s)) return null
  const a = s.audience
  const e = engagement(s)
  const target = interestTarget(e.content * e.talk * e.face * e.chat * e.twoTrack)
  const floor = floorOf(s)
  const held = floor > 0 && a.interest <= floor + 0.5 && target < floor
  const stuck = a.interest < WHY_LOW && target < WHY_STUCK_TARGET
  const rate = interestRate(s)
  if (!held && !stuck && rate > (up ? WHY_RISING : -WHY_FALLING)) return null
  const fast = rate < -WHY_FAST
  const at = held ? floor : null
  const sh = a.share
  const main = mainSource(s)
  const why = (kind: WhyKind, source: Source, broke = false): Why => ({
    kind,
    source,
    share: sh[source],
    main,
    hands: handsFor(s, source),
    broke,
    floor: at,
  })

  // A game worth less than nothing on stream, or a match nobody is at: the worst on air first. A game paused while the
  // hands are on a short trip is neither (index.ts pausedGame): the line never calls it idle. One he has not played yet holds
  // nobody while he types.
  const left = (g: 'gacha' | 'deadwatch'): boolean =>
    pausedGame(s, g) ? sourceValue(s, g) <= 0 : sourceValue(s, g) < 0 || (g === 'deadwatch' && a.inputs.deadwatch.away)
  const idle = (['gacha', 'deadwatch'] as const)
    .filter((g) => sh[g] > 0 && left(g))
    .sort((x, y) => sh[y] * sourceValue(s, y) - sh[x] * sourceValue(s, x))[0]
  if (idle) return why('idle', idle, idle === 'gacha' && s.money.balance < s.gacha.bet)
  if (sh.empty >= 0.5) return why('empty', main)
  if (main === 'roblox' && toPlay(s)) {
    if (afterwards(s)) return why('drive', 'roblox')
    const driven = { ...s, audience: { ...a, inputs: { ...a.inputs, playtesting: true } } }
    if (sourceValue(s, 'roblox') < SHORT * sourceValue(driven, 'roblox')) return why('drive', 'roblox')
  }

  // The factors a press changes, each against what pressing makes of it; the furthest short is the reason.
  const talkTop = T.talkSilent + T.talkGain * T.talkCap
  const faceTop = T.faceBase + T.faceHappy
  const options: [WhyKind, Source, number][] = []
  // Talk and the face are named only as the screen shows them: nobody talking while the senses hear no talk now (the
  // microphone, a Say line or a call-out on the air), the face bored while it reads bored (the facecam's label says
  // Bored). Regression (play3-first, seen 5 times): the face was named whenever its factor sat under 0.85 of an
  // all-happy face, so "Your face reads bored [=] grins" showed beside a facecam labelled Happy, a neutral face read
  // bored too, and grinning harder changed nothing; and "Nobody is talking" stayed up through the first seconds of talk.
  const said = fast ? s.senses.silentSec < BREATH_SEC : talkShare(s) >= 0.25
  if (!said && !s.senses.talking) options.push(['quiet', main, talkFactor(s) / talkTop])
  if (s.senses.expr === 'bored' || (fast && s.senses.expr === 'neutral'))
    options.push([s.senses.expr === 'bored' ? 'bored' : 'blank', main, faceFactor(s) / faceTop])
  if (s.chat.ask && !a.inputs.answered) options.push(['asks', main, chatFactor(s) / T.chatAnswered])
  // Hands that drive a playtest cannot reach the bet, and nobody wants a bigger ball than the one the machine calls fine.
  const outgrown = main === 'gacha' && stakeSize(s) === 'small' && handsOnGame(s) !== 'roblox'
  const raise = outgrown ? nextStake(s) : null
  const small = raise === null ? 1 : stakeValue(s) / stakeValue(s, raise)
  if (small < SHORT) options.push(['stake', 'gacha', small])
  // Nobody is sent off an excited chat's Deadwatch, which is free, to burn money at the machine.
  const thrilled = main === 'deadwatch' && a.excitement.level >= T.exciteMissed
  // Nor to what breaks a sponsor's deal.
  const sources = (Object.keys(PANE_OF) as Source[]).filter(
    (x) => hasPane(s.desk, PANE_OF[x]!) && !(afterwards(s) && x === 'terminal') && !(thrilled && x === 'gacha') && !breaksDeal(s, x),
  )
  const best = sources.reduce<Source | null>((b, x) => (b === null || worth(s, x) > worth(s, b) ? x : b), null)
  // What is on, with Gacha Gamblor spun by hand (Space is the fix for a machine running down), as it is talked over.
  const played = (e.content + sh.gacha * Math.max(0, worth(s, 'gacha') - sourceValue(s, 'gacha'))) * e.talk
  const there = best ? worth(s, best) * talkWith(s, best) : 0
  // Balls too small for the channel are mended on the machine, by one key, before anybody is sent to another window.
  // A game that shares the stream already is no news to anybody: what it shares it with is (half).
  const shares = best !== null && best !== 'terminal' && sh[best] > 0
  // And nobody is sent away from his own game while he plays it: "Chat misses Deadwatch, after the test" read as "stop playing this".
  const sends = !newOn && handsOnGame(s) !== 'roblox' && small >= SHORT && best !== main && !shares && e.content > 0 && there > CHAT.demandEdge * played
  if (best && sends) options.push(['better', best, played / there])
  // Two share it: the duller one, against the other filling the stream.
  const full = (x: Source): number => (x === 'gacha' ? Math.max(sourceValue(s, x), worth(s, x)) : sourceValue(s, x))
  const pair = (Object.keys(sh) as Source[]).filter((x) => sh[x] > 0 && x !== 'empty').sort((x, y) => full(x) - full(y))
  const [dull, bright] = pair
  if (pair.length === 2 && full(bright!) > 0 && (fast || full(dull!) < DULL) && !breaksDeal(s, bright!))
    options.push(['half', dull!, (sh[dull!] * full(dull!) + sh[bright!] * full(bright!)) / full(bright!)])
  if (a.glow > 0 && a.glow < 1) {
    const lifted = sh.terminal * (T.guestsCode - sourceValue(s, 'terminal'))
    options.push(['guest', main, e.content / (e.content + lifted)])
  }
  // Nobody is tired of a game he has missed: his return to Deadwatch wears off by its own bar.
  if (fast && !thrilled && freshness(s, main) < WORN) options.push(['worn', main, freshness(s, main)])
  const pick = options.filter((o) => o[2] < (fast ? 1 : SHORT)).sort((x, y) => x[2] - y[2])[0]
  return pick ? why(pick[0], pick[1]) : fast ? why('calm', main) : null
}
