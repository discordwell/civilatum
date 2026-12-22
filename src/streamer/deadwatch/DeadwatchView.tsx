// Deadwatch's view: draws a match on a canvas that fills its parent, takes the mouse and keys while it has focus, steps
// the engine at a fixed rate whatever the display does, and reports to its parent about once a second.
//
// Controls: the mouse aims and the left button fires; Space, S or Shift held ducks behind the wall; R reloads; T (the
// desk's call-out) counts as play. Keys reach it only while it has focus (a click gives it focus), so playing takes
// both hands. Pointer lock is optional (`pointerLock`); without it the crosshair follows the cursor inside the window.
import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import '@fontsource-variable/archivo/wdth.css'
import { DT, createDeadwatch, step } from './engine'
import type { DeadwatchInput, DeadwatchState } from './engine'
import { makeReport, reportNow } from './report'
import type { DeadwatchReport } from './report'
import { applyEvents, countdown, createFx, lockTicks, tickFx } from './fx'
import type { Fx } from './fx'
import { createPainter, toFrame, viewportFor } from './render'
import type { Box, Viewport } from './render'
import { createSound } from './sound'
import type { DeadwatchBot } from './bot'

/**
 * A match and where its reporting stands. The view makes its own from `seed` and `matchSec`; a parent that must keep
 * the match while the view is gone (the desk, while the window is minimised) makes one with createSession and passes
 * it, and the view carries on from it when it mounts again.
 */
export interface DeadwatchSession {
  match: DeadwatchState
  /** The last report sent, so the next one counts only what happened since. */
  prev: DeadwatchReport | null
  nextReportAt: number
  fx: Fx
}

export function createSession(seed: number, matchSec = 90): DeadwatchSession {
  return { match: createDeadwatch({ seed, matchSec }), prev: null, nextReportAt: 1, fx: createFx() }
}

export interface DeadwatchViewProps {
  seed: number
  /** Seconds a round lasts after its intro; 0 plays forever. Default 90. */
  matchSec?: number
  /** A match kept by the parent; it overrides `seed` and `matchSec`. */
  session?: DeadwatchSession
  /** About once a second of play: what happened since the last report. */
  onReport?: (r: DeadwatchReport) => void
  /** Stops the clock, for a minimised window. Nothing is reported while paused. */
  paused?: boolean
  /** A scripted player in place of the person at the mouse. */
  bot?: DeadwatchBot | null
  /** Default true. */
  sound?: boolean
  /** Offer pointer lock on click. Off by default: on the desk the same mouse moves windows. */
  pointerLock?: boolean
  /** Runs the clock faster, for scripts. Default 1. */
  speed?: number
  /** Focus the game when it mounts. */
  autoFocus?: boolean
  /**
   * The desk's focus: the game takes the keyboard each time this turns true and gives it back when it turns false, so
   * the keys it keeps (Space, S, Shift, R) reach the pane the desk has focused instead.
   */
  focus?: boolean
  /** What covers the game (the desk's facecam), in the view's pixels, so its words keep clear; see DrawOpts. */
  cover?: Box | null
  /** Hands over each new match, for a part page or a script to read. */
  onMatch?: (s: DeadwatchState) => void
  /** Each frame's main-thread time in ms, stepping and drawing. */
  onFrame?: (ms: number) => void
}

const COVER_KEYS = new Set(['Space', 'KeyS', 'ShiftLeft', 'ShiftRight'])
/** Device pixels drawn at most: enough for a sharp picture, few enough to stay smooth beside the other panels. */
const PIXEL_BUDGET = 2.4e6

// The crosshair is the cursor, so the system one is hidden.
const WRAP_STYLE: CSSProperties = {
  position: 'relative',
  width: '100%',
  height: '100%',
  outline: 'none',
  cursor: 'none',
  userSelect: 'none',
  touchAction: 'none',
  overflow: 'hidden',
  background: '#1c1440',
}
const CANVAS_STYLE: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }

export function DeadwatchView(props: DeadwatchViewProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const propsRef = useRef(props)
  propsRef.current = props
  const vpRef = useRef<Viewport | null>(null)
  const input = useRef({
    aim: { x: 0, y: -40 },
    /** Clicks not yet stepped, each with where the crosshair was. */
    clicks: [] as { x: number; y: number }[],
    held: new Set<string>(),
    reload: false,
    /** T went down since the last step: a call-out, which is play (engine stillSec). */
    talk: false,
  })
  const soundRef = useRef(createSound())

  const { seed, matchSec = 90 } = props
  // A new seed or round length is a new match, unless the parent keeps the match.
  const own = useRef<DeadwatchSession | null>(null)
  if (!props.session && (own.current === null || own.current.match.seed !== seed || own.current.match.matchSec !== matchSec))
    own.current = createSession(seed, matchSec)
  const session = props.session ?? own.current!
  const runRef = useRef(session)
  runRef.current = session

  useEffect(() => {
    propsRef.current.onMatch?.(session.match)
  }, [session])

  useEffect(() => {
    const el = wrapRef.current
    if (props.focus) el?.focus({ preventScroll: true })
    else if (props.focus === false && el && document.activeElement === el) el.blur()
  }, [props.focus])

  useEffect(() => {
    const sound = soundRef.current
    const painter = createPainter()
    void document.fonts?.load(`900 20px "Archivo Variable"`)
    if (propsRef.current.autoFocus) wrapRef.current?.focus({ preventScroll: true })
    let raf = 0
    let last = performance.now()
    let acc = 0

    const focused = () => {
      if (propsRef.current.bot) return true
      return document.activeElement === wrapRef.current && document.hasFocus()
    }

    const personInput = (): DeadwatchInput => {
      const inp = input.current
      const click = inp.clicks.shift()
      const reload = inp.reload
      const talk = inp.talk
      inp.reload = false
      inp.talk = false
      return { aim: click ?? inp.aim, fire: click !== undefined, cover: inp.held.size > 0, reload, talk }
    }

    const stepOnce = () => {
      const p = propsRef.current
      const run = runRef.current
      const s = run.match
      const events = step(s, p.bot ? p.bot.input(s) : personInput())
      applyEvents(run.fx, s, events)
      const ticks = lockTicks(run.fx, s)
      const beat = countdown(run.fx, s)
      if (p.sound !== false) {
        sound.play(events, s)
        sound.ticks(ticks)
        if (beat !== null) sound.countdown(beat)
      }
      const f = focused()
      const due = s.t >= run.nextReportAt
      if (due || reportNow(s, run.prev, f)) {
        run.prev = makeReport(s, run.prev, f)
        if (due) run.nextReportAt += 1
        p.onReport?.(run.prev)
      }
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const t0 = performance.now()
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (rect.width * rect.height)))
      const pw = Math.round(rect.width * dpr)
      const ph = Math.round(rect.height * dpr)
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw
        canvas.height = ph
      }
      const vp = viewportFor(rect.width, rect.height, dpr)
      vpRef.current = vp

      const p = propsRef.current
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const speed = p.speed ?? 1
      if (!p.paused) acc += dt * speed
      const cap = Math.ceil(8 * speed)
      let n = 0
      while (acc >= DT && n < cap) {
        stepOnce()
        acc -= DT
        n++
      }
      if (n >= cap) acc = 0
      const s = runRef.current.match
      tickFx(runRef.current.fx, n * DT, s.t)
      const ctx = canvas.getContext('2d')
      if (ctx) painter.draw(ctx, s, runRef.current.fx, vp, { focused: focused(), scripted: !!p.bot, cover: p.cover })
      p.onFrame?.(performance.now() - t0)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      sound.dispose()
    }
  }, [])

  const aimAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    const vp = vpRef.current
    if (!canvas || !vp) return
    const rect = canvas.getBoundingClientRect()
    input.current.aim = toFrame(vp, clientX - rect.left, clientY - rect.top)
  }

  const nudgeAim = (dx: number, dy: number) => {
    const vp = vpRef.current
    if (!vp) return
    const a = input.current.aim
    const hx = vp.w / 2 / vp.k
    const hy = vp.h / 2 / vp.k
    const clamp = (v: number, h: number) => Math.max(-h, Math.min(h, v))
    input.current.aim = { x: clamp(a.x + dx / vp.k, hx), y: clamp(a.y + dy / vp.k, hy) }
  }

  const locked = () => document.pointerLockElement === wrapRef.current

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      aria-label="Deadwatch"
      style={WRAP_STYLE}
      onPointerMove={(e) => (locked() ? nudgeAim(e.movementX, e.movementY) : aimAt(e.clientX, e.clientY))}
      onPointerDown={(e) => {
        wrapRef.current?.focus({ preventScroll: true })
        soundRef.current.unlock()
        if (e.button !== 0) return
        // A refused lock (a sandboxed frame, a browser setting) just leaves the cursor free: lock is optional.
        if (propsRef.current.pointerLock && !locked()) wrapRef.current?.requestPointerLock()?.catch(() => {})
        if (!locked()) aimAt(e.clientX, e.clientY)
        input.current.clicks.push({ ...input.current.aim })
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        soundRef.current.unlock()
        // T is the desk's call-out (ui/keys.ts), and goes on to it; here it says the player is at the game.
        if (e.code === 'KeyT' && !e.shiftKey) input.current.talk = true
        if (COVER_KEYS.has(e.code)) input.current.held.add(e.code)
        else if (e.code === 'KeyR') input.current.reload = true
        else return
        // Deadwatch's own keys stop here; everything else (the face keys, Alt+digit) goes on to the desk.
        e.preventDefault()
        e.stopPropagation()
      }}
      onKeyUp={(e) => {
        if (COVER_KEYS.has(e.code)) input.current.held.delete(e.code)
      }}
      onBlur={() => input.current.held.clear()}
    >
      <canvas ref={canvasRef} style={CANVAS_STYLE} />
    </div>
  )
}
