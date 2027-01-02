import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Sink } from '../deadwatch/ending/mesh'
import { between } from './between'
import { useThrows } from './breaks'
import { beats, painter as paint, steps } from './draw'
import { besides } from './land/beside'
import { lens } from './land/lens'
import { Moving } from './land/kept'
import { live } from './land/stage'
import { ears } from './noise'
import type { Out } from '../../ui/audio/synth'
import type { Eye, Look, Shot, Sounds, State, Take, World } from './types'
import './games/lastExit/over.css'
import './games/coneRally/over.css'
import './games/alp/over.css'
import './over.css'
import './isle/isle.css'
// Not from Trash.tsx: whoever stops in the first moment sees its window before that has come, and in Node, where the checks play, nobody can read a stylesheet.
import './isle/trash.css'
import './places/plate/opening.css'

const Cannot = lazy(() => import('./Cannot'))

/** What a script on the page may ask of the picture. */
export interface Lever {
  /** One picture, in the next frame. */
  draw(): void
  cost(): { triangles: number; ms: number }
  /** What the graphics card has against any program of the painter's: nothing, if all is well. */
  tries(): string[]
  /** How far the painter is with what comes after the first picture. */
  has(): readonly string[] | 'all'
  /** All that is written on the island (scripts/signs.mjs). */
  signs(): ReturnType<ReturnType<typeof paint>['signs']>
}

/** `wide` is how wide the box is, in CSS pixels: a mirror wants to know. */
type LookOf = Look | ((s: State, wide: number) => Look)
const lookOf = (look: LookOf, s: State, wide: number): Look => (typeof look === 'function' ? look(s, wide) : look)

/** A canvas with all of a map on the graphics card. */
interface Easel { world: World; canvas: HTMLCanvasElement; painter: ReturnType<typeof paint> }
/** One that was just put down. Who shows the same map in the next moment goes on with it, and nobody waits: from the game in the window to
 * the show that is made of it (launch/steam/Live.tsx). */
let parked: (Easel & { timer: number }) | null = null
const PARKS = 1500
/** Points across that a canvas has at the most. On the alp it is as wide as the screen and fewer points are drawn for it (draw/steady.ts); else each of them is, and a wider screen pulls them. */
const WIDEST = { alp: 3456, else: 2108 } as const
/** Milliseconds of each picture for an island that grows. And while everything waits for it, when a picture need come only so often. */
const SPARE = 4, WAITS = 80, STILL = 250
/** And for what is outside, as long as one is indoors: there is little to draw there, and whoever plays only looks on. Of a picture that takes long because the card is slow they have a part, however long that is. */
const LOOKS = 8, PART = { looks: 0.4, grows: 0.25 } as const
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

/** One that waits for its world: what the card needs for a cellar of the alp it can have while that is still being built (draw/paint.ts, `begins`). */
let early: Omit<Easel, 'world'> | null = null
export function prepares(): void {
  const canvas = document.createElement('canvas'), painter = paint(canvas), work = painter.begins()
  const mine = (early = { canvas, painter }), goes = (): void => { if (early === mine && !steps(work, performance.now() + LOOKS)) requestAnimationFrame(goes) }
  goes()
}
/** A view that is there and can lend its canvas: a second one with all of a map on it would take as much room again, and as long to get ready. */
const lenders = new Map<World['land'], () => Loan>()
export interface Loan extends Easel {
  /** What is still to be done before its first picture, bit by bit; null if nothing. */
  warming: Generator<unknown, void> | null
  /** Once, when one is done with it. */
  back(): void
}
/** A canvas with this map on it, for whoever draws something else of it for a while (film/): the view that has it stands still until it is back. */
export function borrow(world: World): Loan {
  const lent = lenders.get(world.land)?.()
  if (lent) return lent
  const was = taken(world)
  if (was) return { ...was, warming: null, back: () => park(was) }
  const canvas = document.createElement('canvas'), painter = paint(canvas)
  return { world, canvas, painter, warming: painter.warm(world), back: () => (painter.dispose(), canvas.remove()) }
}

/**
 * The world in a box of any size. Whoever holds the run steps it in `frame` and hands the state back; `eye` says where one
 * looks from. What lies over the picture is drawn by `children`, with the state and the shot it was drawn from.
 */
export function WorldView({ world, next, grown, waits, looks, indoors, opened, frame, eye, look = {}, more, him, sound, talking = false, hear, drawn, still = false, hurry = false, rests, lever, children }: {
  /** Another one begins a new picture; the same island with more on it (land/build.ts `grown`) goes on in this one. */
  world: World
  /** That island, to be made ready while this one is shown; and it is, and may be handed in as `world`. */
  next?: World | null
  grown?: () => void
  /** Nothing moves until that is done: then it has nearly all of the time. */
  waits?: () => boolean
  /** Whoever plays only looks on, and next to nothing moves: what has still to come has all the time between two pictures (between.ts). */
  looks?: () => boolean
  /** One sees nothing of what is outside yet: the first picture does not wait for it, and `opened` is told when it is there (draw/paint.ts `warm`). */
  indoors?: () => boolean
  opened?: () => void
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
  /** So many milliseconds there have to be from one picture to the next: what lies in a hand gets warm. */
  rests?: () => number
  lever?: { current: Lever | null }
  children?: (s: State, shot: Shot, look: Look) => ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const now = useRef({ world, next, grown, waits, looks, indoors, opened, frame, eye, look, more, him, sound, talking, hear, drawn, still, hurry, rests })
  now.current = { world, next, grown, waits, looks, indoors, opened, frame, eye, look, more, him, sound, talking, hear, drawn, still, hurry, rests }
  const [shown, show] = useState<{ s: State; shot: Shot } | null>(null)
  const [cannot, setCannot] = useState(false)
  const throws = useThrows()
  useEffect(() => {
    const holder = box.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const sink = new Moving()
    let [ear, breaks] = [ears(), 0]
    /** What one hears is not worth the game: where it breaks its ears are made anew, and after the third time it goes on in silence. */
    const hears = (...what: Parameters<typeof ear.listen>): void => {
      if (breaks > 2) return
      try {
        ear.listen(...what)
      } catch (e) {
        breaks++
        console.error(e)
        try { ear.close() } catch { /* It is broken already. */ }
        ear = ears()
      }
    }
    const beside = besides()
    const was = taken(now.current.world)
    const ready = was ? null : early
    early = null
    let canvas = (was ?? ready)?.canvas ?? document.createElement('canvas')
    let painter = (was ?? ready)?.painter ?? paint(canvas)
    if (painter.none) setCannot(true)
    // Strokes and maps are made bit by bit before the first picture.
    let warming: Generator<unknown, void> | null = was ? null : painter.warm(now.current.world, typeof now.current.look === 'function' ? undefined : now.current.look.style, now.current.indoors?.())
    let growing: { w: World; work: Generator<unknown, void, void> } | null = null
    let id = 0
    let [asked, last] = [false, 0]
    /** Everything waited in the last picture too, and so many frames ago that was drawn. */
    let [waited, since] = [false, 0]
    let over: Shot | null = null, begins: number | null = null
    /** Somebody else draws on it; and it has gone from the page meanwhile. */
    let [lent, gone] = [false, false]
    const lend = (): Loan => {
      const mine = { world: now.current.world, canvas, painter }
      lent = true
      ear.close()
      const left = warming
      warming = null
      return { ...mine, warming: left, back: () => {
        lent = false
        if (gone || mine.canvas !== canvas) return park(mine)
        holder.prepend(canvas)
      } }
    }
    lenders.set(world.land, lend)
    const start = () => {
      canvas.addEventListener('webglcontextlost', lost)
      holder.prepend(canvas)
    }
    // The graphics card forgets a canvas now and then. A new one is quicker than waiting for the old one to come back.
    const lost = () => {
      const old = canvas
      canvas = document.createElement('canvas')
      painter = paint(canvas)
      warming = painter.warm(now.current.world, typeof now.current.look === 'function' ? undefined : now.current.look.style, now.current.indoors?.())
      growing = null
      start()
      old.remove()
    }
    const draw = (time: number): Shot | null => {
      const { clientWidth: w, clientHeight: h } = holder
      if (!w || !h) return null
      const { world, frame, eye, more, him } = now.current
      // Nothing goes on as long as nobody sees anything: he had woken up, stretched and stood there before the first of his pictures was whole (a stranger, 2027-01-01).
      const s = frame(over || now.current.still ? time : (begins ??= time))
      const plain = lookOf(now.current.look, s, w)
      alpine = plain.style === 'alp'
      // Sized just before it is drawn: a size set later in the frame wipes it.
      const scale = Math.min(now.current.still ? 2 : Math.max(1, devicePixelRatio), 2, (plain.style === 'alp' ? WIDEST.alp : WIDEST.else) / w)
      const [width, height] = [Math.round(w * scale), Math.round(h * scale)]
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      const calms = plain.calm ?? calm.matches
      // A place has laid its own picture over all of it (places/heap: the climb).
      if (over && world.map.places.some((p) => p.covers?.(s))) {
        hears(s, world, null)
        show({ s, shot: over })
        return over
      }
      let take: Take | null = null
      const own = () => beside(eye(world, s, w / h), s, plain, w, h)
      for (const p of world.map.places) take ??= p.takes?.(world, s, own, { ...plain, calm: calms }, w, h) ?? null
      const look = { ...plain, ...take?.look }
      const from = take?.eye ?? own()
      const { sound, talking, hear } = now.current
      const here = world.map.places.find((p) => p.id === s.place)?.hear?.(s)
      // Nobody hears a world of which nothing is to be seen yet: its first picture is begun several times (gpu.ts, `firstPictures`), and each of them had sent for the ears before it was there.
      if (over) hears(s, world, take?.alone ? null : sound?.() ?? null, { ...look, style: s.style ?? look.style, eye: from, talking, ...hear?.(s), ...here })
      const others: typeof more = take ? (m, s, shot) => {
        more?.(m, s, shot)
        take!.others?.(m)
      } : more
      const hero = live(sink, world, s, lens(from, w, h), others, take ? (m, _, shot) => take!.him(m, shot) : him, look.style, !!look.inset, painter.cost.level)
      const shot = painter.draw(world, take?.s ?? s, from, sink, hero, { ...look, style: s.style ?? look.style, calm: calms, waits: now.current.still })
      if (shot) now.current.drawn?.(canvas)
      if (shot) show({ s, shot: (over = shot) })
      return shot
    }
    /** When the next picture is due on this screen, and whether what is drawn is the alp, which keeps to that. */
    const beat = beats()
    let alpine = false
    const loop = throws((time: number) => {
      const due = beat(time)
      if (lent || time - last < Math.max(alpine ? due : 0, now.current.rests?.() ?? 0)) {
        id = requestAnimationFrame(loop)
        return
      }
      const until = performance.now() + (now.current.hurry ? 70 : 10)
      if (warming && steps(warming, until)) warming = null
      if (warming) {
        // While that waits for the card the other places can be got ready.
        if (now.current.looks?.()) idle.goes()
        id = requestAnimationFrame(loop)
        return
      }
      const waits = !!now.current.waits?.()
      if (waits && waited && time - last < STILL) {
        // The first one after a picture stays free: in that comes what lies over it.
        if (since++) grow(WAITS)
        id = requestAnimationFrame(loop)
        return
      }
      ;[waited, since] = [waits, 0]
      const long = Math.min(1500, time - last)
      // Standing still, ten a second are enough: a photographer (tools/play) may have missed the first.
      if (!now.current.still || asked || time - last > 90) {
        draw(time)
        last = time
        asked = false
      }
      const looks = !waits && !!now.current.looks?.(), drew = performance.now()
      if (looks) idle.goes()
      else if (!painter.opened) {
        const until = drew + (waits ? WAITS : Math.max(LOOKS, long * PART.looks))
        painter.opens(until)
        // While the card is at the next programs the other places go onto it: two seconds had gone by with nothing to do (2027-01-01).
        const left = until - performance.now()
        if (!waits && left > 2) grow(left)
      } else if (!waits) grow(Math.max(SPARE, long * PART.grows))
      // Where each picture takes longer than from one to the next there is nothing in between, and whoever paused before the rest of the world was there waited for it for good (smoke-page.mjs `pause`, 2027-01-01).
      else if (long >= STILL) grow(WAITS)
      tells()
      // (The world is built between two pictures, too: cheese/parts.ts.)
      painter.busy(looks ? Infinity : performance.now() - drew)
      id = requestAnimationFrame(loop)
    })
    let said = false
    /** All of it is there, and has drawn once: that is said once. */
    const tells = (): void => {
      if (said || !painter.opened || now.current.world.map.places.some((p) => p.later)) return
      said = true
      now.current.opened?.()
    }
    /** True: there is more that can be done now. */
    const grow = (ms: number): boolean => {
      const { next, grown } = now.current
      if (!next || next === now.current.world) return false
      if (growing?.w !== next) growing = { w: next, work: painter.grow(next) }
      const until = performance.now() + ms, done = steps(growing.work, until)
      if (done) grown?.()
      return !done && performance.now() >= until
    }
    let more = false
    const does = throws((until: number): void => {
      more = false
      if (lent) return
      const opens = !painter.opened && painter.opens(until), left = until - performance.now()
      more = (left > 0 && grow(left)) || opens
    })
    const idle = between((until) => (does(until), more))
    start()
    if (lever) lever.current = { draw: () => { asked = true }, cost: () => ({ ...painter.cost }), tries: () => painter.tries(now.current.world), has: () => painter.parts, signs: () => painter.signs(now.current.world) }
    id = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(id)
      idle.stops()
      ear.close()
      canvas.removeEventListener('webglcontextlost', lost)
      if (lenders.get(world.land) === lend) lenders.delete(world.land)
      if (lever) lever.current = null
      gone = true
      if (lent) return
      canvas.remove()
      if (warming) painter.dispose()
      else park({ world: now.current.world, canvas, painter })
    }
    // The same land: it is the same island.
  }, [world.land, lever])
  const seen = shown && lookOf(look, shown.s, shown.shot.w)
  return <div className="world-view" ref={box}>
    {cannot && <Suspense fallback={null}><Cannot map={world.map.id} /></Suspense>}
    {shown && seen && <Suspense fallback={null}>
      {world.map.places.map(({ id, Over }) => Over && <Over key={id} s={shown.s} w={world} shot={shown.shot} look={seen} sound={sound} talking={talking} />)}
    </Suspense>}
    {shown && seen && children?.(shown.s, shown.shot, seen)}
  </div>
}
