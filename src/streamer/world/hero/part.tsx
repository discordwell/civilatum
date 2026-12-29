import { useLayoutEffect, useRef, useState } from 'react'
import { clamp, dot, FLOATS, mix3, turned, type V3 } from '../../deadwatch/ending/mesh'
import { ease } from '../../roll/math'
import { bounds, studio } from '../../roll/props/studio'
import '../../roll/props/part.css'
import { camera, example, eye, groups, lens, poses, rides, stillTime, type Ride } from './demo'
import { kinds } from './act'
import { set } from './set'
import { sample } from './sample'
import { garage } from './garage'
import type { HeroFrames } from './props'
import { Sheet } from './sheet'
import './part.css'

const query = new URLSearchParams(location.search)

export default function HeroRoom() {
  const [size, sheet] = useState([300, 120, 50].find(k => k === Number(query.get('sheet'))) ?? 0)
  const [pose, select] = useState(poses.find(v => v === query.get('pose')) ?? 'Trot')
  const [ride, mount] = useState<Ride>('auto')
  const [group, filter] = useState('All')
  const [lean, bank] = useState(0)
  const [hats, wear] = useState(clamp(Math.round(Number(query.get('hats')) || 0), 0, 30))
  const [playing, play] = useState(!query.has('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [spin, turn] = useState(playing && !kinds.includes(pose) && !groups.Mirror.includes(pose))
  const [time, seek] = useState(playing ? 0 : stillTime(pose))
  const [device, refresh] = useState(0)
  const [count, triangles] = useState(0)
  const stand = useRef<HTMLCanvasElement>(null)
  const chase = useRef<HTMLCanvasElement>(null)
  const angle = useRef({ ...lens(pose) })
  const views = useRef<ReturnType<typeof studio>[]>([])

  useLayoutEffect(() => {
    const canvases = [stand.current!, chase.current!]
    views.current = canvases.map(c => studio(c))
    const lost = (e: Event) => e.preventDefault()
    const restored = () => refresh(n => n + 1)
    for (const c of canvases) {
      c.addEventListener('webglcontextlost', lost)
      c.addEventListener('webglcontextrestored', restored)
    }
    return () => {
      for (const c of canvases) {
        c.removeEventListener('webglcontextlost', lost)
        c.removeEventListener('webglcontextrestored', restored)
      }
      views.current.forEach(v => v.dispose())
    }
  }, [device])

  useLayoutEffect(() => {
    if (size) return
    let prev = 0, start = time, id = 0
    function draw(now: number) {
      id = requestAnimationFrame(draw)
      if (prev && now - prev < 32) return
      const dt = prev ? Math.min(0.12, (now - prev) / 1000) : 0
      prev = now
      if (spin) angle.current.yaw += dt * 0.42
      if (playing) {
        start = (start + dt) % 12
        seek(start)
      }
      const state = example(pose, start, lean, hats, ride)
      views.current.forEach((v, i) => {
        const m = v.model
        m.clear()
        const { x, y, radius, car, water, from } = set(m, state, i === 0)
        const skip = m.n / FLOATS
        const mirror = groups.Mirror.includes(pose)
        const viewer = i && !mirror ? eye : lens(pose)
        const frames: HeroFrames = {}
        sample(m, state, camera(viewer.yaw, viewer.pitch), pose, frames)
        const { yaw, pitch } = i ? viewer : angle.current
        const air = state.ride.air ? 1.16 : 0
        const extra = (water ? 0 : 6.7 * Math.log(1 + hats * 0.052)) + air
        const canvas = i ? chase.current! : stand.current!
        const aspect = canvas.clientHeight / Math.max(1, canvas.clientWidth)
        const r = state.ride
        const vanished = r.kind === 'car' && state.act?.kind === 'nothing'
        const solo = state.foot
        const middle = solo ? solo.o[1] + 0.76 : (water ? 0.72 : 1.58) + y / 2
        const center: V3 = vanished
          ? [garage[r.model].seat[0], garage[r.model].seat[1] + 1.28 + extra * 0.46, garage[r.model].seat[2]]
          : [x, middle + extra * 0.46, 0]
        let fit = Math.max((solo ? 2.48 : 5.2) - y + extra, (radius * 2 + (car ? 1.1 : 0.63)) * aspect)
        if (vanished) fit = 2.84 + extra
        // Leave the lens still during the stride. Widen it only if he would leave
        // the picture (a tower over on its side, a flying driver or a very high eye).
        const view = turned(center, yaw, -pitch)
        const room = (d: V3) => {
          const [lo, hi] = bounds(m, d, vanished ? skip * FLOATS : from)
          const c = dot(d, center)
          return 2.12 * Math.max(hi - c, c - lo)
        }
        fit = Math.max(fit, room(view.x) * aspect, room(view.y))
        let height = i ? Math.max(9.65, fit) : fit
        let aim = center
        // The last shot in Last Exit. Leave the left view on him as the right one goes black.
        if (i && frames.mouth && state.act?.kind === 'bite') {
          const age = (state.tick - state.act.tick) / 60
          const push = ease((age - 0.69) / 1.34)
          aim = mix3(center, frames.mouth.o, ease(push * 1.88))
          height *= (0.28 * Math.min(1, aspect) / height) ** push
        }
        v.draw(yaw, pitch, 0, true, [], { center: aim, height, floor: i ? y : y - 0.24, start: skip })
        if (i) triangles((m.n / FLOATS - skip) / 3)
      })
    }
    id = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(id)
  }, [device, size, spin, playing, playing ? null : time, pose, hats, lean, ride])

  const pick = (name: string) => {
    sheet(0)
    select(name)
    angle.current = { ...lens(name) }
    if (!kinds.includes(name) || size) mount('auto')
    if (groups.Mirror.includes(name) || kinds.includes(name)) turn(false)
    seek(playing ? 0 : stillTime(name))
    const url = new URL(location.href)
    url.searchParams.delete('sheet')
    url.searchParams.set('pose', name)
    history.replaceState(null, '', url)
  }
  const step = (d: number) => pick(poses[(poses.indexOf(pose) + d + poses.length) % poses.length])
  return <main className="hero-room prop-room">
    <header>
      <strong>Big Cheese</strong>
      {!size && <nav>
        <button aria-label="Previous pose" onClick={() => step(-1)}>‹</button>
        <select value={pose} onChange={e => pick(e.target.value)} aria-label="Pose">
          {Object.entries(groups).map(([name, options]) => <optgroup key={name} label={name}>
            {options.map(p => <option key={p}>{p}</option>)}
          </optgroup>)}
        </select>
        <button aria-label="Next pose" onClick={() => step(1)}>›</button>
        {kinds.includes(pose) && <select value={ride} aria-label="Ride" onChange={e => mount(e.target.value as Ride)}>
          {Object.entries(rides).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
        </select>}
      </nav>}
      {!!size && <select aria-label="Pose group" value={group} onChange={e => filter(e.target.value)}>
        <option value="All">All poses</option>
        {Object.keys(groups).map(key => <option key={key}>{key}</option>)}
      </select>}
      <div>
        <button aria-pressed={!size} onClick={() => sheet(0)}>Stand</button>
        <button aria-pressed={!!size} onClick={() => sheet(size || 120)}>Pose sheet</button>
        {size > 0 && [300, 120, 50].map(k =>
          <button key={k} aria-pressed={size === k} onClick={() => sheet(k)}>{k} px</button>)}
      </div>
    </header>
    {size > 0 && <Sheet key={group} group={group} size={size} hats={hats} lean={lean} pick={pick}/>}
    <section hidden={!!size}>
      <figure>
        <canvas ref={stand} aria-label="Turntable" onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId)
          turn(false)
        }} onPointerMove={e => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          angle.current.yaw -= e.movementX * 0.009
          angle.current.pitch = clamp(angle.current.pitch + e.movementY * 0.006, 0.02, 1.48)
        }}/>
        <figcaption><button aria-pressed={spin} onClick={() => turn(!spin)}>Turn</button></figcaption>
      </figure>
      <figure>
        <canvas ref={chase} aria-label="Chase camera"/>
        <figcaption>{groups.Mirror.includes(pose) ? 'Mirror' : 'Chase camera'}</figcaption>
      </figure>
    </section>
    <footer>
      {!size && <>
        <button aria-pressed={playing} onClick={() => play(!playing)}>{playing ? 'Ⅱ Pause' : '▶ Play'}</button>
        <label>Time <input type="range" min="0" max="12" step="0.01" value={time}
          onChange={e => { play(false); seek(+e.target.value) }}/><output>{time.toFixed(2)} s</output></label>
      </>}
      <label>Lean <input type="range" min="-0.9" max="0.9" step="0.01" value={lean}
        onChange={e => bank(+e.target.value)}/><output>{lean.toFixed(2)}</output></label>
      <label>Hats <input type="range" min="0" max="30" value={hats}
        onChange={e => wear(+e.target.value)}/><output>{hats}</output></label>
      {!size && <span>{count.toLocaleString('en-US')} triangles</span>}
    </footer>
  </main>
}
