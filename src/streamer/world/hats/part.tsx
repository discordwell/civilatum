import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { clamp } from '../../deadwatch/ending/mesh'
import { tone } from '../../../ui/audio/synth'
import { squeak as peep } from '../../roll/bangs'
import { fitting, stickers } from './fitting'
import { hats } from './index'
import '@fontsource-variable/archivo/wdth.css'
import './part.css'

const names: Record<string, string> = {
  wagon: 'Covered wagon', box: 'Car Game (1)', cone: 'Golden cone', goggles: 'Flip Lot', dad: 'Dad’s luggage',
  cube: 'Grey cube', ten: 'Perfect ten',
  light: 'Traffic light', fish: 'Fishbowl', brush: 'Toilet brush', pancakes: 'Short stack', storm: 'Local storm',
  lamp: 'Bedside lamp', teapot: 'Teapot', anvil: 'Anvil',
  propeller: 'Propeller', windsock: 'Windsock', duck: 'Rubber duck', cuckoo: 'Cuckoo clock', disco: 'Disco ball',
  jack: 'Jack in the box',
  crown: 'His Majesty', cowboy: 'Trail West', party: 'Party hat', viking: 'Viking', top: 'Top hat',
  sombrero: 'Sombrero', bowler: 'Bowler', tiny: 'Tiny hat', tinier: 'Even tinier hat',
}

const query = new URLSearchParams(location.search)
const initial = Math.max(0, hats.findIndex(h => h.id === query.get('hat')))
const startCount = clamp(Math.round(Number(query.get('tower'))) || 12, 1, hats.length)
const order = hats.map((_, i) => i)
function shuffle() {
  const list = [...order]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = list[i]
    list[i] = list[j]
    list[j] = temp
  }
  return list
}

export default function HatRoom() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const atlas = useRef<HTMLCanvasElement>(null)
  const icons = useRef<HTMLCanvasElement[]>([])
  const room = useRef<ReturnType<typeof fitting>>()
  const sound = useRef<AudioContext>()
  const [device, restore] = useState(0)
  const [pick, choose] = useState(initial)
  const [tower, stack] = useState(query.has('tower'))
  const [small, shrink] = useState(query.has('small'))
  const [list, setList] = useState(order)
  const [count, setCount] = useState(startCount)
  const [speed, setSpeed] = useState(0)
  const [paused, pause] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  const worn = tower ? list.slice(0, count) : [pick]
  const name = names[hats[pick].id]
  function next(d: number) {
    choose((pick + d + hats.length) % hats.length)
  }
  function squeak() {
    const r = room.current
    if (r) r.view.squeaked = r.view.t
    pause(false)
    if (!window.AudioContext) return
    const ctx = sound.current ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const out = { ctx, dest: ctx.destination }
    peep(out, ctx.currentTime, 1480, 1.6)
    if (worn.some(i => hats[i].id === 'duck')) {
      // The lower voice comes from the hat.
      tone(out, { t: ctx.currentTime + 0.073, f: 347, to: 214, type: 'sawtooth', glide: 0.119, a: 0.012,
        hold: 0.065, d: 0.134, peak: 0.26, bp: 1570, bpTo: 901, q: 4, vib: [36, 78] })
    }
  }
  function select(i: number) {
    if (!tower) return choose(i)
    const rest = list.filter(n => n !== i)
    if (worn.includes(i)) {
      if (count === 1) return
      setList([...rest, i])
      setCount(count - 1)
    } else {
      rest.splice(count, 0, i)
      setList(rest)
      setCount(count + 1)
    }
  }

  useEffect(() => () => { void sound.current?.close() }, [])
  useLayoutEffect(() => {
    const node = canvas.current!
    const r = room.current = fitting(node)
    const clear = stickers(atlas.current!, icons.current)
    const lost = (event: Event) => event.preventDefault()
    const restored = () => restore(n => n + 1)
    node.addEventListener('webglcontextlost', lost)
    node.addEventListener('webglcontextrestored', restored)
    return () => {
      node.removeEventListener('webglcontextlost', lost)
      node.removeEventListener('webglcontextrestored', restored)
      clear()
      r.dispose()
    }
  }, [device])
  useLayoutEffect(() => {
    const r = room.current!
    const items = worn.map(i => hats[i])
    let handle = 0, prev = 0
    const draw = (now: number) => {
      handle = requestAnimationFrame(draw)
      if (prev && now - prev < (paused ? 100 : 16)) return
      if (prev && !paused) {
        const dt = Math.min(0.1, (now - prev) / 1000)
        r.view.t += dt
        r.view.turn -= speed * dt
      }
      r.draw(items, speed)
      prev = now
    }
    draw(0)
    const key = (e: KeyboardEvent) => {
      if (!e.repeat && e.key.toLowerCase() === 'e') squeak()
      if (e.target instanceof HTMLInputElement || tower) return
      if (e.key === 'ArrowRight') next(1)
      if (e.key === 'ArrowLeft') next(-1)
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      cancelAnimationFrame(handle)
    }
  }, [device, paused, speed, pick, count, tower, list])

  return <main className={'hat-room' + (small ? ' small' : '')}>
    <header>
      <strong>Big Cheese</strong>
      <nav>
        <button aria-pressed={!tower} onClick={() => stack(false)}>Try on</button>
        <button aria-pressed={tower} onClick={() => stack(true)}>Tower</button>
      </nav>
      <button aria-pressed={small} onClick={() => shrink(!small)}>40 px</button>
    </header>
    <section>
      <aside>
        {tower ? <>
          <label>Hats <input type="range" min={1} max={hats.length} value={count}
            onChange={e => setCount(+e.currentTarget.value)} /><output>{count}</output></label>
          <button onClick={() => setList(shuffle())}>Shuffle</button>
        </> : <>
          <button aria-label="Previous" onClick={() => next(-1)}>‹</button>
          <h1>{name}</h1>
          <button aria-label="Next" onClick={() => next(1)}>›</button>
        </>}
      </aside>
      <canvas className="model" ref={canvas} aria-label={tower ? 'Hat tower' : name}
        onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={e => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          const v = room.current!.view
          v.yaw -= e.movementX * 0.009
          v.pitch = clamp(v.pitch + e.movementY * 0.006, 0.04, 1.24)
        }} onDoubleClick={() => Object.assign(room.current!.view, { yaw: 0.09, pitch: 0.265 })} />
      <footer>
        <button onClick={() => pause(!paused)}>{paused ? 'Play' : 'Pause'}</button>
        <label>Speed<input type="range" min={0} max={12} value={speed}
          onChange={e => setSpeed(+e.currentTarget.value)} /></label>
        <button onClick={squeak}>Squeak <kbd>E</kbd></button>
      </footer>
    </section>
    <div className="sheet">
      {hats.map(({ id }, i) =>
        <button key={id} aria-label={names[id]} title={names[id]} aria-pressed={worn.includes(i)}
          onClick={() => select(i)}>
          <canvas ref={node => { if (node) icons.current[i] = node }} />
          {tower && worn.includes(i) && <b>{worn.indexOf(i) + 1}</b>}
        </button>)}
    </div>
    <canvas ref={atlas} className="atlas" />
  </main>
}
