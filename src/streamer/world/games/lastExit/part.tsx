// ?game=streamer&only=world-games-lastExit: the game alone.
//   &level=0 &bugs=... &seed=7 &mute=1 &w=1054&h=593 (the window on the desk, with the face over its corner) &still=1 (only when asked) &bot=1
// From a script: exit.run(ticks, 'wd'), exit.bot(ticks), exit.state(), exit.look(eye or null), exit.cost()
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { buildWorld } from '../../land/build'
import { rest } from '../../land/rest'
import { create, step } from '../../ride'
import type { Eye, Input, Shot, State, World } from '../../types'
import { ownOut } from '../../noise/own'
import { WorldView, type Lever } from '../../view'
import { lastExit as game } from '.'
import type { Trip } from './state'

const query = new URLSearchParams(location.search)
const num = (key: string, or: number) => (query.get(key) === null ? or : Number(query.get(key)))
const level = num('level', 0)
const TICK = 1000 / 60

function typed(keys: string | Input = ''): Input {
  if (typeof keys !== 'string') return keys
  const k = keys.toLowerCase().replace('space', '_'), has = (c: string) => Number(k.includes(c))
  return { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: !!has('e') }
}

export default function LastExitPart() {
  const [world, setWorld] = useState<World | null>(null)
  useEffect(() => {
    let gone = false
    const work = buildWorld(game.maps?.(level) ?? game.map)
    const go = () => {
      if (gone) return
      const slice = work.next()
      if (slice.done) setWorld(slice.value)
      else void rest().then(go)
    }
    go()
    return () => { gone = true }
  }, [])
  return <main className="world-page">{world ? <Stage w={world} /> : <p>Everybody back in the car</p>}</main>
}

function Stage({ w }: { w: World }) {
  const run = useRef<State>(null as unknown as State)
  const begin = () => {
    const s = create(w, { seed: num('seed', 1), ride: game.ride, bugs: (query.get('bugs') ?? '').split(',').filter(Boolean) })
    s.game = game.begin(s, w, level)
    run.current = s
  }
  if (!run.current) begin()
  const held = useRef(new Set<string>()), lever = useRef<Lever | null>(null), time = useRef(0), seen = useRef<Eye | null>(null)
  const [still, setStill] = useState(query.get('still') === '1')
  const [loud] = useState(ownOut)
  useEffect(() => () => loud.close(), [loud])
  const trip = () => run.current.game as Trip
  const tick = useCallback((input: Input) => {
    const s = run.current
    if (!game.holds?.(trip(), s)) step(w, s, game.input?.(trip(), s, w, input) ?? input)
    game.step(trip(), s, w, input)
  }, [w])
  useEffect(() => {
    const draw = () => lever.current?.draw()
    const door = {
      run(n: number, keys?: string | Input) {
        setStill(true)
        for (let i = 0; i < n; i++) tick(typed(keys))
        draw()
      },
      bot(n: number) {
        setStill(true)
        for (let i = 0; i < n; i++) tick(game.bot(trip(), run.current, w))
        draw()
      },
      /** The bot plays until he is so far along the road, or something is true. */
      until(way: number | ((r: Trip, s: State) => boolean), most = 20000) {
        setStill(true)
        for (let i = 0; i < most && !(typeof way === 'number' ? trip().phase !== 'pack' && trip().phase !== 'out' && trip().way >= way : way(trip(), run.current)); i++) tick(game.bot(trip(), run.current, w))
        draw()
        return `${trip().phase} at ${trip().way.toFixed(0)}, tick ${run.current.tick}`
      },
      key(k: string) { game.key?.(trip(), k, run.current, w) },
      look(e: Eye | null) { seen.current = e; draw() },
      state: () => run.current, trip, draw, w, begin,
      cost: () => lever.current?.cost(),
    }
    Object.assign(window, { exit: door })
    if (still) draw()
    return () => { Reflect.deleteProperty(window, 'exit') }
  }, [w, tick])
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return
      if (/^(Key|Arrow|Space)/.test(e.code)) e.preventDefault()
      held.current.add(e.code)
      if (!e.repeat) game.key?.(trip(), e.key, run.current, w)
      if (e.code === 'KeyR') begin()
    }
    const up = (e: KeyboardEvent) => { held.current.delete(e.code) }
    const clear = () => held.current.clear()
    const all = { keydown: down, keyup: up, blur: clear }
    for (const [k, f] of Object.entries(all)) window.addEventListener(k, f as EventListener)
    return () => { for (const [k, f] of Object.entries(all)) window.removeEventListener(k, f as EventListener) }
  }, [w])
  const frame = (now: number) => {
    const k = held.current, on = (a: string, b: string) => Number(k.has(`Key${a}`) || k.has(`Arrow${b}`))
    if (still) return run.current
    if (!time.current || time.current < now - 200) time.current = now - TICK / 4
    while (time.current + TICK <= now) {
      time.current += TICK
      tick(query.get('bot') === '1' ? game.bot(trip(), run.current, w)
        : { drive: on('W', 'Up') - on('S', 'Down'), lean: on('D', 'Right') - on('A', 'Left'), jump: k.has('Space'), squeak: k.has('KeyE') })
    }
    return run.current
  }
  const eye = (wd: World, s: State, shape: number): Eye => seen.current ?? game.eye!(trip(), s, wd, { shape } as Eye, shape)!
  const [width, height] = [num('w', 0), num('h', 0)]
  const face = width && height && query.get('bare') !== '1' ? { x: width * 0.7875, y: height * 0.533, w: width * 0.2125, h: height * 0.467 } : null
  // As ui/windows/camCover.ts says it to a window on the stream.
  const beside = !face ? null : width < 640 ? { '--face-up': `${Math.round(face.h * 0.92 + 64)}px` } : { '--face-r': `${face.w}px` }
  const press = (key: string) => game.key?.(trip(), key, run.current, w)
  const { Over } = game
  return <div className="world-stage" style={{ width: width || undefined, height: height || undefined, ...beside } as CSSProperties}>
    <WorldView world={w} frame={frame} eye={eye} look={(s, wide) => ({ style: game.style, ...game.look?.(trip(), s, w, wide), face })} still={still} lever={lever}
      sound={query.get('mute') === '1' ? undefined : loud.out} hear={(s) => game.hear!(trip(), s, w)}
      more={(sink, s, shot) => game.draw?.(trip(), sink, s, w, shot)} him={(sink, s, shot) => game.hero!(trip(), sink, s, w, shot)}>
      {(s: State, shot: Shot) => Over && <Over r={trip()} s={s} w={w} shot={shot} press={press} />}
    </WorldView>
    {face && <div className="world-face" />}
  </div>
}
