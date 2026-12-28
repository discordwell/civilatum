// What a window's body gets from the shell on the stream. A body reads the game with useGame() and acts with act()
// (ui/store.ts), and takes its letters with usePaneKeys() (ui/keys.ts) while its pane has focus. It fills its part of
// the stream, so lay it out with CSS (the body box is a size container). Your face stands over a corner of the stream:
// camCover says where in the body's own pixels, and the body plays and writes round it. Off the stream a thing is a card,
// a tile or a letter in the work row (desk/Row.tsx), which its body has no part in.
import type { PaneId } from '../../sim/systems/desk/types'
import type { Form } from '../desk/stream'

export interface BodyProps {
  /** The pane this body draws: 'chat', 'gacha', 'term:2', ... */
  pane: PaneId
  /** How much of the stream it has. */
  form: Form
  /** Viewers see it. */
  onAir: boolean
  /** Letters go to this pane. */
  focused: boolean
}
