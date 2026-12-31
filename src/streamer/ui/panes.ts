// What each pane is called on screen, its icon and its key.
import { FINISHED_TIER, PIVOT, TIERS, tierDef } from '../builds'
import type { BuildId } from '../builds'
import { INBOX_TEXT } from '../content/mail'
import { OLD_RUN_TEXT } from '../content/screens'
import { SIGN } from '../gacha/duel/dress'
import { guiseNow } from '../gacha/duel/scene'
import { fillChannel } from '../identity/channel'
import { channel } from '../identity/record'
import { afterwards } from '../sim/afterwards'
import { TOTAL_POINTS } from '../sim/systems/build'
import { hasPane, isGamePane, kindOf } from '../sim/systems/desk'
import type { DeskState, PaneId, PaneKind } from '../sim/systems/desk/types'
import type { GameState } from '../sim/types'
import type { IconName } from './icons'

/** The game the player builds, by its real workspace folder's name (owner, 2026-12-14: "VIBESLOP is a good name"). */
export const PROJECT = 'VIBESLOP'

/** The builds by tier. */
export const BUILDS = TIERS.map((t) => t.title)

/** The finished game, once it is out and he goes on: what it is called, and which build it is (builds/ladder.ts FINISHED). */
export const FINISHED_TITLE = 'Big Cheese'
export const FINISHED_BUILD = tierDef(FINISHED_TIER).build as Exclude<BuildId, 'baseplate'>

const ICON: Record<PaneKind, IconName> = {
  chat: 'chat',
  gacha: 'gacha',
  deadwatch: 'deadwatch',
  terminal: 'term',
  roblox: 'play',
  inbox: 'mail',
  facecam: 'face',
  shop: 'shop',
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
  shop: 5, // the second terminal's, which there is none of any more
}

/** The one of this desk that the digit reaches, if it has one. */
export const paneOfKey = (digit: number, d: DeskState): PaneId | undefined =>
  (Object.keys(PANE_KEY) as PaneId[]).find((p) => PANE_KEY[p] === digit && hasPane(d, p))

export const iconOf = (pane: PaneId): IconName => ICON[kindOf(pane)]

/** Games go on the stream with their key, and your face fills it with its own. */
export const isGame = (pane: PaneId): boolean => isGamePane(pane) || pane === 'facecam'

/** The build in the Roblox window: while a playtest runs, the one being played. */
export const buildName = (s: GameState): string =>
  afterwards(s) ? FINISHED_TITLE :
  BUILDS[Math.max(0, Math.min(BUILDS.length - 1, s.audience.inputs.tier))]!

/** What a run from before the mouse is told of its game as it opens (sim/oldSaves.ts): what its points make now. */
export function updatedLine(s: GameState): string {
  const { tier, points } = s.build
  const pct = Math.floor((100 * points) / TOTAL_POINTS)
  return (tier < PIVOT ? OLD_RUN_TEXT.now : OLD_RUN_TEXT.tests)
    .replace('{pct}', String(pct))
    .replace('{build}', BUILDS[tier]!)
}

/** A pane's title and the dim subtitle after it. */
export function paneTitle(pane: PaneId, s: GameState): { title: string; sub?: string } {
  switch (kindOf(pane)) {
    case 'chat':
      return { title: 'Chat' }
    case 'gacha':
      return { title: SIGN[guiseNow(s.gacha.duel, s.clock.sec)].join(' ') }
    case 'deadwatch':
      return { title: 'Deadwatch' }
    case 'terminal':
      return afterwards(s) ? { title: 'Claude' } : { title: `claude ${pane.slice(5)}`, sub: PROJECT }
    case 'roblox':
      return afterwards(s) ? { title: FINISHED_TITLE } : { title: buildName(s), sub: PROJECT }
    case 'inbox':
      return { title: INBOX_TEXT.windowTitle, sub: fillChannel(INBOX_TEXT.address, channel()) }
    case 'shop':
      return { title: 'Steam' }
    case 'facecam':
      return { title: 'You' }
  }
}
