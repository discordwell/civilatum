// What a window's body gets from the shell. A body reads the game with useGame() and acts with act() (ui/store.ts),
// and takes its letters with usePaneKeys() (ui/keys.ts) while its pane has focus. It fills the space under the title
// bar; its size changes whenever the player resizes it, between its kind's minimum and the whole desk, so lay it out
// with CSS (container queries work: the body box is a size container). Keep its top-right 228x200 px clear of
// controls: the facecam may sit there (look.md section 3, the cam corner).
import type { PaneId } from '../../sim/systems/desk/types'

export interface BodyProps {
  /** The pane this body draws: 'chat', 'gacha', 'term:2', ... */
  pane: PaneId
  /** The window's size in cells (each cell is 110x96 px with 8 px gaps): at least its kind's minimum. */
  cells: { w: number; h: number }
  /** Some of the window shows in the stream frame: viewers see it. */
  onAir: boolean
  /** Letters go to this pane. */
  focused: boolean
}
