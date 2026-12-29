import '@fontsource-variable/archivo/standard.css'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { painter } from './paint'
import { Pause } from './pause'
import { has } from './state'
import { Title, titled } from './title'
import { Words, type Box, type Overlay } from './words'
import type { Look, State } from './types'
import './over.css'

/** Ticks of dark between CAR GAME (1) and the title: nobody was meant to see that. */
const BLINK = 9

/**
 * The picture, in a box of any size, and what lies over it: the words, the title, the pause. Whoever holds the run
 * steps it in `frame` and hands the state back; `lit` is the button at the top: this climb can finish the game.
 */
export function RollView({ frame, lit = false, face = null, press, old, rests }: {
  frame: (now: number) => State
  lit?: boolean
  /** What lies over a corner of it, in CSS pixels of the box. */
  face?: Box | null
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
  const source = useRef({ frame, lit, face, rests })
  source.current = { frame, lit, face, rests }
  const [s, setState] = useState<State | null>(null)
  const [, setShown] = useState('')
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
    let over: { w: number; h: number; face: Look['face'] } | null = null
    let ready = false
    const paint = (now: number) => {
      if (ready && source.current.rests) {
        id = requestAnimationFrame(paint)
        return
      }
      // Sized just before it is drawn: a size set later in the frame wipes it, black for as long as its window moves.
      resize()
      const { clientWidth: w, clientHeight: h } = canvas
      const { lit, face } = source.current
      // With nobody in the chair he stays where he was: they may be back in a second, and what viewers ask stands there still.
      if (face) over = { w, h, face: { x: face.x / w, y: face.y / h, w: face.w / w, h: face.h / h } }
      else if (over?.w !== w || over.h !== h) over = null
      const look: Look = { lit, calm: calm.matches, px: h, face: over?.face }
      const s = source.current.frame(now)
      const shot = render.draw(s, look)
      if (shot) {
        ready = true
        const room = { w, h, face: face ?? null }
        words.current?.draw(s, shot, room)
        title.current?.draw(s, shot, room)
      }
      setState(s)
      const m = s.menu
      setShown(
        m?.kind === 'pause'
          ? `${m.pick} ${m.refused === undefined || m.age > m.refused + 30 ? m.refused : m.age}`
          : m
            ? `${m.kind} ${m.age < BLINK}`
            : `${titled(s)}`,
      )
      id = requestAnimationFrame(paint)
    }
    id = requestAnimationFrame(paint)
    return () => {
      cancelAnimationFrame(id)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      render.dispose()
    }
  }, [])
  return (
    <div className="roll-view">
      <canvas ref={ref} aria-label="Big Cheese" />
      <div hidden={!!s?.menu}>
        <Words ref={words} />
      </div>
      {s && titled(s) && <Title ref={title} press={press && (() => press('Enter'))} />}
      {s?.menu?.kind === 'title' && s.menu.age < BLINK && has(s, 'oldBuildOpens') && <div className="roll-blink" />}
      {s?.menu?.kind === 'pause' && <Pause s={s} press={press} />}
      {s?.menu?.kind === 'oldBuild' && <div className="roll-old">{old}</div>}
    </div>
  )
}
