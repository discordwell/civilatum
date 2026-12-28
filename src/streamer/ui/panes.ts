// What each pane is called on screen, its icon and its key.
import { INBOX_TEXT } from '../content/mail'
import { fillChannel } from '../identity/channel'
import { channel } from '../identity/record'
import { isGamePane, kindOf } from '../sim/systems/desk'
import type { PaneId, PaneKind } from '../sim/systems/desk/types'
import type { GameState } from '../sim/types'
import type { IconName } from './icons'

/** The game the player builds, by its real workspace folder's name (owner, 2026-12-14: "VIBESLOP is a good name"). */
export const PROJECT = 'VIBESLOP'

/** The build the Roblox window runs, by tier: its window title says it (builds.md section 2.1). */
export const BUILDS = [
  'Baseplate',
  'CAR GAME (1)',
  'Cone Rally',
  'Flip Lot',
  'Trail West',
  'Last Exit (beta)',
  'Last Exit 1.0',
] as const

const ICON: Record<PaneKind, IconName> = {
  chat: 'chat',
  gacha: 'gacha',
  deadwatch: 'deadwatch',
  terminal: 'term',
  roblox: 'play',
  inbox: 'mail',
  facecam: 'face',
}

/** The digit after Alt that reaches each pane (look.md section 6). */
export const PANE_KEY: Record<PaneId, number> = {
  chat: 1,
  gacha: 2,
  deadwatch: 3,
  'term:1': 4,
  'term:2': 5,
  'term:3': 6,
  'term:4': 7,
  roblox: 8,
  inbox: 9,
  facecam: 0,
}

export const paneOfKey = (digit: number): PaneId =>
  (Object.keys(PANE_KEY) as PaneId[]).find((p) => PANE_KEY[p] === digit)!

export const iconOf = (pane: PaneId): IconName => ICON[kindOf(pane)]

/** Games go on the stream with their key, and your face fills it with its own. */
export const isGame = (pane: PaneId): boolean => isGamePane(pane) || pane === 'facecam'

export const buildName = (s: GameState): string =>
  BUILDS[Math.max(0, Math.min(BUILDS.length - 1, s.audience.inputs.tier))]!

/** A pane's title and the dim subtitle after it. */
export function paneTitle(pane: PaneId, s: GameState): { title: string; sub?: string } {
  switch (kindOf(pane)) {
    case 'chat':
      return { title: 'Chat' }
    case 'gacha':
      return { title: 'Gacha Gamblor' }
    case 'deadwatch':
      return { title: 'Deadwatch' }
    case 'terminal':
      return { title: `claude ${pane.slice(5)}`, sub: PROJECT }
    case 'roblox':
      return { title: buildName(s), sub: PROJECT }
    case 'inbox':
      return { title: INBOX_TEXT.windowTitle, sub: fillChannel(INBOX_TEXT.address, channel()) }
    case 'facecam':
      return { title: 'You' }
  }
}
