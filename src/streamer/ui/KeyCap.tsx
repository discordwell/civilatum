// The caps of the desk's keys: ⌥4 on a Mac, Alt 4 elsewhere.
import type { PaneId } from '../sim/systems/desk/types'
import { PANE_KEY } from './panes'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

/** Alt with a key: ⌥← on a Mac, Alt ← elsewhere. */
export const altCap = (key: string | number): string => `${MAC ? '⌥' : 'Alt '}${key}`

export const keyCap = (pane: PaneId): string => altCap(PANE_KEY[pane])
