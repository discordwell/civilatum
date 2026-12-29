// Deadwatch's view: it takes the mouse and the keys while it has the focus, steps the engine at a fixed rate whatever
// the display does, has a look draw it (look.ts), and reports to its parent about once a second.
//
// Controls: W A S D walk, Shift runs, the mouse turns the view, the left button fires, R reloads, Q swaps guns, [ and ]
// set the mouse's speed. With no mouse: the arrow keys turn and look, and Space fires. A click takes the mouse (pointer
// lock; that click does not fire), Esc gives it back, and so does the desk taking the focus away, which has it back with
// the focus. T (the desk's call-out) counts as play and goes on to the desk, as every key does that is not the shooter's.
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import '@fontsource-variable/archivo/wdth.css'
import { AWAY, DT, EYE, MATCH, createDeadwatch, downsLeft, lastRound, step, takeUp } from './engine'
import type { DeadwatchEvent, DeadwatchInput, DeadwatchState, Opener } from './engine'
import type { EndingPicture } from './ending/ending'
import { makeEnding } from './ending/picture'
import { makeReport, reportNow } from './report'
import type { DeadwatchReport } from './report'
import { Controls } from './controls'
import { createHudMemory, hear, hudOf } from './hud'
import type { Box, HudMemory } from './hud'
import { fovFor } from './look'
import type { Eye, Look } from './look'
import { DEFAULT_LOOK, LOOKS, lookFromUrl } from './looks'
import type { LookId } from './looks'
import { createSound } from './sound'
import { SLIP_SEC } from './swim'
import type { Out } from '../../ui/audio/synth'

/**
 * A match and where its reporting stands. The view makes its own from `seed`; a parent that must keep the match while
 * the view is gone (the desk, while the window is minimised) makes one with createSession and passes it, and the view
 * carries on from it when it mounts again.
 */
export interface DeadwatchSession {
  match: DeadwatchState
  /** The last report sent, so the next one counts only what happened since. */
  prev: DeadwatchReport | null
  nextReportAt: number
  hud: HudMemory
  /**
   * The player aims with the mouse: a click took it and he has not given it back. It is taken again whenever the keys come
   * back to the match, in this view or in the next one. Known from the taking on: a view that is going has lost it already.
   */
  mouse: boolean
  /** The match's second at which his hands left it, null while they are on it; off the stream it stands still. And when the dead last made room for him. */
  leftAt: number | null
  roomAt: number
}

export function createSession(seed: number, streak = 0, opens?: Opener): DeadwatchSession {
  return { match: createDeadwatch({ seed, streak, opens }), prev: null, nextReportAt: 1, hud: createHudMemory(), mouse: false, leftAt: null, roomAt: -99 }
}

/** A scripted player: it answers a match with an input, as a person's hands do. */
export interface Scripted {
  input(s: DeadwatchState): DeadwatchInput
}

export interface DeadwatchViewProps {
  seed: number
  /** A match kept by the parent; it overrides `seed`. */
  session?: DeadwatchSession
  /** The match has just been drawn; the picture can be copied until this frame ends. */
  onDrawn?: (canvas: HTMLCanvasElement) => void
  /** About once a second of play: what happened since the last report. */
  onReport?: (r: DeadwatchReport) => void
  /** Stops the clock, for a paused stream. Nothing is reported while paused, and the mouse is given back. */
  paused?: boolean
  /** Stops the clock as `paused` does, for a moment the player is not to blame for: the HUD asks for no click. */
  held?: boolean
  /** He types over his face: every key goes on to the desk, and the mouse is free until he is done. */
  types?: boolean
  /** The match waits for that, and for his hands after it: the clock stands still as for `held`, and the dead listen (look.ts waits). */
  waits?: boolean
  /** A scripted player in place of the person at the mouse. */
  bot?: Scripted | null
  /** Where its sounds go: the desk's games bus (ui/audio gameOut), false for none; its own audio when left out. */
  sound?: (() => Out | null) | false
  /** Runs the clock faster, for scripts. Default 1. */
  speed?: number
  /** Stops the match at this engine second, for a photograph: the picture stays up and still. */
  until?: number
  /** Focus the game when it mounts. */
  autoFocus?: boolean
  /**
   * The desk's focus: the game takes the keyboard each time this turns true, with the mouse if the player aims with it
   * (DeadwatchSession.mouse), and gives both back when it turns false.
   */
  focus?: boolean
  /** What covers the game (the desk's facecam), in the view's layout pixels, so its words keep clear. */
  cover?: Box | null
  /** Which look draws it; the page's ?look= when left out. */
  look?: LookId
  /** How fast the mouse turns the view (controls.ts MOUSE_SPEED), kept by the parent. */
  mouseSpeed?: number
  onMouseSpeed?: (speed: number) => void
  /** Shift is held to run: until it is let go it is no part of a chord of the desk's. */
  onRun?: () => void
  /** Hands over each new match, for a part page or a script to read. */
  onMatch?: (s: DeadwatchState) => void
  /** Each drawn frame's main-thread time in ms, stepping and drawing. */
  onFrame?: (ms: number) => void
}

/** Device pixels drawn at most: enough for a sharp picture, few enough to stay smooth beside the other panels. */
const PIXEL_BUDGET = 2.4e6
/** Seconds the dead take to stop and turn to him, and to remember what they came for. */
const LISTEN_SEC = { to: 0.4, back: 0.3 }
/** Esc is the browser's own way out of a taken mouse: one that arrives this soon after is that press, not a pause. */
const ESC_MS = 250

const WRAP_STYLE: CSSProperties = {
  position: 'relative',
  width: '100%',
  height: '100%',
  outline: 'none',
  userSelect: 'none',
  touchAction: 'none',
  overflow: 'hidden',
  background: '#06080a',
}
const CANVAS_STYLE: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }

const NO_PICTURE_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'grid',
  placeItems: 'center',
  padding: 24,
  textAlign: 'center',
  font: '700 16px "Archivo Variable", system-ui, sans-serif',
  color: '#f3ead9',
}

const lerp = (a: number, b: number, u: number): number => a + (b - a) * u

export function DeadwatchView(props: DeadwatchViewProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLCanvasElement>(null)
  const hudRef = useRef<HTMLCanvasElement>(null)
  const endingRef = useRef<HTMLCanvasElement>(null)
  const wordsRef = useRef<HTMLCanvasElement>(null)
  const propsRef = useRef(props)
  propsRef.current = props
  const controls = useRef(new Controls())
  const soundRef = useRef(createSound(props.sound || undefined))
  /** When the mouse was taken, by the page's clock; null while it is not. */
  const lockedAt = useRef<number | null>(null)
  const unlockedAt = useRef(-1e9)
  /** The browser would not give the mouse: it turns the view by moving over the window, and each click asks again. */
  const loose = useRef(false)
  /** This view is new: the match was off the stream until now. */
  const cameBack = useRef(true)
  /** Counts the times the GPU took the picture away: each makes new canvases and a new look. */
  const [canvasNo, setCanvasNo] = useState(0)
  const [noPicture, setNoPicture] = useState(false)

  const { seed } = props
  const own = useRef<DeadwatchSession | null>(null)
  if (!props.session && own.current?.match.seed !== seed) own.current = createSession(seed)
  const session = props.session ?? own.current!
  const runRef = useRef(session)
  runRef.current = session
  // Both looks paint the depot, and the one players get paints the rest.
  const lookId = session.match.opens.ground === 'depot' ? (props.look ?? lookFromUrl(typeof location === 'undefined' ? '' : location.search)) : DEFAULT_LOOK
  if (props.mouseSpeed !== undefined) controls.current.speed = props.mouseSpeed

  const locked = (): boolean => wrapRef.current !== null && document.pointerLockElement === wrapRef.current
  /** The page's keys reach the view. */
  const hasKeys = (): boolean => wrapRef.current !== null && document.activeElement === wrapRef.current && document.hasFocus()
  const takeMouse = (): void => {
    const asked = wrapRef.current?.requestPointerLock?.() as Promise<void> | undefined
    if (asked === undefined) return
    asked.then(
      () => (loose.current = false),
      () => (loose.current = true),
    )
  }
  const freeMouse = (): void => {
    if (locked()) document.exitPointerLock()
    loose.current = false
    controls.current.freeMouse()
  }
  const giveMouse = (): void => {
    freeMouse()
    controls.current.letGo()
  }

  useEffect(() => {
    propsRef.current.onMatch?.(session.match)
  }, [session])

  useEffect(() => {
    const el = wrapRef.current
    if (!el || props.focus === undefined) return
    const { match } = session
    if (props.focus) {
      el.focus({ preventScroll: true })
      if (session.mouse) takeMouse()
      const away = session.leftAt !== null && (cameBack.current || match.t - session.leftAt >= AWAY.sec)
      if (away && match.t - session.roomAt >= AWAY.gap) {
        session.roomAt = match.t
        takeUp(match)
      }
      session.leftAt = null
    } else {
      giveMouse()
      if (document.activeElement === el) el.blur()
      session.leftAt ??= match.t
    }
    cameBack.current = false
  }, [props.focus])
  // Taken off the stream it is gone from here, and stands still until it is back.
  useEffect(() => () => void (session.leftAt ??= session.match.t), [session])

  useEffect(() => {
    if (props.paused) return giveMouse()
    // Behind the pause card the desk is inert (ui/App.tsx), and that takes the keyboard from whoever has it. Regression (2026-12-29): Esc and Esc again, and W did
    // nothing in a match that ran on.
    if (props.focus) wrapRef.current?.focus({ preventScroll: true })
  }, [props.paused])

  const { types = false } = props
  const typed = useRef(types)
  useEffect(() => {
    if (types === typed.current) return
    typed.current = types
    if (types) {
      if (props.sound !== false) soundRef.current.hm(session.match)
      // The match says how it stands before it waits: a wave cleared this second was still one of the dead listening, to chat.
      props.onReport?.((session.prev = makeReport(session.match, session.prev, hasKeys())))
      return freeMouse()
    }
    if (props.focus && session.mouse) takeMouse()
    // What the stream was told of the play is as old as his line is long.
    session.nextReportAt = Math.min(session.nextReportAt, session.match.t)
  }, [types])

  useEffect(() => {
    const onLock = (): void => {
      if (locked()) {
        lockedAt.current = performance.now()
        runRef.current.mouse = true
        runRef.current.hud.moused = true
        // The desk took the keys, or paused, while the browser was still handing the mouse over.
        const { focus, paused, types: typing } = propsRef.current
        if (focus === false || paused) giveMouse()
        else if (typing) freeMouse()
      } else if (lockedAt.current !== null) {
        lockedAt.current = null
        unlockedAt.current = performance.now()
        if (propsRef.current.types) return controls.current.freeMouse()
        controls.current.letGo()
        // With the keys still here it was the player who gave it back, or a pause.
        if (hasKeys()) runRef.current.mouse = false
      }
    }
    document.addEventListener('pointerlockchange', onLock)
    return () => {
      document.removeEventListener('pointerlockchange', onLock)
      giveMouse()
    }
  }, [])

  useEffect(() => {
    const scene = sceneRef.current
    const hudCanvas = hudRef.current
    const endingScene = endingRef.current
    const endingWords = wordsRef.current
    if (!scene || !hudCanvas || !endingScene || !endingWords) return
    void document.fonts?.load(`900 20px "Archivo Variable"`)
    if (propsRef.current.autoFocus) wrapRef.current?.focus({ preventScroll: true })
    const look: Look | null = LOOKS[lookId]({ scene, hud: hudCanvas })
    setNoPicture(look === null)
    const onLost = (e: Event): void => {
      e.preventDefault()
      setCanvasNo((n) => n + 1)
    }
    scene.addEventListener('webglcontextlost', onLost)
    endingScene.addEventListener('webglcontextlost', onLost)
    /** Made once an ending may be near, so it does not catch on its first frame; undefined till then. */
    let ending: EndingPicture | null | undefined
    const sound = soundRef.current
    let raf = 0
    let last = performance.now()
    let acc = 0
    let drawnAt = -1
    const waits = { u: 0, sec: 0 }
    /** What the last picture was of, when nothing in it moves: a paused match, or a page that has lost the focus. */
    let still = ''
    let events: DeadwatchEvent[] = []

    const focused = (): boolean => !!propsRef.current.bot || hasKeys()

    const stepOnce = (): void => {
      const p = propsRef.current
      const run = runRef.current
      const s = run.match
      const happened = step(s, p.bot ? p.bot.input(s) : controls.current.next())
      hear(run.hud, s, happened)
      if (p.sound !== false) sound.play(happened, s)
      events.push(...happened)
      const f = focused()
      const due = s.t >= run.nextReportAt
      if (due || reportNow(s, run.prev, f)) {
        run.prev = makeReport(s, run.prev, f)
        if (due) run.nextReportAt += 1
        p.onReport?.(run.prev)
      }
    }

    const draw = (): void => {
      const p = propsRef.current
      const rect = scene.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2 || !look) return
      // Paused, or the browser's window behind another: one picture, and no more until something changes.
      const resting = p.paused || !(p.bot || document.hasFocus())
      const pose = resting ? [rect.width, rect.height, focused(), p.cover?.x, p.cover?.y, p.cover?.w].join() : ''
      if (resting && pose === still) return
      still = pose
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (rect.width * rect.height)))
      const pw = Math.round(rect.width * dpr)
      const ph = Math.round(rect.height * dpr)
      for (const c of [scene, hudCanvas, endingScene, endingWords])
        if (c.width !== pw || c.height !== ph) {
          c.width = pw
          c.height = ph
        }
      const { match: s, hud } = runRef.current
      if (ending === undefined && (s.ending || s.round === lastRound(s) || downsLeft(s) === 1)) {
        try {
          ending = makeEnding({ scene: endingScene, words: endingWords })
        } catch (e) {
          // A match goes on without its ending.
          console.error('Deadwatch: no picture for the ending', e)
          ending = null
        }
      }
      endingScene.style.display = endingWords.style.display = s.ending ? 'block' : 'none'
      const alpha = Math.min(1, acc / DT)
      const pl = s.player
      const ahead = p.bot ? { yaw: 0, pitch: 0 } : controls.current.ahead()
      const now = s.t + (alpha - 1) * DT
      const eye: Eye = {
        x: lerp(pl.px, pl.x, alpha),
        y: EYE,
        z: lerp(pl.pz, pl.z, alpha),
        yaw: pl.yaw + ahead.yaw,
        pitch: Math.max(-1.45, Math.min(1.45, pl.pitch + ahead.pitch)),
        roll: s.pool ? 0.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, (now - s.pool.slipAt) / SLIP_SEC)) ** 0.6) : 0,
        fovY: fovFor(rect.width, rect.height, s.ground),
      }
      // The desk is drawn on a board scaled to the page: the facecam's box is in the board's pixels, the picture in the
      // page's.
      const k = rect.width / (wrapRef.current?.offsetWidth || rect.width)
      const cover = p.cover ? { x: p.cover.x * k, y: p.cover.y * k, w: p.cover.w * k, h: p.cover.h * k } : null
      if (s.ending) {
        const { won, streak, sec } = s.ending
        ending?.draw({ won, streak, ground: s.ground, sec: Math.min(MATCH.endingSec, sec + alpha * DT), w: rect.width, h: rect.height, dpr, cover })
        return
      }
      const hands = { focused: focused(), held: !!p.held || !!p.waits, locked: locked(), scripted: !!p.bot, mouseSpeed: controls.current.speed, cover }
      look.draw({
        ...{ s, events, alpha, now, dt: drawnAt < 0 ? 0 : Math.max(0, s.t - drawnAt), eye },
        ...{ w: rect.width, h: rect.height, dpr, hud: hudOf(s, hud, hands, now), waits: waits.u > 0 ? waits : null },
      })
      p.onDrawn?.(scene)
      drawnAt = s.t
      events = []
    }

    const frame = (now: number): void => {
      raf = requestAnimationFrame(frame)
      const t0 = performance.now()
      const p = propsRef.current
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const speed = p.speed ?? 1
      waits.u = Math.max(0, Math.min(1, waits.u + (p.waits ? dt / LISTEN_SEC.to : -dt / LISTEN_SEC.back)))
      waits.sec += dt
      if (!p.paused && !p.held && !p.waits) acc += dt * speed
      const cap = Math.ceil(8 * speed)
      const until = p.until ?? Infinity
      let n = 0
      if (runRef.current.match.t >= until) acc = 0
      while (acc >= DT && n < cap && runRef.current.match.t < until) {
        stepOnce()
        acc -= DT
        n++
      }
      if (n >= cap) acc = 0
      draw()
      p.onFrame?.(performance.now() - t0)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      scene.removeEventListener('webglcontextlost', onLost)
      endingScene.removeEventListener('webglcontextlost', onLost)
      look?.dispose()
      ending?.dispose()
    }
  }, [lookId, canvasNo])

  useEffect(() => () => soundRef.current.dispose(), [])

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      aria-label="Deadwatch"
      data-look={lookId}
      style={WRAP_STYLE}
      onPointerMove={(e) => {
        if (locked() || loose.current) controls.current.mouseMoved(e.movementX, e.movementY)
      }}
      onPointerDown={(e) => {
        wrapRef.current?.focus({ preventScroll: true })
        soundRef.current.unlock()
        if (e.button !== 0 || types) return
        // While the match stands still a click takes the mouse and saves up no shot.
        const { held, waits, paused } = propsRef.current
        if (!held && !waits && (locked() || (loose.current && !paused))) controls.current.buttonDown()
        if (!locked() && !paused) takeMouse()
      }}
      onPointerUp={(e) => {
        if (e.button === 0) controls.current.buttonUp()
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (types) return controls.current.typed(e.code)
        soundRef.current.unlock()
        if (e.code === 'Escape') {
          if (!locked() && performance.now() - unlockedAt.current > ESC_MS) return
          runRef.current.mouse = false // not only when the browser says so: the match may be off the stream by then
          giveMouse()
        } else if (e.code === 'KeyT') {
          controls.current.calledOut()
          return
        } else if (!((propsRef.current.held || propsRef.current.waits) && e.code === 'Space')) {
          // No shot is saved up while the match stands still.
          const speed = controls.current.speed
          if (!controls.current.keyDown(e.code, e.repeat)) return
          if (controls.current.running) propsRef.current.onRun?.()
          if (controls.current.speed !== speed) propsRef.current.onMouseSpeed?.(controls.current.speed)
        }
        // The shooter's own keys stop here; everything else (the face keys, Option and a digit) goes on to the desk.
        e.preventDefault()
        e.stopPropagation()
      }}
      onKeyUp={(e) => controls.current.keyUp(e.code)}
      onBlur={giveMouse}
    >
      <canvas key={`${lookId}${canvasNo}s`} ref={sceneRef} style={CANVAS_STYLE} />
      <canvas key={`${lookId}${canvasNo}h`} ref={hudRef} style={CANVAS_STYLE} />
      <canvas key={`${lookId}${canvasNo}e`} ref={endingRef} style={CANVAS_STYLE} />
      <canvas key={`${lookId}${canvasNo}w`} ref={wordsRef} style={CANVAS_STYLE} />
      {noPicture && <div style={NO_PICTURE_STYLE}>This browser cannot draw Deadwatch: it needs WebGL 2.</div>}
    </div>
  )
}
