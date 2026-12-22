// Named states to build and check screens against, through `?game=streamer&fixture=<name>` once the shell reads it.
// Each is played by the bot from a new game, so it is a state the rules can reach, and then set where earlier days
// would have taken it (build progress through the build's buildTo, money spent on tokens, cards bought).
import { FEATURE_IDS } from '../builds'
import type { BigSlot } from '../gacha/bigwin'
import { land, rig } from '../gacha/engine'
import { CODE_STYLES, PROFILES, botActions, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame, dispatch, step } from './core'
import { grant } from './systems/agents'
import { CARRY_SEC } from './systems/agents/bot'
import { AUDIENCE } from './systems/audience'
import type { UnlockId } from './systems/agents'
import { TOTAL_POINTS, buildTo, setBugs, stamp } from './systems/build'
import { GACHA } from './systems/gacha'
import type { GameState } from './types'
import { TICK_SEC } from './types'

export const FIXTURES = ['fresh', 'bench', 'midRun', 'lateRun', 'summary', 'won', 'floored', 'agents', 'playtest', 'bigWin', 'jackpot'] as const
export type FixtureName = (typeof FIXTURES)[number]

/** The expert, leaving whatever layout the fixture gave it. */
const expertKeeping: BotProfile = { ...PROFILES.expert, content: 'keep' }

/** Play `sec` seconds of a live stream with a bot, or until `done` holds. */
function playFor(s: GameState, profile: BotProfile, sec: number, seed: number, done?: (s: GameState) => boolean): void {
  dispatch(s, { type: 'stream/senses', mic: profile.mic, camera: profile.camera })
  dispatch(s, { type: 'clock/goLive' })
  const bot = makeBot(profile, seed)
  const live = (): boolean => s.clock.phase === 'live'
  for (let i = 0; i < Math.round(sec / TICK_SEC) && live() && !done?.(s); i++) {
    for (const a of botActions(s, bot)) dispatch(s, a)
    step(s, TICK_SEC)
  }
}

/**
 * The bench of day 6, in the long middle (3,500 points, tier 3 Flip Lot): yesterday's receipts from a day the expert
 * played, code worn to 0.35, money spent down on tokens, the Split layout up.
 */
function midBench(seed: number): GameState {
  const s = createGame(seed)
  playDay(s, makeBot(PROFILES.expert, seed))
  dispatch(s, { type: 'clock/nextDay' })
  s.clock.day = 6
  s.audience.fans = 52_000
  s.audience.closing = 66
  s.audience.novelty.code = 0.35
  s.money.balance = 40_000
  s.money.today.openBalance = 40_000
  buildTo(s, 3_500)
  dispatch(s, { type: 'desk/preset', slot: 1 })
  return s
}

/**
 * The bench of day 11, near the end (8,500 points, tier 5 Last Exit (beta), the playtest stage): the early features
 * stamped, the game window up in Show and build.
 */
function lateBench(seed: number): GameState {
  const s = midBench(seed)
  s.clock.day = 11
  s.audience.fans = 95_000
  s.audience.closing = 74
  s.audience.novelty.code = 0.15
  s.money.balance = 80_000
  s.money.today.openBalance = 80_000
  buildTo(s, 8_500)
  stamp(s, ['car', 'track', 'blockyWorld', 'ramps', 'tricks'])
  dispatch(s, { type: 'desk/preset', slot: 2 })
  return s
}

/** What the agents would have bought by day 6: the tier 1 to 3 cards and straps, three harnesses (and the cap of 8). */
const DAY6_UNLOCKS: UnlockId[] = ['planner', 'tester', 'judge', 'swarm', 'climbing', 'chestRig', 'harness2', 'harness3']

/**
 * Live on day 6 with the agents at work: three terminals on COOK IT, SWARM IT and FIX IT, code in half the frame. The
 * expert codes (and leaves the playtests for later) for a minute and a half, and on until at least two jobs run.
 */
function agentsDay(seed: number): GameState {
  const s = midBench(seed)
  for (const id of DAY6_UNLOCKS) grant(s, id)
  s.mods.owned.push('workers8')
  while (s.agents.terminals.length < 3) dispatch(s, { type: 'agents/open' })
  s.agents.harnesses.forEach((h, i) => {
    dispatch(s, { type: 'agents/spell', harness: i + 1, spell: h.spell, preset: true })
  })
  // A quick typist who spends more of the stream on prompts keeps three terminals busy.
  const coding: BotProfile = { ...expertKeeping, code: { ...CODE_STYLES.expert, cps: 9, share: 0.6, playtest: false, thrift: CARRY_SEC } }
  const running = (x: GameState): number => x.agents.terminals.filter((t) => t.job && !t.job.wait).length
  playFor(s, coding, 200, seed, (x) => x.clock.sec >= 90 && running(x) >= 2)
  return s
}

/**
 * The playtest stage, live, with Last Exit (beta) being played: the release's bugs half found, the game window on
 * stream. The view runs the engine from `build.playtest`; its report has not come back.
 */
function playtestStage(seed: number): GameState {
  const s = lateBench(seed)
  setBugs(s, ['grandmaRoof', 'cargoYeet', 'stormAhead'], 'hidden')
  setBugs(s, ['fogWall'], 'known')
  playFor(s, { ...expertKeeping, code: undefined }, 20, seed)
  dispatch(s, { type: 'build/playtest' })
  step(s, TICK_SEC)
  return s
}

/**
 * The worst floor a run can reach, and the bench the way back starts from: dead stream after dead stream has taken
 * the channel down to AUDIENCE.fanFloor, and the money is gone on tokens. (user, 2026-12-19) "If you really run dead
 * streams and burn yourself into poverty you just lose audience each time and you do have to play deadwatch to build
 * up a critical audience again. but you can do that". Day 1 cannot die (its floor); from day 2 an empty frame nobody
 * is at dies every day, until the fans are at the floor. Silence alone never ends a stream (user, 2026-12-15): these
 * die of an empty frame nobody is at.
 */
function flooredBench(seed: number): GameState {
  const s = createGame(seed)
  const bot = makeBot(PROFILES.absent, seed)
  for (let day = 1; day <= 60 && s.audience.fans > AUDIENCE.fanFloor; day++) playDay(s, bot)
  dispatch(s, { type: 'clock/nextDay' })
  s.money.balance = 0
  s.money.today.openBalance = 0
  return s
}

/**
 * Live on day 6 with Gacha Gamblor filling most of the stream and a ball in the air that is about to win big: the show
 * and its light start a second or two after loading.
 */
function winning(seed: number, slot: BigSlot): GameState {
  const s = midBench(seed)
  dispatch(s, { type: 'desk/preset', slot: 0 })
  playFor(s, { ...expertKeeping, code: undefined }, 4, seed)
  dispatch(s, { type: 'desk/show', pane: 'gacha' })
  s.gacha.bet = GACHA.bets[2]!
  land(s.gacha.machine, Infinity)
  rig(s.gacha.machine, slot, s.gacha.bet, s.clock.sec + 0.3)
  return s
}

export function fixtureState(name: FixtureName, seed = 7): GameState {
  switch (name) {
    case 'fresh':
      return createGame(seed)
    case 'bench':
      return midBench(seed)
    case 'midRun': {
      const s = midBench(seed)
      playFor(s, expertKeeping, 150, seed)
      return s
    }
    case 'lateRun': {
      const s = lateBench(seed)
      playFor(s, expertKeeping, 200, seed)
      return s
    }
    case 'summary': {
      const s = midBench(seed)
      playDay(s, makeBot(expertKeeping, seed))
      return s
    }
    case 'won': {
      const s = lateBench(seed)
      playFor(s, expertKeeping, 194, seed)
      // The last playtests, done: every feature stamped at 10,000 points, and the player publishes.
      buildTo(s, TOTAL_POINTS)
      stamp(s, FEATURE_IDS)
      dispatch(s, { type: 'build/publish' })
      step(s, TICK_SEC)
      return s
    }
    case 'floored':
      return flooredBench(seed)
    case 'agents':
      return agentsDay(seed)
    case 'playtest':
      return playtestStage(seed)
    case 'bigWin':
      return winning(seed, 'legendary')
    case 'jackpot':
      return winning(seed, 'jackpot')
  }
}
