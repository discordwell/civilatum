import { useEffect, useRef, useState } from 'react'
import { cast, type Item } from './catalogue'
import { preset, stand } from './stand'
import { clamp } from './paint'
import './part.css'

const query = new URLSearchParams(location.search)
const first = cast.find(it => it.id === query.get('cast')) ?? cast[0]
const groups = [...new Set(cast.map(it => it.group))]

function Lineup({ current, small, far, pick }: {
  current: Item
  small: boolean
  far: boolean
  pick: (item: Item) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [slots, setSlots] = useState<ReturnType<ReturnType<typeof stand>['lineup']>>()
  useEffect(() => {
    const node = canvas.current!
    const row = stand(node)
    let prev = 0, handle = 0
    const tick = (now: number) => {
      handle = requestAnimationFrame(tick)
      if (prev && now - prev < 100) return
      const next = row.lineup(small, +far)
      setSlots(next)
      prev = now
    }
    handle = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(handle)
      row.dispose()
    }
  }, [small, far])
  return <section className={small ? 'cast-sheet' : 'cast-strip'}>
    <canvas ref={canvas} aria-label="Lineup" />
    {slots?.map(({ item, ...style }) =>
      <button key={item.id} aria-label={item.name} aria-current={current === item} title={item.name}
        style={style} onClick={() => pick(item)} />)}
  </section>
}

export default function CastRoom() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const room = useRef<ReturnType<typeof stand>>()
  const [item, setItem] = useState(first)
  const [pose, setPose] = useState(() => preset(first))
  const [all, setAll] = useState(query.has('all'))
  const [small, setSmall] = useState(query.has('small'))
  const [far, setFar] = useState(query.has('far'))
  const [moving, play] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [count, setCount] = useState(0)
  const [device, restore] = useState(0)
  const time = useRef(0)
  const posed = useRef<(() => void) | null>(null)
  const angle = useRef({ yaw: first.yaw, pitch: first.pitch })
  function pick(next: typeof item) {
    setItem(next)
    if (all) setSmall(false)
    setPose(preset(next))
    time.current = 0
    angle.current = { yaw: next.yaw, pitch: next.pitch }
  }
  const step = (d: number) => pick(cast[(cast.indexOf(item) + d + cast.length) % cast.length])
  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('cast', item.id)
    for (const [key, v] of Object.entries({ all, small, far }))
      if (v) url.searchParams.set(key, '1')
      else url.searchParams.delete(key)
    history.replaceState(null, '', url)
  }, [item, all, small, far])
  useEffect(() => {
    const node = canvas.current!
    room.current = stand(node)
    // For a script: castroom.group([{ id: 'mother' }], yaw, pitch, [0, 1, 0], 4), and the picture stands until somebody touches the page.
    Object.assign(window, { castroom: { group: (...all: Parameters<ReturnType<typeof stand>['group']>) => { posed.current = () => room.current!.group(...all) } } })
    const lost = (e: Event) => e.preventDefault()
    const ready = () => restore(n => n + 1)
    node.addEventListener('webglcontextlost', lost)
    node.addEventListener('webglcontextrestored', ready)
    return () => {
      room.current?.dispose()
      node.removeEventListener('webglcontextlost', lost)
      node.removeEventListener('webglcontextrestored', ready)
    }
  }, [device])
  useEffect(() => {
    let handle = 0, prev = 0
    const tick = (now: number) => {
      handle = requestAnimationFrame(tick)
      if (prev && now - prev < (moving ? 31 : 54)) return
      if (posed.current) return posed.current()
      if (!all || !small) {
        if (prev && moving) time.current += Math.min(120, now - prev) * 0.001
        const { yaw, pitch } = angle.current
        const p = { ...pose, ...(moving && item.act(time.current, pose)), far: +far }
        setCount(room.current!.draw(item, p, yaw, pitch, small))
      }
      prev = now
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [item, moving, pose, all, small, far, device])
  return <main className="cast-room">
    <header>
      <strong>Big Cheese</strong>
      <nav>
        <button aria-label="Previous" onClick={() => step(-1)}>‹</button>
        <select aria-label="Cast" value={item.id} onChange={e => pick(cast.find(d => d.id === e.target.value)!)}>
          {groups.map(g => <optgroup key={g} label={g}>
            {cast.filter(it => it.group === g).map(it => <option key={it.id} value={it.id}>{it.name}</option>)}
          </optgroup>)}
        </select>
        <button aria-label="Next" onClick={() => step(1)}>›</button>
      </nav>
      <div>
        <button aria-pressed={all} onClick={() => setAll(!all)}>Lineup</button>
        <button aria-pressed={small} onClick={() => setSmall(!small)}>60 px</button>
        <button aria-pressed={far} onClick={() => setFar(!far)}>Far</button>
      </div>
    </header>
    <section hidden={all && small} onPointerDown={() => { posed.current = null }}>
      <canvas ref={canvas} aria-label={item.name} onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId)
      }} onPointerMove={e => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        angle.current.yaw -= e.movementX * 0.009
        angle.current.pitch = clamp(angle.current.pitch + e.movementY * 0.006, 0.04, 1.47)
      }} />
      <aside>
        <b>{item.group}</b>
        <span>{count.toLocaleString('en-US')} triangles</span>
      </aside>
    </section>
    {all && <Lineup current={item} small={small} far={far} pick={pick} />}
    {(!all || !small) && <footer>
      <div>
        <button aria-pressed={moving} onClick={() => {
          if (moving) {
            const snapshot = { ...pose, ...item.act(time.current, pose) }
            for (const [key, , , , max = 1] of item.knobs)
              if (snapshot[key] > max) snapshot[key] %= max
            setPose(snapshot)
          }
          play(!moving)
        }}>{moving ? 'Ⅱ  Pause' : '▶  Play'}</button>
        <button onClick={() => { play(false); pick(item) }}>Reset</button>
      </div>
      {item.knobs.map(([k, label, , min = 0, max = 1, step = 0.01]) => <label key={k}>
        <span>{label}<output>{pose[k].toFixed(step < 1 ? 2 : 0)}</output></span>
        <input type="range" min={min} max={max} step={step} value={pose[k]} onChange={e => {
          play(false)
          setPose({ ...pose, [k]: +e.target.value })
        }} />
      </label>)}
    </footer>}
  </main>
}
