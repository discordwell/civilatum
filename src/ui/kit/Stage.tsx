// The fixed 1440x900 board the whole game is drawn on, scaled to fit the window and centred with letterboxing.
import { createContext, useContext, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import './Stage.css'

export const STAGE_W = 1440
export const STAGE_H = 900
export const HUD_H = 60

/** The scale that fits a STAGE_W x STAGE_H board inside a window, and where its top-left corner lands. */
export function fitStage(winW: number, winH: number): { scale: number; left: number; top: number } {
  const scale = Math.max(0.1, Math.min(winW / STAGE_W, winH / STAGE_H))
  // Whole-pixel offsets keep text on the pixel grid.
  return { scale, left: Math.round((winW - STAGE_W * scale) / 2), top: Math.round((winH - STAGE_H * scale) / 2) }
}

/** Below this scale the stage's small print (8-11 px) comes out under about 5 px: unreadable. */
export const MIN_READABLE_SCALE = 0.6

/**
 * What is wrong with this window for the game, or null when nothing is: 'turn' for a portrait window the stage
 * would fit sideways, 'small' for one too small to read either way up.
 */
export function windowProblem(winW: number, winH: number): 'turn' | 'small' | null {
  const readable = (w: number, h: number) => fitStage(w, h).scale >= MIN_READABLE_SCALE
  if (winH <= winW && readable(winW, winH)) return null
  return winH > winW && readable(winH, winW) ? 'turn' : 'small'
}

const StageContext = createContext<number | null>(null)

/** The stage's current scale (screen px per stage px); 1 outside a Stage. Divide pointer deltas by it. */
export function useStageScale(): number {
  return useContext(StageContext) ?? 1
}

function windowFit() {
  return typeof window === 'undefined' ? { scale: 1, left: 0, top: 0 } : fitStage(window.innerWidth, window.innerHeight)
}

/**
 * Draws its children on a 1440x900 board scaled to the window. Children lay out in stage pixels.
 * A Stage inside another Stage renders its children as they are, so a part can wrap itself safely.
 */
export function Stage({ children }: { children: ReactNode }) {
  const outer = useContext(StageContext)
  const [fit, setFit] = useState(windowFit)
  useLayoutEffect(() => {
    if (outer !== null) return
    const onResize = () => setFit(windowFit())
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [outer])
  if (outer !== null) return <>{children}</>
  return (
    <StageContext.Provider value={fit.scale}>
      <div className="k-stage-frame">
        <div
          className="k-stage"
          style={{ transform: `translate(${fit.left}px, ${fit.top}px) scale(${fit.scale})`, ['--stage-scale' as string]: fit.scale }}
        >
          {children}
        </div>
      </div>
    </StageContext.Provider>
  )
}
