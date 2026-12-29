import type { Shot, State } from '../../../types'
import { shown } from '../../plate/opening'
import '../../plate/opening.css'
import { needs } from './hands'

/** The two keys under him, for whoever has been thrown off without having pressed one of them; the one that would save him now is down. */
export function WayKeys({ s, shot }: { s: State; shot: Shot }) {
  const now = needs(s)
  const at = now === null || shot.w < 420 ? null : shown(shot, s)
  if (!at) return null
  return <div className="plate-keys way-keys" style={{ left: at.x, top: `min(${at.y}px, 100% - var(--floor, 0px) - 2.8em)` }}>
    <kbd data-now={now! < 0}>A</kbd><kbd data-now={now! > 0}>D</kbd>
  </div>
}
