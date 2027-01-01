// ?game=streamer&only=world-games-flipLot: Flip Lot alone, on its own map.
//   &level=0  &bugs=...  &seed=7  &at=<spot>  &w=1054&h=593 with the streamer's face  &still=1 only when asked
// From a script: flip.run(ticks, 'wd') plays on and draws, flip.go(ticks, keys) plays on without a picture, flip.state(), flip.game(), flip.again(level), flip.eye(eye | null).
import { useCallback, useEffect, useRef, useState } from 'react'
import { buildWorld } from '../../land/build'
import { rest } from '../../land/rest'
import { create, eyeOf, step } from '../../ride'
import type { Eye, Input, Look, State, World } from '../../types'
import { WorldView, type Lever } from '../../view'
import { game, type Evening } from '.'

const query = new URLSearchParams(location.search)
const num = (key: string): number | undefined => (query.get(key) ? Number(query.get(key)) : undefined)
const TICK = 1000 / 60

function typed(keys: string | Input = ''): Input {
  if (typeof keys !== 'string') return keys
  const k = keys.toLowerCase().replace('space', '_')
  const has = (c: string) => Number(k.includes(c))
  return { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: !!has('e') }
}

export default function FlipLotPart() {
  const [world, setWorld] = useState<World | null>(null)
  useEffect(() => {
    let gone = false
    const work = buildWorld(game.map)
    const go = () => {
      if (gone) return
      const slice = work.next()
      if (slice.done) setWorld(slice.value)
      else void rest().then(go)
    }
    go()
    return () => { gone = true }
  }, [])
  return <main className="world-page">{world ? <Play world={world} /> : <p>Pumping up the tyres</p>}</main>
}

function Play({ world }: { world: World }) {
  const begin = useCallback((level: number): State => {
    const at = world.spots[query.get('at') ?? 'start'] ?? world.spots.start
    const s = create(world, { ride: 'stunt', seed: num('seed') ?? 1, bugs: (query.get('bugs') ?? '').split(',').filter(Boolean), at })
    s.game = game.begin(s, world, level)
    return s
  }, [world])
  const run = useRef<State>(null as unknown as State)
  if (!run.current) run.current = begin(num('level') ?? 0)
  const from = useRef<Eye | null>(null)
  const held = useRef(new Set<string>())
  const time = useRef(0)
  const lever = useRef<Lever | null>(null)
  const [still, setStill] = useState(query.get('still') === '1')
  const [w, h] = [num('w'), num('h')]
  const face = w && h ? { x: w * 0.7875, y: h * 0.533, w: w * 0.2125, h: h * 0.467 } : null

  const tick = useCallback((key: Input) => {
    const s = run.current, r = s.game as Evening
    if (!game.holds?.(r, s)) step(world, s, game.input?.(r, s, world, key) ?? key)
    game.step(r, s, world, key)
    if (from.current === null) eye(world, s, wide.current)
  }, [world])
  const wide = useRef(1.78)
  const eye = (wd: World, s: State, shape: number): Eye => {
    wide.current = shape
    if (from.current) return from.current
    const e = eyeOf(wd, s, shape)
    return game.eye?.(s.game as Evening, s, wd, e, shape) ?? e
  }

  useEffect(() => {
    const door = {
      go(ticks: number, keys?: string | Input) {
        setStill(true)
        for (let i = 0; i < ticks; i++) tick(typed(keys))
        return run.current.ride.at.map((v) => Math.round(v * 10) / 10)
      },
      run(ticks: number, keys?: string | Input) {
        const at = door.go(ticks, keys)
        lever.current?.draw()
        return at
      },
      bot(ticks: number) {
        setStill(true)
        for (let i = 0; i < ticks; i++) tick(game.bot(run.current.game as Evening, run.current, world))
        lever.current?.draw()
      },
      key(k: string) { game.key?.(run.current.game as Evening, k, run.current, world) },
      again(level = 0) {
        run.current = begin(level)
        lever.current?.draw()
      },
      eye(e: Eye | null) {
        from.current = e
        lever.current?.draw()
      },
      play() { setStill(false) },
      state: () => run.current,
      game: () => run.current.game,
      cost: () => lever.current?.cost(),
      world,
    }
    Object.assign(window, { flip: door })
    return () => { Reflect.deleteProperty(window, 'flip') }
  }, [world, tick])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return
      if (/^(Key|Arrow|Space)/.test(e.code)) e.preventDefault()
      held.current.add(e.code)
      if (!e.repeat) game.key?.(run.current.game as Evening, e.key, run.current, world)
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

  const frame = (now: number): State => {
    const k = held.current
    const on = (a: string, b: string) => Number(k.has(`Key${a}`) || k.has(`Arrow${b}`))
    if (still) return run.current
    if (!time.current || time.current < now - 200) time.current = now - TICK / 4
    while (time.current + TICK <= now) {
      time.current += TICK
      tick({ drive: on('W', 'Up') - on('S', 'Down'), lean: on('D', 'Right') - on('A', 'Left'), jump: k.has('Space'), squeak: k.has('KeyE') })
    }
    return run.current
  }
  const press = (key: string) => game.key?.(run.current.game as Evening, key, run.current, world)
  const { Over } = game
  return <div className="world-stage" style={{ width: w, height: h }}>
    <WorldView world={world} frame={frame} eye={eye} look={(s): Look => ({ style: game.style, face, ...game.look?.(s.game as Evening, s, world) })} still={still} lever={lever}
      more={(sink, s, shot) => game.draw?.(s.game as Evening, sink, s, world, shot)} him={(sink, s, shot) => game.hero?.(s.game as Evening, sink, s, world, shot)}>
      {(s, shot) => Over && <Over r={s.game as Evening} s={s} w={world} shot={shot} press={press} />}
    </WorldView>
    {face && <div className="world-face" />}
  </div>
}
