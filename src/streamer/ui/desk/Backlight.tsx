// The light behind the game, like the backlight of a television. (user, 2026-12-22) "a colored area around the game, not an
// explict ring but like TV backlighting, that's green when you're expected to be happy and red when you're expected to be
// angry." It spills over what stands beside the stream, and never into it.
import { rectPx } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'

export function Backlight({ s }: { s: GameState }) {
  const l = s.lights.on
  const b = rectPx(s.desk.frame)
  return (
    <div className={`sm-backlight${l ? ` on ${l.feeling}` : ''}`} style={{ left: b.x, top: b.y, width: b.width, height: b.height }} data-light={l?.feeling} aria-hidden="true">
      <i />
      <i />
    </div>
  )
}
