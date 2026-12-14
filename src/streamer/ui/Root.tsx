// Streamer Mode's board: the shared 1440x900 Stage, scaled and letterboxed, with Streamer Mode's tokens scoped under
// .sm-root. The App and every part page draw inside it.
import type { ReactNode } from 'react'
import { Stage } from '../../ui/kit/Stage'
// The tokens and base rules load first, so each screen's own rules win over them.
import './look.css'

export function Root({ children }: { children: ReactNode }) {
  return (
    <Stage>
      <div className="sm-root">{children}</div>
    </Stage>
  )
}
