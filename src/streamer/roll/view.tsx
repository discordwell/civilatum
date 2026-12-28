import { useEffect, useRef } from 'react'
import { painter } from './paint'
import type { State } from './engine'

/** The desk can supply the simulation, the clock and the input independently. */
export function RollView({ frame }: { frame: (now: number) => State }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const source = useRef(frame)
  source.current = frame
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
    let id = 0
    const paint = (now: number) => {
      // Sized just before it is drawn: a size set later in the frame wipes it, black for as long as its window moves.
      resize()
      render.draw(source.current(now))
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
