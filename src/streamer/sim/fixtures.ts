// Named states to build and check screens against, through `?game=streamer&fixture=<name>` once the shell reads it.
// Each is played by the bot from a new game, so it is a state the rules can reach, and then set where the systems that
// are not built yet would have taken it (build progress, a tier, money spent on tokens).
import { PROFILES, botActions, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame, dispatch, step } from './core'
import { feedAudience } from './systems/audience'
import { publish } from './systems/clock'
import { addPane } from './systems/desk'
import type { GameState } from './types'
import { TICK_SEC } from './types'

export const FIXTURES = ['fresh', 'bench', 'midRun', 'lateRun', 'summary', 'won', 'lost'] as const
export type FixtureName = (typeof FIXTURES)[number]

/** The expert, leaving whatever layout the fixture gave it. */
const expertKeeping: BotProfile = { ...PROFILES.expert, content: 'keep' }

/** Play `sec` seconds of a live stream with a bot. */
function playFor(s: GameState, profile: BotProfile, sec: number, seed: number): void {
  dispatch(s, { type: 'stream/senses', mic: profile.mic, camera: profile.camera })
  dispatch(s, { type: 'clock/goLive' })
  const bot = makeBot(profile, seed)
  const live = (): boolean => s.clock.phase === 'live'
  for (let i = 0; i < Math.round(sec / TICK_SEC) && live(); i++) {
    for (const a of botActions(s, bot)) dispatch(s, a)
    step(s, TICK_SEC)
  }
}

/**
 * The bench of day 6, in the long middle (p 0.35, tier 2): yesterday's receipts from a day the expert played, code
 * worn to 0.35, money spent down on tokens, the Split layout up.
 */
function midBench(seed: number): GameState {
  const s = createGame(seed)
  playDay(s, makeBot(PROFILES.expert, seed))
  dispatch(s, { type: 'clock/nextDay' })
  s.clock.day = 6
  s.audience.fans = 52_000
  s.audience.closing = 66
  s.audience.novelty.code = 0.35
  s.money.balance = 8_400
  s.money.today.openBalance = 8_400
  feedAudience(s, { progress: 0.35, tier: 2 })
  dispatch(s, { type: 'desk/preset', slot: 1 })
  return s
}

/** The bench of day 11, near the end (p 0.85, tier 5, playtesting): the game window is up in Show and build. */
function lateBench(seed: number): GameState {
  const s = midBench(seed)
  s.clock.day = 11
  s.audience.fans = 95_000
  s.audience.closing = 74
  s.audience.novelty.code = 0.15
  s.money.balance = 31_000
  s.money.today.openBalance = 31_000
  feedAudience(s, { progress: 0.85, tier: 5, playtesting: true })
  addPane(s, 'roblox')
  dispatch(s, { type: 'desk/preset', slot: 2 })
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
      publish(s)
      step(s, TICK_SEC)
      return s
    }
    case 'lost': {
      // Three dead streams in a row: day 1 cannot die (its floor), days 2 to 4 do.
      const s = createGame(seed)
      const bot = makeBot(PROFILES.silent, seed)
      for (let day = 1; day <= 4 && s.clock.phase !== 'lost'; day++) playDay(s, bot)
      return s
    }
  }
}
