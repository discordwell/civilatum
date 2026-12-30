import type { Shot, State } from '../../types'
import { Cap } from '../../hands'
import { asks, shown, type Opening } from './opening'

/** What lies over the picture while it begins: a small "press anything", then the key he has not found yet. */
export function OpeningOver({ o, s, shot, press }: { o: Opening; s: State; shot: Shot; press?(key: string): void }) {
  const now = asks(o, s)
  const at = shown(shot, s)
  return <>
    {!o.woke && press && <div className="plate-any" onPointerDown={() => press(' ')} />}
    {now === 'any' && <p className="plate-press" style={{ left: 'max(33%, var(--face-l, 0px) + 28%)' }}>press anything</p>}
    {(now === 'W' || now === 'AD') && at && <div className="plate-keys" style={{ left: at.x, top: `min(${at.y}px, 100% - var(--floor, 0px) - 2.8em)` }}>
      {now === 'W' ? <Cap k="W" /> : <><Cap k="A" /><Cap k="D" /></>}
    </div>}
  </>
}
