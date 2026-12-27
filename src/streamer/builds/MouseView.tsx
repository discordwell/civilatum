// The mouse on its cheese in the Roblox window: the toy's own picture, driven by the playtest, under a small HUD.
import { forwardRef, useEffect, useState } from 'react'
import { RollView } from '../roll/view'
import { TOP, botClimb, climbKeys, climbPlays, heightOf, stepClimb } from './mouse'
import { COVER, OverCard, OverCardType, TestClock, Toasts } from './Overlays'
import { startClimb } from './playtest'
import type { MouseConfig, MouseState } from './types'
import { usePlaytest, type BuildViewHandle, type BuildViewProps } from './usePlaytest'
import { GameWindow } from './GameWindow'

/** Asked before the toy draws, which counts on a yes. A page drawn as text (a test) has no canvas to ask. */
const drawsGl = (): boolean =>
  typeof document === 'undefined' || document.createElement('canvas').getContext('webgl2') !== null

export const MouseView = forwardRef<BuildViewHandle, BuildViewProps & { cfg: MouseConfig }>(function MouseView(props, ref) {
  const { cfg, input, demo = false } = props
  const [gl] = useState(drawsGl)
  const { state, advance, report } = usePlaytest<MouseState>(props, ref, {
    begin: () => startClimb(cfg, input),
    tick: (s, held, bot) => {
      const i = bot ? botClimb(s) : climbKeys(held)
      const plays = !bot && climbPlays(s, i)
      stepClimb(s, i)
      return plays
    },
  })
  // With nothing to draw it, the playtest still runs.
  useEffect(() => {
    if (gl) return
    let raf = requestAnimationFrame(function frame(now) {
      advance(now)
      raf = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(raf)
  }, [gl])
  const s = state()
  return (
    <GameWindow s={s} props={props} noGl={!gl}>
      <div className="bv-canvas" onPointerDown={report}>
        {gl && <RollView frame={(now) => advance(now).roll} />}
      </div>
      {!demo && <MouseHud s={s} />}
    </GameWindow>
  )
})

/** How high it is and how high the green thing is, and what lies over every playtest. */
function MouseHud({ s }: { s: MouseState }) {
  return (
    <div className="bv-hud">
      <div className="bv-climb" {...COVER}>
        <b>{heightOf(s)}</b> of {TOP} m up
        <div className="bv-climb-bar">
          <i style={{ width: `${Math.min(100, (heightOf(s) / TOP) * 100)}%` }} />
        </div>
      </div>
      {s.phase === 'drive' && <TestClock s={s} />}
      <Toasts s={s} />
      {s.phase === 'over' ? <OverCard s={s} /> : <OverCardType />}
    </div>
  )
}
