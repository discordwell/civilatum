import { Cap, hands } from '../../../hands'
import type { Shot, State } from '../../../types'
import { shown } from '../../plate/opening'
import '../../plate/opening.css'
import { needs } from './hands'

/** The two keys under him, for whoever has been thrown off without having pressed one of them; the one that would save him now is down. */
export function WayKeys({ s, shot }: { s: State; shot: Shot }) {
  const now = needs(s)
  const at = now === null || (shot.w < 420 && hands() === 'keys') ? null : shown(shot, s)
  if (!at) return null
  return <div className="plate-keys way-keys" style={{ left: at.x, top: `min(${at.y}px, 100% - var(--floor, 0px) - 2.8em)` }}>
    <Cap k="A" data-now={now! < 0} /><Cap k="D" data-now={now! > 0} />
  </div>
}
