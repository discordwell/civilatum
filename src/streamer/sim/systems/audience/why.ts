// Why chat's interest is falling, or held at day 1's floor, read off the audience system's own factors (play-first10:
// a keys player typed a prompt with Gacha Gamblor idle on stream and lost 10-40 interest each time, and nothing on
// screen said why or what to do; day 1 sat on its floor of 10 for five minutes with no word). Pure: the top bar words
// it, a test or a bot reads it. Nothing here moves interest: S = content x talk x face x chat x two-track is index.ts's.
import type { GameState } from '../../types'
import { firstDesk } from '../../dayOne'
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
  pausedGame,
  sourceValue,
  stakeSize,
  stakeValue,
  talkFactor,
  worthOnAir,
} from '.'

/**
 * What holds the stream back most, as one thing the player can change:
 * - idle: a game sits on stream worth less than an empty frame (Gacha Gamblor with no ball dropping, Deadwatch idle or
 *   on autopilot). Nothing else counts until it goes: a stream's content under 0 takes its target to 0 whatever else.
 * - empty: half the stream or more shows nothing.
 * - quiet: the talk factor sits near its silent value, and nobody talks now.
 * - bored: the face reads bored now (a face left neutral drifts there), and its factor sits short of what a grin makes.
 * - stake: Gacha Gamblor drops balls that are small for the channel, and a bigger bet is open that the money can stand.
 * - better: another source would be clearly worth more on stream than what is on played by hand (by chat's own demand
 *   edge), counting the talk the keys lose on the way there.
 * - asks: chat's questions go unanswered.
 */
export type WhyKind = 'idle' | 'empty' | 'quiet' | 'bored' | 'stake' | 'better' | 'asks'

/** Where the keys are: on the game the reason names, in a terminal, or elsewhere (chat, the inbox, another game). */
export type Hands = 'game' | 'terminal' | 'other'

export interface Why {
  kind: WhyKind
  /** idle: the idle game; better: the source worth more; else the source with most of the stream. */
  source: Source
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

/** A factor this far under what a press makes it is a reason; nearer than this it is not worth a line. */
const SHORT = 0.85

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

const PANE_OF: Partial<Record<Source, PaneId>> = { gacha: 'gacha', deadwatch: 'deadwatch', roblox: 'roblox', terminal: 'term:1' }

function mainSource(s: GameState): Source {
  const sh = s.audience.share
  return (Object.keys(sh) as Source[]).reduce((a, b) => (sh[b] > sh[a] ? b : a))
}

function handsFor(s: GameState, src: Source): Hands {
  const f = s.desk.focus
  if (f.startsWith('term:')) return 'terminal'
  return handsOnGame(s) === src || (src === 'roblox' && f === 'roblox') ? 'game' : 'other'
}

/**
 * Why interest is falling, held at a floor or stuck low now, live; null when it is not, or when nothing in reach would
 * lift it (interest easing back down after a bump toward a target that is still good). `up`: a line is up now, so
 * falling stays a reason until interest rises (WHY_RISING).
 */
export function interestWhy(s: GameState, up = false): Why | null {
  if (s.clock.phase !== 'live' || s.clock.paused) return null
  // Day 2's opening grace holds the needle where it opened whatever is on air, and the frame counts it down ("Chat
  // waits"): nothing falls yet (verify-day1-w3h-r1: five reasons came and went while interest never moved).
  if (firstDesk(s) && s.clock.sec < T.firstDeskGraceSec) return null
  const a = s.audience
  const e = engagement(s)
  const target = interestTarget(e.content * e.talk * e.face * e.chat * e.twoTrack)
  const floor = floorOf(s)
  const held = floor > 0 && a.interest <= floor + 0.5 && target < floor
  const stuck = a.interest < WHY_LOW && target < WHY_STUCK_TARGET
  if (!held && !stuck && interestRate(s) > (up ? WHY_RISING : -WHY_FALLING)) return null
  const at = held ? floor : null
  const sh = a.share
  const main = mainSource(s)
  const why = (kind: WhyKind, source: Source, broke = false): Why => ({
    kind,
    source,
    main,
    hands: handsFor(s, source),
    broke,
    floor: at,
  })

  // A game worth less than nothing on stream, or a match nobody is at: the worst on air first. A game paused while the
  // hands are on a short trip is neither (index.ts pausedGame): the line never calls it idle.
  const idle = (['gacha', 'deadwatch'] as const)
    .filter((g) => sh[g] > 0 && !pausedGame(s, g) && (sourceValue(s, g) < 0 || (g === 'deadwatch' && a.inputs.deadwatch.away)))
    .sort((x, y) => sh[y] * sourceValue(s, y) - sh[x] * sourceValue(s, x))[0]
  if (idle) return why('idle', idle, idle === 'gacha' && s.money.balance < s.gacha.bet)
  if (sh.empty >= 0.5) return why('empty', main)

  // The factors a press changes, each against what pressing makes of it; the furthest short is the reason.
  const talkTop = T.talkSilent + T.talkGain * T.talkCap
  const faceTop = T.faceBase + T.faceHappy
  const options: [WhyKind, Source, number][] = []
  // Talk and the face are named only as the screen shows them: nobody talking while the senses hear no talk now (the
  // microphone, a Say line or a call-out on the air), the face bored while it reads bored (the facecam's label says
  // Bored). Regression (play3-first, seen 5 times): the face was named whenever its factor sat under 0.85 of an
  // all-happy face, so "Your face reads bored [=] grins" showed beside a facecam labelled Happy, a neutral face read
  // bored too, and grinning harder changed nothing; and "Nobody is talking" stayed up through the first seconds of talk.
  if (talkShare(s) < 0.25 && !s.senses.talking) options.push(['quiet', main, talkFactor(s) / talkTop])
  if (s.senses.expr === 'bored') options.push(['bored', main, faceFactor(s) / faceTop])
  if (a.inputs.asksAnswered !== null && a.inputs.asksAnswered < 0.5) options.push(['asks', main, chatFactor(s) / (T.chatBase + T.chatGain)])
  // Hands that drive a playtest cannot reach the bet, and a ball that is big for the channel is not called small.
  const outgrown = main === 'gacha' && ['small', 'fair'].includes(stakeSize(s)) && handsOnGame(s) !== 'roblox'
  const raise = outgrown ? nextStake(s) : null
  const small = raise === null ? 1 : stakeValue(s) / stakeValue(s, raise)
  if (small < SHORT) options.push(['stake', 'gacha', small])
  // Nobody is sent off an excited chat's Deadwatch, which is free, to burn money at the machine.
  const thrilled = main === 'deadwatch' && a.excitement.level >= T.exciteMissed
  // Nor to what breaks a sponsor's deal.
  const sources = (Object.keys(PANE_OF) as Source[]).filter(
    (x) => hasPane(s.desk, PANE_OF[x]!) && !(thrilled && x === 'gacha') && !breaksDeal(s, x),
  )
  const best = sources.reduce<Source | null>((b, x) => (b === null || worth(s, x) > worth(s, b) ? x : b), null)
  // What is on, with Gacha Gamblor spun by hand (Space is the fix for a machine running down), as it is talked over.
  const played = (e.content + sh.gacha * Math.max(0, worth(s, 'gacha') - sourceValue(s, 'gacha'))) * e.talk
  const there = best ? worth(s, best) * talkWith(s, best) : 0
  // Balls too small for the channel are mended on the machine, by one key, before anybody is sent to another window.
  const sends = small >= SHORT && best !== main && e.content > 0 && there > CHAT.demandEdge * played
  if (best && sends) options.push(['better', best, played / there])
  const pick = options.filter((o) => o[2] < SHORT).sort((x, y) => x[2] - y[2])[0]
  return pick ? why(pick[0], pick[1]) : null
}
