// A headless Deadwatch player for the sim's bot and tests: the real match and a person's hands (hand.ts) or a way of
// not playing (deadwatch/bot.ts), stepped and reported exactly as the window does it, so a bot's report is one a
// person's play would send.
import { createBot } from '../../../deadwatch/bot'
import type { BotKind } from '../../../deadwatch/bot'
import { opensOn } from '../../../deadwatch/days'
import { DT, STILL, createDeadwatch, newDay, step } from '../../../deadwatch/engine'
import type { DeadwatchInput, DeadwatchState, Opener } from '../../../deadwatch/engine'
import { makeReport, reportNow } from '../../../deadwatch/report'
import type { DeadwatchReport } from '../../../deadwatch/report'
import type { Action } from '../../types'
import { createHand, isHand } from './hand'
import type { HandKind } from './hand'

/** Who plays: a person's hands (hand.ts), or one of the ways of not playing (deadwatch/bot.ts). */
export type DeadwatchPlayer = BotKind | HandKind

export interface DeadwatchHands {
  match: DeadwatchState
  player: { readonly kind: DeadwatchPlayer; input(s: DeadwatchState): DeadwatchInput }
  prev: DeadwatchReport | null
  nextReportAt: number
  /** Real seconds not yet stepped. */
  acc: number
  /** The run's day the match was last played on. */
  day: number | null
}

export function deadwatchHands(kind: DeadwatchPlayer, seed: number, opens?: Opener): DeadwatchHands {
  const player = isHand(kind) ? createHand(kind, seed) : createBot(kind, seed)
  return { match: createDeadwatch({ seed, opens }), player, prev: null, nextReportAt: 1, acc: 0, day: null }
}

/**
 * Where the player's hands are: on the match, playing it; on its window doing nothing (still); or elsewhere on the
 * desk, the keys in another window while the match runs on (away: its reports say "unfocused", as DeadwatchView's do).
 */
export type HandsAt = 'play' | 'still' | 'away'

/**
 * Play `dt` real seconds of the match at the engine's own step, and return the reports that fell due, as actions. On another
 * `day` of a run it goes on as the window has it: where that day's matches are, from the round they begin with.
 */
export function playDeadwatch(h: DeadwatchHands, dt: number, at: HandsAt = 'play', day: number | null = null): Action[] {
  const out: Action[] = []
  const m = h.match
  if (day !== h.day && day !== null) {
    h.day = day
    newDay(m, opensOn(day))
  }
  for (h.acc += dt; h.acc >= DT - 1e-9; h.acc -= DT) {
    step(m, at === 'play' ? h.player.input(m) : STILL)
    const focused = at !== 'away'
    const due = m.t >= h.nextReportAt
    if (!due && !reportNow(m, h.prev, focused)) continue
    h.prev = makeReport(m, h.prev, focused)
    if (due) h.nextReportAt += 1
    out.push({ type: 'deadwatch/report', report: h.prev })
  }
  return out
}
