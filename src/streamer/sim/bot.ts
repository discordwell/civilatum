// A headless player for Streamer Mode: it plays whole days through actions only, reading the state the way a player
// reads the screen, with its own dice so it never moves the game's. Profiles are rough people, not strategies: the
// tests use them to check the owner's intent, and the balance work will use them to tune.
import { dispatch, step } from './core'
import { chance, randRange } from './rng'
import type { Dice } from './rng'
import { dayAverages, engagement, interestTarget, sourceValue, viewerTarget, worthOnAir } from './systems/audience'
import { windowOf } from './systems/desk'
import { onCall } from './systems/guests'
import { makeMailBot, mailActions } from './systems/inbox/bot'
import type { GuestPolicy, MailBot } from './systems/inbox/bot'
import { deadwatchHands, playDeadwatch } from './systems/deadwatch/play'
import type { DeadwatchHands, DeadwatchPlayer } from './systems/deadwatch/play'
import { CARRY_SEC, benchCode, codeActions, makeCoder, startedPlaytest } from './systems/agents/bot'
import type { CodeStyle, Coder } from './systems/agents/bot'
import type { EndReason } from './systems/clock/types'
import type { PaneId, Source } from './systems/desk/types'
import type { Expr } from './systems/senses/types'
import { handsOnGame, handsPlaying } from './systems/senses'
import { nextBuy, savingFor } from './systems/upgrades/bot'
import type { ShopPolicy } from './systems/upgrades/bot'
import { autoSpins, betsOpen } from './systems/gacha'
import { incomeAt, incomeRate } from './systems/money'
import { SLOT_TABLE } from '../gacha/engine'
import { CLOCK } from './systems/clock'
import { PERSON, PERSON_CODE, PERSON_PLAN, makePerson, personActions, personBench, resetPerson, terminalsOn } from './person'
import type { PersonPlan, PersonState } from './person'
import { LEARNER, STUCK } from './beginner'
import type { Action, GameState } from './types'
import { TICK_SEC } from './types'

export interface BotProfile {
  name: string
  mic: 'off' | 'level' // the microphone: off means the Say box carries the mouth
  camera: boolean
  talk: number // the share of the time it means to talk, 0..1
  grin: boolean // keeps the face happy: taps = (keys) or smiles (camera)
  swingEverySec: number | null // a frustrated beat this often, then back to happy: the owner's swings
  react: number // the chance it reacts to a moment
  reactSec: number // how long that takes
  // What it keeps on air: one source, the best source every 10 s (auto), or whatever layout it was given (keep).
  content: 'terminal' | 'gacha' | 'deadwatch' | 'auto' | 'keep'
  answers: number // the chance it answers an ask in chat: a reply key, or (with a microphone) selecting it and talking
  shouts: number // the chance it shouts out a rainbow name: a Say line to it, or (microphone) pointing at it and talking
  spin: number // Gacha Gamblor drops a second while the machine is on stream: 0 never touches it
  // How it plays Deadwatch while Deadwatch is on stream: one of Deadwatch's scripted players or a person's hands
  // (systems/deadwatch/hand.ts); null leaves it sitting there.
  deadwatch: DeadwatchPlayer | null
  mail?: GuestPolicy // reads its mail (systems/inbox/bot.ts), treating the guests this way; without it, never looks
  code?: CodeStyle // how it prompts, picks spells, playtests and publishes (systems/agents/bot.ts); none: hands off
  quiet?: { at: number; sec: number } // says nothing for `sec` from clock second `at` each day: a long think, a call
  // The share of the stream it spends typing prompts while a guest is on call, in place of its style's: a player who
  // takes the event to code (user, 2026-12-15: "take some time and just take advantage of it: go and make your own
  // game"). Without it, it codes through an event as on any other stretch.
  codeOnCall?: number
  /**
   * With a microphone: it talks while it types a prompt. Without, it goes quiet for each prompt and talks again after,
   * as most people do. (user, 2026-12-14) "if you're really an expert, the challenge is in talking to the audience
   * about Gotcha Gambler while typing prompts ... I'm mostly expecting people to swap back and forth because humans
   * are not made for two streams of verbal processing at the same time. But if you can then you're very impressive."
   */
  twoTracks?: boolean
  shop?: ShopPolicy // what it buys on the bench (systems/upgrades/bot.ts); without it, nothing
  // It sets the bet at Gacha Gamblor (betFor): a player who codes to the one that pays best, one who never does to the
  // biggest whose expected loss stays under this share of its income. Without it, it never changes the bet.
  bets?: number
  /**
   * One pair of hands (sim/person.ts): live, the person does everything above one thing at a time at a person's speed,
   * and this plan says its terminals by day and what it does on a guest's call. Without it, the sketch: hands that click
   * the machine while they type.
   */
  person?: PersonPlan
}

const TYPED = { form: 'short', mode: 'type' } as const

/** One terminal on day 1's desk, and from the second morning what the bench says. */
const FOLLOW_PLAN: PersonPlan = { ...PERSON_PLAN, terminals: [[1, 1]], follows: (day) => (day >= 2 ? 1 : 0) }

/**
 * Coding styles for the profiles: a shy raw prompter, a keyboard player, a fast expert with harnesses, and the best
 * hands the bot has (the best profile). These are hands; how a profile weighs fast mode and its biggest swarm against
 * the money (`thrift`, `big`, `conduct`) is the profile's, so a test that borrows a style keeps fixed habits.
 */
export const CODE_STYLES = {
  shy: {
    ...TYPED,
    ...{ terminals: 1, chars: 24, cps: 3.5, share: 0.3, seeTurn: 0.2, permSec: 10, permRight: 0.75, spells: 'raw' },
    ...{ fast: false, playtest: false, publish: false },
  },
  keys: {
    ...TYPED,
    ...{ terminals: 2, chars: 30, cps: 4, share: 0.3, seeTurn: 0.4, permSec: 6, permRight: 0.8, spells: 'best' },
    ...{ fast: false, playtest: true, publish: true },
  },
  expert: {
    ...TYPED,
    ...{ terminals: 3, chars: 45, cps: 6, share: 0.35, seeTurn: 0.7, permSec: 3, permRight: 0.9, spells: 'best' },
    ...{ fast: true, playtest: true, publish: true },
  },
  best: {
    ...TYPED,
    ...{ terminals: 4, chars: 60, cps: 7, share: 0.4, seeTurn: 0.8, permSec: 2.5, permRight: 0.95, spells: 'best' },
    // playGap: the next playtest as soon as the fixes are in, so more of the last day's 90 s runs fit before midnight.
    ...{ fast: true, big: true, conduct: true, careful: true, thrift: CARRY_SEC },
    ...{ playtest: true, playGap: 5, publish: true },
  },
} satisfies Record<string, CodeStyle>

/**
 * What each profile buys on the bench, in the order it wants things, keeping `keepSec` of a second's income times
 * that many in hand. The best buys every card, strap and upgrade: prompt caching right after the Swarm, then speed and
 * the Conductor, and Claude Auto-Spin near the end (the bot's hands spin while they type: hands()). Regression
 * (verify-rules-w3i-r1): it bought caching after workers16 and the Tester, so never before it published, and on its
 * money-bound days 4 and 5 every token cost it full price: Early on 28 of seeds 1301-1340, under 4 in 5. With caching
 * (a quarter off every token, for $25,000) right after the Swarm, 38 of 40, and 106 of 112 over seeds 7-14, 1001-1016,
 * 1201-1216 and 1301-1372, never past day 7 (fix-rules-w3i-r1). The expert buys all but Claude Auto-Spin, caching after
 * workers16; the keys player
 * a Swarm and the harness to run it first, then the cards for its harnesses, the first two rungs and a Conductor; the
 * careful player the Planner and the Tester first and the Swarm after; the weak player speed first and keeps nothing
 * back. The others keep 20 s: what they keep live is the price of the next thing on the list (keepOf). Tuned with
 * scripts/balance/streamer-season.ts (notes/build-economy-w3e.md, notes/fix-economy-w3e-r1.md,
 * notes/fix-money-w3g-r1.md, notes/fix-money-w3g-r2.md). Regression (verify-money-w3g-r2): the keys player bought its
 * Planner, strap and Tester before the Swarm, so on days 2 and 3 a prompt ran one or two agents, its hands could not
 * spend its income (fast mode 64-82% of the stream, 1.5-1.9 agents of 4) and money never held it back.
 */
export const SHOPS = {
  best: {
    keepSec: 20,
    wants: ['swarm', 'caching', 'workers8', 'climbing', 'chestRig', 'conductor', 'planner', 'harness2', 'workers16',
      'tester', 'racing', 'workers32', 'autoSpin', 'judge', 'harness3', 'exo'],
  },
  expert: {
    keepSec: 20,
    wants: ['swarm', 'workers8', 'climbing', 'planner', 'harness2', 'tester', 'chestRig', 'conductor', 'workers16',
      'caching', 'racing', 'harness3', 'judge', 'workers32', 'exo'],
  },
  keys: {
    keepSec: 20,
    wants: ['swarm', 'harness2', 'climbing', 'planner', 'tester', 'workers8', 'chestRig', 'conductor', 'harness3',
      'workers16'],
  },
  careful: {
    keepSec: 20,
    wants: ['planner', 'climbing', 'tester', 'swarm', 'harness2', 'workers8', 'chestRig', 'conductor', 'harness3',
      'workers16'],
  },
  weak: { keepSec: 0, wants: ['swarm', 'workers8', 'harness2', 'climbing', 'workers16', 'chestRig'] },
  /** The hand's purchases in play3-season, in its order: the Planner, Claude Auto-Spin, the Climbing Harness, the Tester. */
  person: { keepSec: PERSON.shopKeepSec, wants: ['planner', 'autoSpin', 'climbing', 'tester'] },
  /**
   * A person's best (build-person-w3m item 4): what makes each prompt do more, first. The Swarm and the Climbing Harness
   * (more points a prompt, and more income, for the hands stay on the stream), the Chest Rig and the Conductor as soon as
   * the build opens them (its terminals prompt themselves: the hands' limit falls from about 40% of the stream to 16%),
   * then Claude Auto-Spin. The worker cap comes late: bought on day 2 or 3, before the Conductor opened, it spent the
   * money and the runs went broke (seeds 270575650, 4201, 4202: published the same days, 8 to 9, but on $44k-$54k a
   * day against $72k-$84k, with money holding the build 15-20% of the seconds and Deadwatch on stream).
   */
  personBest: { keepSec: PERSON.shopKeepSec, wants: ['swarm', 'climbing', 'chestRig', 'conductor', 'autoSpin', 'harness2', 'caching', 'workers8', 'racing', 'workers16'] },
} satisfies Record<string, ShopPolicy>

/**
 * Each profile plays Deadwatch with a person's hand (systems/deadwatch/hand.ts), never with Deadwatch's scripted
 * players, the aimbots that read the state: weak an ordinary aim (about 8 kills a minute), average and careful a good
 * one (9), keys and brute a practised one (15), expert, best and nocode the pro's (29, the top; the expert's stream is
 * the best's, and with a sharp aim, 25, it streamed Gacha more and published Early on seed 10, build-aim-w3k). Only
 * best and expert choose Deadwatch in a run; the others go there when broke. (user, 2026-12-19) "we could have issues
 * where the scripted players are either like perfect aimbots or really, really, really bad".
 */
export const PROFILES = {
  /** Goes live with whatever the desk shows and does nothing at all: on an empty frame, chat leaves. */
  absent: { name: 'absent', mic: 'off', camera: false, talk: 0, grin: false, swingEverySec: null, react: 0, reactSec: 1, content: 'keep', answers: 0, shouts: 0, spin: 0, deadwatch: null },
  /** Puts the code on stream and says nothing: it lives to midnight while chat asks after it and fans leave. */
  silent: { name: 'silent', mic: 'off', camera: false, talk: 0, grin: false, swingEverySec: null, react: 0, reactSec: 1, content: 'terminal', answers: 0, shouts: 0, spin: 0, deadwatch: null, code: CODE_STYLES.shy },
  /**
   * No devices: mashes the Say box to keep talking, taps = to grin, keeps Gacha Gamblor on stream, and puts each
   * playtest on stream while it drives it, calling out with T there and in Deadwatch, where the Say box is out of reach
   * (as every profile without a microphone does). The engaged keyboard streamer the chat, silence and audience intent
   * tests rely on; its stream earns about two thirds of what the expert's does, and its hands type a prompt a third of
   * the time. Its money goes into agents a prompt (a Swarm on day 2's bench when it can), so its income, not its hands,
   * holds it back; it publishes on days 8 to 10 (seeds 721-735, fix-money-w3g-r2). It spends what it earns, as every
   * profile does. The average keys-only player is `average`.
   */
  keys: { name: 'keys', mic: 'off', camera: false, talk: 0.85, grin: true, swingEverySec: null, react: 0.85, reactSec: 0.8, content: 'gacha', answers: 0.85, shouts: 0.85, spin: 1, deadwatch: 'practised', code: { ...CODE_STYLES.keys, fast: true, big: true, conduct: true, thrift: CARRY_SEC }, shop: SHOPS.keys },
  /**
   * The average keys-only player, as the play-test's first days by hand went (notes/play-w3d.md: 59% talking, fans
   * flat, a few prompts between Say lines): talks through the Say box a little over half the time, grins now and
   * then, reacts and answers about half, spins most seconds, and codes like the keys player but in one terminal, and
   * prompts less, a fifth of the time to the keys player's third. It talks and reacts a little over half the time
   * (0.55; 0.6 until fix-money-w3g-r2: once the bot went fast whenever its money carried its running jobs, it published
   * on day 12 on 3 of 16 seeds, 701-716; at 0.55 on 2, and 6 on day 14. Prompting a seventh of the time did as well
   * but left SWARM IT fast beaten on price and speed by CRANK IT for its hands, intent.test.ts). Its stream earns
   * about two thirds of the keys player's, and money holds it back on days 2 and 4 on most seeds; it publishes late,
   * on days 13 to 15 (seeds 721-735, fix-money-w3g-r2; the economy brief: "around days 13 to 18"). Regression
   * (verify-money-w3g-r1): it kept three
   * minutes of income in hand live; with that gone it published on days 11 and 12 in two terminals, and neither a
   * dearer token (+9%: half a day), fewer steers, no Conductor nor more bets slowed it a day: a money-bound player
   * that waits for money meets guests sooner. One terminal is its hands: a few prompts between Say lines.
   */
  average: { name: 'average', mic: 'off', camera: false, talk: 0.55, grin: false, swingEverySec: null, react: 0.55, reactSec: 1.2, content: 'gacha', answers: 0.6, shouts: 0.5, spin: 0.8, deadwatch: 'good', mail: 'answer', code: { ...CODE_STYLES.keys, terminals: 1, share: 0.2, fast: true, big: true, conduct: true, thrift: CARRY_SEC }, shop: SHOPS.keys, bets: 0.1 },
  /**
   * A new player's careful first days, as the verifier played day 1 by hand (w3e-open economy, seed 61): the average
   * player's stream and keys, one terminal, a few prompts a day between Say lines with Gacha Gamblor on stream. It
   * plays each new build when it comes and buys the Planner and the Tester before the Swarm, where the average player
   * buys the Swarm first (verify-money-w3g-r2: shopping alike, the two played the same until day 4, the average's
   * Conductor and bets the only difference). Its hands hold it back, and as its channel grows
   * it puts the money into that one terminal: fast mode and its biggest swarm when the money carries them. Regression
   * (fix-money-w3g-r1): in Regular mode it ended its seasons with 11 days of income unspent ($720,000 on seed 101). It
   * publishes on days 12 to 14 (seeds 721-735, fix-money-w3g-r2; days 13 to 16 on seeds 101-108 before).
   */
  careful: { name: 'careful', mic: 'off', camera: false, talk: 0.6, grin: false, swingEverySec: null, react: 0.6, reactSec: 1.2, content: 'gacha', answers: 0.6, shouts: 0.5, spin: 0.8, deadwatch: 'good', mail: 'answer', code: { ...CODE_STYLES.keys, terminals: 1, fast: true, big: true, thrift: CARRY_SEC }, shop: SHOPS.careful },
  /**
   * Microphone and camera: talks most of the time, smiles with swings, reacts fast, keeps the best source on air. Its
   * stream is the best's; its hands are not: three terminals to the best's four, shorter prompts, no Planner and Tester
   * around its swarm, and it codes through a guest's visit as on any stretch where the best spends it coding. A
   * streamer first: it catches its agents' wrong turns and answers their permission prompts as the keys player does,
   * so a point costs it more than the best. And it swaps: it goes quiet while it types a prompt, where the best talks
   * through it (`twoTracks`). Regression (verify-money-w3g-r1): it kept seven minutes of income in hand live, which was
   * what kept it behind the best. With that gone, and talking while it typed, it published Early on 11 of 30 unseen
   * seeds (verify-money-w3g-r2); quiet while it types, on day 7 on 14 seeds of 15 and day 6 on one (seeds 721-735,
   * fix-money-w3g-r2).
   */
  expert: { name: 'expert', mic: 'level', camera: true, talk: 0.9, grin: true, swingEverySec: 12, react: 0.95, reactSec: 0.5, content: 'auto', answers: 0.95, shouts: 0.95, spin: 1, deadwatch: 'pro', code: { ...CODE_STYLES.expert, seeTurn: 0.4, permRight: 0.8, big: true, conduct: true, thrift: CARRY_SEC }, shop: SHOPS.expert },
  /**
   * The best play the bot has: the expert's stream, talking while it types (two tracks), every card and upgrade that
   * speeds the build as soon as it pays, fast mode and the biggest swarm while the money holds, a Conductor that
   * prompts for it, and every guest event spent coding. Claude Auto-Spin comes late in its list and is seldom bought
   * (in 2 seasons of 16, on day 7, the day it published, tidysim-w3f): the bot's hands click the machine while they
   * type (hands()), so Claude would only take over spins it gets anyway. (user, 2026-12-14) "if you are incredibly good, you can get
   * yourself on this super virtuous cycle and just absolutely take off and finish it very quickly."
   */
  best: { name: 'best', mic: 'level', camera: true, talk: 0.9, grin: true, swingEverySec: 12, react: 0.95, reactSec: 0.5, content: 'auto', answers: 0.95, shouts: 0.95, spin: 1, deadwatch: 'pro', mail: 'answer', code: CODE_STYLES.best, shop: SHOPS.best, bets: 0.15, codeOnCall: 0.8, twoTracks: true },
  /**
   * The expert's stream with no code at all: the biggest channel, and a run that never publishes. Both hands are
   * free for Gacha Gamblor, two balls a second, and with nothing else to buy its income and savings go to the bets.
   */
  nocode: { name: 'nocode', mic: 'level', camera: true, talk: 0.9, grin: true, swingEverySec: 12, react: 0.95, reactSec: 0.5, content: 'auto', answers: 0.95, shouts: 0.95, spin: 2, deadwatch: 'pro', mail: 'answer', bets: 1 },
  /**
   * Streams badly: no devices, talks half the time, reacts late, answers few asks and spins lazily, and codes in
   * fast mode and its biggest swarm whatever its money says, buying speed first and keeping nothing back. Its hands
   * are a beginner's: two terminals, a prompt a fifth of the time, and it steers its agents and answers their
   * permission prompts as the shy coder does. (user, 2026-12-14) "If you're fucking off to vibe code and you're not
   * keeping your audience engaged, you're not going to get a lot of money and you're basically living hand to mouth
   * here." Regression (fix-money-w3g-r1): with the keys player's hands, once a guest's rush lifted every prompt, it
   * published on every seed of 15 (201-215, days 17 to 20); with these, on days 18 to 20 there, and on 7 of 8 of
   * seeds 1-3 and 101-105.
   */
  weak: { name: 'weak', mic: 'off', camera: false, talk: 0.5, grin: false, swingEverySec: null, react: 0.4, reactSec: 1.5, content: 'gacha', answers: 0.4, shouts: 0.3, spin: 0.5, deadwatch: 'ordinary', mail: 'answer', code: { ...CODE_STYLES.keys, share: 0.2, seeTurn: 0.2, permSec: 10, permRight: 0.75, fast: true, big: true }, shop: SHOPS.weak },
  /**
   * Brute force: the keys player's stream and hands on day 1's desk, kept as it is for the whole run. It buys nothing,
   * opens no second terminal, never touches a harness, a prompt's form, fast mode or the bet, and types prompt after
   * prompt into the one terminal day 1 gave it, playtests each build and publishes. Broke, it plays Deadwatch till the
   * machine's bet is back. (user, 2026-12-19) "if you suck as a player or didn't realize the uprade menu existed you
   * can still brute-force it."
   */
  brute: { name: 'brute', mic: 'off', camera: false, talk: 0.85, grin: true, swingEverySec: null, react: 0.85, reactSec: 0.8, content: 'gacha', answers: 0.85, shouts: 0.85, spin: 1, deadwatch: 'practised', code: { ...CODE_STYLES.keys, terminals: 1, setup: false } },
  /**
   * A person at the keys, as play3-season's hand played (seed 270575650, published day 15): one pair of hands that does
   * one thing at a time at a person's speed (sim/person.ts PERSON), no microphone or camera. Home is Gacha Gamblor:
   * Space and X, T while the last line runs out, a Say line every 7 to 9 s, = to hold the grin and a swing. It sees
   * asks, names, moments, wrong turns and prompts a moment after they show, unless its eyes are on a task, and answers
   * each when its hands are free. Prompts, whole suggested lines in Mash, wait a few seconds after the last and for chat
   * at 30; on a guest's call the code fills the frame and they go back to back. It plays each new build and drives it
   * to the end, saying nothing (its hands are on it), answers its mail in a sitting, buys the hand's four things and
   * opens the hand's terminals. Broke, it plays Deadwatch with the ordinary aim, the hand's: 8 px, 300 ms to react, 250
   * ms between clicks (the hand's play3-season Deadwatch), about 8 kills a minute.
   */
  person: { name: 'person', mic: 'off', camera: false, talk: PERSON.talkFree, grin: true, swingEverySec: PERSON.swingGapSec, react: 1, reactSec: PERSON.noticeSec, content: 'gacha', answers: 1, shouts: 1, spin: 1 / PERSON.spinGapSec[0], deadwatch: 'ordinary', mail: 'answer', code: PERSON_CODE, shop: SHOPS.person, person: PERSON_PLAN },
  /**
   * The same hands with a microphone and a camera, which are not hands: it talks and shows its face while it types,
   * drives and shoots, at PERSON.talkFree of the time while its hands play and PERSON.talkThought while they think, and
   * answers asks and names by selecting or pointing (a click) and talking. Its hands no longer type Say lines or press
   * = and -, and press T only to answer a guest's line while a game has the keys (person.ts choose()).
   */
  personMic: { name: 'personMic', mic: 'level', camera: true, talk: PERSON.talkFree, grin: true, swingEverySec: PERSON.swingGapSec, react: 1, reactSec: PERSON.noticeSec, content: 'gacha', answers: 1, shouts: 1, spin: 1 / PERSON.spinGapSec[0], deadwatch: 'ordinary', mail: 'answer', code: PERSON_CODE, shop: SHOPS.person, person: PERSON_PLAN },
  /**
   * The person's take-off (build-person-w3m item 6): personMic's hands, microphone and camera, the pro's Deadwatch
   * hand, and the levers that helped a person in item 4: the Swarm and the straps first, the Conductor as soon as it
   * opens, four terminals from day 2 (one on day 1, as personMic), fast mode on any day the money in hand carries
   * yesterday's tokens at its price (person.ts personBench), and its biggest swarm when the money carries it. Its home
   * stays Gacha Gamblor: with Deadwatch as home, every prompt took the keys off the match and the run never published.
   */
  personBest: { name: 'personBest', mic: 'level', camera: true, talk: PERSON.talkFree, grin: true, swingEverySec: PERSON.swingGapSec, react: 1, reactSec: PERSON.noticeSec, content: 'gacha', answers: 1, shouts: 1, spin: 1 / PERSON.spinGapSec[0], deadwatch: 'pro', mail: 'answer', code: { ...PERSON_CODE, conduct: true, big: true, fast: true, thrift: CARRY_SEC }, shop: SHOPS.personBest, person: { ...PERSON_PLAN, terminals: [[1, 1], [2, 4]] } },
  /**
   * The person at the keys who does what the bench says (build-money-w3t): person's hands, and each morning the levers
   * the bench names while the money carries them, in place of the hand's three and four terminals and its four
   * purchases. The measuring stick for "money is your primary limit" (user, 2026-12-14): a player who plays the way the
   * game tells them to.
   */
  follower: { name: 'follower', mic: 'off', camera: false, talk: PERSON.talkFree, grin: true, swingEverySec: PERSON.swingGapSec, react: 1, reactSec: PERSON.noticeSec, content: 'gacha', answers: 1, shouts: 1, spin: 1 / PERSON.spinGapSec[0], deadwatch: 'ordinary', mail: 'answer', code: { ...PERSON_CODE, conduct: true }, person: FOLLOW_PLAN },
  /** The same with personMic's microphone and camera. */
  followerMic: { name: 'followerMic', mic: 'level', camera: true, talk: PERSON.talkFree, grin: true, swingEverySec: PERSON.swingGapSec, react: 1, reactSec: PERSON.noticeSec, content: 'gacha', answers: 1, shouts: 1, spin: 1 / PERSON.spinGapSec[0], deadwatch: 'ordinary', mail: 'answer', code: { ...PERSON_CODE, conduct: true }, person: FOLLOW_PLAN },
  /**
   * Somebody on a first run who is not good at video games, and learns (sim/beginner.ts): what the deadlines are set by.
   * (user, 2026-12-21) "The deadlines Be generous enough that even when you're figuring it out the first time, and if
   * you're not great at video games, you can do it."
   */
  beginner: { name: 'beginner', mic: 'off', camera: false, talk: 0.7, grin: true, swingEverySec: null, react: 1, reactSec: PERSON.noticeSec, content: 'gacha', answers: 1, shouts: 1, spin: 1, deadwatch: 'careless', mail: 'answer', code: { ...PERSON_CODE, conduct: true }, person: LEARNER },
  /**
   * The same hands that never learn: the beginner's first day, over and over. (user, 2026-12-21) "Note that a human who
   * is bad is different from an agent playing that just keeps doing the same boneheaded thing over and over and over."
   */
  stuck: { name: 'stuck', mic: 'off', camera: false, talk: 0.7, grin: true, swingEverySec: null, react: 1, reactSec: PERSON.noticeSec, content: 'gacha', answers: 1, shouts: 1, spin: 1, deadwatch: 'careless', mail: 'answer', code: PERSON_CODE, person: STUCK },
} satisfies Record<string, BotProfile>

/** The keys player's stream on Deadwatch, as the play-test's hands played it: no asks, no shout-outs, no code or shop. */
const CLIMBING: BotProfile = {
  ...{ ...PROFILES.keys, content: 'deadwatch', swingEverySec: 14, answers: 0, shouts: 0 },
  ...{ code: undefined, shop: undefined, mail: undefined },
}

/**
 * The play-test's hands climbing from the floor (play3-climb kind D, in Chrome): Deadwatch on stream all day with a
 * careless, an ordinary or a good aim (systems/deadwatch/hand.ts), T every few seconds, = or - on a moment, a grin, and
 * a - every 14 s with = 2.5 s after (swings); no asks answered, no shout-outs. `gun` plays the ordinary aim and does
 * nothing else (no word, no face); `gunT` calls out
 * with T too. (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again. but you can do
 * that"
 */
export const CLIMBERS = {
  careless: { ...CLIMBING, name: 'careless', deadwatch: 'careless' },
  ordinary: { ...CLIMBING, name: 'ordinary', deadwatch: 'ordinary' },
  good: { ...CLIMBING, name: 'good', deadwatch: 'good' },
  gun: { ...CLIMBING, name: 'gun', deadwatch: 'ordinary', talk: 0, grin: false, swingEverySec: null, react: 0 },
  gunT: { ...CLIMBING, name: 'gunT', deadwatch: 'ordinary', grin: false, swingEverySec: null, react: 0 },
} satisfies Record<string, BotProfile>

export interface Bot {
  profile: BotProfile
  dice: Dice // the bot's own, never the game's
  speaking: boolean
  voiceUntil: number // clock sec the current burst or pause ends
  waitUntil: number // the Say box: a pause before the next line
  face: Expr | null // what it last showed the camera
  faceUntil: number // when a reaction or swing face goes back to the resting one
  nextSwing: number
  yellUntil: number
  seen: number[] // moment ids it has decided about
  due: { at: number; valence: 1 | -1 }[] // reactions on their way
  nextLook: number // auto: when it next weighs what to put on air
  nextSpin: number // when it next drops a ball
  nextBet: number // when it next weighs its bet
  deadwatch: DeadwatchHands | null // its Deadwatch match, from the first time it plays
  chatSeen: number[] // asks and rainbow names it has decided about
  chatDue: { at: number; id: number }[] // the ones it will answer, once it has read them
  shoutTo: string | null // keys: the rainbow name its next Say line goes to
  mail: MailBot | null
  coder: Coder // its hands on the terminals
  person: PersonState | null // a profile with one pair of hands (sim/person.ts)
  adviser: Adviser | null // what the bench tells a player who follows it (PersonPlan.follows)
}

/**
 * What the bench tells the player to do now (ui/bench/adviser.ts, which reads the page's own advice): the next step of the
 * lever it names, a purchase or a button, none when it names none the money carries; and then what the lever to save for
 * needs in hand. The sim never reads the page, so whoever plays a follower hands this to makeBot.
 */
export type Adviser = (s: GameState) => { steps: Action[]; saving: number | null }

export function makeBot(profile: BotProfile, seed = 1, adviser: Adviser | null = null): Bot {
  if (profile.person?.follows && !adviser) throw new Error(`${profile.name} follows the bench: makeBot needs its adviser`)
  return { adviser, profile, dice: { rng: seed | 0 }, speaking: false, voiceUntil: 0, waitUntil: 0, face: null, faceUntil: 0, nextSwing: 0, yellUntil: 0, seen: [], due: [], nextLook: 0, nextSpin: 0, nextBet: 0, deadwatch: null, chatSeen: [], chatDue: [], shoutTo: null, mail: profile.mail ? makeMailBot(profile.mail) : null, coder: makeCoder(), person: profile.person ? makePerson(profile.person) : null }
}

const GAMES: readonly Source[] = ['gacha', 'deadwatch', 'roblox']
const PANE_OF: Partial<Record<Source, PaneId>> = { gacha: 'gacha', deadwatch: 'deadwatch', roblox: 'roblox', terminal: 'term:1' }

/**
 * What to put on air: the pane for a source, filling the frame. Games go on air with their key, which also gives them
 * the keys; code with Alt+Enter. A game already on air that lost the keys (to a playtest) gets them back.
 */
function putOnAir(s: GameState, src: Source): Action[] {
  const pane = PANE_OF[src]
  if (!pane || !windowOf(s.desk, pane)) return []
  const game = GAMES.includes(src)
  if (s.audience.share[src] > 0.9 && s.clock.phase === 'live' && (!game || s.desk.focus === pane)) return []
  return game ? [{ type: 'desk/show', pane }] : [{ type: 'desk/air', pane, zone: 'fill' }]
}

/** The source on air with the biggest share. */
function mainSource(s: GameState): Source {
  const sh = s.audience.share
  return (Object.keys(sh) as Source[]).reduce((a, b) => (sh[b] > sh[a] ? b : a))
}

function layout(s: GameState, bot: Bot): Action[] {
  const p = bot.profile
  const live = s.clock.phase === 'live'
  if (live && s.clock.sec < bot.nextLook) return []
  bot.nextLook = s.clock.sec + (p.content === 'auto' ? 10 : 5)
  if (p.content === 'keep') return []
  // Broke, the machine takes no bet: Deadwatch is free (SPEC 3), so one who plays it goes there until money is back. One
  // who reads the desk (it shops) goes there too while chat misses Deadwatch or the balls it can pay for bore chat, as the
  // line under the needle and the bet itself say.
  if (p.content === 'gacha' && p.deadwatch) {
    const bored = p.shop !== undefined && worth(s, bot, 'deadwatch') > 1.15 * worth(s, bot, 'gacha')
    if (s.money.balance < s.gacha.bet || (bored && !bot.coder.play)) return putOnAir(s, 'deadwatch')
  }
  // Its playtest goes on stream while it drives it: playtests are what chat watches near the end (SPEC 1, stage 3).
  if (p.content !== 'auto' && bot.coder.play) return putOnAir(s, 'roblox')
  if (p.content !== 'auto') return putOnAir(s, p.content)
  const options = (['terminal', 'gacha', 'deadwatch', 'roblox'] as const).filter((x) => windowOf(s.desk, PANE_OF[x]!))
  const value = (x: Source): number => worth(s, bot, x)
  const best = options.reduce<Source>((a, b) => (value(b) > value(a) ? b : a), options[0]!)
  const shown = mainSource(s)
  const keep = live && (options as readonly Source[]).includes(shown) && value(shown) * 1.1 >= value(best)
  return keep ? [] : putOnAir(s, best)
}

/**
 * How well each kind of Deadwatch player reads to chat, on average: the report's perf over a 360-s day of the engine,
 * the seconds it reads idle or autopilot at 0 (scripts/balance/deadwatch-aim.ts, seeds 1-8; the aimbots' over 200 s,
 * as landed before the hands). It follows from deadwatch/report.ts FULL_MARKS_KPM: when that moves, the hands' line is
 * the one the script prints. systems/deadwatch/hands.test.ts measures it again.
 */
export const DEADWATCH_PERF: Record<DeadwatchPlayer, number> = {
  ...{ skilled: 0.95, casual: 0.9, novice: 0.55, frozen: 0, spray: 0, idle: 0 },
  ...{ careless: 0.15, ordinary: 0.26, good: 0.32, practised: 0.49, sharp: 0.76, pro: 0.84 },
}

/** What a source would be worth on air with the bot playing it: a game at the bot's own pace and skill. */
function worth(s: GameState, bot: Bot, src: Source): number {
  const p = bot.profile
  const i = s.audience.inputs
  const played =
    src === 'gacha' && p.spin > 0 && s.money.balance >= s.gacha.bet
      ? { ...i, gacha: { ...i.gacha, rate: p.spin, auto: false } }
      : src === 'deadwatch' && p.deadwatch
        ? { ...i, deadwatch: { perf: DEADWATCH_PERF[p.deadwatch], autopilot: false, idle: p.deadwatch === 'idle', away: false } }
        : null
  return played ? sourceValue({ ...s, audience: { ...s.audience, inputs: played } }, src) : worthOnAir(s, src)
}

/** What Gacha Gamblor pays back of a bet, on average (stream.md 10): the rest is what a ball costs. */
const RETURN = Object.values(SLOT_TABLE).reduce((a, r) => a + r.chance * r.pays, 0)

/**
 * What the stream brings in a second with balls of this bet on it, less what they lose. (user, 2026-12-21) "spending a lot
 * playing Gacha for a decently-sized audience works as a loop."
 */
function stakePays(s: GameState, bot: Bot, bet: number): number {
  const e = engagement(s)
  const balls = worth({ ...s, gacha: { ...s.gacha, bet } }, bot, 'gacha')
  const interest = interestTarget(balls * e.talk * e.face * e.chat * e.twoTrack)
  return incomeAt(viewerTarget(s.audience.fans, interest), interest) - bet * bot.profile.spin * (1 - RETURN)
}

/**
 * The bet for the machine, of those open that the money can stand. A player who codes takes the one that pays best
 * (stakePays), as the machine and the money's rate show it. One who never does has nothing else to buy, so its savings go to
 * the machine too, spread over what is left of the day: the biggest whose loss at its pace stays under its share.
 */
function betFor(s: GameState, bot: Bot): number {
  const p = bot.profile
  const open = betsOpen(s)
  const fits = open.filter((b) => s.money.balance >= b * 60)
  if (p.code) return fits.reduce((a, b) => (stakePays(s, bot, b) > stakePays(s, bot, a) ? b : a), open[0]!)
  const savings = s.money.balance / Math.max(60, CLOCK.liveSec - s.clock.sec)
  const budget = (p.bets ?? 0) * (incomeRate(s) + savings)
  return fits.filter((b) => b * p.spin * (1 - RETURN) <= budget).at(-1) ?? open[0]!
}

/**
 * Its hands, on whichever game is on stream: a ball about every 1 / spin seconds, and its Deadwatch match. The bot's
 * hands are a sketch: it clicks the machine while it types or drives a playtest, which a person cannot (tidysim-w3f
 * tried without: the keys and average streams died by day 7 and the best lost its channel, a machine left idle on
 * stream costing more than an empty frame, so the stream's tuning rests on it). One that owns Claude Auto-Spin plays
 * it as a person would: while it types a prompt or drives a playtest it leaves the machine to Claude, but only while
 * Claude spins it. Regression (play-w3f): under Auto-Spin's floor (GACHA.autoFloor) Claude does not spin, and the keys
 * bot, broke on day 6 with $900, left the machine idle on stream while it typed and lost three streams in a row.
 */
function hands(s: GameState, bot: Bot): Action[] {
  const p = bot.profile
  const now = s.clock.sec
  const out: Action[] = []
  if (p.bets !== undefined && now >= bot.nextBet) {
    bot.nextBet = now + 10
    const bet = betFor(s, bot)
    if (bet !== s.gacha.bet) out.push({ type: 'gacha/bet', bet })
  }
  const busy = autoSpins(s) && (bot.coder.typing !== null || bot.coder.play !== null)
  if (p.spin > 0 && s.audience.share.gacha > 0 && now >= bot.nextSpin && !busy) {
    bot.nextSpin = now + randRange(bot.dice, 0.8, 1.2) / p.spin
    out.push({ type: 'gacha/spin', count: 1 }) // a broke click is refused
  }
  if (p.deadwatch && s.audience.share.deadwatch > 0) {
    bot.deadwatch ??= deadwatchHands(p.deadwatch, bot.dice.rng)
    out.push(...playDeadwatch(bot.deadwatch, TICK_SEC))
  }
  return out
}

function mouth(s: GameState, bot: Bot): Action[] {
  const p = bot.profile
  const now = s.clock.sec
  if (p.quiet && now >= p.quiet.at && now < p.quiet.at + p.quiet.sec)
    return p.mic === 'level' ? [{ type: 'stream/voice', speaking: false, level: 0.03, yell: false }] : []
  if (p.talk <= 0) return []
  if (p.mic === 'level') {
    // One track at a time: quiet while it types a prompt or a steer, then on with what it was saying. A playtest has its
    // hands, not its mouth: a prompt left half typed waits, and it talks through the drive.
    if (!p.twoTracks && bot.coder.typing !== null && bot.coder.play === null)
      return [{ type: 'stream/voice', speaking: false, level: 0.05, yell: false }]
    if (now >= bot.voiceUntil) {
      bot.speaking = !bot.speaking
      const burst = randRange(bot.dice, 3, 7)
      bot.voiceUntil = now + (bot.speaking ? burst : (burst * (1 - p.talk)) / p.talk)
    }
    const yell = now < bot.yellUntil
    return [{ type: 'stream/voice', speaking: bot.speaking || yell, level: yell ? 0.95 : bot.speaking ? 0.6 : 0.05, yell }]
  }
  const v = s.senses
  // A playtest or Deadwatch has the keys, and the Say box (chat's) is out of reach: T calls out one short line about
  // the game, as the keys player does (keysplay-w3e). One press as the last line runs out, while its hands play.
  // Gacha Gamblor is left out: the bot's hands click it while they type (hands()), and it keeps the Say box there.
  const game = handsOnGame(s)
  if (game === 'roblox' || game === 'deadwatch') {
    if (now < bot.waitUntil || v.say.airUntil - now > 0.3 || !handsPlaying(s)) return []
    if (chance(bot.dice, p.talk)) return [{ type: 'stream/callout' }]
    bot.waitUntil = now + randRange(bot.dice, 1, 3) // its eyes on the road a moment
    return []
  }
  // The Say box: mash a line when the last one is nearly out, about 30 characters a second, then Enter.
  if (now < bot.waitUntil || v.say.airUntil - now > 0.6) return []
  if (v.say.chars >= 27) {
    if (!chance(bot.dice, p.talk)) bot.waitUntil = now + randRange(bot.dice, 1, 3) // distracted for a moment
    const to = bot.shoutTo
    bot.shoutTo = null
    return [to === null ? { type: 'stream/sayEnter' } : { type: 'stream/sayEnter', to }]
  }
  return [{ type: 'stream/say', keys: 3 }]
}

function face(s: GameState, bot: Bot): Action[] {
  const p = bot.profile
  const now = s.clock.sec
  const out: Action[] = []
  for (const m of s.audience.moments) {
    if (bot.seen.includes(m.id)) continue
    bot.seen.push(m.id)
    if (chance(bot.dice, p.react)) bot.due.push({ at: now + p.reactSec, valence: m.valence })
  }
  if (bot.seen.length > 50) bot.seen.splice(0, bot.seen.length - 50)
  const ready = bot.due.filter((r) => r.at <= now)
  bot.due = bot.due.filter((r) => r.at > now)
  const showFace = (expr: Expr, until: number): void => {
    bot.faceUntil = until
    if (bot.face !== expr) out.push({ type: 'stream/face', expr })
    bot.face = expr
  }
  for (const r of ready) {
    if (!p.camera) out.push({ type: 'stream/emote', expr: r.valence > 0 ? 'happy' : 'frustrated' })
    else if (r.valence > 0 && p.mic === 'level') bot.yellUntil = now + 0.3 // already smiling: a yell is the reaction
    else showFace(r.valence > 0 ? 'happy' : 'frustrated', now + 1.5)
  }
  const resting: Expr = p.grin ? 'happy' : 'neutral'
  if (p.camera) {
    if (p.swingEverySec && now >= bot.nextSwing) {
      bot.nextSwing = now + p.swingEverySec * randRange(bot.dice, 0.8, 1.2)
      showFace('frustrated', now + 1.2)
    } else if (now >= bot.faceUntil && bot.face !== resting) showFace(resting, now)
  } else if (p.swingEverySec && now >= bot.nextSwing) {
    // Keys: a swing is - and = KEY_SWING_SEC later, as the play-test's hands pressed them (play3-climb kind D).
    bot.nextSwing = now + p.swingEverySec * randRange(bot.dice, 0.8, 1.2)
    bot.faceUntil = now + KEY_SWING_SEC
    out.push({ type: 'stream/emote', expr: 'frustrated' })
  } else if (p.swingEverySec && bot.faceUntil > 0 && now >= bot.faceUntil) {
    bot.faceUntil = 0
    out.push({ type: 'stream/emote', expr: 'happy' })
  } else if (p.grin && now >= bot.faceUntil && s.senses.hold.until - now < 0.4 && ready.length === 0)
    out.push({ type: 'stream/emote', expr: 'happy' })
  return out
}

/** Seconds from a keys swing's - to its =. */
const KEY_SWING_SEC = 2.5

/**
 * Chat: it reads each ask and rainbow name for a moment, then answers the ones it means to. Keys: a reply key, and a
 * Say line addressed to the rainbow name. A microphone: select the ask or point at the name, and its talking does it.
 */
function chat(s: GameState, bot: Bot): Action[] {
  const p = bot.profile
  const c = s.chat
  const now = s.clock.sec
  const open = [...c.asks.map((x) => ({ id: x.id, rainbow: false })), ...(c.rainbow ? [{ id: c.rainbow.id, rainbow: true }] : [])]
  for (const x of open) {
    if (bot.chatSeen.includes(x.id)) continue
    bot.chatSeen.push(x.id)
    if (chance(bot.dice, x.rainbow ? p.shouts : p.answers)) bot.chatDue.push({ at: now + randRange(bot.dice, 1, 3), id: x.id })
  }
  if (bot.chatSeen.length > 50) bot.chatSeen.splice(0, bot.chatSeen.length - 50)
  const out: Action[] = []
  // One selection at a time: a microphone answers the selected ask by talking, so it waits for that one first.
  const busy = p.mic !== 'off' && c.asks.some((x) => x.id === c.selected)
  for (const d of bot.chatDue.filter((x) => x.at <= now)) {
    const ask = c.asks.find((x) => x.id === d.id)
    if (ask && p.mic === 'off') out.push({ type: 'chat/reply', id: ask.id, option: ask.replies.findIndex((_, i) => i !== ask.wrong) })
    else if (ask && busy) continue
    else if (ask) out.push({ type: 'chat/select', id: ask.id })
    else if (c.rainbow?.id === d.id && p.mic === 'off') bot.shoutTo = c.rainbow.name
    else if (c.rainbow?.id === d.id) out.push({ type: 'chat/point', id: d.id })
    bot.chatDue = bot.chatDue.filter((x) => x !== d)
  }
  bot.chatDue = bot.chatDue.filter((x) => x.at > now - 20)
  return out
}

/** The bot's actions now: on the bench, its layout and harnesses; live, its layout, hands, mouth, face, chat, mail and code. */
export function botActions(s: GameState, bot: Bot): Action[] {
  const code = bot.profile.code
  const plan = bot.profile.person
  // A follower's desk is what the bench's levers made it.
  const benchStyle = code && plan ? { ...code, terminals: terminalsOn(plan, s.clock.day), ...(plan.follows ? { setup: false } : {}) } : code
  if (s.clock.phase === 'bench') {
    const person = plan && benchStyle ? personBench(s, benchStyle) : []
    return [...layout(s, bot), ...(benchStyle ? benchCode(s, benchStyle) : []), ...person]
  }
  if (s.clock.phase !== 'live') return []
  if (bot.person) return personActions(s, bot)
  const first = [...layout(s, bot), ...hands(s, bot)]
  const said = mouth(s, bot)
  const out = [...first, ...said, ...face(s, bot), ...chat(s, bot), ...(bot.mail ? mailActions(s, bot.mail) : [])]
  if (!code) return out
  const playing = bot.coder.play !== null
  startedPlaytest(s, bot.coder)
  const style = bot.profile.codeOnCall !== undefined && onCall(s) ? { ...code, share: bot.profile.codeOnCall } : code
  // With no microphone the Say box and the prompts share one keyboard: it types prompts between Say lines. With one,
  // a player who swaps starts a prompt in a pause for breath and talks again once it is sent, so a stretch of quiet is
  // one prompt long (verify-money-w3g-r2's fix: typing prompt after prompt, the expert fell quiet long enough for chat
  // to ask if it was there).
  const p = bot.profile
  const typing = p.mic === 'off' ? said.length === 0 : p.twoTracks || bot.coder.typing !== null || !bot.speaking
  const coded = codeActions(s, bot.coder, style, bot.dice, typing, keepOf(s, bot))
  // A playtest starting or ending is a reason to look at the layout at once: it goes on stream, then off.
  if ((bot.coder.play !== null) !== playing) bot.nextLook = 0
  return [...out, ...coded]
}

/**
 * What it keeps in hand live past what it codes with: the machine's next ten balls, and while it saves for its next
 * purchase, that price (upgrades savingFor). No reserve of income: money is what it builds with.
 */
function keepOf(s: GameState, bot: Bot): number {
  const p = bot.profile
  return (p.spin > 0 ? 10 * s.gacha.bet : 0) + (p.shop ? savingFor(s, p.shop) : 0)
}

/** Its next purchase on the bench, if it shops. */
const shop = (s: GameState, bot: Bot): Action | null => (bot.profile.shop ? nextBuy(s, bot.profile.shop) : null)

/**
 * A follower's bench: the lever the bench names, a step at a time as its buttons and shop rows go, until it names none
 * the money carries. On a morning it does not look, nothing changes. A wrong sleeve is put right the next morning.
 */
function followBench(s: GameState, bot: Bot, p: PersonState, plan: PersonPlan): void {
  const day = s.clock.day
  const was = p.slips
  p.slips = plan.slips?.(day, bot.dice) ?? null
  p.saving = null
  const h = s.agents.harnesses[0]!
  if (was?.wrongSleeve && !p.slips?.wrongSleeve) {
    dispatch(s, { type: 'agents/spell', harness: 1, spell: h.spell, preset: true })
    if (s.agents.cards.includes('conductor')) dispatch(s, { type: 'agents/head', harness: 1, on: true })
  }
  if (plan.follows && bot.adviser && chance(bot.dice, plan.follows(day))) {
    for (let i = 0; i < 12; i++) {
      const told = bot.adviser(s)
      p.saving = told.saving
      if (told.steps.length === 0) break
      for (const a of told.steps) dispatch(s, a)
    }
  }
  // The first card at the end of the strap, where a Swarm or a Planner does nothing.
  if (p.slips?.wrongSleeve && new Set(h.slots.filter((c) => c !== null)).size > 1) {
    const cards = h.slots.filter((c) => c !== null)
    const slots = [...cards.slice(1), cards[0]!, ...h.slots.slice(cards.length)]
    slots.forEach((card, slot) => dispatch(s, { type: 'agents/slot', harness: 1, slot, card }))
  }
}

export interface DayLog {
  day: number
  endedBy: EndReason | null
  sec: number // how long the stream ran
  openViewers: number
  closeViewers: number
  avgInterest: number
  avgViewers: number
  balance: number
}

/**
 * Play one day: from the summary on to the next bench if needed, set the layout, go live, play to the end. `watch`
 * sees the state after every tick, and `sent` each live action as it goes to the sim (the state before it).
 */
export function playDay(s: GameState, bot: Bot, watch?: (s: GameState) => void, sent?: (s: GameState, a: Action) => void): DayLog {
  if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
  if (s.clock.phase !== 'bench') throw new Error(`the bot cannot start a day from ${s.clock.phase}`)
  dispatch(s, { type: 'stream/senses', mic: bot.profile.mic, camera: bot.profile.camera })
  // Shopping first, one purchase at a time (one can open the next), then the harnesses are filled with what it owns.
  for (let buy = shop(s, bot); buy; buy = shop(s, bot)) dispatch(s, buy)
  for (const a of botActions(s, bot)) dispatch(s, a)
  if (bot.person && bot.profile.person) followBench(s, bot, bot.person, bot.profile.person)
  // The bot's times are clock seconds, which start again at 0 each stream.
  Object.assign(bot, { voiceUntil: 0, waitUntil: 0, faceUntil: 0, nextSwing: 0, yellUntil: 0, nextLook: 0, nextSpin: 0, nextBet: 0, due: [], chatDue: [], shoutTo: null })
  if (bot.mail) Object.assign(bot.mail, { nextLook: 0, working: null, answerAt: null })
  bot.coder = makeCoder()
  if (bot.person && bot.profile.person) resetPerson(bot.person, bot.profile.person, s.clock.day)
  dispatch(s, { type: 'clock/goLive' })
  const live = (): boolean => s.clock.phase === 'live'
  while (live()) {
    for (const a of botActions(s, bot)) {
      sent?.(s, a)
      dispatch(s, a)
    }
    step(s, TICK_SEC)
    watch?.(s)
  }
  const d = s.audience.today
  const avg = dayAverages(d)
  return { day: s.clock.day, endedBy: s.clock.endedBy, sec: s.clock.sec, openViewers: d.openViewers, closeViewers: d.closeViewers, avgInterest: avg.interest, avgViewers: avg.viewers, balance: s.money.balance }
}
