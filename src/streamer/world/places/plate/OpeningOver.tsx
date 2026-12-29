import type { Shot, State } from '../../types'
import { asks, shown, type Opening } from './opening'
import './opening.css'

/** What lies over the picture while it begins: a small "press anything", then the key he has not found yet. */
export function OpeningOver({ o, s, shot, press }: { o: Opening; s: State; shot: Shot; press?(key: string): void }) {
  const now = asks(o, s)
  const at = shown(shot, s)
  return <>
    {!o.woke && press && <div className="plate-any" onPointerDown={() => press(' ')} />}
    {now === 'any' && <p className="plate-press" style={{ left: '33%' }}>press anything</p>}
    {(now === 'W' || now === 'AD') && at && <div className="plate-keys" style={{ left: at.x, top: at.y }}>
      {now === 'W' ? <kbd>W</kbd> : <><kbd>A</kbd><kbd>D</kbd></>}
    </div>}
  </>
}
