// The live pictures, each of a whole world: the button; all of the slop, and then none; the finished game. The first two are painted on the canvas that was in the window all the time, so that nobody waits for
// it; the third has one of its own, that is made ready while the others are seen.
import { useEffect, useRef, useState } from 'react'
import { useThrows } from '../../world/breaks'
import { painter as paint } from '../../world/draw'
import { Moving } from '../../world/land/kept'
import { lens } from '../../world/land/lens'
import { live } from '../../world/land/stage'
import type { Sink } from '../../deadwatch/ending/mesh'
import type { Eye, Look, Shot, State, World } from '../../world/types'
import { borrow } from '../../world/view'
import { SLOP } from '../../content/steam'
import { stage, type Run } from '../island/stage'
import type { Ready } from '../ready'
import { launch } from '../timing'
import { FOUND } from './found'
import { REVEALS } from './Reveal'
import type { Mark } from './slop/set'

type Painter = ReturnType<typeof paint>
interface Scene { w: World; s: State; eye: Eye; look: Look; more?: (sink: Sink, shot: Shot) => void; him?: (sink: Sink, shot: Shot) => void }
/** Milliseconds of a picture for what will be seen later: while nothing is seen, and while something is. */
const FREE = 11, BESIDE = 3
const NAMES = [...SLOP.first, SLOP.greg]

export function Live({ t: second, w, h, bw, bh, run, ready, small, still, onShown, cannot }: {
  t: number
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
  /** Which of the pictures is there. */
  onShown: (what: 'button' | 'slop' | 'alp') => void
  cannot: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [marks, mark] = useState<(Mark | null)[]>([])
  const now = useRef({ second, w, h, small, still, onShown })
  now.current = { second, w, h, small, still, onShown }
  const throws = useThrows()
  useEffect(() => {
    const { g } = ready, holder = box.current!, loan = borrow(g.w)
    if (loan.painter.none) return cannot()
    const button = stage(g, run), slop = ready.slop(run.hats.slice(-2)), sink = new Moving()
    holder.append(loan.canvas)
    let last: { canvas: HTMLCanvasElement; painter: Painter; shows: ReturnType<typeof REVEALS.director> } | null = null
    /** What is still to be done on each of the two canvases, bit by bit; the first has two worlds to wear, one after the other. */
    let first = loan.warming, wears: 'button' | 'slop' = 'button', second2: Generator<void> | null = null, there = ''
    const say = (what: 'button' | 'slop' | 'alp'): void => {
      if (there !== what) now.current.onShown((there = what))
    }
    const draw = (canvas: HTMLCanvasElement, painter: Painter, { w: world, s, eye, look, more, him }: Scene): void => {
      const { w, h, small } = now.current, scale = Math.min(Math.max(1, devicePixelRatio), 2, 2108 / w) * (small ? 0.5 : 1)
      const [width, height] = [Math.round(w * scale), Math.round(h * scale)]
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      const hero = live(sink, world, s, lens(eye, w, h), more && ((to, _s, shot) => more(to, shot)), him && ((to, _s, shot) => him(to, shot)), look.style, false, painter.cost.level)
      painter.draw(world, s, eye, sink, hero, { ...look, calm: now.current.still })
    }
    const work = (until: number): void => {
      const { second: t } = now.current
      if (t >= launch.upload && wears === 'button') {
        wears = 'slop'
        first = loan.painter.warm(slop.world)
      }
      if (!last && ready.alp && t >= launch.upload) {
        const canvas = document.createElement('canvas'), painter = paint(canvas)
        canvas.style.visibility = 'hidden'
        holder.append(canvas)
        last = { canvas, painter, shows: REVEALS.director(ready.alp, g.create) }
        second2 = painter.warm(ready.alp, REVEALS.style)
      }
      while (performance.now() < until) {
        if (first) { if (first.next().done) first = null }
        else if (second2) { if (second2.next().done) second2 = null }
        else return
      }
    }
    let id = requestAnimationFrame(throws(function loop() {
      id = requestAnimationFrame(throws(loop))
      const { second: t, w, h } = now.current, shape = w / h, what = t < launch.upload ? 'button' : t < launch.over ? 'slop' : 'alp'
      const seen = (what === 'slop' ? t >= launch.check : true) && t < launch.mom
      work(performance.now() + (seen && there === what ? BESIDE : FREE))
      if (!seen) return
      if (what === 'alp') {
        if (!last || second2) return
        const { s, eye, look, more } = last.shows(t, shape)
        draw(last.canvas, last.painter, { w: ready.alp!, s, eye, look: { style: REVEALS.style, ...look }, more })
        if (there !== 'alp') {
          last.canvas.style.visibility = ''
          loan.canvas.style.visibility = 'hidden'
        }
        return say('alp')
      }
      if (first || wears !== what) return
      if (what === 'button') {
        const s = button.to(t)
        draw(loan.canvas, loan.painter, { w: g.w, s, eye: button.eye(shape), look: { style: 'trash' }, more: button.more, him: button.him })
      } else {
        const s = slop.to(t), eye = slop.eye(t, shape)
        draw(loan.canvas, loan.painter, { w: slop.world, s, eye, look: slop.look, more: (to, from) => slop.more(to, t, from) })
        // Not by what the painter hands back: that is for the size its canvas has on the page.
        mark(t < launch.take ? slop.marks(t, FOUND, lens(eye, w, h)) : [])
      }
      say(what)
    }))
    return () => {
      cancelAnimationFrame(id)
      loan.canvas.style.visibility = ''
      loan.back()
      last?.painter.dispose()
      last?.canvas.remove()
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
    {all.map((m, i) => m && <div key={i} data-greg={i === NAMES.length - 1 || undefined} style={{ left: `${(m.x / w) * 100}%`, top: `${(m.y / h) * 100}%`, width: `${(m.w / w) * 100}%`, height: `${(m.h / h) * 100}%` }}><b>{NAMES[i]}</b></div>)}
  </div>
}
