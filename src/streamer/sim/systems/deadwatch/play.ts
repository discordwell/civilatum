// A headless Deadwatch player for the sim's bot and tests: the real match and a person's hands (hand.ts) or one of
// Deadwatch's own scripted players (the aimbots skilled, casual and novice, or a way of not playing), stepped and
// reported exactly as the window does it, so a bot's report is one a person's play would send.
import { createBot } from '../../../deadwatch/bot'
import type { BotKind } from '../../../deadwatch/bot'
import { DT, RESTART_AFTER, createDeadwatch, step } from '../../../deadwatch/engine'
import type { DeadwatchInput, DeadwatchState } from '../../../deadwatch/engine'
import { makeReport, reportNow } from '../../../deadwatch/report'
import type { DeadwatchReport } from '../../../deadwatch/report'
import type { Action } from '../../types'
import { createHand, isHand } from './hand'
import type { HandKind } from './hand'

/**
 * Who plays: a person's hands (hand.ts), or one of Deadwatch's scripted players (deadwatch/bot.ts: aimbots, or idle).
 */
export type DeadwatchPlayer = BotKind | HandKind

export interface DeadwatchHands {
  match: DeadwatchState
  player: { readonly kind: DeadwatchPlayer; input(s: DeadwatchState): DeadwatchInput }
  prev: DeadwatchReport | null
  nextReportAt: number
  /** Real seconds not yet stepped. */
  acc: number
}

export function deadwatchHands(kind: DeadwatchPlayer, seed: number): DeadwatchHands {
  const player = isHand(kind) ? createHand(kind, seed) : createBot(kind, seed)
  return { match: createDeadwatch({ seed, matchSec: 90 }), player, prev: null, nextReportAt: 1, acc: 0 }
}

/**
 * Where the player's hands are: on the match, playing it; on its window doing nothing (still); or elsewhere on the
 * desk, the keys in another window while the match runs on (away: its reports say "unfocused", as DeadwatchView's do).
 */
export type HandsAt = 'play' | 'still' | 'away'

/**
 * Play `dt` real seconds of the match at the engine's own step, and return the reports that fell due, as actions. A
 * player who plays clicks "play again" on the results card; the idle one never does.
 */
export function playDeadwatch(h: DeadwatchHands, dt: number, at: HandsAt = 'play'): Action[] {
  const out: Action[] = []
  const m = h.match
  for (h.acc += dt; h.acc >= DT - 1e-9; h.acc -= DT) {
    const input = at === 'play' ? h.player.input(m) : { aim: m.player.aim, fire: false, cover: false, reload: false }
    // A person's hands click the card themselves, when they get to it (hand.ts).
    const again = at === 'play' && m.phase === 'over' && h.player.kind !== 'idle' && !isHand(h.player.kind) && m.t - m.phaseAt >= RESTART_AFTER
    step(m, again ? { ...input, fire: true } : input)
    const focused = at !== 'away'
    const due = m.t >= h.nextReportAt
    if (!due && !reportNow(m, h.prev, focused)) continue
    h.prev = makeReport(m, h.prev, focused)
    if (due) h.nextReportAt += 1
    out.push({ type: 'deadwatch/report', report: h.prev })
  }
  return out
}
