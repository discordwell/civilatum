import { useEffect, useRef } from 'react'
import { atIn, FLOATS, turned } from '../../deadwatch/ending/mesh'
import { bounds, studio } from '../../roll/props/studio'
import { example, eye, poses, shot, world } from './demo'
import { set } from './set'
import { hero } from './index'

interface SheetProps {
  size: number
  hats: number
  lean: number
  pick(p: string): void
}

// One GL context for the entire proof. Paint each pose at its own projected height,
// then print it to a plain canvas. The ink and paper shrink along with the figure.
export function Sheet({ size, hats, lean, pick }: SheetProps) {
  const printer = useRef<HTMLCanvasElement>(null)
  const prints = useRef<(HTMLCanvasElement | null)[]>([])
  const press = useRef<ReturnType<typeof studio>>()
  useEffect(() => {
    press.current = studio(printer.current!)
    return () => press.current?.dispose()
  }, [])
  useEffect(() => {
    const node = printer.current!
    const room = press.current!
    const view = turned([0, 0, 0], eye.yaw, -eye.pitch)
    const { model } = room
    let i = 0, id = 0
    const expose = () => {
      const pose = poses[i]
      const output = prints.current[i]!
      model.clear()
      const state = example(pose, 0, lean, hats)
      const { water, from, y: floor } = set(model, state, false)
      const start = model.n / FLOATS
      hero(model, state, world, shot)
      const [l, r] = bounds(model, view.x, from)
      const [bottom, t] = bounds(model, view.y, from)
      const b = water ? -0.41 : bottom
      const ppm = 300 / (t - b)
      const width = Math.ceil((r - l) * ppm) + 28
      const center = atIn(view, [(l + r) / 2, (t + b) / 2, 0])
      node.style.width = width + 'px'
      room.draw(eye.yaw, eye.pitch, 0, true, [], { center, height: 328 / ppm, floor, start })
      output.width = node.width
      output.height = node.height
      output.style.width = 'calc(' + width + 'px * var(--height))'
      output.style.height = 'calc(328px * var(--height))'
      output.getContext('2d')!.drawImage(node, 0, 0)
      if (++i < poses.length) id = requestAnimationFrame(expose)
    }
    id = requestAnimationFrame(expose)
    return () => cancelAnimationFrame(id)
  }, [hats, lean])
  return <article className="hero-sheet" style={{ '--height': size / 300 } as React.CSSProperties}>
    <canvas ref={printer} aria-hidden="true" className="printer"/>
    {poses.map((p, i) =>
      <button key={p} onClick={() => pick(p)}>
        <canvas ref={c => { prints.current[i] = c }} aria-label={p}/>
        {p}
      </button>)}
  </article>
}
