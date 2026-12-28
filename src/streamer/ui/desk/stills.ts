// The still picture of a game that is off the stream, by its name: its tile in the work row, and a clip of it at night. A
// build's is cut from a picture of its part page (?game=streamer&only=builds&tier=<build>&bot=1&w=1120&h=630), clear of its
// readouts and its mirror; a build with none yet is a plain tile with its name. stills/big has each at 1600x900, a moment
// without its readouts, for the night's clip.
import { TIERS } from '../../builds'
import { shownTier } from '../../sim/systems/build'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'

const FOUND = import.meta.glob<string>('./stills/**/*.jpg', { eager: true, query: '?url', import: 'default' })

/** 'CAR GAME (1)' is car-game-1.jpg. */
const fileOf = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function stillOf(pane: PaneId, s: GameState, size?: 'big'): string | undefined {
  const name = pane === 'roblox' ? fileOf(TIERS[shownTier(s)]!.title) : pane
  return (size && FOUND[`./stills/${size}/${name}.jpg`]) ?? FOUND[`./stills/${name}.jpg`]
}
