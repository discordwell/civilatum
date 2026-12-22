// Whether chat can say a line now: a line that claims or asks something (content/chat.ts LINE_NEEDS) is said only
// while that holds. The dice: chat draws from the game's one random stream, so a line left out costs the dice it would
// have drawn said. The feed draws from a pool minus the lines that do not hold, with one pick as before; a donation's
// message, a wave's token and an echo left out draw theirs all the same. A need moves no later draw, and a season plays
// out the same whatever chat may say.
import { LINE_NEEDS } from '../../../content/chat'
import type { LineNeed } from '../../../content/chat'
import { dayOne } from '../../dayOne'
import type { GameState } from '../../types'
import { harnessOf, showingTurn, startCost, ticketFor } from '../agents/jobs'
import { pausedGame, stakeHeat } from '../audience'
import { publishable } from '../build'
import { betsOpen } from '../gacha'
import { GACHA } from '../gacha/tuning'
import { canAfford } from '../money'
import { owns } from '../upgrades'
import { CHAT } from './tuning'

/**
 * Claude waits on the player: a job stopped at an Allow card or at a wrong turn to steer, or a terminal with nothing
 * running (no job, no Conductor to start one), nobody started on its next prompt, and a ticket the money can start.
 * Regression (verify-busy-w3l-r1): "CLAUDE IS WAITING ON U" came while the player was already writing the prompt,
 * which the top bar's Waiting list leaves out (ui/live/Waiting.tsx: "nobody has started the next prompt").
 */
export function claudeWaits(s: GameState): boolean {
  return s.agents.terminals.some((t) => {
    if (t.job) return t.job.pass?.ask?.state === 'asking' || showingTurn(t.job) !== null
    if (t.auto || t.prompt.at > 0) return false
    return ticketFor(s, t) !== null && canAfford(s, startCost(s, harnessOf(s, t.chip)), 'tokens')
  })
}

/** A bet bigger than the one on the machine can be chosen (the fans opened it), and this one is not a show yet. */
export const biggerBet = (s: GameState): boolean =>
  stakeHeat(s) < GACHA.bigHeat && betsOpen(s).some((b) => b > s.gacha.bet)

const HOLDS: Record<LineNeed, (s: GameState) => boolean> = {
  waits: claudeWaits,
  biggerBet,
  swarm: (s) => s.agents.cards.includes('swarm'),
  ball: (s) => canAfford(s, s.gacha.bet, 'gacha'),
  car: (s) => s.build.tier >= 1,
  publish: (s) => s.build.published || publishable(s),
  left: (s) => !(['gacha', 'deadwatch'] as const).some((g) => s.audience.share[g] > 0 && pausedGame(s, g)),
  fast: (s) => s.agents.fast,
  gachaDown: (s) => s.audience.share.gacha < CHAT.demandShare,
  judge: (s) => s.agents.cards.includes('judge'),
  tester: (s) => s.agents.cards.includes('tester'),
  cubicles: (s) => owns(s, 'workers8'),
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
  !(dayOne(s) && CODE_TALK.test(text)) && needsOf(text).every((n) => HOLDS[n](s))

/** What anybody in chat can say any day, for a day-1 pool that was all about code. */
const ANY_DAY = ['W', 'WW', 'LUL', 'KEKW', 'HUH', 'POGGERS', 'EZ', 'lets go', 'hi chat', 'first']

/** The lines of `pool` chat can say now (every pool has lines that need nothing: content.test.ts). */
export function sayable(s: GameState, pool: readonly string[]): readonly string[] {
  if (pool.every((x) => canSay(s, x))) return pool
  const can = pool.filter((x) => canSay(s, x))
  return can.length === 0 && dayOne(s) ? ANY_DAY : can
}
