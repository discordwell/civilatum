import { useEffect, useRef } from 'react'
import { painter } from './paint'
import type { Look, Shot, State } from './types'

/**
 * The picture, in a box of any size. Whoever holds the run steps it in `frame` and hands the state back; `lit` is the button
 * at the top: this climb can finish the game.
 */
export function RollView({ frame, lit = false, face = null, onShot }: {
  frame: (now: number) => State
  lit?: boolean
  /** What lies over a corner of it, in CSS pixels of the box. */
  face?: { x: number; y: number; w: number; h: number } | null
  /** After each frame: what the eye saw, to lay words over the picture (camera.ts onPicture). */
  onShot?: (s: State, shot: Shot) => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const source = useRef({ frame, lit, face, onShot })
  source.current = { frame, lit, face, onShot }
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
    const restored = () => { render = painter(canvas) }
    const lost = (e: Event) => e.preventDefault()
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let id = 0
    let over: { w: number; h: number; face: Look['face'] } | null = null
    const paint = (now: number) => {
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
      if (shot) source.current.onShot?.(s, shot)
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
  return <canvas ref={ref} style={{ display: 'block', width: '100%', height: '100%' }} aria-label="Big Cheese" />
}
