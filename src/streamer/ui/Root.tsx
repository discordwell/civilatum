// Everything Streamer Mode draws, in the browser window at its real size, with Streamer Mode's tokens scoped under
// .sm-root. The App and every part page draw inside it.
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { LOW_ROW, gridFor, gridVars, typeVars, useGrid } from './desk/grid'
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
  const g = useGrid()
  const style = { ...gridVars(g), width: g.w, height: g.h, transform: g.scale < 1 ? `scale(${g.scale})` : undefined }
  return (
    <div className="sm-window">
      <div className="sm-root" data-low={g.row < LOW_ROW || undefined} style={style as CSSProperties} onMouseDown={keepFocus}>
        {children}
      </div>
    </div>
  )
}

const BOARD = gridFor(1440, 900)

/** A screen drawn on a 1440x900 board, scaled to the window and centred in it: the login, the cutscene and the ending. */
export function Board({ children }: { children: ReactNode }) {
  const g = useGrid()
  const k = Math.min(g.w / BOARD.w, g.h / BOARD.h)
  const style = {
    ...typeVars(BOARD),
    ['--stage-scale']: k * g.scale,
    transform: `translate(${Math.round((g.w - BOARD.w * k) / 2)}px, ${Math.round((g.h - BOARD.h * k) / 2)}px) scale(${k})`,
  }
  return (
    <div className="sm-board" style={style as CSSProperties}>
      {children}
    </div>
  )
}
