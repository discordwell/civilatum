// ?game=streamer&only=world-games-trailWest: Trail West alone, at the size it has on the desk.
//   &level=0  &seed=1  &bugs=...  &from=river (afloat at once)  &w=1054&h=593  &bare=1  &still=1 (only when a script asks)
// From a script: trail.run(ticks, 'wd'), trail.state(), trail.draw(), trail.again({ level, from }).
import { useEffect, useRef, useState } from 'react'
import { buildWorld } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State, World } from '../../types'
import { WorldView, type Lever } from '../../view'
import { afloat } from './game'
import { game } from './index'
import type { Run } from './run'

const query = new URLSearchParams(location.search)
const TICK = 1000 / 60
const num = (key: string, or: number): number => Number(query.get(key) ?? or)

function typed(keys = ''): Input {
  const has = (c: string) => Number(keys.toLowerCase().replace('space', '_').includes(c))
  return { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: !!has('e') }
}

export default function TrailWestPart() {
  const [w, setW] = useState<World | null>(null)
  useEffect(() => {
    let gone = false
    const work = buildWorld(game.map)
    const go = () => {
      if (gone) return
      const slice = work.next()
      if (slice.done) setW(slice.value)
      else setTimeout(go)
    }
    go()
    return () => { gone = true }
  }, [])
  return <main style={{ position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: '#251d31', color: '#fff' }}>{w ? <Stage w={w} /> : 'Feeding the ox'}</main>
}

function Stage({ w }: { w: World }) {
  const [still] = useState(query.get('still') === '1')
  const run = useRef<State>(null as unknown as State)
  const again = (o: { level?: number; from?: string | null; seed?: number } = {}): State => {
    const s = create(w, { ride: 'wagon', seed: o.seed ?? num('seed', 1), bugs: (query.get('bugs') ?? '').split(',').filter(Boolean) })
    s.game = game.begin(s, w, o.level ?? num('level', 0))
    if ((o.from ?? query.get('from')) === 'river') afloat(s.game as Run, s)
    return (run.current = s)
  }
  if (!run.current) again()
  const lever = useRef<Lever | null>(null)
  const held = useRef(new Set<string>())
  const time = useRef(0)
  const tick = (key: Input) => {
    const s = run.current
    step(w, s, game.input?.(s.game as Run, s, w, key) ?? key)
    game.step(s.game as Run, s, w, key)
  }
  useEffect(() => {
    const draw = () => lever.current?.draw()
    Object.assign(window, { trail: {
      run(ticks: number, keys?: string) {
        for (let i = 0; i < ticks; i++) tick(keys === 'bot' ? game.bot(run.current.game as Run, run.current, w) : typed(keys))
        draw()
        return run.current.ride.at.map((v) => Math.round(v * 10) / 10)
      },
      again: (o?: object) => { again(o); draw() },
      state: () => run.current,
      cost: () => lever.current?.cost(),
      draw,
      w,
    } })
    draw()
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return
      if (/^(Key|Arrow|Space)/.test(e.code)) e.preventDefault()
      held.current.add(e.code)
      if (e.code === 'KeyR') again()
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
  }, [])
  const frame = (now: number): State => {
    if (still) return run.current
    const on = (a: string, b: string) => Number(held.current.has(`Key${a}`) || held.current.has(`Arrow${b}`))
    const key: Input = { drive: on('W', 'Up') - on('S', 'Down'), lean: on('D', 'Right') - on('A', 'Left'), jump: held.current.has('Space'), squeak: held.current.has('KeyE') }
    if (!time.current || time.current < now - 200) time.current = now - TICK / 4
    while (time.current + TICK <= now) {
      time.current += TICK
      tick(key)
    }
    return run.current
  }
  const [width, height] = [num('w', 1054), num('h', 593)]
  const face = { x: width * 0.7875, y: height * 0.533, w: width * 0.2125, h: height * 0.467 }
  const { Over } = game
  return <div className="world-stage" style={{ position: 'relative', width, height }}>
    <WorldView world={w} frame={frame} eye={(wd, s, wide) => game.eye!(s.game as Run, s, wd, { at: [0, 9, 0], aim: [0, 0, 0], up: [0, 1, 0], wide })!} look={{ style: '1985', face }} still={still} lever={lever}
      more={(sink, s, shot) => game.draw!(s.game as Run, sink, s, w, shot)}>
      {(s, shot) => Over && <Over r={s.game as Run} s={s} w={w} shot={shot} press={(key) => game.key?.(s.game as Run, key, s, w)} />}
    </WorldView>
    {query.get('bare') !== '1' && <div className="world-face" />}
  </div>
}
