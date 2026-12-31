// Whether chat can say a line now: a line that claims or asks something (content/chat.ts LINE_NEEDS) is said only
// while that holds.
import * as AFTER from '../../../content/after'
import { LINE_NEEDS } from '../../../content/chat'
import type { LineNeed } from '../../../content/chat'
import { BUILDS, PIVOT, buildOfTier } from '../../../builds'
import type { Tier } from '../../../builds'
import { opensOn } from '../../../deadwatch/days'
import { afterwards } from '../../afterwards'
import { dayOne } from '../../dayOne'
import type { GameState } from '../../types'
import { showingTurn, startCost, ticketFor } from '../agents/jobs'
import { pausedGame, stakeHeat } from '../audience'
import { publishable } from '../build'
import { betsOpen } from '../gacha'
import { GACHA } from '../gacha/tuning'
import { canAfford } from '../money'
import { CHAT } from './tuning'

/** The build viewers see. */
export const buildOf = (s: GameState) => buildOfTier(s.audience.inputs.tier as Tier).id

/**
 * Claude waits on the player: a job stopped at a permission prompt or at a wrong turn to steer, or a terminal with nothing
 * running, nobody started on its next prompt, and a ticket the money can start. While the player is already writing the
 * prompt nothing waits.
 */
export const claudeWaits = (s: GameState): boolean =>
  !afterwards(s) && s.agents.terminals.some((t) => {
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
  family: (s) => s.build.tier === BUILDS.lastExit.tier,
  mouse: (s) => s.build.tier >= PIVOT,
  game: (s) => s.build.points > 0 && !s.build.launch && !afterwards(s),
  publish: (s) => s.build.launch !== null || publishable(s),
  left: (s) => !(['gacha', 'deadwatch'] as const).some((g) => s.audience.share[g] > 0 && pausedGame(s, g)),
  fast: (s) => s.agents.fast,
  littleBall: (s) => s.gacha.bet < 500,
  gachaDown: (s) => s.audience.share.gacha < CHAT.demandShare,
  toTest: (s) => {
    if (afterwards(s)) return false
    const { features } = buildOfTier(s.build.tier)
    return !s.build.played.includes(s.build.tier) || features.some((f) => !s.build.features[f].stamped)
  },
  unready: (s) => !HOLDS.publish(s) && !afterwards(s),
  bitten: (s) => s.deadwatch.last?.hurt === true,
  depot: ({ clock }) => opensOn(clock.day).ground === 'depot',
  office: ({ clock }) => opensOn(clock.day).ground === 'office',
  baths: ({ clock }) => opensOn(clock.day).ground === 'baths',
  rides: (s) => !s.build.playtest?.showed.includes('mouseWalks'),
  fell: ({ chat, clock }) => chat.falls > 1 && chat.hold?.what === 'fall' && clock.sec < chat.hold.until,
}

type Needs = LineNeed | readonly LineNeed[]
const listed = (need: Needs): readonly LineNeed[] => (typeof need === 'string' ? [need] : need)

/** What `text` needs to be true: nothing for most lines. */
export const needsOf = (text: string): readonly LineNeed[] => listed(Object.hasOwn(LINE_NEEDS, text) ? LINE_NEEDS[text]! : [])

export const allHold = (s: GameState, need: Needs): boolean => listed(need).every((n) => HOLDS[n](s))

/** Talk of code, Claude or the game he will make: none of it exists on day 1. The channel may be called Claudeus. */
const CODE_TALK =
  /claud(?!eus)|clanker|heckler|\brobots?\b|\bthe car\b|\bthe game (?:is )?(?:done|ready|out|good|yet)|game (?:done|ready)|\bcod(e|es|ed|er|ing)\b|vibe|\bagents?\b|prompt|roblox|terminal|\btokens?\b|slop|swarm|\bbugs?\b|\bship|publish|\bbuil[dt]|anthropic|openai|car game|playtest|\bharness|\bgame dev|\bdev\b|software|compil|\brepo\b|\bmain\b|\bPR\b|jarvis|let ?him ?cook|cooking/i

/** And what else is over once his game is out: when it comes, what is still wrong with it, who works on it, and the games before it. */
const NOT_YET =
  /merge conflict|programmer|\bai\b|no mistakes|fast mode|sweatshop|game you made|has a game|still no game|\bno game\b|game exists|but the game|forget the game|\blabs\b|release|\bbeta\b|\b1\.0\b|\btest(?:s|ed|ing)?\b|\bfix(?:ed|es|ing)?\b|\bupdate|\bpatch|\bversion|\bopus\b|\bfable\b|\bcodex\b|\bmodel\b|the guys|\bfeature|\bunfinished|\b(?:its|it's|is it|so its|almost|nearly) (?:done|finished|out)\b|finish(?:ed)? (?:it|the game|something|one)|is the game|is it out|when (?:is|does|will) (?:it|the game)|polish|\bwagons?\b|\bcars?\b|\bdeleted?\b|\bprototype|\bgit\b|in the game\b|make it (?:harder|easier)|\badd (?:a|my|an)\b|bring back|calculator|spreadsheet|\bcompany\b|\bpc\b|\bdeadline|goty tomorrow|old games/i

/** All that is written for these days may be said in them. */
const OURS = new Set<string>()
const ours = (x: unknown): void => {
  if (typeof x === 'string') OURS.add(x)
  else if (typeof x === 'object' && x !== null) Object.values(x).forEach(ours)
}
ours(AFTER)

/** Talk of how the game is made: silent from the day on which he goes on after Publish, in chat, in the mail, and with whoever comes. */
export const ofMaking = (text: string): boolean => !OURS.has(text) && (CODE_TALK.test(text) || NOT_YET.test(text))

/** Whether chat can say `text` now. */
export const canSay = (s: GameState, text: string): boolean =>
  !(afterwards(s) && ofMaking(text)) &&
  !(dayOne(s) && (CODE_TALK.test(text) || GAME_TALK.test(text))) && allHold(s, needsOf(text))

/** And what only somebody who knows that game understands: what is in it, and how he makes it. */
const GAME_TALK =
  /clanker|heckler|\bgit\b|merge conflict|programmer|\bai\b|no mistakes|fast mode|sweatshop|game you made|has a game|game exists|but the game|forget the game|game studio|\blabs\b|\bthe map\b|release date|goty|tank days|\bhorn\b|wheels|seatbelt|should drive|name a car|jump ramp|on the roof/i

/** The lines of `pool` chat can say now. */
export const sayable = (s: GameState, pool: readonly string[]): readonly string[] => pool.filter((x) => canSay(s, x))
