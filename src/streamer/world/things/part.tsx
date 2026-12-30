import { useEffect, useRef, useState } from 'react'
import { FLOATS, Sink, WORLD, clamp, stamp, turned } from '../../deadwatch/ending/mesh'
import { gold, ink, lathe, teal, white } from '../../roll/props/kit'
import { studio } from '../../roll/props/studio'
import { fleshed } from '../cast/craft/flesh'
import { things, type Thing } from './index'
import './part.css'

const groups: Record<string, Thing[]> = {
  'Last Exit': [things.toolbox, things.tape, things.water, things.snacks, things.suitcase, things.dogCrate, things.tv,
    things.tentRoll, things.tent, things.mattress, things.gasCan, things.lamp],
  'The move': [things.piano, things.clock, things.armchair, things.cake, things.fish, things.cactus, things.gnome,
    things.kayak, things.tuba, things.cheese],
  'CAR GAME (1)': [things.smallBox, things.brickBox, things.longBox, things.tallBox, things.titleBox, things.cardTree,
    things.sun, things.bittenSun, things.waves, things.shark, things.cardHouse, things.moon, things.greenThing],
  'MOUSE GAME (1)': [things.pointer, things.hand, things.hourglass, things.selection, things.close],
  'The neighbours': [things.hobbs, things.caravan, things.deckChair, things.mrHenderson, things.mrsHenderson,
    things.pigeon, things.pigeons],
  'Maple Drive': [things.letterBox, things.mailbox, things.sprinkler, things.washingLine, things.pole,
    things.roadBlock],
  'Last gas': [things.station, things.canopy, things.pump, things.gasSign, things.kiosk, things.loo],
  'Home': [things.house, things.drive, things.bus],
  'The park': [things.bench, things.streetLamp, things.bin, things.picnic, things.plank, things.bridge, things.swing],
  'Outside': [things.oakTree, things.fir, things.poplar, things.bush, things.berryBush, things.flowers, things.cloud,
    things.pebble, things.shale, things.basalt, things.granite, things.chalk, things.sandstone],
}
const list = Object.values(groups).flat()
const key = (item: Thing) => item.id.slice(7)
const captions: Record<string, string> = {
  tv: 'The good TV', hobbs: 'Mr. Hobbs', mrHenderson: 'Mr. Henderson', mrsHenderson: 'Mrs. Henderson',
  lamp: 'Floor lamp', clock: 'Grandfather clock', cake: 'Wedding cake', fish: 'Mounted fish', cheese: 'Whole cheese',
  gnome: 'Garden gnome', cardTree: 'Cardboard tree', cardHouse: 'House front', waves: 'Water flat',
  moon: 'Paper moon', swing: 'Tyre swing', picnic: 'Picnic table', bus: 'Burnt-out bus', pole: 'Telephone pole',
}
const name = (item: Thing) => captions[key(item)] ??
  key(item).replace(/[A-Z]/g, c => ' ' + c.toLowerCase()).replace(/^./, c => c.toUpperCase())
const animated = new Set([things.clock, things.greenThing, things.hobbs, things.mrHenderson, things.mrsHenderson,
  things.pigeons, things.washingLine, things.sprinkler, things.station, things.gasSign, things.loo, things.hourglass])
const query = new URLSearchParams(location.search)
const initial = list.find(item => key(item) === query.get('thing'))
const yawOf = (item: Thing) => [things.hobbs, things.mrHenderson, things.mrsHenderson].includes(item)
  ? 0.826 : item.side ? 0.49 : 1.18

function bounds(model: Sink, pitch: number) {
  let top = -Infinity, bottom = Infinity, left = Infinity, right = -Infinity, radius = 0
  for (let i = 0; i < model.n; i += FLOATS) {
    const x = model.data[i], y = model.data[i + 1], z = model.data[i + 2]
    const v = y * Math.cos(pitch) - z * Math.sin(pitch)
    top = Math.max(top, v)
    bottom = Math.min(bottom, v)
    left = Math.min(left, x)
    right = Math.max(right, x)
    radius = Math.max(radius, x * x + z * z)
  }
  return { top, bottom, left, right, radius: Math.sqrt(radius) }
}

/** This page's painter does not look for figures (cast/craft): they are plain triangles here. */
function plain(model: Sink): void {
  const all = fleshed(model, 2)
  if (all === model) return
  model.clear()
  stamp(model, all, WORLD)
}

// The ink width depends on the height of the canvas. Keep it to one window even on a long, narrow shelf.
const pitchOfShelf = 0.32, pixels = 40
function shelf(far: boolean) {
  const raw = new Sink(), rotated = new Sink()
  const shapes = list.map(item => {
    raw.clear()
    rotated.clear()
    if (far) item.far(raw)
    else item.draw(raw)
    plain(raw)
    stamp(rotated, raw, turned([0, 0, 0], -yawOf(item)))
    return { data: rotated.data.slice(0, rotated.n), ...bounds(rotated, pitchOfShelf) }
  })
  return (model: Sink, w: number, h: number, cols: number, scroll: number, full: number) => {
    model.clear()
    const width = w / cols, height = full / Math.ceil(list.length / cols)
    shapes.forEach(({ data, top, bottom, left, right }, i) => {
      const row = (Math.floor(i / cols) + 0.5) * height - scroll
      if (row > h + 64 || row < -64) return
      const scale = Math.min(60 / (top - bottom), (width - 18) / (right - left))
      const x = (i % cols + 0.5) * width - w / 2 - (left + right) * scale / 2
      const y = row - h / 2 - 11 + (top + bottom) * scale / 2
      rotated.data = data
      rotated.n = data.length
      stamp(model, rotated, turned([x / pixels, 0, y / pixels / Math.sin(pitchOfShelf)], 0), scale / pixels)
    })
  }
}

export default function Things() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [item, setItem] = useState(initial ?? list[0])
  const [all, setAll] = useState(!initial)
  const [small, setSmall] = useState(query.has('small'))
  const [far, setFar] = useState(query.has('far'))
  const [play, setPlay] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [turn, setTurn] = useState(false)
  const [count, setCount] = useState(0)
  const [cols, setCols] = useState(() => Math.max(1, Math.floor(innerWidth / 119)))
  const [height, setHeight] = useState(innerHeight)
  const [device, restore] = useState(0)
  const room = useRef<ReturnType<typeof studio>>()
  const shelfWindow = useRef<HTMLElement>(null)
  const time = useRef(0)
  const eye = useRef({ yaw: yawOf(item), pitch: 0.31 })
  const pick = (next: Thing) => {
    setTurn(false)
    setAll(false)
    setItem(next)
    time.current = 0
    eye.current = { yaw: yawOf(next), pitch: 0.31 }
  }
  const step = (n: number) => pick(list[(list.indexOf(item) + n + list.length) % list.length])
  useEffect(() => {
    const url = new URL(location.href)
    for (const [k, v] of Object.entries({ thing: !all && key(item), far: far && '1', small: small && '1' })) {
      if (v) url.searchParams.set(k, v)
      else url.searchParams.delete(k)
    }
    history.replaceState(null, '', url)
    const press = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement) return
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'Escape') setAll(true)
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [item, all, far, small])
  useEffect(() => {
    const node = canvas.current!
    room.current = studio(node)
    const resize = new ResizeObserver(([entry]) => {
      setCols(Math.max(1, Math.floor(entry.contentRect.width / 119)))
      setHeight(entry.contentRect.height)
    })
    resize.observe(shelfWindow.current!)
    const lost = (e: Event) => e.preventDefault()
    const restored = () => restore(i => i + 1)
    node.addEventListener('webglcontextlost', lost)
    node.addEventListener('webglcontextrestored', restored)
    return () => {
      resize.disconnect()
      node.removeEventListener('webglcontextlost', lost)
      node.removeEventListener('webglcontextrestored', restored)
      room.current?.dispose()
    }
  }, [device])
  useEffect(() => {
    const node = canvas.current!
    const holder = shelfWindow.current!
    const view = room.current!, { model } = view
    const arrange = all ? shelf(far) : null
    model.clear()
    item.draw(model)
    plain(model)
    const rest = bounds(model, 0)
    const radius = rest.radius, top = rest.top + (item === things.greenThing ? 0.82 : 0)
    const r = radius * 1.07, base = r * 0.102
    let handle = 0, prev = 0, last = ''
    const draw = (now: number) => {
      handle = requestAnimationFrame(draw)
      const w = node.clientWidth, h = node.clientHeight
      if (!w || !h) return
      const frame = [w, h, eye.current.yaw, eye.current.pitch, holder.scrollTop].join('/')
      const moving = turn || (play && !far && animated.has(item))
      if (frame === last && now - prev < (all || !moving ? 90 : 32)) return
      if (arrange) {
        if (frame !== last) arrange(model, w, h, cols, holder.scrollTop, holder.scrollHeight)
        view.draw(0, pitchOfShelf, 0, true, [], { center: [0, 0, 0], height: h / pixels, floor: 0 })
        last = frame
        prev = now
        return
      }
      last = frame
      const dt = prev ? Math.min(120, now - prev) * 0.001 : 0
      if (play) time.current += dt
      if (turn) eye.current.yaw += dt * 0.65
      const { yaw, pitch } = eye.current
      prev = now
      model.clear()
      if (far) item.far(model)
      else {
        const beat = time.current % 3.2
        const up = Math.max(0, 1 - ((beat - 1.56) / 0.36) ** 2)
        const down = Math.max(0, 1 - ((Math.abs(beat - 1.56) - 0.5) / 0.14) ** 2)
        item.pose(model, WORLD, { time: time.current, lean: 0.158 * Math.sin(beat * 1.963), hop: up * 0.68,
          squash: down * 0.26 - 0.09 * up, wave: Math.max(0, Math.sin(beat * 1.963 - 2)), open: up })
      }
      plain(model)
      setCount(model.n / FLOATS / 3)
      if (small) return view.draw(yaw, pitch, 60, true, [])
      lathe(model, WORLD, [[-base, r * 0.98], [-base * 0.69, r, teal], [-base * 0.36, r, gold],
        [-base * 0.16, r, white], [0, r * 0.98, white]], ink, 64, 0, 'top')
      const edge = r * Math.sin(pitch)
      const size = Math.max(top * Math.cos(pitch) + 1.55 * edge + base, 2.06 * r * h / w, 2 * edge + base)
      view.draw(yaw, pitch, 0, true, [], { center: [0, (top - base) * 0.5, 0], height: size * 1.15, floor: -base })
    }
    handle = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(handle)
  }, [all, item, cols, far, play, turn, small, device])
  const rows = Math.ceil(list.length / cols)
  return <main className="things-room">
    <header>
      <strong>Big Cheese</strong>
      <nav>
        <button aria-label="Previous" onClick={() => step(-1)}>‹</button>
        <select aria-label="Thing" value={all ? '' : key(item)}
          onChange={e => pick(list.find(it => key(it) === e.target.value)!)}>
          <option value="" disabled>All {list.length} things</option>
          {Object.entries(groups).map(([group, items]) => <optgroup label={group} key={group}>
            {items.map(it => <option value={key(it)} key={it.id}>{name(it)}</option>)}
          </optgroup>)}
        </select>
        <button aria-label="Next" onClick={() => step(1)}>›</button>
      </nav>
      <div>
        <button aria-pressed={all} onClick={() => setAll(!all)}>Shelf</button>
        <button aria-pressed={!all && small} onClick={() => {
          setSmall(all || !small)
          setAll(false)
        }}>60 px</button>
        <button aria-pressed={far} onClick={() => setFar(!far)}>Far</button>
      </div>
    </header>
    <article ref={shelfWindow} className={all ? 'things-shelf' : ''}>
      <div style={{ minHeight: all ? rows * 108 : 0 }}>
        <canvas ref={canvas} style={{ height: all ? height : '100%' }}
          aria-label={all ? 'All things' : name(item)} onPointerDown={e => {
          setTurn(false)
          if (!all) e.currentTarget.setPointerCapture(e.pointerId)
        }} onPointerMove={e => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          eye.current.yaw -= e.movementX * 0.009
          eye.current.pitch = clamp(eye.current.pitch + e.movementY * 0.006, 0.045, 1.47)
        }} />
        {all && <section style={{ gridTemplateColumns: 'repeat(' + cols + ', 1fr)', gridTemplateRows:
          'repeat(' + rows + ', 1fr)' }}>
          {list.map(it => <button key={it.id} onClick={() => { setSmall(false); pick(it) }}>{name(it)}</button>)}
        </section>}
      </div>
    </article>
    {!all && <footer>
      <button aria-pressed={turn} onClick={() => setTurn(!turn)}>Turn</button>
      {animated.has(item) && !far && <button onClick={() => setPlay(!play)}>{play ? 'Pause' : 'Play'}</button>}
      <button onClick={() => pick(item)}>Reset</button>
      <span>{count.toLocaleString('en-US')} triangles</span>
    </footer>}
  </main>
}
