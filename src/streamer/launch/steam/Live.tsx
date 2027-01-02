// The live pictures, each of a whole world: the button, on the canvas that was in the window all the time; all of the slop, and then none; the finished game. The other two have canvases of their own, and those are
// got ready while he still looks at Publish.
import { useLayoutEffect, useRef, useState } from 'react'
import { useThrows } from '../../world/breaks'
import { painter as paint, steps } from '../../world/draw'
import { Moving } from '../../world/land/kept'
import { lens } from '../../world/land/lens'
import { live } from '../../world/land/stage'
import type { Sink } from '../../deadwatch/ending/mesh'
import type { Eye, Look, Shot, State, Style, World } from '../../world/types'
import { borrow, type Loan } from '../../world/view'
import { SLOP } from '../../content/steam'
import { stage, type Run } from '../island/stage'
import type { Ready } from '../ready'
import { launch, tooLate } from '../timing'
import { FOUND } from './found'
import { PLACES } from './layout'
import { REVEALS } from './Reveal'
import type { Mark, SlopSet } from './slop/set'

type Painter = ReturnType<typeof paint>
interface Scene { w: World; s: State; eye: Eye; look: Look; more?: (sink: Sink, shot: Shot) => void; him?: (sink: Sink, shot: Shot) => void }
/** What it takes, for whoever measures it (part.tsx, window.launchCost()): our own milliseconds to get the island without its things and the finished game ready, all in all, and what the last picture was. */
export const cost = { button: 0, slop: 0, alp: 0, picture: { what: '', triangles: 0, calls: 0, ms: 0, stepMs: 0 } }
/** A world on a canvas of its own (ready.ts begins with it): `work` does what is still to be done until so late. `prime` paints it small, before anybody looks, and says whether that was a whole picture: then it is
 * `done`. Until then each has the card compile something, and for so long everything on the page stands still: `share` of that time the page has to itself afterwards. */
function easel(world: World, style: Style, what: 'button' | 'slop' | 'alp', prime: (on: { canvas: HTMLCanvasElement; painter: Painter }) => boolean) {
  const canvas = document.createElement('canvas'), painter = paint(canvas), left = painter.warm(world, style)
  let warm = false
  const it = {
    world, canvas, painter, done: !!painter.none,
    work(until: number, share: number): void {
      if (it.done) return
      const from = performance.now()
      painter.share = share
      if (!warm && (warm = steps(left, until))) performance.mark(`launch.${what}.warm`)
      if (warm && !painter.rests()) it.done = prime(it)
      cost[what] += performance.now() - from
    },
    dispose(): void {
      painter.dispose()
      canvas.remove()
    },
  }
  return it
}
/** One picture on a canvas, for a window of `w` by `h`; whether there is one. */
function picture(sink: Moving, { canvas, painter }: { canvas: HTMLCanvasElement; painter: Painter }, { w: world, s, eye, look, more, him }: Scene, w: number, h: number, scale: number, still: boolean): boolean {
  const [width, height] = [Math.round(w * scale), Math.round(h * scale)]
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const from = performance.now(), hero = live(sink, world, s, lens(eye, w, h), more && ((to, _s, shot) => more(to, shot)), him && ((to, _s, shot) => him(to, shot)), look.style, false, painter.cost.level)
  const shot = painter.draw(world, s, eye, sink, hero, { ...look, calm: still })
  cost.picture = { what: world.map.id, triangles: painter.cost.triangles, calls: painter.cost.calls, ms: painter.cost.ms, stepMs: performance.now() - from - painter.cost.ms }
  return !!shot
}
/** So small are they made before anybody looks. */
const SMALL = [480, 270] as const
/** The button on a canvas of its own, for the page on which there is nothing but the show (part.tsx). */
export function bare(g: Ready['g']) {
  const sink = new Moving(), button = stage(g, { seed: 0, hats: [] })
  return { on: easel(g.w, 'trash', 'button', (on) => picture(sink, on, { w: g.w, s: button.to(0), eye: button.eye(1.78), look: { style: 'trash' }, more: button.more, him: button.him }, ...SMALL, 1, false)) }
}
export function cluttered({ world, dress }: { world: World; dress: (hats: readonly string[]) => SlopSet }) {
  const sink = new Moving(), all = [launch.check, launch.gone]
  let set: SlopSet | null = null
  // Before the mountain, and from where one sees all of it.
  const on = easel(world, 'trash', 'slop', (on) => {
    const t = all[0]!, it = (set ??= dress([]))
    if (picture(sink, on, { w: world, s: it.to(t, t), eye: it.eye(t, 1.78), look: it.look, more: (to, from) => it.more(to, t, t, from) }, ...SMALL, 1, false)) all.shift()
    return !all.length
  })
  return { on, dress }
}
/** Each of the three pictures is drawn beforehand, as it will begin: the grass before its lens is sown then, and the card has drawn with everything it needs. Then each once more with as many points to a hair as it will have in a window,
 * until all who are in it have their finest nets (small, for only its middle is drawn): Greg had been seen without his hair at the cut. */
export function finished(world: World, create: Ready['g']['create']) {
  const shows = REVEALS.director(world, create), sink = new Moving(), [w, h] = SMALL
  // The last of them also as the shop's page has it, upright: that comes while the page turns.
  const all = [[launch.over], [launch.passes], [launch.rides], [launch.both], [launch.turned, PLACES.shop.w / PLACES.shop.h]].flatMap(([t, shape = w / h]) => [1, ROWS / h].map((large) => ({ t: t!, shape, large })))
  let tried = 0
  const on = easel(world, REVEALS.style, 'alp', (on) => {
    const { t, shape, large } = all[0]!, { s, eye, look } = shows(t, t, shape)
    if (picture(sink, on, { w: world, s, eye: { ...eye, wide: nearer(eye.wide, 1 / large) }, look: { style: REVEALS.style, ...look } }, w, h, 1, false) && (large === 1 || !on.painter.lacks() || ++tried > TRIES)) all.shift()
    return !all.length
  })
  return { on, shows }
}
/** A lens that has so many times as much in its picture. */
const nearer = (wide: number, much: number): number => 2 * Math.atan(Math.tan(wide / 2) * much)
/** As many rows as the picture of a large window has, about. */
const ROWS = 1080
/** After so many pictures it is shown as it is: some of a net is made in each. */
const TRIES = 300
/** So much of each picture's time is for what will be seen later: while nothing is seen, and while something is; and the least and the most of it, in milliseconds. */
const FREE = 0.66, BESIDE = 0.18, LEAST = 3, MOST = 90
const NAMES = [...SLOP.first, SLOP.greg]
/** The sign and the vape: over them hang other names. */
const BELOW: readonly number[] = [5, 6]

export function Live({ t: second, life, w, h, bw, bh, run, ready, small, still, late, onShown }: {
  t: number
  /** The same seconds, but these go on while the show waits for a button. */
  life: number
  /** The window, in CSS pixels: they are painted for that, and what the page gives them is cut out of it. */
  w: number
  h: number
  /** What the page gives them. */
  bw: number
  bh: number
  run: Run
  ready: Ready
  /** On the shop's page it is small, and a quarter of it is enough. */
  small: boolean
  /** For who wants less motion: nothing in it moves by itself. */
  still: boolean
  /** Seconds of the show it may be late, counted from where it was opened: a stream that a reload brought back stands still meanwhile. */
  late: number
  /** Which of the pictures is there. */
  onShown: (what: 'button' | 'slop' | 'alp') => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [marks, mark] = useState<(Mark | null)[]>([])
  const now = useRef({ second, life, w, h, bw, bh, small, still, onShown })
  now.current = { second, life, w, h, bw, bh, small, still, onShown }
  const throws = useThrows()
  // Before anything of it is seen: or the drawn button flashes up in the picture in which he presses.
  useLayoutEffect(() => {
    const { g, slop: clutter } = ready, holder = box.current!, slop = clutter.dress(run.hats.slice(-2)), sink = new Moving()
    const own = ready.button?.on
    const lend = (): Loan | null => {
      if (!own) return borrow(g.w)
      return own.done ? { world: g.w, canvas: own.canvas, painter: own.painter, warming: null, back: () => own.canvas.remove() } : null
    }
    /** The canvas that was in the window all the time: he comes down on the button in the picture in which he pressed. */
    let loan = now.current.second < launch.upload ? lend() : null, button: ReturnType<typeof stage> | null = null, there = ''
    if (loan) holder.append(loan.canvas)
    const say = (what: 'button' | 'slop' | 'alp', canvas: HTMLCanvasElement): void => {
      for (const c of holder.querySelectorAll('canvas')) c.style.visibility = c === canvas ? '' : 'hidden'
      if (there !== what) now.current.onShown((there = what))
    }
    // The last picture of the game is still on it. If the card has to compile something first for the new one, that stands there meanwhile, and not the drawn button.
    if (loan && !loan.warming && !own) say('button', loan.canvas)
    const draw = (on: { canvas: HTMLCanvasElement; painter: Painter }, scene: Scene): void => {
      const { w, h, small, still } = now.current
      if (!on.canvas.isConnected) holder.append(on.canvas)
      picture(sink, on, scene, w, h, Math.min(Math.max(1, devicePixelRatio), 2, 2108 / w) * (small ? 0.5 : 1), still)
    }
    const work = (until: number, share: number): void => {
      if (loan?.warming && steps(loan.warming, until)) loan.warming = null
      if (loan?.warming) return
      if (!loan && own && !own.done) return own.work(until, share)
      clutter.on.work(until, share)
      if (clutter.on.done) ready.alp?.on.work(until, share)
    }
    const opened = now.current.second
    let last = performance.now(), painted = '', first = true
    let id = requestAnimationFrame(throws(function loop(time) {
      id = requestAnimationFrame(throws(loop))
      const took = Math.max(0, time - last)
      last = time
      const { second: t, life, w, h, bw, bh, small } = now.current, shape = w / h, what = t < launch.upload ? 'button' : t < launch.over ? 'slop' : 'alp'
      if (what === 'button') {
        loan ??= lend()
        button ??= stage(g, run)
      } else if (loan) {
        loan.back()
        loan = null
      }
      const seen = (what === 'slop' ? t >= launch.check : true) && t < launch.mom
      const looks = seen && there === what
      // The press is the press: nothing may stand still in it.
      work(performance.now() + Math.min(MOST, Math.max(LEAST, took * (looks ? BESIDE : FREE))), what === 'button' ? Infinity : looks ? 1 : 0.1)
      const begun = what === 'button' ? 0 : what === 'slop' ? launch.check : launch.over + 1.6 // the cloud is thick for as long
      if (!seen || (there !== what && tooLate(t, begun, opened + late, now.current.still))) return
      // What is on the canvas already is seen first, for a new picture may take the card a second.
      if (first) return void (first = false)
      // Nothing has moved: a pause costs nothing.
      const is = [t, life, w, h, bw, bh, small].join()
      if (there === what && is === painted) return
      painted = is
      if (what === 'button') {
        if (!loan || !button || loan.warming) return
        const s = button.to(t)
        draw(loan, { w: g.w, s, eye: button.eye(shape), look: { style: 'trash' }, more: button.more, him: button.him })
        return say(what, loan.canvas)
      }
      if (what === 'slop') {
        const { on } = clutter
        if (!on.done) return
        const s = slop.to(t, life), eye = slop.eye(t, shape)
        draw(on, { w: on.world, s, eye, look: slop.look, more: (to, from) => slop.more(to, t, life, from) })
        // Not by what the painter hands back: that is for the size its canvas has on the page.
        mark(t < launch.take ? slop.marks(t, FOUND, lens(eye, w, h)) : [])
        return say(what, on.canvas)
      }
      const { alp } = ready
      if (!alp?.on.done) return
      // It is composed for what the page cuts out of it. Where that is broader than the window, less of its height is seen.
      const cut = bw / bh || shape, { s, eye, look } = alp.shows(t, life, cut, shape)
      draw(alp.on, { w: alp.on.world, s, eye: { ...eye, wide: nearer(eye.wide, Math.max(1, cut / shape)) }, look: { style: REVEALS.style, ...look } })
      say(what, alp.on.canvas)
    }))
    return () => {
      cancelAnimationFrame(id)
      for (const c of holder.querySelectorAll('canvas')) c.style.visibility = ''
      loan?.back()
      clutter.on.canvas.remove()
      ready.alp?.on.canvas.remove()
    }
  }, [])
  return <div className="st-live" ref={box}>
    <Marks all={marks} w={w} h={h} bw={bw} bh={bh}/>
  </div>
}

/** The frames round what has been found, each with the name of its file. They lie on the picture as it is painted, and are cut with it. */
function Marks({ all, w, h, bw, bh }: { all: readonly (Mark | null)[]; w: number; h: number; bw: number; bh: number }) {
  const k = Math.max(bw / w, bh / h)
  return <div className="st-marks" style={{ left: (bw - w * k) / 2, top: (bh - h * k) / 2, width: w * k, height: h * k }}>
    {all.map((m, i) => m && <div key={i} data-greg={i === NAMES.length - 1 || undefined} data-below={BELOW.includes(i) || undefined} style={{ left: `${(m.x / w) * 100}%`, top: `${(m.y / h) * 100}%`, width: `${(m.w / w) * 100}%`, height: `${(m.h / h) * 100}%` }}><b>{NAMES[i]}</b></div>)}
  </div>
}
