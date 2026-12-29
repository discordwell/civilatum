// ?game=streamer&only=world: the open world alone, and the tools to look at it while one builds.
//   &map=island  &ride=wheel|wagon|card|racer|stunt|family  &at=<spot>  &look=<spot|above|map>  &style=trash|1985|...  &finish=trail:0.3,rally:0  &bugs=...  &seed=7  &bot=1 the autopilot
//   &w=1054&h=593 the window on the desk, with the streamer's face over its corner  &bare=1 the picture alone  &still=1 only when asked
// F lets the eye go: W A S D, Q and E down and up, the pointer turns it. M is the map. R begins again.
// From a script, much faster than real time: world.run(ticks, 'wd' or 'bot'), world.look('plate'), world.goto('coast'), world.state(), world.cost(), world.map().
import { useCallback, useEffect, useRef, useState } from 'react'
import { buildWorld } from './land/build'
import { flying, mapEye, spotEye, type Fly } from './land/eyes'
import { pilot } from './land/pilot'
import { eyeOf } from './land/stroll'
import { create, step } from './ride'
import { MAPS } from './maps'
import type { Eye, Input, Look, Shot, Spot, State, Style, World } from './types'
import { WorldView, type Lever } from './view'

const query = new URLSearchParams(location.search)
const STYLES: Style[] = ['trash', '1985', 'card', 'toy', 'sunset', 'storm', 'grey']
const TICK = 1000 / 60
const RIDES = ['wheel', 'wagon', 'card', 'racer', 'stunt', 'family'] as const
const ride = RIDES.find((r) => r === query.get('ride')) ?? 'wheel'
const num = (key: string): number | undefined => (query.get(key) ? Number(query.get(key)) : undefined)
const pairs = (text: string | null): Record<string, number> =>
  Object.fromEntries((text ?? '').split(',').filter(Boolean).map((p) => [p.split(':')[0], Number(p.split(':')[1] ?? 1)]))

/** 'wd' or 'w space': the keys as an input. */
function typed(keys: string | Input = ''): Input {
  if (typeof keys !== 'string') return keys
  const k = keys.toLowerCase().replace('space', '_')
  const has = (c: string) => Number(k.includes(c))
  return { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: !!has('e') }
}

/** Builds a map a slice a frame, and says how long it took and how long its longest slice was. */
function useWorld(id: string): { world: World | null; built: { all: number; longest: number; slices: number } } {
  const [world, setWorld] = useState<World | null>(null)
  const built = useRef({ all: 0, longest: 0, slices: 0 })
  useEffect(() => {
    let gone = false
    const work = buildWorld(MAPS[id])
    built.current = { all: 0, longest: 0, slices: 0 }
    setWorld(null)
    const go = () => {
      if (gone) return
      const from = performance.now()
      const slice = work.next()
      const took = performance.now() - from
      const b = built.current
      Object.assign(b, { all: b.all + took, longest: Math.max(b.longest, took), slices: b.slices + 1 })
      if (slice.done) setWorld(slice.value)
      else setTimeout(go)
    }
    go()
    return () => { gone = true }
  }, [id])
  return { world, built: built.current }
}

type Seen = 'behind' | 'fly' | 'map' | Eye

export default function WorldPart() {
  const [id, setId] = useState(() => (MAPS[query.get('map') ?? ''] ? query.get('map')! : 'island'))
  const { world, built } = useWorld(id)
  return <main className="world-page">
    {world ? <Stage key={id} world={world} built={built} setMap={setId} /> : <p>The world is being built</p>}
  </main>
}

function Stage({ world, built, setMap }: { world: World; built: object; setMap(id: string): void }) {
  const spotOf = (name: string | null): Spot => (name && world.spots[name]) || world.spots.start
  const bugs = (query.get('bugs') ?? '').split(',').filter(Boolean)
  const run = useRef<State>(null as unknown as State)
  if (!run.current) run.current = create(world, { ride, seed: num('seed') ?? 1, bugs, at: spotOf(query.get('at')) })
  const seen = useRef<Seen>('behind')
  const fly = useRef<Fly>({ at: [0, 40, 300], yaw: Math.PI / 2, pitch: -0.2 })
  const held = useRef(new Set<string>())
  const time = useRef(0)
  const lever = useRef<Lever | null>(null)
  const auto = useRef(pilot())
  const [bot, setBot] = useState(query.get('bot') === '1')
  const [still, setStill] = useState(query.get('still') === '1')
  const [open, setOpen] = useState(false)
  const [named, setNamed] = useState(false)
  const [look, setLook] = useState<Look>({ style: (STYLES.find((s) => s === query.get('style'))) ?? 'trash', finish: pairs(query.get('finish')) })
  const bare = query.get('bare') === '1'
  const [w, h] = [num('w'), num('h')]
  const face = w && h && !bare ? { x: w * 0.7875, y: h * 0.533, w: w * 0.2125, h: h * 0.467 } : null

  const watch = useCallback((to: Seen | string | null) => {
    if (to === 'map' || to === 'above') setNamed(true)
    else setNamed(false)
    if (typeof to === 'string' && to !== 'behind' && to !== 'fly' && to !== 'map') {
      const name = to
      seen.current = name === 'above' ? 'map' : world.spots[name] ? spotEye(world, world.spots[name]) : 'behind'
    } else seen.current = (to as Seen) ?? 'behind'
  }, [world])

  const goto = useCallback((name: string | Spot) => {
    const at = typeof name === 'string' ? spotOf(name) : name
    run.current = create(world, { ride, seed: run.current.seed, bugs: run.current.bugs, at })
    seen.current = 'behind'
    setNamed(false)
  }, [world])

  useEffect(() => {
    if (query.get('look')) watch(query.get('look'))
    const draw = () => lever.current?.draw()
    const door = {
      run(ticks: number, keys?: string | Input) {
        setStill(true)
        if (seen.current === 'map') watch('behind')
        for (let i = 0; i < ticks; i++) step(world, run.current, keys === 'bot' ? auto.current(world, run.current) : typed(keys))
        draw()
        return run.current.ride.at.map((v) => Math.round(v * 10) / 10)
      },
      look(to: Seen | string | null) {
        setStill(true)
        watch(to)
        draw()
      },
      goto(to: string | Spot) {
        setStill(true)
        goto(to)
        draw()
      },
      map() { door.look('map') },
      play() { setStill(false) },
      state: () => run.current,
      cost: () => ({ ...lever.current?.cost(), built }),
      world,
    }
    Object.assign(window, { world: door })
    if (still) draw()
    return () => { Reflect.deleteProperty(window, 'world') }
  }, [world])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return
      if (/^(Key|Arrow|Space)/.test(e.code)) e.preventDefault()
      held.current.add(e.code)
      if (e.repeat) return
      if (e.code === 'KeyR') goto(query.get('at') ?? 'start')
      if (e.code === 'KeyM') watch(seen.current === 'map' ? 'behind' : 'map')
      if (e.code === 'KeyF') {
        if (seen.current !== 'fly') {
          const from = eyeOf(world, run.current)
          fly.current = { at: from.at, yaw: run.current.ride.yaw, pitch: -0.15 }
        }
        watch(seen.current === 'fly' ? 'behind' : 'fly')
      }
    }
    const up = (e: KeyboardEvent) => { held.current.delete(e.code) }
    const clear = () => held.current.clear()
    const move = (e: PointerEvent) => {
      if (seen.current !== 'fly' || !e.buttons) return
      fly.current.yaw -= e.movementX * 0.004
      fly.current.pitch = Math.max(-1.5, Math.min(1.5, fly.current.pitch - e.movementY * 0.004))
    }
    const all = { keydown: down, keyup: up, blur: clear, pointermove: move }
    for (const [k, f] of Object.entries(all)) window.addEventListener(k, f as EventListener)
    return () => { for (const [k, f] of Object.entries(all)) window.removeEventListener(k, f as EventListener) }
  }, [world, goto, watch])

  const frame = (now: number): State => {
    const k = held.current
    const on = (a: string, b: string) => Number(k.has(`Key${a}`) || k.has(`Arrow${b}`))
    if (seen.current === 'fly') flying(fly.current, k)
    const keys: Input = seen.current === 'fly' ? {} : { drive: on('W', 'Up') - on('S', 'Down'), lean: on('D', 'Right') - on('A', 'Left'), jump: k.has('Space'),
      squeak: k.has('KeyE') }
    if (still) return run.current
    if (!time.current || time.current < now - 200) time.current = now - TICK / 4
    while (time.current + TICK <= now) {
      time.current += TICK
      step(world, run.current, bot ? auto.current(world, run.current) : keys)
    }
    return run.current
  }
  const eye = (wd: World, s: State, wide: number): Eye =>
    seen.current === 'behind' ? eyeOf(wd, s) : seen.current === 'map' ? mapEye(wd, wide)
      : seen.current === 'fly' ? { at: fly.current.at, aim: ahead(fly.current), up: [0, 1, 0], wide: 0.95 } : seen.current

  return <>
    <div className="world-stage" style={{ width: w, height: h }}>
      <WorldView world={world} frame={frame} eye={eye} look={{ ...look, face }} still={still} lever={lever}>
        {(_, shot) => named && <Names world={world} shot={shot} />}
      </WorldView>
      {face && <div className="world-face" />}
    </div>
    {!bare && <aside>
      <button aria-expanded={open} onClick={(e) => { setOpen(!open); e.currentTarget.blur() }}>World</button>
      {open && <div className="world-panel">
        <h2>Map</h2>
        <div className="world-row">{Object.keys(MAPS).map((m) => <button key={m} aria-pressed={m === world.map.id} onClick={() => setMap(m)}>{m}</button>)}</div>
        <h2>Go to</h2>
        <div className="world-row">{Object.keys(world.spots).map((s) => <button key={s} onClick={(e) => { goto(s); e.currentTarget.blur() }}>{s}</button>)}</div>
        <h2>Look</h2>
        <div className="world-row">{(['behind', 'fly', 'map'] as const).map((s) => <button key={s} onClick={(e) => { watch(s); e.currentTarget.blur() }}>{s}</button>)}</div>
        <h2>Hands</h2>
        <div className="world-row"><button aria-pressed={bot} onClick={(e) => { setBot(!bot); e.currentTarget.blur() }}>the autopilot rolls</button></div>
        <h2>Style</h2>
        <div className="world-row">{STYLES.map((s) => <button key={s} aria-pressed={look.style === s} onClick={() => setLook({ ...look, style: s })}>{s}</button>)}</div>
        <h2>How finished</h2>
        {world.map.places.map((p) => <label key={p.id}>{p.id}
          <input type="range" min={0} max={1} step={0.05} value={look.finish?.[p.id] ?? 1}
            onChange={(e) => setLook({ ...look, finish: { ...look.finish, [p.id]: Number(e.target.value) } })} />
          <output>{(look.finish?.[p.id] ?? 1).toFixed(2)}</output></label>)}
      </div>}
    </aside>}
  </>
}

const ahead = ({ at, yaw, pitch }: Fly): Eye['aim'] =>
  [at[0] + Math.cos(yaw) * Math.cos(pitch) * 30, at[1] + Math.sin(pitch) * 30, at[2] - Math.sin(yaw) * Math.cos(pitch) * 30]

/** On the map: every place and every spot by its name. */
function Names({ world, shot }: { world: World; shot: Shot }) {
  return <>{Object.entries(world.spots).map(([name, { at }]) => {
    const p = shot.see(at)
    return p && <span key={name} className="world-name" data-kind={name.includes('.') ? 'spot' : 'place'}
      style={{ transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)` }}>{name.includes('.') ? name.split('.')[1] : name}</span>
  })}</>
}
