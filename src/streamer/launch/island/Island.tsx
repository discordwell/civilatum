// The show, on the island he made: the world in the window goes on with it in the same picture.
import { useRef, useState, type ReactNode } from 'react'
import type { Loaded } from '../../builds/worldGame'
import type { Shot } from '../../world/types'
import { WorldView } from '../../world/view'
import { lit } from './greg'
import { stage, type Run } from './stage'

export interface Lit { x: number; y: number; metre: number }
function lamp(shot: Shot): Lit | null {
  const p = shot.see(lit())
  return p && { x: p.x, y: p.y, metre: shot.h / (2 * Math.tan(shot.wide / 2) * p.far) }
}

export function Island({ g, at, run, onShown, children }: {
  g: Loaded
  at: number
  run: Run
  /** Its first picture is about to be there. */
  onShown: () => void
  /** `lit`: where in the picture the lamp has to shine, and how many of its pixels a metre has there. */
  children?: (lit: Lit | null) => ReactNode
}) {
  const [show] = useState(() => stage(g, run))
  const now = useRef(at)
  now.current = at
  const seen = useRef(false)
  return (
    <WorldView
      world={g.w}
      frame={() => {
        if (!seen.current) onShown()
        seen.current = true
        return show.to(now.current)
      }}
      eye={(_w, _s, shape) => show.eye(shape)}
      look={() => show.look(show.eye(1.7).at)}
      more={(sink, _s, shot) => show.more(sink, shot)}
      him={(sink, _s, shot) => show.him(sink, shot)}
    >
      {children && ((_s, shot) => children(lamp(shot)))}
    </WorldView>
  )
}
