import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Sink } from '../deadwatch/ending/mesh'
import { painter as paint } from './draw'
import { lens } from './land/lens'
import { live } from './land/stage'
import type { Eye, Look, Shot, State, World } from './types'
import './over.css'
import './games/lastExit/over.css'
import './isle/isle.css'
import './games/coneRally/over.css'

/** What a script on the page may ask of the picture. */
export interface Lever {
  /** One picture, in the next frame. */
  draw(): void
  cost(): { triangles: number; ms: number }
}

/**
 * The world in a box of any size. Whoever holds the run steps it in `frame` and hands the state back; `eye` says where one
 * looks from. What lies over the picture is drawn by `children`, with the state and the shot it was drawn from.
 */
export function WorldView({ world, frame, eye, look = {}, more, him, still = false, lever, children }: {
  world: World
  frame: (now: number) => State
  eye: (w: World, s: State, wide: number) => Eye
  /** A game says it anew for each picture. */
  look?: Look | ((s: State, wide: number) => Look)
  /** What the game that is played here draws itself (Game.draw). */
  more?: (sink: Sink, s: State, shot: Shot) => void
  /** And how it draws him, if not as hero/ does (Game.hero). */
  him?: (sink: Sink, s: State, shot: Shot) => void
  /** Nothing moves but when a script says so. */
  still?: boolean
  lever?: { current: Lever | null }
  children?: (s: State, shot: Shot) => ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const now = useRef({ frame, eye, look, more, him, still })
  now.current = { frame, eye, look, more, him, still }
  const [shown, show] = useState<{ s: State; shot: Shot } | null>(null)
  useEffect(() => {
    const holder = box.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const sink = new Sink()
    const styleOf = () => { const { look } = now.current; return typeof look === 'function' ? undefined : look.style }
    let canvas = document.createElement('canvas')
    let painter = paint(canvas)
    // Strokes and maps are made bit by bit before the first picture.
    let warming: Generator<void> | null = painter.warm(world, styleOf())
    let id = 0
    let [asked, last] = [false, 0]
    let over: Shot | null = null
    const start = () => {
      canvas.addEventListener('webglcontextlost', lost)
      holder.prepend(canvas)
    }
    // The graphics card forgets a canvas now and then. A new one is quicker than waiting for the old one to come back.
    const lost = () => {
      const old = canvas
      canvas = document.createElement('canvas')
      painter = paint(canvas)
      warming = painter.warm(world, styleOf())
      start()
      old.remove()
    }
    const draw = (time: number): Shot | null => {
      const { clientWidth: w, clientHeight: h } = holder
      if (!w || !h) return null
      // Sized just before it is drawn: a size set later in the frame wipes it.
      const scale = Math.min(now.current.still ? 2 : Math.max(1, devicePixelRatio), 2, 2108 / w)
      const [width, height] = [Math.round(w * scale), Math.round(h * scale)]
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      const { frame, eye, look, more, him } = now.current
      const s = frame(time)
      // A place has laid its own picture over all of it (places/heap: the climb).
      if (over && world.map.places.some((p) => p.covers?.(s))) {
        show({ s, shot: over })
        return over
      }
      const from = eye(world, s, w / h)
      const hero = live(sink, world, s, lens(from, w, h), more, him)
      const seen = typeof look === 'function' ? look(s, w) : look
      const shot = painter.draw(world, s, from, sink, hero, { ...seen, style: s.style ?? seen.style, calm: seen.calm ?? calm.matches })
      if (shot) show({ s, shot: (over = shot) })
      return shot
    }
    const loop = (time: number) => {
      const until = performance.now() + 10
      while (warming && performance.now() < until) if (warming.next().done) warming = null
      if (warming) {
        id = requestAnimationFrame(loop)
        return
      }
      // Standing still, ten a second are enough: a photographer (tools/play) may have missed the first.
      if (!now.current.still || asked || time - last > 90) {
        draw(time)
        last = time
        asked = false
      }
      id = requestAnimationFrame(loop)
    }
    start()
    if (lever) lever.current = { draw: () => { asked = true }, cost: () => ({ ...painter.cost }) }
    id = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(id)
      canvas.removeEventListener('webglcontextlost', lost)
      painter.dispose()
      canvas.remove()
      if (lever) lever.current = null
    }
  }, [world, lever])
  return <div className="world-view" ref={box}>
    {shown && <Suspense fallback={null}>
      {world.map.places.map(({ id, Over }) => Over && <Over key={id} s={shown.s} w={world} shot={shown.shot} look={typeof look === 'function' ? look(shown.s, shown.shot.w) : look} />)}
    </Suspense>}
    {shown && children?.(shown.s, shown.shot)}
  </div>
}
