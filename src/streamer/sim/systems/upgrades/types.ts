// Upgrades (economy.md, "Upgrades"; SPEC section 10): bought on the bench with money, kept for the run. Each one is a
// typed flag that the system it changes reads through modFlags() and the functions beside it; this slice only keeps
// what is owned. The words are content/screens.ts's UPGRADE_TEXT.
import type { UpgradeId } from '../../../content/screens'

export type { UpgradeId }

export interface ModsState {
  owned: UpgradeId[] // in the order bought
}

export type ModsAction = { type: 'mods/buy'; id: UpgradeId }

export type ModsEvent =
  | { type: 'mods/bought'; id: UpgradeId; price: number }
  | { type: 'mods/refused'; id: UpgradeId; why: 'owned' | 'locked' | 'money' | 'live' }

export interface ModsTypes {
  slice: ModsState
  action: ModsAction
  event: ModsEvent
}

/**
 * What the upgrades change, as the systems that own those things read it:
 * - autoSpin: gacha. Claude drops balls for you (gacha autoSpins() says when, GACHA.autoRate how many a second).
 * - workerCap: agents. How many workers may run at once across all terminals, the guests' extra ones included.
 * - tokenPrice: agents. What a worker-second costs, as a share of its list price (0.75 with prompt caching).
 */
export interface ModFlags {
  autoSpin: boolean
  workerCap: number
  tokenPrice: number
}
