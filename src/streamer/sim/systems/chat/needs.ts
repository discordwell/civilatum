// Whether chat can say a line now: a line that claims or asks something (content/chat.ts LINE_NEEDS) is said only
// while that holds. The dice: chat draws from the game's one random stream, so a line left out costs the dice it would
// have drawn said. The feed draws from a pool minus the lines that do not hold, with one pick as before; a donation's
// message, a wave's token and an echo left out draw theirs all the same. A need moves no later draw, and a season plays
// out the same whatever chat may say.
import { LINE_NEEDS } from '../../../content/chat'
import type { LineNeed } from '../../../content/chat'
import { BUILDS, PIVOT } from '../../../builds'
import { dayOne } from '../../dayOne'
import type { GameState } from '../../types'
import { showingTurn, startCost, ticketFor } from '../agents/jobs'
import { pausedGame, stakeHeat } from '../audience'
import { publishable } from '../build'
import { betsOpen } from '../gacha'
import { GACHA } from '../gacha/tuning'
import { canAfford } from '../money'
import { CHAT } from './tuning'

/**
 * Claude waits on the player: a job stopped at a permission prompt or at a wrong turn to steer, or a terminal with nothing
 * running, nobody started on its next prompt, and a ticket the money can start. While the player is already writing the
 * prompt nothing waits.
 */
export const claudeWaits = (s: GameState): boolean =>
  s.agents.terminals.some((t) => {
    if (t.job) return t.job.pass.ask?.state === 'asking' || showingTurn(t.job) !== null
    return t.prompt.at === 0 && ticketFor(s, t) !== null && canAfford(s, startCost(s), 'tokens')
  })

/** A bet bigger than the one on the machine can be chosen (the fans opened it), and this one is not a show yet. */
export const biggerBet = (s: GameState): boolean =>
  stakeHeat(s) < GACHA.bigHeat && betsOpen(s).some((b) => b > s.gacha.bet)

const HOLDS: Record<LineNeed, (s: GameState) => boolean> = {
  waits: claudeWaits,
  biggerBet,
  ball: (s) => canAfford(s, s.gacha.bet, 'gacha'),
  car: (s) => s.build.tier >= BUILDS.carGame.tier && s.build.tier < PIVOT,
  publish: (s) => s.build.published || publishable(s),
  left: (s) => !(['gacha', 'deadwatch'] as const).some((g) => s.audience.share[g] > 0 && pausedGame(s, g)),
  fast: (s) => s.agents.fast,
  littleBall: (s) => s.gacha.bet < 500,
  gachaDown: (s) => s.audience.share.gacha < CHAT.demandShare,
}

/** What `text` needs to be true: nothing for most lines. */
export function needsOf(text: string): readonly LineNeed[] {
  const need = Object.hasOwn(LINE_NEEDS, text) ? LINE_NEEDS[text]! : []
  return typeof need === 'string' ? [need] : need
}

/** Talk of code, Claude or the game he will make: none of it exists on day 1. The channel may be called Claudeus. */
const CODE_TALK =
  /claud(?!eus)|\brobots?\b|\bthe car\b|\bthe game (?:is )?(?:done|ready|out|good|yet)|game (?:done|ready)|\bcod(e|es|ed|er|ing)\b|vibe|\bagents?\b|prompt|roblox|terminal|\btokens?\b|slop|swarm|\bbugs?\b|\bship|publish|\bbuil[dt]|anthropic|openai|car game|playtest|\bharness|\bgame dev|\bdev\b|software|compil|\brepo\b|\bmain\b|\bPR\b|jarvis|let ?him ?cook|cooking/i

/** Whether chat can say `text` now. */
export const canSay = (s: GameState, text: string): boolean =>
  !(dayOne(s) && (CODE_TALK.test(text) || GAME_TALK.test(text))) && needsOf(text).every((n) => HOLDS[n](s))

/** And what only somebody who knows that game understands: what is in it, and how he makes it. */
const GAME_TALK =
  /clanker|heckler|\bgit\b|merge conflict|programmer|\bai\b|no mistakes|fast mode|sweatshop|game you made|has a game|game exists|but the game|forget the game|game studio|\blabs\b|\bthe map\b|release date|goty|tank days|\bhorn\b|wheels|seatbelt|should drive|name a car|jump ramp|on the roof/i

/** What anybody in chat can say any day, for a day-1 pool that was all about code. */
const ANY_DAY = ['W', 'WW', 'LUL', 'KEKW', 'HUH', 'POGGERS', 'EZ', 'lets go', 'hi chat', 'first']

/** The lines of `pool` chat can say now (every pool has lines that need nothing: content.test.ts). */
export function sayable(s: GameState, pool: readonly string[]): readonly string[] {
  if (pool.every((x) => canSay(s, x))) return pool
  const can = pool.filter((x) => canSay(s, x))
  return can.length === 0 && dayOne(s) ? ANY_DAY : can
}
