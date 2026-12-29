// The balance pass's own players for Streamer Mode, beside sim/bot.ts's PROFILES: the one-note players (one activity from
// start to end), and the plans that looked like the best way to play (2026-12-22, at b47bda25). streamer-money.ts plays
// them by name like any other. And `reactions`: the face for the lights behind the game, which no profile in sim/ pulls.
import { PROFILES } from '../../src/streamer/sim/bot'
import type { Bot, BotProfile } from '../../src/streamer/sim/bot'
import { dispatch } from '../../src/streamer/sim/core'
import { buildOfTier } from '../../src/streamer/builds'
import { TOTAL_POINTS, bugsOf, complete } from '../../src/streamer/sim/systems/build'
import { CLOCK } from '../../src/streamer/sim/systems/clock'
import { interestWhy } from '../../src/streamer/sim/systems/audience/why'
import { hasPane } from '../../src/streamer/sim/systems/desk'
import type { Source } from '../../src/streamer/sim/systems/desk/types'
import { GACHA, betsOpen, callOpen } from '../../src/streamer/sim/systems/gacha'
import { chance, randRange } from '../../src/streamer/sim/rng'
import { handsPlaying } from '../../src/streamer/sim/systems/senses'
import type { Expr } from '../../src/streamer/sim/systems/senses/types'
import type { GameState } from '../../src/streamer/sim/types'

export interface Player {
  profile: BotProfile
  /** What it changes about itself after each tick: a plan that turns with the day, the build or the money. */
  turn?: (s: GameState, p: BotProfile, bot: Bot) => void
}

const { average, best, beginner, expert, personMic } = PROFILES

/** The best hands with Claude's prompts mashed, ten letters a second. */
const mashed = { ...best.code, mode: 'mash', cps: 10 } as const

const plain = (profile: BotProfile): Player => ({ profile })

/** No code before it has `bank` dollars in hand; from then on, all of it. */
const saver = (name: string, from: BotProfile, bank: number): Player => {
  const code = from.code!
  let rich = false
  return {
    profile: { ...from, name, code: { ...code, share: 0, playtest: false } },
    turn: (s, p) => {
      if (rich || s.money.balance < bank) return
      rich = true
      p.code = code
    },
  }
}

/** One pair of hands that keeps `home` on stream from start to end, whatever a person would go back to. */
const stays = (home: 'deadwatch' | 'code', profile: BotProfile): Player => ({
  profile,
  turn: (_s, _p, bot) => {
    bot.person!.home = home
    bot.person!.nextLook = Infinity
  },
})

/** The same player with its money spent: money buys time, and the plans above leave a third of a run's income lying there. */
const burns = (name: string, { profile, turn }: Player): Player => ({
  profile: { ...profile, name },
  turn: (s, p, bot) => {
    turn?.(s, p, bot)
    const { balance } = s.money
    if (s.agents.fast ? balance < 15_000 : balance > 60_000) dispatch(s, { type: 'agents/fast', on: !s.agents.fast })
  },
})

/**
 * The same hands that call Gamblor's balls and drop no others: one look at his face and an arrow, right in `right` of the calls. Nothing
 * takes him off a run of three or more, and between two calls he does what else there is to do. `big`: the biggest ball the money pays a show of.
 */
const duels = (name: string, from: BotProfile, right: number, big: boolean): Player => {
  let next = 0
  return {
    profile: { ...from, name, autoSpin: false },
    turn: (s, _p, bot) => {
      const p = bot.person!
      const now = s.clock.sec
      if (now < 1) next = 0
      p.nextSpin = p.nextTen = Infinity
      const bet = betsOpen(s).filter((b) => s.money.balance >= b * GACHA.showBalls).at(-1)
      if (big && bet && bet !== s.gacha.bet) dispatch(s, { type: 'gacha/bet', bet })
      if (p.home !== 'gacha' || s.audience.share.gacha <= 0 || now < next) return
      const free = p.hands[0]!.task === null
      if (!free || !callOpen(s) || s.money.balance < s.gacha.bet) return
      if (s.desk.focus !== 'gacha') {
        dispatch(s, { type: 'desk/focus', pane: 'gacha' })
        next = now + p.speed.switchSec + 0.8 // back at the machine, and a look at him
        return
      }
      const { side } = s.gacha.machine.tell
      dispatch(s, { type: 'gacha/call', side: chance(bot.dice, right) ? side : side === 1 ? -1 : 1 })
      next = now + randRange(bot.dice, 2.8, 3.6)
      if (s.gacha.duel.run >= 3) p.hands[0]!.free = Math.max(p.hands[0]!.free, now + 2.6) // he watches this one land
    },
  }
}

/** Nothing but his own games: the window with them fills the stream, one playtest after another, T all the while, and prompts between them. */
const ownGames = (name: string, from: BotProfile): Player => {
  let pressed = 0
  return {
    profile: { ...from, name, autoSpin: false },
    turn: (s, _p, bot) => {
      const p = bot.person!
      const now = s.clock.sec
      if (now < 1) pressed = 0
      if (!hasPane(s.desk, 'roblox')) return
      p.home = 'roblox'
      p.nextLook = now + 1
      const h = p.hands[0]!
      if (s.build.playtest) {
        if (from.mic === 'off' && now >= pressed && s.senses.say.airUntil - now < 0.3) {
          dispatch(s, { type: 'stream/callout' })
          pressed = now + randRange(bot.dice, p.speed.calloutGapSec[0], p.speed.calloutGapSec[1])
        }
      } else if (!h.task && now > 20 && now - bot.coder.lastPlay > 6 && s.build.points > 0)
        h.task = { kind: 'playtest', steps: [{ sec: p.speed.pressSec, acts: [{ type: 'build/playtest' }], pane: 'roblox' }], thought: false, eyes: false, drive: { waited: 0 } }
    },
  }
}

/** The same player who types one prompt a day into each terminal, says "and don't ask again", and lets them go on by themselves after that. */
const lets = (name: string, { profile, turn }: Player): Player => ({
  profile: { ...profile, name },
  turn: (s, p, bot) => {
    turn?.(s, p, bot)
    if (s.clock.day >= 3 && s.agents.terminals.every((t) => t.trust)) bot.person!.lastPrompt = s.clock.sec + 1
  },
})

/** The same player, who is at the desk for the first `sec` seconds of a day and then goes, with Claude at the lever if he can. */
const leaves = (name: string, { profile, turn }: Player, sec: number): Player => ({
  profile: { ...profile, name },
  turn: (s, p, bot) => {
    turn?.(s, p, bot)
    const h = bot.person!.hands[0]!
    if (s.clock.day >= 4 && s.clock.sec > sec && !h.task) h.free = 1e9
  },
})

/** One pair of hands, a microphone and a camera, that tests on a lukewarm stream too: whoever shows code has no other. */
const calm = (from: BotProfile): BotProfile => ({ ...from, person: { ...from.person!, speeds: (day) => ({ ...from.person!.speeds?.(day), promptMinInterest: 0, playMinInterest: 15 }) } })

/**
 * The same player who tests as somebody does who has understood it: once every bug there is has been reported he lets go (Esc), has it fixed and starts
 * again, and he starts one late in the day too, for what a test has found by midnight counts. Without `letsGo` he plays each to its end.
 */
const quits = (name: string, { profile, turn }: Player, letsGo = true): Player => ({
  profile: { ...profile, name },
  turn: (s, p, bot) => {
    turn?.(s, p, bot)
    const c = bot.coder
    const pt = s.build.playtest
    const now = s.clock.sec
    if (letsGo && pt && c.play && pt.bugs.length > 0 && pt.bugs.every((b) => pt.filed.includes(b)) && now - c.play.at > 8) {
      const { report } = c.play
      const seconds = Math.round((now - c.play.at) * 10) / 10
      dispatch(s, { type: 'build/report', report: { ...report, seconds, endReason: 'quit', goalReached: false, goalSec: null, stamped: [], bugs: pt.bugs.map((id) => ({ id, sightings: 1, found: true })) } })
      c.play = null
      c.lastPlay = now
      const h = bot.person?.hands[0]
      if (h?.task?.drive) h.task = null
      return
    }
    const h = bot.person?.hands[0]
    const fs = buildOfTier(s.build.tier).features
    const known = fs.some((f) => bugsOf(s, f, 'known').length > 0)
    if (h && !h.task && !pt && !known && now > 20 && now < CLOCK.liveSec - 60 && now - c.lastPlay > 8 && fs.some((f) => complete(s, f) && !s.build.features[f].stamped))
      h.task = { kind: 'playtest', steps: [{ sec: 0.15, acts: [{ type: 'build/playtest' }], pane: 'roblox' }], thought: false, eyes: false, drive: { waited: 0 } }
  },
})

const HOME: Partial<Record<Source, 'gacha' | 'deadwatch' | 'code'>> = { gacha: 'gacha', deadwatch: 'deadwatch', terminal: 'code' }

/**
 * One pair of hands that reads the top bar's line and does it: the better thing to stream, Deadwatch with the money gone
 * or chat nearly gone, T when nobody talks and = for the face. `big`: it also drops the biggest ball that is open while the money pays a show of them.
 */
const reads = (name: string, profile: BotProfile, big: boolean): Player => {
  let until = 0
  let press = 0 // T and = are pressed no sooner than a line of talk lasts
  let stood = { kind: '', at: 0 } // the reason on the screen, and since when: it takes a moment to be read
  return {
    profile: { ...profile, name },
    turn: (s, _p, bot) => {
      const p = bot.person!
      const now = s.clock.sec
      if (now < 1) until = press = 0
      const bet = betsOpen(s).at(-1)!
      if (big && s.gacha.bet < bet && s.money.balance >= bet * GACHA.showBalls) dispatch(s, { type: 'gacha/bet', bet })
      // A ball that says BIG is watched, not hammered: Claude drops them, one a second.
      if (big && s.gacha.bet >= 500) p.nextSpin = p.nextTen = now + 1

      const why = interestWhy(s)
      const kind = why ? `${why.kind}/${why.source}` : ''
      if (kind !== stood.kind || now < stood.at) stood = { kind, at: now }
      const read = why !== null && now - stood.at >= READ_SEC
      if (read && now >= press && why.kind === 'quiet' && handsPlaying(s)) {
        dispatch(s, { type: 'stream/callout' })
        press = now + 5
      } else if (read && now >= press && (why.kind === 'bored' || why.kind === 'blank')) {
        dispatch(s, { type: 'stream/emote', expr: 'happy' })
        press = now + 5
      }
      let go: 'gacha' | 'deadwatch' | 'code' | undefined
      if (s.audience.interest < 20 || s.money.balance < s.gacha.bet) go = 'deadwatch'
      else if (why?.kind === 'better') go = HOME[why.source]
      if (read && why.kind === 'idle' && !p.hands[0]!.task?.drive) {
        // "Gacha Gamblor idle while you type [Alt Enter] code on stream", and from anywhere else, back to it.
        const { focus } = s.desk
        if (focus.startsWith('term:')) {
          dispatch(s, { type: 'desk/air', pane: focus, zone: 'fill' })
          go = 'code'
        } else if (focus !== why.source && s.audience.interest < HURRY) p.hands[0]!.task = null
      }
      if (go) {
        p.home = go
        until = now + 20 // it gives the new thing a while
      }
      if (now < until) p.nextLook = now + 1
    },
  }
}
/** From a line on the screen to doing it: the line waits 1.5 s before it shows (ui/live/WhyLine.tsx), and is read. */
const READ_SEC = 3
/** Over this he finishes what his hands are in before he goes back to an idle game: chat takes a minute to leave. */
const HURRY = 35

/** The same hands and the same work, with one thing on the stream after another. */
function plans(who: string, from: BotProfile): Record<string, () => Player> {
  const own = (name: string, player: Player): Player => quits(name, burns(name, player))
  return {
    [`${who}Gacha`]: () => own(`${who}Gacha`, plain(from)),
    [`${who}Mix`]: () => own(`${who}Mix`, reads(`${who}Mix`, from, true)),
    [`${who}Deadwatch`]: () => own(`${who}Deadwatch`, stays('deadwatch', { ...from, autoSpin: false })),
    [`${who}Duel`]: () => own(`${who}Duel`, duels(`${who}Duel`, from, 6 / 7, true)),
    [`${who}Code`]: () => own(`${who}Code`, stays('code', { ...from, autoSpin: false })),
    [`${who}Games`]: () => own(`${who}Games`, ownGames(`${who}Games`, from)),
  }
}

const idle = (name: string, from: BotProfile): Player => {
  const p = quits(name, lets(name, plain({ ...from, name, mail: undefined, answers: 0, shouts: 0 })))
  return {
    ...p,
    turn: (s, b, bot) => {
      p.turn!(s, b, bot)
      const h = bot.person!
      h.due = h.due.filter((d) => !/^[arhl]:/.test(d.key))
      if (s.gacha.autoOwned) h.nextSpin = h.nextTen = Infinity
    },
  }
}

/** Not a word, by T either. */
const wordless = (name: string, { profile, turn }: Player): Player => ({
  profile: { ...profile, name, talk: 0 },
  turn: (s, p, bot) => {
    turn?.(s, p, bot)
    const h = bot.person!
    h.nextCall = Infinity
    if (profile.answers === 0) h.due = h.due.filter((d) => !/^[arh]:/.test(d.key))
  },
})

export const PLAYERS: Record<string, () => Player> = {
  // ---- doing what the screen says ----
  /** An ordinary person who reads the line, buys Claude Auto-Spin and drops the ball that says BIG. */
  reader: () => reads('reader', PROFILES.person, true),
  beginnerReads: () => reads('beginnerReads', beginner, false),
  /** The hands of `personDeadwatch` on everything: the machine, Deadwatch when chat misses it, whatever the line names. */
  personMix: () => reads('personMix', { ...PROFILES.personBest, deadwatch: 'ordinary' }, false),

  // ---- one note ----
  /** Deadwatch on stream from start to end, prompts typed beside it. */
  deadwatchOnly: () => plain({ ...average, name: 'deadwatchOnly', content: 'deadwatch', spin: 0, bets: undefined }),
  deadwatchPro: () => plain({ ...best, name: 'deadwatchPro', content: 'deadwatch', spin: 0, autoSpin: false, bets: undefined }),
  /** Gacha Gamblor from start to end, broke or not. */
  gachaOnly: () => plain({ ...average, name: 'gachaOnly', deadwatch: null, reads: false }),
  gachaPro: () => plain({ ...best, name: 'gachaPro', content: 'gacha', deadwatch: null, reads: false }),
  /** Only prompts: the code on stream, four terminals in Fast, not a word to chat, no face, no game. */
  promptsOnly: () => plain({ ...average, name: 'promptsOnly', talk: 0, react: 0, answers: 0, shouts: 0, spin: 0, deadwatch: null, reads: false, bets: undefined, content: 'terminal', code: { ...mashed, thrift: undefined, share: 1 } }),
  /** The same, talking to chat all the while. */
  promptsTalk: () => plain({ ...best, name: 'promptsTalk', content: 'terminal', spin: 0, deadwatch: null, reads: false, autoSpin: false, bets: undefined, code: { ...mashed, share: 1 } }),

  /** Chat and nothing else: your face fills the stream, every question answered, one terminal beside it. */
  chatOnly: () => plain({ ...average, name: 'chatOnly', content: 'keep', talk: 0.9, grin: true, answers: 1, shouts: 1, react: 0.9, spin: 0, deadwatch: null, reads: false, bets: undefined }),
  /** Claude spins the biggest ball there is and builds one prompt at a time; one pair of hands does the rest. */
  autoOnly: () => {
    const p = reads('autoOnly', { ...PROFILES.person, spin: 0, person: { ...PROFILES.person.person, terminals: [[2, 1]] } }, true)
    return { ...p, turn: (s, b, bot) => (p.turn!(s, b, bot), (bot.person!.nextSpin = bot.person!.nextTen = Infinity)) }
  },

  /** The same three with one pair of hands. */
  personDeadwatch: () => stays('deadwatch', { ...PROFILES.personBest, name: 'personDeadwatch', deadwatch: 'ordinary', autoSpin: false }),
  /** The mix and Deadwatch alone, each burning what it has: Fast from $60,000 in hand down to $15,000. */
  mixBurns: () => burns('mixBurns', PLAYERS.personMix!()),
  deadwatchBurns: () => burns('deadwatchBurns', PLAYERS.personDeadwatch!()),
  personPrompts: () => stays('code', { ...PROFILES.personBest, name: 'personPrompts', autoSpin: false }),
  /** A beginner's hands that prompt and say nothing, however few are watching. */
  quiet: () => stays('code', {
    ...{ ...beginner, name: 'quiet', talk: 0, grin: false, answers: 0, shouts: 0, react: 0, autoSpin: false },
    person: { ...beginner.person, speeds: (day) => ({ ...beginner.person.speeds!(day), promptMinInterest: 0, playMinInterest: 0, nearlyGone: 0 }) },
  }),

  // ---- 2026-12-29: what is new ----
  /** Gamblor's balls called, by somebody who reads him as well as one can, now and then wrong, or half the time. */
  duelBest: () => duels('duelBest', PROFILES.personBest, 6 / 7, true),
  duelMic: () => duels('duelMic', PROFILES.personMic, 0.8, true),
  duelKeys: () => duels('duelKeys', PROFILES.person, 6 / 7, true),
  duelGuess: () => duels('duelGuess', PROFILES.person, 0.6, false),
  /** Only his own games on the stream. */
  gamesKeys: () => ownGames('gamesKeys', calm(PROFILES.person)),
  gamesBest: () => ownGames('gamesBest', calm(PROFILES.personBest)),
  /** Only code on the stream, and a word to chat; and on keys. */
  codeBest: () => stays('code', { ...calm(PROFILES.personBest), name: 'codeBest', autoSpin: false }),
  codeBurns: () => burns('codeBurns', stays('code', { ...calm(PROFILES.personBest), name: 'codeBurns', autoSpin: false })),
  codeKeys: () => stays('code', { ...calm(PROFILES.person), name: 'codeKeys', autoSpin: false }),
  /** One prompt a day for each Claude, and "don't ask again". */
  letsPerson: () => lets('letsPerson', plain(PROFILES.person)),
  letsBest: () => lets('letsBest', PLAYERS.mixBurns!()),
  /** And two minutes a day at the desk. */
  leavesPerson: () => leaves('leavesPerson', plain(PROFILES.person), 120),
  /** Whoever lets go of a test once its bugs are reported, and does not wait for tomorrow. */
  quitsPerson: () => quits('quitsPerson', plain(PROFILES.person)),
  latePerson: () => quits('latePerson', plain(PROFILES.person), false),
  lateBeginner: () => quits('lateBeginner', plain(beginner), false),
  quitsBeginner: () => quits('quitsBeginner', plain(beginner)),
  quitsBest: () => quits('quitsBest', plain(PROFILES.personBest)),
  /**
   * The best plan with each thing on the stream, all else alike: four Claudes from day 2 on (three on keys), typed ahead, Fast from $60,000 down to $15,000, and tests let go of.
   * m: a microphone and a camera; k: keys.
   */
  ...plans('m', { ...calm(PROFILES.personBest), ahead: true }),
  ...plans('k', { ...calm(PROFILES.person), ahead: true, code: { ...PROFILES.person.code, fast: true } }),
  /** At the desk for one minute a day, or not at all from day 4 on. */
  leavesMinute: () => leaves('leavesMinute', plain(PROFILES.person), 60),
  leavesBest: () => leaves('leavesBest', PLAYERS.quitsBest!(), 120),
  /**
   * The least one can do and still get there: Claude at the lever, a prompt a day for each of the others and "don't ask again", no ball by hand, no answer, no name, no
   * mail; T or a line now and then, and the tests. `lazyMute` does not even talk.
   */
  lazyKeys: () => idle('lazyKeys', PROFILES.person),
  lazyMute: () => wordless('lazyMute', idle('lazyMute', { ...PROFILES.person, talk: 0, grin: false, swingEverySec: null, react: 0 })),
  /** Whoever plays and never says a word of his own accord: with a key at each question, and without even that. */
  muteAnswers: () => wordless('muteAnswers', quits('muteAnswers', plain(PROFILES.person))),
  mute: () => wordless('mute', quits('mute', plain({ ...PROFILES.person, answers: 0, shouts: 0 }))),
  muteDeadwatch: () => wordless('muteDeadwatch', quits('muteDeadwatch', stays('deadwatch', { ...PROFILES.person, answers: 0, shouts: 0, autoSpin: false }))),
  muteBeginner: () => wordless('muteBeginner', quits('muteBeginner', plain({ ...beginner, answers: 0, shouts: 0 }))),
  /** Whoever only shoots: Deadwatch on stream, prompts and tests beside it, and not a word, an answer, a face or a letter. */
  gunOnly: () => wordless('gunOnly', quits('gunOnly', stays('deadwatch', { ...PROFILES.person, grin: false, swingEverySec: null, react: 0, answers: 0, shouts: 0, mail: undefined, autoSpin: false }))),
  aheadPerson: () => plain({ ...PROFILES.person, name: 'aheadPerson', ahead: true }),
  aheadBest: () => ({ ...PLAYERS.mixBurns!(), profile: { ...PLAYERS.mixBurns!().profile, name: 'aheadBest', ahead: true } }),

  // ---- getting stuck ----
  /** A beginner who thinks the machine is where the money is: the biggest bet open, always, and never Deadwatch. */
  gambler: () => ({
    profile: { ...beginner, name: 'gambler', deadwatch: null },
    turn: (s) => {
      const bet = betsOpen(s).at(-1)!
      if (s.gacha.bet !== bet) dispatch(s, { type: 'gacha/bet', bet })
    },
  }),
  /** A beginner who opens everything on the first day: four terminals, Fast always on. */
  allIn: () => ({
    profile: { ...beginner, name: 'allIn', person: { ...beginner.person, terminals: [[2, 4]], fastFrom: 1 } },
    turn: (s) => {
      if (!s.agents.fast && s.clock.day > 1) dispatch(s, { type: 'agents/fast', on: true })
    },
  }),

  // ---- the hunt ----
  /** The average player who opens a second terminal, or all four. */
  averageTwo: () => plain({ ...average, name: 'averageTwo', code: { ...average.code, terminals: 2 } }),
  averageFour: () => plain({ ...average, name: 'averageFour', code: { ...average.code, terminals: 4 } }),
  mash: () => plain({ ...best, name: 'mash', code: { ...mashed, share: 0.6 } }),
  /** Twelve letters a prompt, the fewest Enter takes. */
  terse: () => plain({ ...best, name: 'terse', code: { ...mashed, chars: 12, share: 0.6 } }),
  /** Claude spins, he talks and prompts: he never touches the machine, answers nobody and pulls no swings. */
  lazy: () => plain({ ...best, name: 'lazy', content: 'gacha', deadwatch: null, reads: false, spin: 0.15, react: 0, answers: 0, shouts: 0, swingEverySec: null, code: { ...mashed, share: 0.6 } }),
  /** No playtest until the last point is in, then all of them. */
  lateTests: () => ({
    profile: { ...best, name: 'lateTests', code: { ...mashed, share: 0.6, playtest: false } },
    turn: (s, p) => {
      p.code!.playtest = s.build.points >= TOTAL_POINTS
    },
  }),
  /** The same with one pair of hands. */
  personLate: () => ({
    profile: { ...PROFILES.personBest, name: 'personLate', code: { ...PROFILES.personBest.code, playtest: false } },
    turn: (s, p) => {
      p.code!.playtest = s.build.points >= TOTAL_POINTS
    },
  }),
  saver: () => saver('saver', { ...best, code: { ...mashed, share: 0.6 } }, 500_000),
  /** A beginner who hears "Deadwatch is free" and saves up on it first. */
  saverBeginner: () => saver('saverBeginner', beginner, 150_000),
  /** One pair of hands with a microphone, a camera, short prompts, four terminals and Fast: the plan as a person can do it. */
  personTerse: () => plain({ ...PROFILES.personBest, name: 'personTerse', code: { ...PROFILES.personBest.code, chars: 12, thrift: undefined }, person: { ...PROFILES.personBest.person, fastFrom: 1 } }),
  personRich: () => plain({ ...personMic, name: 'personRich', bets: 0.15 }),
  expertMash: () => plain({ ...expert, name: 'expertMash', code: { ...expert.code, mode: 'mash', cps: 10, share: 0.6 } }),
}

const FACE: Record<'happy' | 'angry', Expr> = { happy: 'happy', angry: 'frustrated' }

/**
 * The face the lights ask for, held while they are on, from `delay` seconds after they come on: a person sees the light
 * and pulls it. A camera shows it; without one it is = or -, pressed as the last press runs out.
 */
export function reactions(s: GameState, bot: Bot, delay: number): void {
  const l = s.lights.on
  if (!l || s.clock.phase !== 'live' || l.cue === 'lesson') return
  const want = FACE[l.feeling]
  if (s.clock.sec - l.at < delay || s.senses.expr === want) return
  if (bot.profile.camera) {
    dispatch(s, { type: 'stream/face', expr: want })
    bot.face = want
    bot.faceUntil = l.until ?? s.clock.sec // then back to the resting face
  } else dispatch(s, { type: 'stream/emote', expr: want as 'happy' | 'frustrated' })
}
