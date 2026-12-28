// What Alt does, while it is held: a number on everything it reaches, and what else it does to the one in hand.
import type { PaneId } from '../../sim/systems/desk/types'
import { PANE_KEY } from '../panes'

/** The number on a window. Always there; the desk shows them while Alt is held (desk.css .alt). */
export function Num({ pane, small = false }: { pane: PaneId; small?: boolean }) {
  return (
    <kbd className={`sm-num${small ? ' small' : ''}`} aria-hidden="true">
      {PANE_KEY[pane]}
    </kbd>
  )
}

/** Under the number of the thing with the keys. */
export function Hand({ onAir }: { onAir: boolean }) {
  return (
    <span className="sm-hand" aria-hidden="true">
      <span>
        <kbd className="sm-cap">↵</kbd> Fill
      </span>
      <span>
        <kbd className="sm-cap">←</kbd>
        <kbd className="sm-cap">→</kbd> Half
      </span>
      {onAir && (
        <span>
          <kbd className="sm-cap">⌫</kbd> Off
        </span>
      )}
    </span>
  )
}
