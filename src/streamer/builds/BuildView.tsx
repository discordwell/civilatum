// The Roblox window's game: draws a build, drives it from the keyboard at 60 ticks a second, takes bug reports, and
// hands the playtest's report back when it ends. The engine underneath is pure; this file is its only door to the DOM.
import '@fontsource-variable/archivo/standard.css'
import '@fontsource-variable/archivo/standard-italic.css'
import '@fontsource-variable/martian-mono/standard.css'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from 'react'
import { botInput, botWantsReport } from './bot'
import type { Camera } from './camera'
import { DT, setStampable } from './core'
import { quit, step } from './engine'
import { Hud } from './Hud'
import { keysInput } from './keyDriver'
import { playtestReport, reportBug, startOnTheRoad, startPlaytest, wordsReport } from './playtest'
import { createGlRenderer, type Renderer } from './render/gl'
import { buildScene } from './render/scene'
import { PICTURE } from './picture'
import { inputPlays } from './played'
import type {
  BugId,
  Cover,
  DriveInput,
  DriveState,
  FeatureId,
  Moment,
  PackCommand,
  PlaytestInput,
  PlaytestReport,
  Screen,
} from './types'
import './BuildView.css'

export interface BuildViewProps {
  /** Which build, with which bugs on. A new value starts a new playtest. */
  input: PlaytestInput
  /**
   * What a clean goal stamps now, by the simulation's rule, while the drive runs: a feature finished or a bug filed
   * meanwhile changes it, and the clock's words at the goal follow (DriveState stampable). Left out, the input's.
   */
  stampable?: readonly FeatureId[]
  /** Called once, when the playtest ends: its goal, its cap, the storm, an empty tank or Esc. */
  onReport: (report: PlaytestReport) => void
  /** Moments for the stream as they happen, at most about once a second, and at once for a bug filed or the goal. */
  onMoments?: (moments: Moment[]) => void
  /**
   * The player's input did something in the game (played.ts inputPlays), at most twice a second while it does: the
   * stream reads a playtest as played, not sat in front of.
   */
  onPlayed?: () => void
  /** Listen to the keyboard; off while another window has the focus. */
  keys?: boolean
  /** Let the bot drive, and report the bugs it notices. */
  bot?: boolean
  /**
   * What lies over the game and hides it (the desk's facecam), in the view's CSS pixels from its top left, or null when
   * nothing does. A bug shown only under it is not on screen.
   */
  cover?: Cover | null
  /**
   * Start on the road: the bot gets through the title and the packing before the first frame. For the window's
   * autopilot between playtests, whose packing panel sat under the window's own report and dock.
   */
  onTheRoad?: boolean
  /**
   * A demo, not a playtest (the Roblox window between playtests): the picture drives on, desaturated, under an AUTOPILOT
   * tag, and none of the run's HUD or its rear cam is drawn. Read once, when the view starts. (play-w3f defect 6: after a playtest ended, the autopilot drove on under
   * the live HUD, distance and timer running, and the player steered on for a minute believing it was the playtest.)
   */
  demo?: boolean
  /** Under the AUTOPILOT tag: the key that starts a playtest, where a new player's eye is (the Roblox window's). */
  demoKey?: ReactNode
  /** The stream is paused: the drive stands still, takes no key or click, and tells the stream nothing meanwhile. */
  paused?: boolean
  /**
   * Carry on a drive saved before a reload, from the tick it left, instead of starting the playtest over: its state,
   * and how many of its moments the stream already has.
   */
  from?: { drive: DriveState; sent: number } | null
}

export interface BuildViewHandle {
  /** Report a bug: B, a click, or words a typed prompt or speech supplied. Returns the bugs filed. */
  report(words?: string): BugId[]
  /**
   * Words the player said or typed (playtest.ts wordsReport): they file what they name on screen, or with a cue word
   * everything there, and are only talk otherwise. `key` is the form they came in (speech: sound keys); `late`, how long
   * after they were said they may have come (speech trails the voice).
   */
  say(words: readonly string[], key?: (w: string) => string, late?: number): BugId[]
  /** End the playtest now (Esc). */
  quit(): void
  /** The live state, for scripts and checks. */
  state(): DriveState
}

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
const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'])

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

export const BuildView = forwardRef<BuildViewHandle, BuildViewProps>(function BuildView(props, ref) {
  const { input, onReport, onMoments, onPlayed, keys = true, bot = false, cover = null, onTheRoad = false } = props
  const { paused = false, from = null, demo = false } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef<DriveState | null>(null)
  const begin = (): DriveState =>
    from ? structuredClone(from.drive) : onTheRoad ? startOnTheRoad(input) : startPlaytest(input)
  if (stateRef.current === null) stateRef.current = begin()
  const cameraRef = useRef<Camera | null>(null)
  /** One-tick inputs (a key press, a click on a card) waiting for the next tick. */
  const edgesRef = useRef<{ pause?: boolean; start?: boolean; choice?: 0 | 1; report?: boolean }>({})
  const [, setFrame] = useState(0)
  const [noGl, setNoGl] = useState(false)
  // Callbacks and flags change without restarting the playtest.
  const { stampable } = props
  const live = useRef({ onReport, onMoments, onPlayed, keys, bot, cover, paused, stampable })
  live.current = { onReport, onMoments, onPlayed, keys, bot, cover, paused, stampable }
  const inputKey = `${input.tier}|${input.seed}|${[...input.bugs].sort().join(',')}`

  useImperativeHandle(ref, () => ({
    report: (words?: string) => reportBug(stateRef.current!, words),
    say: (words, key, late) => wordsReport(stateRef.current!, words, key, late),
    quit: () => quit(stateRef.current!),
    state: () => stateRef.current!,
  }))

  useEffect(() => {
    const canvas = canvasRef.current!
    const s = begin()
    stateRef.current = s
    // A demo draws no rear cam: its mirror is a live run's (and the second pass costs a frame's GPU time for nothing).
    const renderer: Renderer | null = createGlRenderer(canvas, { mirror: !demo })
    setNoGl(renderer === null)
    const held = new Set<string>()
    const edges = edgesRef.current
    const packs: PackCommand[] = []
    let reported = false
    let momentsSent = from?.sent ?? 0
    let lastMomentsAt = 0
    let played = false
    let lastPlayedAt = 0
    let stamps: readonly FeatureId[] | undefined

    const keyName = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const onKey = (e: KeyboardEvent) => {
      if (!live.current.keys || live.current.paused) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const k = keyName(e)
      if (GAME_KEYS.has(e.key)) e.preventDefault()
      if (e.repeat) return
      held.add(k)
      if (k === 'b') edges.report = true
      if (k === 'Escape') quit(s)
      if (k === 'p') edges.pause = true
      if (k === 'Enter') edges.start = true
      if (k === '1') edges.choice = 0
      if (k === '2') edges.choice = 1
      if (s.phase === 'pack' && PACK_KEYS[k]) packs.push(PACK_KEYS[k]!)
    }
    const onKeyUp = (e: KeyboardEvent) => held.delete(keyName(e))
    const onBlur = () => held.clear()
    // On the way down (the capture phase): the Roblox window stops Esc, and Tab while packing, there so the desk around
    // it does not pause the stream or move to the next window. Listening on the way back up, the view never saw them,
    // and Tab skipped nothing on the desk (verify-builds2-w3e-r1).
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)

    // The same mapping the keyboard driver of the checks plays through (keyDriver.ts).
    const keyInput = (): DriveInput =>
      keysInput({
        up: held.has('w') || held.has('ArrowUp'),
        down: held.has('s') || held.has('ArrowDown'),
        left: held.has('a') || held.has('ArrowLeft'),
        right: held.has('d') || held.has('ArrowRight'),
        horn: held.has('h'),
      })

    // Size the canvas to its box at one pixel per CSS pixel: the Roblox window is small, and the GPU stays cool.
    const fit = () => {
      const w = Math.max(64, Math.round(canvas.clientWidth))
      const h = Math.max(48, Math.round(canvas.clientHeight))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }
    const resize = new ResizeObserver(fit)
    resize.observe(canvas)
    fit()

    let raf = 0
    let acc = 0
    let last = performance.now()
    let frames = 0
    const frame = (now: number) => {
      // A paused stream: the drive stands where it was, and goes on from that tick (verify-shell-w3e-r2).
      if (!live.current.paused) acc += Math.min(0.1, (now - last) / 1000)
      last = now
      // The window the picture is drawn in, and what lies over it, as of the last frame: the engine counts by them.
      const screen = screenOf(canvas, live.current.cover)
      if (live.current.stampable && live.current.stampable !== stamps) {
        stamps = live.current.stampable
        setStampable(s, stamps)
      }
      let ticks = 0
      while (acc >= DT && ticks < 5) {
        const tickInput = live.current.bot ? botInput(s) : keyInput()
        if (!live.current.bot) {
          tickInput.pause = edges.pause ?? false
          tickInput.start = edges.start ?? false
          tickInput.choice = edges.choice ?? null
          if (s.phase === 'pack') tickInput.pack = packs.shift() ?? null
          if (inputPlays(s, tickInput)) played = true
        }
        tickInput.screen = screen
        if (edges.report || (live.current.bot && botWantsReport(s))) reportBug(s)
        for (const k of Object.keys(edges) as (keyof typeof edges)[]) delete edges[k]
        step(s, tickInput)
        acc -= DT
        ticks++
      }
      if (ticks === 5) acc = 0
      // The ground in the engine's own 3 m blocks: it counts what the ground hides by walking their grid.
      const scene = buildScene(s, now / 1000)
      cameraRef.current = scene.camera
      renderer?.draw(scene)
      const sending = !live.current.paused
      // A bug filed or the goal reached goes at once: the sim files from them what the stream keeps if it ends now.
      const urgent = s.moments.slice(momentsSent).some((m) => m.kind === 'filed' || m.kind === 'goal')
      if (sending && live.current.onMoments && s.moments.length > momentsSent && (urgent || now - lastMomentsAt > 1000)) {
        live.current.onMoments(s.moments.slice(momentsSent))
        momentsSent = s.moments.length
        lastMomentsAt = now
      }
      if (sending && played && live.current.onPlayed && now - lastPlayedAt >= 500) {
        live.current.onPlayed()
        played = false
        lastPlayedAt = now
      }
      if (sending && s.phase === 'over' && !reported) {
        reported = true
        if (live.current.onMoments && s.moments.length > momentsSent) live.current.onMoments(s.moments.slice(momentsSent))
        live.current.onReport(playtestReport(s))
      }
      if (++frames % 2 === 0) setFrame(frames)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const onClick = () => {
      if (!live.current.paused) edges.report = true
    }
    canvas.addEventListener('pointerdown', onClick)
    return () => {
      for (const k of Object.keys(edges) as (keyof typeof edges)[]) delete edges[k]
      cancelAnimationFrame(raf)
      resize.disconnect()
      canvas.removeEventListener('pointerdown', onClick)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      renderer?.dispose()
    }
    // The playtest restarts only when its input changes, not when the parent re-renders with a new array.
  }, [inputKey])

  const s = stateRef.current
  return (
    <div className={`bv bv-${s.build}${demo ? ' bv-demo' : ''}`} data-phase={s.phase}>
      <canvas ref={canvasRef} className="bv-canvas" />
      {demo ? (
        <div className="bv-demo-tag">
          <b>AUTOPILOT</b>
          <small>Not a playtest</small>
          {props.demoKey && <span className="bv-demo-key">{props.demoKey}</span>}
        </div>
      ) : (
        <Hud s={s} camera={cameraRef.current} canvas={canvasRef.current} onChoice={(c) => (edgesRef.current.choice = c)} />
      )}
      {noGl && <p className="bv-nogl">This browser cannot draw the game (no WebGL2). The playtest still runs.</p>}
    </div>
  )
})
