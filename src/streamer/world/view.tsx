import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Sink } from '../deadwatch/ending/mesh'
import { useThrows } from './breaks'
import { painter as paint } from './draw'
import { besides } from './land/beside'
import { lens } from './land/lens'
import { live } from './land/stage'
import { ears } from './noise'
import type { Out } from '../../ui/audio/synth'
import type { Eye, Look, Shot, Sounds, State, World } from './types'
import './games/lastExit/over.css'
import './games/coneRally/over.css'
import './over.css'
import './isle/isle.css'
import './places/plate/opening.css'

/** What a script on the page may ask of the picture. */
export interface Lever {
  /** One picture, in the next frame. */
  draw(): void
  cost(): { triangles: number; ms: number }
}

/** `wide` is how wide the box is, in CSS pixels: a mirror wants to know. */
type LookOf = Look | ((s: State, wide: number) => Look)
const lookOf = (look: LookOf, s: State, wide: number): Look => (typeof look === 'function' ? look(s, wide) : look)

/** A canvas with all of a map on the graphics card. */
interface Easel { world: World; canvas: HTMLCanvasElement; painter: ReturnType<typeof paint> }
/** One that was just put down. Who shows the same map in the next moment goes on with it, and nobody waits: from the game in the window to
 * the show that is made of it (launch/island). */
let parked: (Easel & { timer: number }) | null = null
const PARKS = 1500
/** Milliseconds of each picture for an island that grows. */
const SPARE = 4
function park(e: Easel): void {
  drop()
  parked = { ...e, timer: window.setTimeout(drop, PARKS) }
}
function drop(): void {
  if (!parked) return
  window.clearTimeout(parked.timer)
  parked.painter.dispose()
  parked = null
}
function taken(world: World): Easel | null {
  if (parked?.world !== world) return null
  const { timer, ...e } = parked
  window.clearTimeout(timer)
  parked = null
  return e
}

/**
 * The world in a box of any size. Whoever holds the run steps it in `frame` and hands the state back; `eye` says where one
 * looks from. What lies over the picture is drawn by `children`, with the state and the shot it was drawn from.
 */
export function WorldView({ world, next, grown, frame, eye, look = {}, more, him, sound, talking = false, hear, drawn, still = false, hurry = false, lever, children }: {
  /** Another one begins a new picture; the same island with more on it (land/build.ts `grown`) goes on in this one. */
  world: World
  /** That island, to be made ready while this one is shown; and it is, and may be handed in as `world`. */
  next?: World | null
  grown?: () => void
  frame: (now: number) => State
  eye: (w: World, s: State, wide: number) => Eye
  look?: LookOf
  /** What the game that is played here draws itself (Game.draw). */
  more?: (sink: Sink, s: State, shot: Shot) => void
  /** And how it draws him, if not as hero/ does (Game.hero). */
  him?: (sink: Sink, s: State, shot: Shot) => void
  /** Where it is heard: the desk's gameOut. Null while nobody is to hear it, on autopilot and off the air. */
  sound?: () => Out | null
  /** The streamer talks: the music makes room. */
  talking?: boolean
  /** What the game that is played here wants of the ears (Game.hear). */
  hear?: (s: State) => Sounds | null | undefined
  /** The picture stands, and can be copied until this frame ends. */
  drawn?: (canvas: HTMLCanvasElement) => void
  /** Nothing moves but when a script says so. */
  still?: boolean
  /** Nothing else is on the page that wants to move until the first picture is there: all of the time goes into that. */
  hurry?: boolean
  lever?: { current: Lever | null }
  children?: (s: State, shot: Shot, look: Look) => ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const now = useRef({ world, next, grown, frame, eye, look, more, him, sound, talking, hear, drawn, still, hurry })
  now.current = { world, next, grown, frame, eye, look, more, him, sound, talking, hear, drawn, still, hurry }
  const [shown, show] = useState<{ s: State; shot: Shot } | null>(null)
  const throws = useThrows()
  useEffect(() => {
    const holder = box.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const sink = new Sink()
    const ear = ears()
    const beside = besides()
    const was = taken(now.current.world)
    let canvas = was?.canvas ?? document.createElement('canvas')
    let painter = was?.painter ?? paint(canvas)
    // Strokes and maps are made bit by bit before the first picture.
    let warming: Generator<void> | null = was ? null : painter.warm(now.current.world, typeof now.current.look === 'function' ? undefined : now.current.look.style)
    let growing: { w: World; work: Generator<void> } | null = null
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
      warming = painter.warm(now.current.world, typeof now.current.look === 'function' ? undefined : now.current.look.style)
      growing = null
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
      const { world, frame, eye, more, him } = now.current
      const s = frame(time)
      const look = lookOf(now.current.look, s, w)
      // A place has laid its own picture over all of it (places/heap: the climb).
      if (over && world.map.places.some((p) => p.covers?.(s))) {
        ear.listen(s, world, null)
        show({ s, shot: over })
        return over
      }
      const from = beside(eye(world, s, w / h), s, look, w, h)
      const { sound, talking, hear } = now.current
      const here = world.map.places.find((p) => p.id === s.place)?.hear?.(s)
      ear.listen(s, world, sound?.() ?? null, { ...look, style: s.style ?? look.style, eye: from, talking, ...hear?.(s), ...here })
      const hero = live(sink, world, s, lens(from, w, h), more, him, look.style, !!look.inset)
      const shot = painter.draw(world, s, from, sink, hero, { ...look, style: s.style ?? look.style, calm: look.calm ?? calm.matches })
      if (shot) now.current.drawn?.(canvas)
      if (shot) show({ s, shot: (over = shot) })
      return shot
    }
    const loop = throws((time: number) => {
      const until = performance.now() + (now.current.hurry ? 70 : 10)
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
      grow()
      id = requestAnimationFrame(loop)
    })
    /** A little in every picture, and never so much that one sees it. */
    const grow = (): void => {
      const { next, grown } = now.current
      if (!next || next === now.current.world) return
      if (growing?.w !== next) growing = { w: next, work: painter.grow(next) }
      const until = performance.now() + SPARE
      while (performance.now() < until) if (growing.work.next().done) return grown?.()
    }
    start()
    if (lever) lever.current = { draw: () => { asked = true }, cost: () => ({ ...painter.cost }) }
    id = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(id)
      ear.close()
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.remove()
      if (warming) painter.dispose()
      else park({ world: now.current.world, canvas, painter })
      if (lever) lever.current = null
    }
    // The same land: it is the same island.
  }, [world.land, lever])
  const seen = shown && lookOf(look, shown.s, shown.shot.w)
  return <div className="world-view" ref={box}>
    {shown && seen && <Suspense fallback={null}>
      {world.map.places.map(({ id, Over }) => Over && <Over key={id} s={shown.s} w={world} shot={shown.shot} look={seen} sound={sound} talking={talking} />)}
    </Suspense>}
    {shown && seen && children?.(shown.s, shown.shot, seen)}
  </div>
}
