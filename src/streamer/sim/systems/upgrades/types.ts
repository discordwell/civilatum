// Upgrades (economy.md, "Upgrades"; SPEC section 10): bought on the bench with money, kept for the run. Each one is a
// flag that the system it changes reads: autoSpin by Gacha Gamblor (gacha autoSpins()), the worker cap's rungs and prompt
// caching by the agents (workerCap() and tokenPrice(), beside this in index.ts). This slice only keeps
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
