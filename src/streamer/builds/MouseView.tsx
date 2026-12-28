// The mouse on its cheese in the Roblox window: the toy's own picture, driven by the playtest, with the height and the
// falls over it and nothing more.
import { forwardRef, useEffect, useState } from 'react'
import { KeyHints } from '../roll/hints'
import { RollView } from '../roll/view'
import { configOf, driveTime } from './core'
import { botClimb, climbKeys, climbPlays, heightOf, stepClimb } from './mouse'
import { OverCard, OverCardType, TestClock, Toasts } from './Overlays'
import { startClimb } from './playtest'
import type { Cover, MouseConfig, MouseState } from './types'
import { usePlaytest, type BuildViewHandle, type BuildViewProps } from './usePlaytest'
import { GameWindow } from './GameWindow'

/** Asked before the toy draws, which counts on a yes. A page drawn as text (a test) has no canvas to ask. */
const drawsGl = (): boolean =>
  typeof document === 'undefined' || document.createElement('canvas').getContext('webgl2') !== null

/**
 * How much wider than the window the picture is drawn, in pixels. The toy keeps its mouse a third of the way in from the
 * left, just where a face in the left corner stands: a wider picture has it beside the face, half as wide as it is tall
 * round the wheel.
 */
const widen = (face: Cover): string => `max(0px, calc((${face.w}px + 17cqh) / 0.33 - 100cqw))`

export const MouseView = forwardRef<BuildViewHandle, BuildViewProps & { cfg: MouseConfig }>(function MouseView(props, ref) {
  const { cfg, input, demo = false, cover = null } = props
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
      <div
        className="bv-canvas"
        style={cover?.x === 0 ? { right: 'auto', width: `calc(100% + ${widen(cover)})` } : undefined}
        onPointerDown={report}
      >
        {gl && <RollView frame={(now) => advance(now).roll} />}
      </div>
      {!demo && <MouseHud s={s} keys={props.keys !== false && !props.bot} />}
    </GameWindow>
  )
})

/** The test's own clock shows for its last seconds only: nothing hurries you before. */
const CLOCK_FROM = 15

/** How high it is, how often it fell, the keys until they were used, and what lies over every playtest. */
function MouseHud({ s, keys }: { s: MouseState; keys: boolean }) {
  const falls = s.roll.falls.length
  const late = configOf(s).seconds - driveTime(s) <= CLOCK_FROM
  return (
    <div className="bv-hud">
      <div className="bv-climb">
        <b>{heightOf(s)} m</b>
        {falls > 0 && <span>{falls === 1 ? '1 fall' : `${falls} falls`}</span>}
      </div>
      <KeyHints on={keys && s.phase === 'drive'} className="bv-keys" />
      {s.phase === 'drive' && (late || s.closing) && <TestClock s={s} />}
      <Toasts s={s} />
      {s.phase === 'over' ? <OverCard s={s} /> : <OverCardType />}
    </div>
  )
}
