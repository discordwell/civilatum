// A window key's cap: ⌥4 on a Mac, Alt 4 elsewhere. Games wear a red outline: their key puts them on air.
import type { PaneId } from '../sim/systems/desk/types'
import { isGame, PANE_KEY } from './panes'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

/** Alt with a key: ⌥← on a Mac, Alt ← elsewhere. */
export const altCap = (key: string | number): string => `${MAC ? '⌥' : 'Alt '}${key}`

export const keyCap = (pane: PaneId): string => altCap(PANE_KEY[pane])

export function KeyCap({ pane }: { pane: PaneId }) {
  return <kbd className={`sm-key${isGame(pane) ? ' game' : ''}`}>{keyCap(pane)}</kbd>
}
