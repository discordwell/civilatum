import '@fontsource-variable/archivo/standard.css'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useThrows } from '../world/breaks'
import { overFace } from './aside'
import { painter } from './paint'
import { Pause } from './pause'
import { has } from './state'
import { Title, titled } from './title'
import { asksOver, written, type Box, type Room } from './places'
import { Words, type Overlay } from './words'
import type { Look, Shot, State } from './types'
import './over.css'

/** Ticks of dark between CAR GAME (1) and the title: nobody was meant to see that. */
const BLINK = 9

/**
 * The picture, in a box of any size, and what lies over it: the words, the title, the pause. Whoever holds the run
 * steps it in `frame` and hands the state back; `lit` is the button at the top: this climb can finish the game.
 */
export function RollView({ frame, onShot, lit = false, face = null, faceNow = face, press, old, rests }: {
  frame: (now: number) => State
  /** What the eye saw, after each picture. */
  onShot?: (shot: Shot) => void
  lit?: boolean
  /** The corner that your face has, in CSS pixels of the box, also with nobody in the chair: the eye keeps out of it. */
  face?: Box | null
  /** Your face as it stands there now, grown under a light or not, or null: what is written keeps out of that. */
  faceNow?: Box | null
  /** The title or the pause was pressed with the pointer: the key that does the same (menu.ts menuKey). */
  press?: (key: string) => void
  /** CAR GAME (1), for oldBuildOpens. */
  old?: ReactNode
  /** Nobody looks: after its first picture it draws no more until this is false. */
  rests?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const words = useRef<Overlay>(null)
  const title = useRef<Overlay>(null)
  const source = useRef({ frame, onShot, lit, face, faceNow, rests })
  source.current = { frame, onShot, lit, face, faceNow, rests }
  const [s, setState] = useState<State | null>(null)
  const [, setShown] = useState('')
  const [over, setOver] = useState(false)
  const [far, setFar] = useState(false)
  const throws = useThrows()
  useEffect(() => {
    const canvas = ref.current!
    let render = painter(canvas)
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas
      const scale = Math.min(2, 1920 / w, 1160 / h)
      const width = Math.max(1, Math.round(w * scale))
      const height = Math.max(1, Math.round(h * scale))
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
    }
    const restored = () => {
      render = painter(canvas)
    }
    const lost = (e: Event) => e.preventDefault()
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let id = 0
    let ready = false
    const paint = throws((now: number) => {
      if (ready && source.current.rests) {
        id = requestAnimationFrame(paint)
        return
      }
      // Sized just before it is drawn: a size set later in the frame wipes it, black for as long as its window moves.
      resize()
      const { clientWidth: w, clientHeight: h } = canvas
      const { lit, face, faceNow } = source.current
      const corner = face ? { x: face.x / w, y: face.y / h, w: face.w / w, h: face.h / h } : undefined
      const look: Look = { lit, calm: calm.matches, px: h, face: corner }
      const s = source.current.frame(now)
      const shot = render.draw(s, look)
      if (shot) {
        ready = true
        source.current.onShot?.(shot)
        setFar(shot.far > 0.5)
        const head = faceNow ?? face
        const room: Room = { w, h, face: faceNow, asks: head && asksOver(head), written: () => written(canvas) }
        words.current?.draw(s, shot, room, look)
        title.current?.draw(s, shot, room, look)
      }
      setState(s)
      setOver(overFace(look))
      const m = s.menu
      setShown(
        m?.kind === 'pause'
          ? `${m.pick} ${m.refused === undefined || m.age > m.refused + 30 ? m.refused : m.age}`
          : m
            ? `${m.kind} ${m.age < BLINK}`
            : `${titled(s)}`,
      )
      id = requestAnimationFrame(paint)
    })
    id = requestAnimationFrame(paint)
    return () => {
      cancelAnimationFrame(id)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      render.dispose()
    }
  }, [])
  return (
    <div className={`roll-view${over ? ' over' : ''}${far ? ' far' : ''}`}>
      <canvas ref={ref} aria-label="Big Cheese" />
      <div hidden={!!s?.menu}>
        <Words ref={words} />
      </div>
      {s && titled(s) && <Title ref={title} press={press && (() => press('Enter'))} />}
      {s?.menu?.kind === 'title' && s.menu.age < BLINK && has(s, 'oldBuildOpens') && <div className="roll-blink" />}
      {s?.menu?.kind === 'pause' && <Pause s={s} face={faceNow ?? face} press={press} />}
      {s?.menu?.kind === 'oldBuild' && <div className="roll-old">{old}</div>}
    </div>
  )
}
