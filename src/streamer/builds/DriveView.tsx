// A car prototype in the Roblox window: the picture, its HUD, and the keys only a drive reads.
import { forwardRef, useEffect, useRef, useState } from 'react'
import { botInput } from './bot'
import type { Camera } from './camera'
import { step } from './engine'
import { Hud } from './Hud'
import { keysInput } from './keyDriver'
import { PICTURE } from './picture'
import { inputPlays } from './played'
import { onTheRoad, startDrive } from './playtest'
import { createGlRenderer } from './render/gl'
import { buildScene } from './render/scene'
import type { CarConfig, Cover, DriveInput, DriveState, PackCommand, Screen } from './types'
import { usePlaytest, type BuildViewHandle, type BuildViewProps } from './usePlaytest'
import { GameWindow } from './GameWindow'

const PACK_KEYS: Record<string, PackCommand> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  d: 'right',
  w: 'up',
  s: 'down',
  ' ': 'place',
  q: 'rotate',
  Tab: 'next',
  Enter: 'done',
}

/** Held keys as the engine reads them: the same mapping the keyboard driver of the checks plays through (keyDriver.ts). */
const driveKeys = (held: ReadonlySet<string>): DriveInput =>
  keysInput({
    up: held.has('w') || held.has('ArrowUp'),
    down: held.has('s') || held.has('ArrowDown'),
    left: held.has('a') || held.has('ArrowLeft'),
    right: held.has('d') || held.has('ArrowRight'),
    horn: held.has('h'),
  })

/**
 * The view's window as the engine reckons it: its size, the facecam over it, and every opaque panel of the HUD drawn
 * over the picture (data-cover in Hud.tsx). A bug that showed only under the gauges, the family row or a toast counted.
 */
function screenOf(canvas: HTMLCanvasElement, facecam: Cover | null): Screen {
  const box = canvas.getBoundingClientRect()
  const covers: Cover[] = facecam ? [facecam] : []
  const hud = canvas.parentElement?.querySelectorAll<HTMLElement>('[data-cover]') ?? []
  for (const el of hud) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) covers.push({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height })
  }
  return { w: Math.round(canvas.clientWidth) || PICTURE.w, h: Math.round(canvas.clientHeight) || PICTURE.h, covers }
}

export const DriveView = forwardRef<BuildViewHandle, BuildViewProps & { cfg: CarConfig }>(function DriveView(props, ref) {
  const { cfg, input, demo = false, cover = null } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cameraRef = useRef<Camera | null>(null)
  const [noGl, setNoGl] = useState(false)
  /** Presses waiting for the next tick: a card's answer, and the packing's keys in the order they came. */
  const pressed = useRef<{ choice: 0 | 1 | null; packs: PackCommand[]; screen: Screen }>({ choice: null, packs: [], screen: PICTURE })
  const { state, advance, report } = usePlaytest<DriveState>(props, ref, {
    begin: () => {
      const s = startDrive(cfg, input)
      return props.onTheRoad ? onTheRoad(s) : s
    },
    onKey: (k, s) => {
      if (k === '1') pressed.current.choice = 0
      if (k === '2') pressed.current.choice = 1
      if (s.phase === 'pack' && PACK_KEYS[k]) pressed.current.packs.push(PACK_KEYS[k])
    },
    // The window the picture is drawn in, and what lies over it, as of the last frame: the engine counts by them.
    frame: () => (pressed.current.screen = screenOf(canvasRef.current!, cover)),
    tick: (s, held, bot) => {
      const { choice, packs, screen } = pressed.current
      const i = bot ? botInput(s) : { ...driveKeys(held), choice, pack: s.phase === 'pack' ? (packs.shift() ?? null) : null }
      pressed.current.choice = null
      const plays = !bot && inputPlays(s, i)
      step(s, { ...i, screen })
      return plays
    },
  })

  useEffect(() => {
    const canvas = canvasRef.current!
    // A demo draws no rear cam: its mirror is a live run's (and the second pass costs a frame's GPU time for nothing).
    const renderer = createGlRenderer(canvas, { mirror: !demo, antialias: !cfg.look.retro })
    setNoGl(renderer === null)
    // Size the canvas to its box at one pixel per CSS pixel: the Roblox window is small, and the GPU stays cool. Just before
    // it is drawn: a size set later in the frame wipes it, black for as long as the window moves on the desk.
    const fit = () => {
      const big = cfg.look.retro ? canvas.clientHeight / cfg.look.retro : 1
      const w = Math.max(64, Math.round(canvas.clientWidth / big))
      const h = Math.max(48, Math.round(canvas.clientHeight / big))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }
    let raf = 0
    const frame = (now: number) => {
      fit()
      const scene = buildScene(advance(now), now / 1000)
      cameraRef.current = scene.camera
      renderer?.draw(scene)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      renderer?.dispose()
    }
  }, [cfg])

  const s = state()
  return (
    <GameWindow s={s} props={props} noGl={noGl} className={cfg.look.retro ? 'bv-retro' : ''}>
      <canvas ref={canvasRef} className="bv-canvas" onPointerDown={report} />
      {!demo && (
        <Hud s={s} camera={cameraRef.current} canvas={canvasRef.current} onChoice={(c) => (pressed.current.choice = c)} />
      )}
    </GameWindow>
  )
})
