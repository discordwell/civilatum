// The wall behind the desk: the light the stream throws on the room, in the colours of what is on it, to the real edge of
// the window. (user, 2026-12-22) "a colored area around the game, not an explict ring but like TV backlighting, that's
// green when you're expected to be happy and red when you're expected to be angry."
import type { CSSProperties } from 'react'
import { kindOf } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { useGrid } from './grid'
import { slots } from './stream'

export function Wall({ s }: { s: GameState }) {
  const g = useGrid()
  const light = s.lights.on?.feeling
  return (
    <div className="sm-wall" aria-hidden="true">
      {slots(s, g).map((x) => (
        <i key={x.pane} className={`w-${kindOf(x.pane)}`} style={{ '--at': `${((x.x + x.w / 2) / g.sw) * 100}%`, '--part': x.w / g.sw } as CSSProperties} />
      ))}
      <b className={`sm-flood happy${light === 'happy' ? ' on' : ''}`} />
      <b className={`sm-flood angry${light === 'angry' ? ' on' : ''}`} data-light={light} />
    </div>
  )
}
