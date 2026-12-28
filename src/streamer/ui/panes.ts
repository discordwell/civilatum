// What each pane is called on screen, its icon and its key (look.md section 4), and how fresh it still is to chat.
import { PIVOT, TIERS } from '../builds'
import { INBOX_TEXT } from '../content/mail'
import { OLD_RUN_TEXT } from '../content/screens'
import { fillChannel } from '../identity/channel'
import { channel } from '../identity/record'
import { TOTAL_POINTS } from '../sim/systems/build'
import { KINDS, kindOf } from '../sim/systems/desk'
import type { PaneId, PaneKind } from '../sim/systems/desk/types'
import type { GameState } from '../sim/types'
import type { IconName } from './icons'

/** The game the player builds, by its real workspace folder's name (owner, 2026-12-14: "VIBESLOP is a good name"). */
export const PROJECT = 'VIBESLOP'

/** The builds by tier. */
export const BUILDS = TIERS.map((t) => t.title)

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

/** Games go on air with their key; their key caps wear a red outline to say so. The facecam's key fills the frame. */
export const isGame = (pane: PaneId): boolean => KINDS[kindOf(pane)].game || pane === 'facecam'

/** The build in the Roblox window: while a playtest runs, the one being played. */
export const buildName = (s: GameState): string =>
  BUILDS[Math.max(0, Math.min(BUILDS.length - 1, s.audience.inputs.tier))]!

/** What a run from before the mouse is told of its game as it opens (sim/oldSaves.ts): what its points make now. */
export function updatedLine(s: GameState): string {
  const { tier, points } = s.build
  const pct = Math.floor((100 * points) / TOTAL_POINTS)
  return (tier < PIVOT ? OLD_RUN_TEXT.now : OLD_RUN_TEXT.stamps)
    .replace('{pct}', String(pct))
    .replace('{build}', BUILDS[tier]!)
}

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

/**
 * How fresh a pane still is to chat, 0..1, for the ring on its On-air pill, or null when chat does not tire of it.
 * The ring empties as the source's novelty wears (look.md section 3).
 */
export function freshness(pane: PaneId, s: GameState): number | null {
  const n = s.audience.novelty
  switch (kindOf(pane)) {
    case 'gacha':
      return n.gacha
    case 'deadwatch':
      return n.deadwatch
    case 'terminal':
      return n.code
    case 'roblox':
      return n.game
    default:
      return null
  }
}
