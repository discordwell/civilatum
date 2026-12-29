// The mouse on its cheese in the Roblox window: the toy's own picture, driven by the playtest, with the height over it
// and nothing more.
import { forwardRef, useEffect, useRef, useState } from 'react'
import { overFace } from '../roll/aside'
import { KeyHints } from '../roll/hints'
import { menuKey } from '../roll/menu'
import { live, switchSound } from '../roll/sound'
import { titled } from '../roll/title'
import type { Shot } from '../roll/types'
import { RollView } from '../roll/view'
import { configOf, driveTime, wouldStamp } from './core'
import { hasFeature } from './ladder'
import { botClimb, climbKeys, climbPlays, heightOf, stepClimb } from './mouse'
import { TestClock, Toasts } from './Overlays'
import { OldBuild } from './OldBuild'
import { startClimb } from './playtest'
import type { MouseConfig, MouseState } from './types'
import { usePlaytest, type BuildViewHandle, type BuildViewProps } from './usePlaytest'
import { GameWindow } from './GameWindow'

/** Asked before the toy draws, which counts on a yes. A page drawn as text (a test) has no canvas to ask. */
const drawsGl = (): boolean =>
  typeof document === 'undefined' || document.createElement('canvas').getContext('webgl2') !== null

export const MouseView = forwardRef<BuildViewHandle, BuildViewProps & { cfg: MouseConfig }>(function MouseView(props, ref) {
  const { cfg, input, demo = false, cover = null } = props
  const [gl] = useState(drawsGl)
  // The bangs are in every build; the tune comes with Music and Squeaks.
  const { sound, talking = false, paused = false } = props
  const [ear] = useState(() => (sound && !demo ? live(sound) : null))
  const tune = hasFeature(cfg, 'sound')
  useEffect(() => () => ear?.close(), [ear])
  const spoke = useRef(false)
  const shot = useRef<Shot>()
  const menus = hasFeature(cfg, 'menus')
  const press = (key: string, s = state()) => {
    if (menus && s.phase === 'drive' && menuKey(s.roll, key) === 'sound') switchSound()
  }
  const { state, advance, report } = usePlaytest<MouseState>(props, ref, {
    begin: () => startClimb(cfg, input),
    onKey: (_, s, e) => {
      if (!e.altKey && !e.ctrlKey && !e.metaKey) press(e.key, s)
    },
    tick: (s, held, bot) => {
      const i = bot ? botClimb(s) : climbKeys(held)
      const plays = !bot && climbPlays(s, i)
      stepClimb(s, i, shot.current)
      if (!bot) ear?.tick(s.roll, tune)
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
  /** Before each picture: the ticks of it, and what of them is to be heard. */
  const frame = (now: number) => {
    const s = advance(now)
    if (paused || s.phase === 'over') ear?.hush()
    if (spoke.current !== talking) ear?.soften((spoke.current = talking))
    return s.roll
  }
  const s = state()
  const box = useRef<HTMLDivElement>(null)
  // He rolls over your face: the keys make room for the way ahead.
  const { clientWidth: w = 1, clientHeight: h = 1 } = box.current ?? {}
  const low = cover !== null && overFace({ face: { x: cover.x / w, y: cover.y / h, w: cover.w / w, h: cover.h / h } })
  return (
    <GameWindow s={s} props={props} noGl={!gl}>
      <div ref={box} className="bv-canvas" onPointerDown={report}>
        {gl && (
          <RollView
            frame={frame}
            onShot={(now) => (shot.current = now)}
            lit={props.ships?.(wouldStamp(s))}
            face={cover}
            press={demo ? undefined : press}
            old={<OldBuild seed={input.seed} keys={props.keys !== false && !props.paused} />}
          />
        )}
      </div>
      {!demo && <MouseHud s={s} keys={props.keys !== false && !props.bot} low={low} />}
    </GameWindow>
  )
})

/** The test's own clock shows for its last seconds only: nothing hurries you before. */
const CLOCK_FROM = 15

/**
 * How high he is, the keys until they were used, and what lies over every playtest. Over the title there is nothing.
 */
function MouseHud({ s, keys, low }: { s: MouseState; keys: boolean; low: boolean }) {
  if (s.roll.menu && s.roll.menu.kind !== 'pause') return null
  const late = configOf(s).seconds - driveTime(s) <= CLOCK_FROM
  return (
    <div className="bv-hud">
      <div className="bv-climb" data-lies>{heightOf(s)} m</div>
      <KeyHints s={s.roll} on={keys && s.phase === 'drive' && !s.roll.menu && !titled(s.roll)} className={low ? 'bv-keys low' : 'bv-keys'} />
      {s.phase === 'drive' && late && !s.closing && <TestClock s={s} />}
      <Toasts s={s} />
    </div>
  )
}
