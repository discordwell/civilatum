// The game in its box: takes A and D (or Left and Right) and Space while it has the focus, steps the engine at a steady
// rate, and draws it at whatever size the box is.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Out } from '../../ui/audio/synth'
import { botInput } from './bot'
import { step } from './engine'
import { makePicture } from './look/picture'
import { createSound } from './sound'
import { TICK } from './tuning'
import type { Moment, RollInput, RollState } from './types'

export interface RollViewProps {
  /** The run, kept by the parent and changed in place. */
  run: RollState
  /** Plays by itself: the bot, or anybody who answers a state with keys. */
  auto?: boolean | ((s: RollState) => RollInput)
  paused?: boolean
  speed?: number
  autoFocus?: boolean
  /** Where its sounds go; false for none, and its own audio when left out. */
  sound?: (() => Out | null) | false
  /** So many wheel radii from top to bottom, with the mouse in the middle: for a close look. */
  near?: number
  /** Shows the keys, each until it has been used. */
  hints?: boolean
  onMoments?: (m: readonly Moment[], s: RollState) => void
  /** Main-thread milliseconds of each drawn frame. */
  onFrame?: (ms: number) => void
}

/** Pixels drawn at most, and at least when the machine cannot keep up. */
const PIXELS = [1.8e6, 0.45e6] as const
const LEFT = new Set(['KeyA', 'ArrowLeft'])
const RIGHT = new Set(['KeyD', 'ArrowRight'])
/** Taps this long, held in all, and the hint has done its work. */
const TROTTED = 1.2
const HINTS: CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: '5%',
  display: 'flex',
  justifyContent: 'center',
  gap: '2.2em',
  pointerEvents: 'none',
  font: '700 clamp(11px, 2.6cqh, 19px) "Archivo Variable", system-ui, sans-serif',
  color: '#2b2433',
}
const HINT: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '.45em',
  padding: '.45em .8em .45em .5em',
  borderRadius: '.7em',
  background: 'rgba(255,250,238,.92)',
  boxShadow: '0 .15em .5em rgba(60,40,20,.28)',
  transition: 'opacity .35s, transform .35s',
}
const CAP: CSSProperties = {
  minWidth: '1.1em',
  padding: '.12em .5em .2em',
  borderRadius: '.35em',
  background: '#ffdd1c',
  boxShadow: 'inset 0 -.16em 0 rgba(120,80,0,.32)',
  textAlign: 'center',
}
const SIGN: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  display: 'none',
  textAlign: 'center',
  whiteSpace: 'pre',
  pointerEvents: 'none',
  color: '#3b3340',
  font: '800 10px/1 "Archivo Variable", system-ui, sans-serif',
  fontStretch: '88%',
}
const WRAP: CSSProperties = {
  position: 'relative',
  width: '100%',
  height: '100%',
  containerType: 'size',
  outline: 'none',
  overflow: 'hidden',
  background: '#bfe3f2',
  touchAction: 'none',
  userSelect: 'none',
}

export function RollView(props: RollViewProps) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const now = useRef(props)
  now.current = props
  const keys = useRef({ left: false, right: false, last: 0, jump: false })
  const [take, setTake] = useState(0)
  const [blind, setBlind] = useState(false)
  const sign = useRef<HTMLDivElement>(null)
  // What this player has done by hand: trotted for so long, and jumped.
  const did = useRef({ trot: 0, jump: false })
  const [known, setKnown] = useState({ trot: false, jump: false })

  useEffect(() => {
    const el = canvas.current!
    if (now.current.autoFocus) wrap.current?.focus({ preventScroll: true })
    const picture = makePicture(el)
    setBlind(picture === null)
    if (!picture) return
    const sound = createSound(now.current.sound || undefined)
    const lost = (e: Event): void => {
      e.preventDefault()
      setTake((n) => n + 1)
    }
    el.addEventListener('webglcontextlost', lost)
    const wake = (): void => sound.unlock()
    wrap.current?.addEventListener('keydown', wake)
    wrap.current?.addEventListener('pointerdown', wake)
    let [raf, last, owed] = [0, performance.now(), 0]
    let happened: Moment[] = []
    let [pixels, slow, seen] = [PIXELS[0] as number, 0, 0]
    let input: RollInput = { move: 0, jump: false }
    const frame = (t: number): void => {
      raf = requestAnimationFrame(frame)
      const began = performance.now()
      const p = now.current
      const dt = p.paused ? 0 : Math.min(0.1, (t - last) / 1000) * (p.speed ?? 1)
      // Two seconds in which every third frame is late: draw fewer pixels from now on.
      if (t - last < 90 && ++seen && t - last > 24) slow++
      if (seen >= 120) {
        if (slow > 40) pixels = Math.max(PIXELS[1], pixels * 0.7)
        seen = slow = 0
      }
      last = t
      owed += dt
      while (owed >= TICK) {
        owed -= TICK
        const k = keys.current
        // Both keys down: the one pressed last counts.
        const move = k.left && k.right ? k.last : (k.right ? 1 : 0) - (k.left ? 1 : 0)
        input = p.auto ? (p.auto === true ? botInput : p.auto)(p.run) : { move, jump: k.jump }
        if (!p.auto) {
          const d = did.current
          const before = d.trot
          if (move !== 0) d.trot += TICK
          if (before < TROTTED && d.trot >= TROTTED) setKnown((q) => ({ ...q, trot: true }))
        }
        const m = step(p.run, input)
        if (!p.auto && !did.current.jump && m.some((q) => q.kind === 'jump')) {
          did.current.jump = true
          setKnown((q) => ({ ...q, jump: true }))
        }
        if (!m.length && p.sound === false) continue
        happened.push(...m)
        if (p.sound !== false) sound.play(p.run, m)
        if (m.length) p.onMoments?.(m, p.run)
      }
      const r = el.getBoundingClientRect()
      if (r.width > 2 && r.height > 2) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixels / (r.width * r.height)))
        const [w, h] = [Math.round(r.width * dpr), Math.round(r.height * dpr)]
        if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
        const words = picture.draw(p.run, input, happened, dt, p.near)
        const board = sign.current!
        board.style.display = words ? 'block' : 'none'
        if (words) {
          const at = `translate(${words.x * r.width}px, ${words.y * r.height}px) rotate(${words.turn}rad)`
          board.style.transform = `${at} scale(${words.unit * r.height * 0.033}) translate(-50%, -50%)`
        }
        happened = []
      }
      p.onFrame?.(performance.now() - began)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('webglcontextlost', lost)
      wrap.current?.removeEventListener('keydown', wake)
      wrap.current?.removeEventListener('pointerdown', wake)
      picture.dispose()
      sound.dispose()
    }
  }, [take])

  const press = (code: string, down: boolean): boolean => {
    const k = keys.current
    if (LEFT.has(code)) Object.assign(k, { left: down, last: down ? -1 : k.last })
    else if (RIGHT.has(code)) Object.assign(k, { right: down, last: down ? 1 : k.last })
    else if (code === 'Space') k.jump = down
    else return false
    return true
  }
  return (
    <div
      ref={wrap}
      tabIndex={0}
      style={WRAP}
      onKeyDown={(e) => {
        if (!e.ctrlKey && !e.metaKey && !e.altKey && press(e.code, true)) e.preventDefault()
      }}
      onKeyUp={(e) => press(e.code, false)}
      onBlur={() => (keys.current = { left: false, right: false, last: 0, jump: false })}
      onPointerDown={() => wrap.current?.focus({ preventScroll: true })}
    >
      <canvas
        key={take}
        ref={canvas}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      />
      <div ref={sign} style={{ ...SIGN, transformOrigin: '0 0' }}>
        {'MOUSE IS\nMISSING'}
      </div>
      {props.hints && !props.auto && (
        <div style={HINTS}>
          <span style={{ ...HINT, opacity: known.trot ? 0 : 1, transform: known.trot ? 'translateY(.6em)' : 'none' }}>
            <b style={CAP}>A</b>
            <b style={CAP}>D</b> trot
          </span>
          <span style={{ ...HINT, opacity: known.jump ? 0 : 1, transform: known.jump ? 'translateY(.6em)' : 'none' }}>
            <b style={{ ...CAP, minWidth: '4em' }}>Space</b> hold, let go: jump
          </span>
        </div>
      )}
      {blind && (
        <p
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            margin: 0,
            font: '600 15px system-ui',
            color: '#26424d',
          }}
        >
          This browser cannot draw it.
        </p>
      )}
    </div>
  )
}
