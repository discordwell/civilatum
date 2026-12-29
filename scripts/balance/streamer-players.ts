// The balance pass's own players for Streamer Mode, beside sim/bot.ts's PROFILES: the one-note players (one activity from
// start to end), and the plans that looked like the best way to play (2026-12-22, at b47bda25). streamer-money.ts plays
// them by name like any other. And `reactions`: the face for the lights behind the game, which no profile in sim/ pulls.
import { PROFILES } from '../../src/streamer/sim/bot'
import type { Bot, BotProfile } from '../../src/streamer/sim/bot'
import { dispatch } from '../../src/streamer/sim/core'
import { TOTAL_POINTS } from '../../src/streamer/sim/systems/build'
import { interestWhy } from '../../src/streamer/sim/systems/audience/why'
import type { Source } from '../../src/streamer/sim/systems/desk/types'
import { GACHA, betsOpen } from '../../src/streamer/sim/systems/gacha'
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
