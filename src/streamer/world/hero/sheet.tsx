import { useEffect, useRef } from 'react'
import { atIn, FLOATS, turned } from '../../deadwatch/ending/mesh'
import { bounds, studio } from '../../roll/props/studio'
import { camera, example, groups, lens, poses as all, stillTime } from './demo'
import { set } from './set'
import { sample } from './sample'

interface SheetProps {
  group: string
  size: number
  hats: number
  lean: number
  pick(p: string): void
}

// One GL context for the entire proof. Paint each pose at its own projected height,
// then print it to a plain canvas. The ink and paper shrink along with the figure.
export function Sheet({ group, size, hats, lean, pick }: SheetProps) {
  const poses = groups[group] ?? all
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
    const { model } = room
    const gl = node.getContext('webgl2')!
    const pixel = new Uint8Array(4)
    let i = 0, id = 0
    const expose = () => {
      const pose = poses[i]
      const eye = lens(pose)
      const view = turned([0, 0, 0], eye.yaw, -eye.pitch)
      const output = prints.current[i]!
      model.clear()
      const state = example(pose, stillTime(pose), lean, hats)
      const { water, from, y: floor } = set(model, state, false)
      const start = model.n / FLOATS
      sample(model, state, camera(eye.yaw, eye.pitch), pose)
      const [l, r] = bounds(model, view.x, from)
      const [bottom, t] = bounds(model, view.y, from)
      const b = water ? Math.min(-0.41, bottom * 0.78) : bottom
      const ppm = 300 / (t - b)
      const width = Math.ceil((r - l) * ppm) + 28
      const center = atIn(view, [(l + r) / 2, (t + b) / 2, 0])
      node.style.width = width + 'px'
      room.draw(eye.yaw, eye.pitch, 0, true, [], { center, height: 328 / ppm, floor, start })
      // A suspended WebGL context can return an empty back buffer. Wait for a painted frame.
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      if (!(pixel[0] || pixel[1] || pixel[2])) {
        id = requestAnimationFrame(expose)
        return
      }
      output.width = node.width
      output.height = node.height
      output.style.width = 'calc(' + width + 'px * var(--height))'
      output.style.height = 'calc(328px * var(--height))'
      output.getContext('2d')!.drawImage(node, 0, 0)
      if (++i < poses.length) id = requestAnimationFrame(expose)
    }
    id = requestAnimationFrame(expose)
    return () => cancelAnimationFrame(id)
  }, [hats, lean, poses])
  return <article className="hero-sheet" style={{ '--height': size / 300 } as React.CSSProperties}>
    <canvas ref={printer} aria-hidden="true" className="printer"/>
    {Object.entries(groups).filter(([name]) => group === 'All' || group === name).map(([name, items]) =>
    <section className="hero-group" key={name}>
      <h2>{name}</h2>
      {items.map(p =>
        <button key={p} onClick={() => pick(p)}>
          <canvas ref={c => { prints.current[poses.indexOf(p)] = c }} aria-label={p}/>
          {p}
        </button>)}
    </section>)}
  </article>
}
