// Where the facecam covers a window's body, in the body's own pixels: look.md 3's "pass the covered rect to the
// window as a safe-area inset, so apps can move their controls around a facecam the player has put anywhere". The
// facecam draws over every window, so whatever of it overlaps the body is hidden from the player and from viewers.
// Gacha Gamblor's, Deadwatch's and the playtest's bodies use it.
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { faceBox } from '../desk/geometry'

/** The title bar over a window's body (desk.css .sm-win-bar). */
const BAR_PX = 32

export interface Cover {
  x: number
  y: number
  w: number
  h: number
}

export function camCover(s: GameState, pane: PaneId): Cover | null {
  const face = windowOf(s.desk, 'facecam')
  const me = windowOf(s.desk, pane)
  const f = faceBox(s.desk) // where it is drawn, under the title bars along its top
  if (!face || !f || !me || me.minimized || face === me) return null
  const m = rectPx(me.rect)
  const x0 = Math.max(f.x, m.x)
  const x1 = Math.min(f.x + f.width, m.x + m.width)
  const y0 = Math.max(f.y, m.y + BAR_PX)
  const y1 = Math.min(f.y + f.height, m.y + m.height)
  if (x1 <= x0 || y1 <= y0) return null
  return { x: x0 - m.x, y: y0 - m.y - BAR_PX, w: x1 - x0, h: y1 - y0 }
}
