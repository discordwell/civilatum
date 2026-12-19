// A headless Overlock player for the sim's bot and tests: the real match and one of Overlock's own scripted players,
// stepped and reported exactly as the window does it, so a bot's report is one a person's play would send.
import { createBot } from '../../../overlock/bot'
import type { BotKind } from '../../../overlock/bot'
import { DT, RESTART_AFTER, createOverlock, step } from '../../../overlock/engine'
import type { OverlockInput, OverlockState } from '../../../overlock/engine'
import { makeReport } from '../../../overlock/report'
import type { OverlockReport } from '../../../overlock/report'
import type { Action } from '../../types'
import { createHand, isHand } from './hand'
import type { HandKind } from './hand'

/** Who plays: one of Overlock's scripted players, or a person's hands (hand.ts). */
export type OverlockPlayer = BotKind | HandKind

export interface OverlockHands {
  match: OverlockState
  player: { readonly kind: OverlockPlayer; input(s: OverlockState): OverlockInput }
  prev: OverlockReport | null
  nextReportAt: number
  /** Real seconds not yet stepped. */
  acc: number
}

export function overlockHands(kind: OverlockPlayer, seed: number): OverlockHands {
  const player = isHand(kind) ? createHand(kind, seed) : createBot(kind, seed)
  return { match: createOverlock({ seed, matchSec: 90 }), player, prev: null, nextReportAt: 1, acc: 0 }
}

/**
 * Play `dt` real seconds of the match at the engine's own step, and return the reports that fell due, as actions. A
 * player who plays clicks "play again" on the results card; the idle one never does.
 */
export function playOverlock(h: OverlockHands, dt: number): Action[] {
  const out: Action[] = []
  const m = h.match
  for (h.acc += dt; h.acc >= DT - 1e-9; h.acc -= DT) {
    const input = h.player.input(m)
    // A person's hands click the card themselves, when they get to it (hand.ts).
    const again = m.phase === 'over' && h.player.kind !== 'idle' && !isHand(h.player.kind) && m.t - m.phaseAt >= RESTART_AFTER
    step(m, again ? { ...input, fire: true } : input)
    if (m.t < h.nextReportAt) continue
    h.prev = makeReport(m, h.prev, true)
    h.nextReportAt += 1
    out.push({ type: 'overlock/report', report: h.prev })
  }
  return out
}
