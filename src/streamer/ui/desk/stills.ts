// The still picture of a game that is off the stream, by its name. `stills/shoot.md` says how they are taken.
import { TIERS } from '../../builds'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'

const FOUND = import.meta.glob<string>('./stills/*.jpg', { eager: true, query: '?url', import: 'default' })

/** 'CAR GAME (1)' is car-game-1.jpg. */
const fileOf = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function stillOf(pane: PaneId, s: GameState): string | undefined {
  const name = pane === 'roblox' ? fileOf(TIERS[s.build.tier]!.title) : pane
  return FOUND[`./stills/${name}.jpg`]
}
