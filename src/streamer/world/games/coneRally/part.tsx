// ?game=streamer&only=world-games-coneRally: the race alone.   &level=0..3 the cup  &seed=1  &bugs=...  &w=1054&h=593  &bot=1  &still=1
// Keys as in the game; R begins again. From a script: rally.run(ticks, 'wd' | 'bot'), rally.eye({at, aim}), rally.state().
import { useEffect, useRef, useState } from 'react'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { carCam, carEye } from '../../ride/careye'
import type { Eye, Input, State, World } from '../../types'
import { WorldView, type Lever } from '../../view'
import { coneRally as game } from '.'
import type { Rally } from './state'

const query = new URLSearchParams(location.search)
const num = (key: string, or: number): number => (query.get(key) ? Number(query.get(key)) : or)
const level = num('level', 0), seed = num('seed', 1), w = num('w', 1054), h = num('h', 593)
const bugs = (query.get('bugs') ?? '').split(',').filter(Boolean)

const typed = (keys: string): Input => {
  const has = (c: string) => Number(keys.includes(c))
  return { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: !!has('e') }
}

export default function RallyPart() {
  const world = useRef<World | null>(null)
  world.current ??= buildNow(game.maps!(level))
  return <Play world={world.current} />
}

function Play({ world }: { world: World }) {
  const begin = (): State => {
    const s = create(world, { seed, ride: game.ride, bugs, at: world.map.start })
    s.game = game.begin(s, world, level)
    return s
  }
  const run = useRef<State>(null as unknown as State)
  if (!run.current) run.current = begin()
  const cam = useRef(carCam())
  const own = useRef<Eye | null>(null)
  const held = useRef(new Set<string>())
  const time = useRef(0)
  const lever = useRef<Lever | null>(null)
  const [still, setStill] = useState(query.get('still') === '1')

  const tick = (keys: Input) => {
    const s = run.current, r = s.game as Rally
    if (!game.holds?.(r, s)) step(world, s, game.input!(r, s, world, keys))
    game.step(r, s, world, keys)
  }
  useEffect(() => {
    const door = {
      run(ticks: number, keys = '') {
        setStill(true)
        for (let i = 0; i < ticks; i++) {
          tick(keys === 'bot' ? game.bot(run.current.game as Rally, run.current, world) : typed(keys))
          if (i > ticks - 90) eye(world, run.current)
        }
        lever.current?.draw()
        const r = run.current.game as Rally
        return `${(r.t / 60).toFixed(1)} s, lap ${r.laps + 1}, ${r.s.toFixed(0)} m, place ${r.place}`
      },
      eye(e: Eye | null) {
        own.current = e && { ...e, up: e.up ?? [0, 1, 0], wide: e.wide ?? 0.86 }
        lever.current?.draw()
      },
      again() { run.current = begin() },
      play() { setStill(false) },
      state: () => run.current,
      cost: () => lever.current?.cost(),
      world,
    }
    Object.assign(window, { rally: door })
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return
      if (/^(Key|Arrow|Space)/.test(e.code)) e.preventDefault()
      held.current.add(e.code)
      if (e.repeat) return
      if (e.code === 'KeyR') run.current = begin()
      game.key?.(run.current.game as Rally, e.key, run.current, world)
    }
    const up = (e: KeyboardEvent) => { held.current.delete(e.code) }
    const clear = () => held.current.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [world])

  const eye = (wd: World, s: State): Eye => {
    if (own.current) return own.current
    const his = carEye(wd, s, cam.current, {})
    return game.eye?.(s.game as Rally, s, wd, his) ?? his
  }
  const frame = (now: number): State => {
    const k = held.current, on = (a: string, b: string) => Number(k.has(`Key${a}`) || k.has(`Arrow${b}`))
    if (still) return run.current
    if (!time.current || time.current < now - 200) time.current = now - 4
    while (time.current + 1000 / 60 <= now) {
      time.current += 1000 / 60
      tick(query.get('bot') ? game.bot(run.current.game as Rally, run.current, world)
        : { drive: on('W', 'Up') - on('S', 'Down'), lean: on('D', 'Right') - on('A', 'Left'), jump: k.has('Space'), squeak: k.has('KeyE') })
    }
    return run.current
  }
  const { Over } = game
  const face = query.get('face') === '0' ? null : { x: w * 0.7875, y: h * 0.533, w: w * 0.2125, h: h * 0.467 }
  return <main className="world-page">
    <div className="world-stage" style={{ width: w, height: h }}>
      <WorldView world={world} frame={frame} eye={eye} still={still} lever={lever} look={{ style: game.style, face, ...game.look?.(run.current.game as Rally, run.current, world) }}
        more={(sink, s, shot) => game.draw?.(s.game as Rally, sink, s, world, shot)}>
        {(s, shot) => Over && <Over r={s.game as Rally} s={s} w={world} shot={shot} press={(key) => game.key?.(s.game as Rally, key, s, world)} />}
      </WorldView>
      {face && <div className="world-face" />}
    </div>
  </main>
}
