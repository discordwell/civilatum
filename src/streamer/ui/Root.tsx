// Streamer Mode's board: the shared 1440x900 Stage, scaled and letterboxed, with Streamer Mode's tokens scoped under
// .sm-root. The App and every part page draw inside it.
import type { MouseEvent, ReactNode } from 'react'
import { Stage } from '../../ui/kit/Stage'
// The tokens and base rules load first, so each screen's own rules win over them.
import './look.css'

/**
 * A click never leaves the browser's focus on a button: the keys belong to the desk, and Enter or Space on a button
 * that kept focus would press it again (a layout re-applied while you meant to send a prompt).
 */
function keepFocus(e: MouseEvent): void {
  if (e.target instanceof Element && e.target.closest('button')) e.preventDefault()
}

export function Root({ children }: { children: ReactNode }) {
  return (
    <Stage>
      <div className="sm-root" onMouseDown={keepFocus}>
        {children}
      </div>
    </Stage>
  )
}
