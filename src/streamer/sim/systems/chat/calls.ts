// Chat while he calls Gamblor's balls left or right (gacha/duel.ts): it shouts both sides before each ball, and whoever was
// right says so after it; a run has a noise of its own, louder with every ball, till nobody dares to make any; and somebody
// notices what Gamblor's face does, once, after it has cost him something. The words are content/duel.ts.
import { BROKEN, CLOSED, HIDES, HUSH, MIDDLE, MORNING_AFTER, NEW_GUY, NOTICED, RUN, SHOUTED, SHOUTS, THEORIES } from '../../../content/duel'
import type { Noticed } from '../../../content/duel'
import type { Side } from '../../../gacha/types'
import { chance, pick, randInt, randRange } from '../../rng'
import type { GameEvent, GameState } from '../../types'
import { bigWinOn } from '../gacha'
import { lastCall, shut } from '../gacha/duel'
import { chatter } from './names'
import { draw, echo, exchange, wave } from './feed'
import type { Stage } from './stage'
import { isSentence } from './words'

/** What chat remembers of the balls he calls. */
export interface Calls {
  /** Who has shouted which side for the ball to come. */
  shouts: { from: string; side: Side }[]
  /** Calls of today that went wrong with his face saying so. */
  missed: number
  /** Somebody has mentioned yesterday, when he shut his shop. */
  mentioned: boolean
}

export const freshCalls = (): Calls => ({ shouts: [], missed: 0, mentioned: false })

const CALLS = {
  /** Somebody calls the balls, for so long after the last one. */
  onSec: 14,
  /** Somebody has a theory, before this many of the balls. */
  theories: 0.6,
  theoryDelay: [0.9, 2.2] as const,
  /** Of a day with somebody new behind the glass. */
  newGuy: 0.3,
  /** Of a run, from the third in a row on: how far he is, and what Gamblor hides behind. */
  run: 0.6,
  /** At this many in a row nobody dares to say anything, but for so many lines of ten. */
  hush: 8,
  hushed: 0.12,
  /** Before a ball: so many shout at first, and one more for every two in a row. */
  shouts: [2, 3] as const,
  shoutDelay: [0.5, 1.7] as const,
  wordy: 0.35,
  /** After it. */
  saysDelay: [0.35, 1.3] as const,
  noticeDelay: [0.9, 1.7] as const,
  morningDelay: [1, 5] as const,
  /** Somebody who was wrong has something to say about it, this often. */
  excuses: 0.35,
}

const nameOf = (side: Side): string => (side < 0 ? 'left' : 'right')

/** He calls them, on the stream; while a big win plays nobody holds his breath. */
const calling = (s: GameState): boolean => {
  const at = lastCall(s)
  return at !== null && s.audience.share.gacha > 0 && !bigWinOn(s) && s.clock.sec - at < CALLS.onSec
}

/** Nobody makes a sound. */
export const hushed = (s: GameState): boolean => calling(s) && s.gacha.duel.run >= CALLS.hush
/** The part of its lines chat still types then. */
export const HUSHED = CALLS.hushed

/** What chat has to say about the machine beside what it pays: nothing out loud, how the run goes, or who that new man is. */
export function duelAside(s: GameState): { odds: number; lines: readonly string[] } | null {
  const { duel } = s.gacha
  if (hushed(s)) return { odds: 1, lines: HUSH }
  if (calling(s) && duel.run >= 3) return { odds: CALLS.run, lines: [...RUN[duel.run]!, ...HIDES[duel.run >= 7 ? 'nerves' : duel.run >= 5 ? 'back' : 'shades']] }
  return duel.closed > 0 ? { odds: CALLS.newGuy, lines: newGuy(s).lines } : null
}

const newGuy = (s: GameState): { first: readonly string[]; lines: readonly string[] } =>
  s.gacha.duel.closed >= 3 ? NEW_GUY.bag : s.gacha.duel.closed === 2 ? NEW_GUY.wig : NEW_GUY.moustache

/** The shop is shut and chat is beside itself; then it goes up, and there stands somebody else. `at`: when he shut it. */
export function closedStage(s: GameState, at: number): Stage {
  if (shut(s)) return { key: `closed:${at}`, lines: CLOSED.lines, first: CLOSED.first, vars: {}, loud: at }
  const { first, lines } = newGuy(s)
  return { key: `new:${at}`, lines: [...first, ...lines], first, vars: {}, loud: null }
}

/** Both sides are shouted for the ball to come. */
function shoutSides(s: GameState): void {
  const c = s.chat
  const { run } = s.gacha.duel
  c.calls.shouts = []
  if (run >= CALLS.hush) return
  if (chance(c.dice, CALLS.theories)) exchange(s, THEORIES, randRange(c.dice, CALLS.theoryDelay[0], CALLS.theoryDelay[1]))
  const n = randInt(c.dice, CALLS.shouts[0], CALLS.shouts[1]) + Math.floor(run / 2)
  const first: Side = chance(c.dice, 0.5) ? 1 : -1
  for (let i = 0; i < n; i++) {
    const side = i < 2 ? ((i ? -first : first) as Side) : chance(c.dice, 0.5) ? 1 : -1
    const from = chatter(s)
    c.calls.shouts.push({ from, side })
    // Most only shout. Whoever says more says what nobody has said lately.
    const own = chance(c.dice, CALLS.wordy) ? draw(s, SHOUTS[side].filter(isSentence)) : null
    c.echoes.push({ at: s.clock.sec + randRange(c.dice, CALLS.shoutDelay[0], CALLS.shoutDelay[1]), text: own ?? pick(c.dice, SHOUTS[side].filter((x) => !isSentence(x))), from, paint: 'plain' })
  }
}

/** Somebody has noticed something. */
function notices(s: GameState, what: Noticed): void {
  const vars = { side: nameOf(s.gacha.machine.tell.looks) }
  const lines = NOTICED[what].filter((x) => vars.side === 'left' || !x.includes('left one'))
  echo(s, lines, 1, { rest: 'day', delay: CALLS.noticeDelay })
}

/** What a ball he called did, to chat. */
export function onCalled(s: GameState, ev: Extract<GameEvent, { type: 'gacha/called' }>): void {
  if (s.audience.share.gacha <= 0) return
  const c = s.chat
  const { longest } = s.gacha.duel
  const run = ev.right ? ev.was + 1 : 0 // the tenth has shut the shop already
  const went = (ev.right ? ev.side : -ev.side) as Side
  const delay = CALLS.saysDelay
  // Whoever had shouted it.
  const { shouts } = c.calls
  const winner = ev.middle ? undefined : shouts.find((x) => x.side === went)
  const loser = ev.middle ? undefined : shouts.find((x) => x.side !== went)
  if (winner) echo(s, SHOUTED.right, 1, { from: winner.from, delay, vars: { side: nameOf(went) } })
  if (loser && chance(c.dice, CALLS.excuses)) echo(s, SHOUTED.wrong, 1, { from: loser.from, delay, vars: { side: nameOf(loser.side) } })
  if (ev.middle) echo(s, MIDDLE, 3, { delay })
  if (ev.right) {
    const said = RUN[run]
    if (said) echo(s, said, run < 3 ? 1 : 1 + Math.ceil(run / 2), { delay })
    if (run >= 3 && run < CALLS.hush) wave(s, { tokens: ['W', 'OOOO', 'HOW', 'LETHIMCOOK'], repeat: [1, 2] }, 0.18 * (run - 1))
    if (run === 3) echo(s, HIDES.shades, 2, { delay: [0.9, 2.2] })
    if (run === 5) echo(s, HIDES.back, 3, { delay: [0.9, 2.2] })
    if (run === 7) echo(s, HIDES.nerves, 3, { delay: [0.9, 2.2] })
    // The first times he gets there he has not seen what to look at: somebody has.
    if (run === 4 && longest < 5) notices(s, 'shades')
    if (run === 6 && longest < 7) notices(s, 'back')
  } else {
    if (ev.was >= 3) {
      echo(s, BROKEN, 3 + Math.ceil(ev.was / 2), { delay, vars: { n: ev.was } })
      wave(s, { tokens: ['NOOO', 'NAHH', 'sadE'], repeat: [1, 2] }, 0.12 * ev.was)
    }
    if (!ev.read) {
      c.calls.missed++
      if (ev.was >= 7 && longest < 9) notices(s, 'darts')
      else if ((ev.was === 5 || ev.was === 6) && longest < 7) notices(s, ev.teeth ? 'crossed' : 'back')
      else if ((ev.was === 3 || ev.was === 4) && longest < 5) notices(s, 'shades')
      else if (longest < 4 && ev.teeth) notices(s, 'teeth')
      else if (longest < 4 && c.calls.missed >= 2) notices(s, 'eyes')
    }
  }
  // The first ball of the day after: he is himself again, and there is glue on his lip.
  if (s.gacha.duel.closedYesterday > 0 && !c.calls.mentioned) {
    c.calls.mentioned = true
    const lines = MORNING_AFTER.filter((x) => s.gacha.duel.closedYesterday > 1 || !x.includes('hair'))
    echo(s, lines, 3, { delay: CALLS.morningDelay, rest: 'day' })
  }
  if (!shut(s)) shoutSides(s)
}
