// Left or right: the player calls the side a ball goes to before it comes, and Gamblor, who knows, is bad at hiding it.
// Every right call is one more in a row and every wrong one takes him back to nothing; the more in a row, the more he
// puts between his face and the player (gacha/duel/tell.ts), and at DUEL.closes he closes the shop. It is worth chat and
// no money: what a called ball pays is dealt as every other's. (user, 2026-12-14) "Gacha Gamblor costs money."
import { showOn } from '../../../gacha/bigwin'
import { sideOf } from '../../../gacha/board'
import { CLOSING } from '../../../gacha/duel/times'
import { deal, reads } from '../../../gacha/engine'
import type { GachaDrop, Side } from '../../../gacha/types'
import type { GameState } from '../../types'
import { emit } from '../../util'
import { bump, openMoment } from '../audience'
import { light } from '../lights'

export const DUEL = {
  /** So many in a row and he has had enough. */
  closes: 10,
  /** Claude keeps his hand off the lever for this long after a call: its fall, and five seconds to make the next one. */
  waitSec: 6.6,
  /** The first balls anybody calls are read off his eyes alone; with the next one he shows his teeth. */
  plain: 3,
  /** The two arrows stand beside his face for so many calls; then they come with Alt, as every key here. */
  arrows: 10,
  /** From this many in a row on, every right call is worth so much interest, and losing it is a groan. */
  from: 3,
  bump: 0.4,
  /** What chat calls out, and how large a moment it is. */
  marks: { 5: 2, 7: 3 } as Partial<Record<number, number>>,
  closedSize: 4,
  closedBump: 8, // and so much interest at once, whatever he makes of it
  /**
   * What the machine reads as in balls a second while somebody calls them, for so long after each: a ball he has called
   * is worth more to chat than the ones that fall by themselves meanwhile, and the more so the longer his run is.
   */
  rate: 0.65,
  rateRun: 0.15,
  rateSec: 5,
}

export interface DuelState {
  /** Right calls in a row, now, and the most of them today. */
  run: number
  best: number
  /** The most in this run of the game: what he has found out about Gamblor's face. */
  longest: number
  /** Balls called in this run of the game. */
  calls: number
  /** The last call this stream, and when he closed the shop, at clock sec. */
  calledAt: number | null
  closedAt: number | null
  /** How often he has been closed today: who stands there now. And yesterday: he does not want to talk about it. */
  closed: number
  closedYesterday: number
}

export const newDuel = (): DuelState => ({ run: 0, best: 0, longest: 0, calls: 0, calledAt: null, closedAt: null, closed: 0, closedYesterday: 0 })

const since = (s: GameState, at: number | null): number => (at === null ? Infinity : s.clock.sec - at)

/** The shutter is down, or on its way: no ball is sold. */
export const shut = (s: GameState): boolean => since(s, s.gacha.duel.closedAt) < CLOSING.open

/** Somebody calls the balls: Claude holds the lever still and watches. */
export const claudeWaits = (s: GameState): boolean => shut(s) || since(s, s.gacha.duel.calledAt) < DUEL.waitSec

/** He has some in a row and goes on: nobody takes the machine away from him now. */
export const onARun = (s: GameState): boolean => shut(s) || (s.gacha.duel.run > 1 && since(s, s.gacha.duel.calledAt) < DUEL.waitSec)

/** What the called balls are worth to chat, in balls a second. */
export function calledRate(s: GameState): number {
  const { run, calledAt } = s.gacha.duel
  if (shut(s)) return DUEL.rate + DUEL.rateRun * (DUEL.closes - DUEL.from + 1)
  return since(s, calledAt) < DUEL.rateSec ? DUEL.rate + DUEL.rateRun * Math.max(0, run - DUEL.from + 1) : 0
}

/** One at a time, and not while a big win has the machine: nobody sees his face then, and the run waits. */
export const callOpen = (s: GameState): boolean =>
  !shut(s) && !showOn(s.gacha.bigWin, s.clock.sec) && !s.gacha.machine.balls.some((b) => b.call)

/** A ball has left: what he shows for the next one, while the player is new to it. */
export function teach(s: GameState): void {
  const { duel, machine } = s.gacha
  if (duel.calls < DUEL.plain) machine.tell = deal(machine, 'plain')
  else if (duel.calls === DUEL.plain) machine.tell = deal(machine, 'lies')
}

export function noteCall(s: GameState): void {
  s.gacha.duel.calls++
  s.gacha.duel.calledAt = s.clock.sec
}

/** Whether the call was right. The Jackpot is in the middle, and nobody calls that wrong. */
export const calledRight = (d: GachaDrop & { call: { side: Side } }): boolean => d.slot === 'jackpot' || sideOf(d) === d.call.side

/** A called ball is down. */
export function judge(s: GameState, d: GachaDrop): void {
  const { call } = d
  if (!call) return
  const g = s.gacha.duel
  const right = calledRight({ ...d, call })
  const was = g.run
  g.run = right ? was + 1 : 0
  g.best = Math.max(g.best, g.run)
  g.longest = Math.max(g.longest, g.run)
  const seen = s.audience.share.gacha > 0
  emit(s, {
    type: 'gacha/called',
    side: call.side,
    right,
    was,
    middle: d.slot === 'jackpot',
    teeth: call.tell.teeth,
    read: reads(call.tell) === call.side,
  })
  if (g.run >= DUEL.closes) return close(s)
  if (!seen) return
  const mark = right ? DUEL.marks[g.run] : undefined
  if (right && g.run >= DUEL.from) bump(s, DUEL.bump, 'called')
  if (mark) openMoment(s, { kind: 'called', valence: 1, size: mark, source: 'gacha', n: g.run })
  if (!right && was >= DUEL.from) openMoment(s, { kind: 'calledWrong', valence: -1, size: was >= 7 ? 2 : 1, source: 'gacha', n: was })
}

/** He has had enough. */
function close(s: GameState): void {
  const g = s.gacha.duel
  g.run = 0
  g.closed++
  g.closedAt = s.clock.sec
  emit(s, { type: 'gacha/closed', times: g.closed })
  const seen = openMoment(s, { kind: 'closed', valence: 1, size: DUEL.closedSize, source: 'gacha', n: g.closed })
  if (!seen) return
  bump(s, DUEL.closedBump)
  if (s.lights.on?.cue !== 'lesson') light(s, 'happy', 'closed')
}

/** A new morning: he is himself again. */
export function openShop(s: GameState): void {
  const g = s.gacha.duel
  Object.assign(g, { ...newDuel(), calls: g.calls, longest: g.longest, closedYesterday: g.closed })
}
