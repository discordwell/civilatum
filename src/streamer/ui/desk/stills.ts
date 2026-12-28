// The still picture of a game that is off the stream, by its name. A build's is cut from a picture of its part page
// (node src/streamer/builds/shots.mjs <address> <folder> '' 760x480), clear of its readouts; a build with none yet is a
// plain tile with its name. stills/big has each at 1600x900, a moment without its readouts, for the night's clip.
import { TIERS } from '../../builds'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'

const FOUND = import.meta.glob<string>('./stills/**/*.jpg', { eager: true, query: '?url', import: 'default' })

/** 'CAR GAME (1)' is car-game-1.jpg. */
const fileOf = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function stillOf(pane: PaneId, s: GameState, size?: 'big'): string | undefined {
  const name = pane === 'roblox' ? fileOf(TIERS[s.build.tier]!.title) : pane
  return (size && FOUND[`./stills/${size}/${name}.jpg`]) ?? FOUND[`./stills/${name}.jpg`]
}
