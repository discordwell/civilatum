import { useEffect, useRef, useState } from 'react'
import { clamp, FLOATS, WORLD } from '../../deadwatch/ending/mesh'
import { samples, sections, signLocations } from './catalogue'
import { studio } from './studio'
import './part.css'

const query = new URLSearchParams(location.search)
const initial = samples.find(d => d.name === query.get('prop')) ?? samples.find(d => d.name === 'Ox')!
const preset = (item: typeof initial) => item.knobs.map(([, value = 0]) => value)

export default function PropRoom() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const boards = useRef<(HTMLDivElement | null)[]>([])
  const room = useRef<ReturnType<typeof studio>>()
  const [item, setItem] = useState(initial)
  const [args, setArgs] = useState(() => preset(initial))
  const labels = signLocations(item)
  const [pixels, setPixels] = useState(0)
  const [count, setCount] = useState(0)
  const [spin, setSpin] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const angle = useRef({ yaw: item.yaw, pitch: item.pitch })
  const [device, restore] = useState(0)
  const pick = (name: string) => {
    const next = samples.find(d => d.name === name)!
    if (next.group) setPixels(0)
    setItem(next)
    setArgs(preset(next))
    angle.current = { yaw: next.yaw, pitch: next.pitch }
    const url = new URL(location.href)
    url.searchParams.set('prop', name)
    history.replaceState(null, '', url)
  }
  const step = (d: number) => pick(samples[(samples.indexOf(item) + d + samples.length) % samples.length].name)
  useEffect(() => {
    const node = canvas.current!
    room.current = studio(node)
    const lost = (e: Event) => e.preventDefault()
    const restored = () => restore(i => i + 1)
    node.addEventListener('webglcontextlost', lost)
    node.addEventListener('webglcontextrestored', restored)
    return () => {
      room.current?.dispose()
      node.removeEventListener('webglcontextlost', lost)
      node.removeEventListener('webglcontextrestored', restored)
    }
  }, [device])
  useEffect(() => {
    const { model } = room.current!
    model.clear()
    item.build(model, WORLD, ...args)
    setCount(model.n / FLOATS / 3)
  }, [device, item, args])
  useEffect(() => {
    let handle = 0, prev = 0
    const moving = spin && !item.group
    const signs = signLocations(item).map(({ center }, i) => ({ center, node: boards.current[i]! }))
    const draw = () => {
      const { yaw, pitch } = angle.current
      room.current!.draw(yaw, pitch, pixels, !!item.group, signs)
    }
    const tick = (now: number) => {
      handle = requestAnimationFrame(tick)
      if (prev && now - prev < (moving ? 32 : 90)) return
      if (prev && moving) angle.current.yaw += Math.min(120, now - prev) * 0.00032
      draw()
      prev = now
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [device, item, args, pixels, spin])

  return <main className="prop-room">
    <header>
      <strong>Big Cheese</strong>
      <nav>
        <button className="all" aria-pressed={item.name === 'Everything'}
          onClick={() => pick('Everything')}>All</button>
        <button aria-label="Previous" onClick={() => step(-1)}>‹</button>
        <select aria-label="Show prop" value={item.name} onChange={e => pick(e.target.value)}>
          {Object.entries(sections).map(([name, list]) => <optgroup key={name} label={name}>
            {list.map(d => <option key={d.name}>{d.name}</option>)}
          </optgroup>)}
        </select>
        <button aria-label="Next" onClick={() => step(1)}>›</button>
      </nav>
      <div>
        {[0, 400, 60].map(k => <button key={k} aria-pressed={k === pixels} onClick={() => setPixels(k)}>
          {k ? k + ' px' : 'Fit'}</button>)}
      </div>
    </header>
    <canvas ref={canvas} aria-label={item.name} onPointerDown={e => {
      e.currentTarget.setPointerCapture(e.pointerId)
      setSpin(false)
    }} onPointerMove={e => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
      angle.current.yaw -= e.movementX * 0.009
      angle.current.pitch = clamp(angle.current.pitch + e.movementY * 0.006, 0.02, 1.54)
    }} />
    {labels.map(({ missing }, i) =>
      <div key={i} className="inscription" ref={el => { boards.current[i] = el }}>
        {missing ? 'MOUSE IS\nMISSING' : <small>removed the jump,{'\n'}could not make it.{'\n'}claude</small>}
      </div>)}
    <footer>
      {!item.group &&
        <button aria-pressed={spin} onClick={() => setSpin(!spin)}>{spin ? 'Ⅱ  Pause' : '▶  Turn'}</button>}
      <button onClick={() => pick(item.name)}>Reset</button>
      {item.knobs.map(([name, , max], i) => <label key={name}>
        {name}
        <input type="range" min={0} max={max ?? 1} step={max === undefined ? 0.01 : 1} value={args[i]}
          onChange={e => setArgs(args.map((v, j) => j === i ? +e.target.value : v))} />
        <output>{args[i].toFixed(max === undefined ? 2 : 0)}</output>
      </label>)}
      <span>{count.toLocaleString('en-US')} triangles</span>
    </footer>
  </main>
}
