import type { Shot, State, World } from '../../types'
import '../../places/plate/opening.css'
import { GAP } from './plan'
import type { Rules } from './rules'

/** The key he has not found yet, under him. Nothing else lies over the picture. */
export function Over({ r, s, shot }: { r: Rules; s: State; w: World; shot: Shot; press(key: string): void }) {
  const p = shot.see([s.ride.at[0], s.ride.at[1] - 0.2, s.ride.at[2]])
  if (!p || r.won) return null
  const x = s.ride.at[0]
  const free = s.ride.kind === 'wheel' && !s.held && !s.fall
  const keys = !r.began ? ['W'] : !free ? [] : r.kind === 'delete' && x > 6 && x < GAP.from && (!r.used.jump || r.missed) ? ['Space'] : []
  if (!keys.length) return null
  return <div className="plate-keys" data-hold={keys[0] === 'Space' || undefined} style={{ left: p.x, top: `min(${p.y}px, 100% - var(--floor, 0px) - 2.8em)` }}>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</div>
}
