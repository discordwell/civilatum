// Named states to build and check screens against, through `?game=streamer&fixture=<name>` once the shell reads it.
// Each is played by the bot from a new game, so it is a state the rules can reach, and then set where earlier days
// would have taken it (build progress through the build's buildTo, money spent on tokens).
import { MOUSE_FEATURES, TIERS } from '../builds'
import type { BigSlot } from '../gacha/bigwin'
import { land, rig } from '../gacha/engine'
import { CODE_STYLES, PROFILES, botActions, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame, dispatch, step } from './core'
import { CARRY_SEC } from './systems/agents/bot'
import { resuggest } from './systems/agents/jobs'
import { AGENTS } from './systems/agents/tuning'
import { AUDIENCE } from './systems/audience'
import { TOTAL_POINTS, buildTo, setBugs, stamp } from './systems/build'
import { GACHA } from './systems/gacha'
import { light } from './systems/lights'
import type { GameState } from './types'
import { TICK_SEC } from './types'

export const FIXTURES = ['fresh', 'morning', 'midRun', 'lateRun', 'summary', 'ready', 'won', 'after', 'floored', 'agents', 'playtest', 'crash', 'oneshot', 'bigWin', 'jackpot', 'victory', 'defeat'] as const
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
 * The start of day 6, in the long middle (3,500 points, tier 5 Last Exit): yesterday's receipts from a day the expert
 * played, code worn to 0.35, money spent down on tokens, the Split layout up.
 */
function midMorning(seed: number): GameState {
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
  s.agents.everSent = true // the first prompt was days ago
  for (const t of s.agents.terminals) resuggest(s, t)
  dispatch(s, { type: 'desk/layout', slot: 1 })
  return s
}

/**
 * The start of day 11, near the end (8,500 points, tier 7 Big Cheese (beta), the playtest stage): some features
 * stamped, the build big on stream with the code beside it.
 */
function lateMorning(seed: number): GameState {
  const s = midMorning(seed)
  s.clock.day = 11
  s.audience.fans = 95_000
  s.audience.closing = 74
  s.audience.novelty.code = 0.15
  s.money.balance = 80_000
  s.money.today.openBalance = 80_000
  buildTo(s, 8_500)
  stamp(s, ['balance', 'jump', 'heap'])
  dispatch(s, { type: 'desk/layout', slot: 2 })
  return s
}

/**
 * Live on day 6 with Claude at work in three terminals, code on half the stream. The expert codes (and leaves the
 * playtests for later) for a minute and a half, and on until at least two jobs run.
 */
function agentsDay(seed: number): GameState {
  const s = midMorning(seed)
  while (s.agents.terminals.length < 3) dispatch(s, { type: 'agents/open' })
  // A quick typist who spends more of the stream on prompts keeps three terminals busy.
  const coding: BotProfile = { ...expertKeeping, code: { ...CODE_STYLES.expert, cps: 9, share: 0.6, playtest: false, thrift: CARRY_SEC } }
  const running = (x: GameState): number => x.agents.terminals.filter((t) => t.job && !t.job.held).length
  playFor(s, coding, 200, seed, (x) => x.clock.sec >= 90 && running(x) >= 2)
  return s
}

/**
 * The playtest stage, live, with Big Cheese (beta) being played: one bug found and one not, one feature tested and two that
 * this test can, the game window on stream. The view runs the engine from `build.playtest`; its report has not come back.
 */
function playtestStage(seed: number): GameState {
  const s = lateMorning(seed)
  setBugs(s, ['mouseWalks'], 'hidden')
  setBugs(s, ['cubeWheel'], 'known')
  for (const f of ['balance', 'jump'] as const) s.build.features[f].stamped = false
  playFor(s, { ...expertKeeping, code: undefined }, 20, seed)
  s.lights.on = null // whatever the bot won
  dispatch(s, { type: 'desk/show', pane: 'roblox' })
  dispatch(s, { type: 'desk/air', pane: 'roblox', zone: 'fill' })
  dispatch(s, { type: 'build/playtest' })
  step(s, TICK_SEC)
  return s
}

/**
 * Live with Deadwatch filling the stream and the keys on it, matches already won in a row. The window ends the match two
 * seconds after the page opens (ui/windows/deadwatch/body.tsx), so its ending and the light with it can be seen at once.
 */
function deadwatchDay(seed: number, streak: number): GameState {
  const s = midMorning(seed)
  playFor(s, { ...PROFILES.average, content: 'deadwatch' }, 40, seed)
  dispatch(s, { type: 'desk/air', pane: 'deadwatch', zone: 'fill' })
  s.deadwatch.streak = streak
  return s
}

/** Day 11 with everything built and tested: Publish stands on the stream, and P has it. */
function tested(seed: number): GameState {
  const s = lateMorning(seed)
  const talking: BotProfile = { ...expertKeeping, code: undefined }
  playFor(s, talking, 30, seed)
  buildTo(s, TOTAL_POINTS)
  playFor(s, talking, 150, seed) // the last prompts run out
  stamp(s, MOUSE_FEATURES)
  for (const t of s.agents.terminals) resuggest(s, t)
  s.build.played = TIERS.map((t) => t.tier)
  // What ten days leave behind.
  s.build.run = { fall: 14.5, bugs: 17 }
  s.build.hats = ['cowboy', 'propeller', 'crown', 'duck', 'teapot']
  s.chat.faster += 312
  s.gacha.most = Math.max(s.gacha.most, 25_000)
  s.money.tokens += 428_000
  s.money.earned += 455_000
  s.money.spent += 428_000
  dispatch(s, { type: 'desk/show', pane: 'roblox' })
  dispatch(s, { type: 'desk/air', pane: 'roblox', zone: 'fill' })
  for (let i = 0; i < 6 / TICK_SEC; i++) step(s, TICK_SEC)
  return s
}

/**
 * The worst floor a run can reach, on the morning the way back starts from: dead stream after dead stream has taken
 * the channel down to AUDIENCE.fanFloor, and the money is gone on tokens. (user, 2026-12-19) "If you really run dead
 * streams and burn yourself into poverty you just lose audience each time and you do have to play deadwatch to build
 * up a critical audience again. but you can do that". Day 1 cannot die (its floor); from day 2 an empty frame nobody
 * is at dies every day, until the fans are at the floor. Silence alone never ends a stream (user, 2026-12-15): these
 * die of an empty frame nobody is at.
 */
function flooredMorning(seed: number): GameState {
  const s = createGame(seed)
  const bot = makeBot(PROFILES.absent, seed)
  for (let day = 1; day <= 60 && s.audience.fans > AUDIENCE.fanFloor; day++) playDay(s, bot)
  dispatch(s, { type: 'clock/nextDay' })
  s.money.balance = 0
  s.money.today.openBalance = 0
  return s
}

/**
 * Live on day 6 with Gacha Gamblor filling the stream and a ball in the air that is about to win big: the show
 * and its light start a second or two after loading.
 */
function winning(seed: number, slot: BigSlot): GameState {
  const s = midMorning(seed)
  playFor(s, { ...expertKeeping, code: undefined }, 4, seed)
  dispatch(s, { type: 'desk/show', pane: 'gacha' })
  dispatch(s, { type: 'desk/air', pane: 'gacha', zone: 'fill' })
  s.gacha.bet = GACHA.bets[2]!
  land(s.gacha.machine, Infinity)
  rig(s.gacha.machine, slot, s.gacha.bet, s.clock.sec + 0.3)
  return s
}

export function fixtureState(name: FixtureName, seed = 7): GameState {
  switch (name) {
    case 'fresh':
      return createGame(seed)
    case 'morning':
      return midMorning(seed)
    case 'crash':
    case 'oneshot': {
      // Ten seconds into day 6, a terminal on stream: the scene and its light just began.
      const s = midMorning(seed)
      playFor(s, expertKeeping, 10, seed)
      s.agents.terminals[0]!.scene = { kind: name, pick: 0, left: AGENTS.sceneSec }
      light(s, name === 'crash' ? 'angry' : 'happy', name)
      return s
    }
    case 'midRun': {
      const s = midMorning(seed)
      playFor(s, expertKeeping, 150, seed)
      return s
    }
    case 'lateRun': {
      const s = lateMorning(seed)
      playFor(s, expertKeeping, 200, seed)
      return s
    }
    case 'summary': {
      const s = midMorning(seed)
      playDay(s, makeBot(expertKeeping, seed))
      return s
    }
    case 'ready':
      return tested(seed)
    case 'won': {
      const s = tested(seed)
      dispatch(s, { type: 'build/publish' })
      while (s.clock.phase === 'live') step(s, TICK_SEC)
      return s
    }
    case 'after': {
      // His game came out yesterday, and he is live again.
      const s = fixtureState('won', seed)
      s.outbox = [] // what the day before had to say has been said
      dispatch(s, { type: 'clock/goOn' })
      dispatch(s, { type: 'clock/goLive' })
      return s
    }
    case 'floored':
      return flooredMorning(seed)
    case 'agents':
      return agentsDay(seed)
    case 'playtest':
      return playtestStage(seed)
    case 'bigWin':
      return winning(seed, 'legendary')
    case 'jackpot':
      return winning(seed, 'jackpot')
    case 'victory':
      return deadwatchDay(seed, 2)
    case 'defeat':
      return deadwatchDay(seed, 4)
  }
}
