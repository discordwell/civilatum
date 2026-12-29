// The show, on the island he made: the world in the window goes on with it in the same picture.
import { useRef, useState, type ReactNode } from 'react'
import type { Loaded } from '../../builds/worldGame'
import type { Shot } from '../../world/types'
import { WorldView } from '../../world/view'
import { stage, type Run } from './stage'

export function Island({ g, at, run, children }: { g: Loaded; at: number; run: Run; children?: (shot: Shot, greg: { x: number; y: number } | null) => ReactNode }) {
  const [show] = useState(() => stage(g, run))
  const now = useRef(at)
  now.current = at
  return (
    <WorldView
      world={g.w}
      frame={() => show.to(now.current)}
      eye={(_w, _s, shape) => show.eye(shape)}
      look={() => show.look(show.eye(1.7).at)}
      more={(sink) => show.more(sink)}
      him={(sink, _s, shot) => show.him(sink, shot)}
    >
      {children && ((_s, shot) => children(shot, shot.see(show.greg(now.current))))}
    </WorldView>
  )
}
