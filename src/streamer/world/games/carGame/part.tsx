// ?game=streamer&only=world-games-carGame: CAR GAME (1) alone. &round=0.. &w=1054&h=593 &bugs=... &seed=7 &bot=1 &still=1 &slow=4
// From a script, faster than real time: car.run(ticks, 'wd'), car.bot(ticks), car.eye(eye | null), car.state(), car.cost(). R begins again.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Sink } from '../../../deadwatch/ending/mesh'
import { painter } from '../../draw'
import { buildNow } from '../../land/build'
import { standIn } from '../../ride/standin'
import { create, step } from '../../ride'
import { carCam, carEye } from '../../ride/careye'
import type { Eye, Input, Look, Shot, State } from '../../types'
import { game } from '.'
import { mapOf } from './map'
import type { Rules } from './rules'

const query = new URLSearchParams(location.search)
const num = (key: string, or: number) => (query.get(key) === null ? or : Number(query.get(key)))
const TICK = (1000 / 60) * num('slow', 1)

function typed(keys: string | Input = ''): Input {
  if (typeof keys !== 'string') return keys
  const has = (c: string) => Number(keys.includes(c))
  return { drive: has('w') - has('s'), lean: has('d') - has('a'), jump: !!has('_'), squeak: !!has('e') }
}

export default function CarGamePart() {
  const [round, setRound] = useState(num('round', 0))
  const world = useMemo(() => buildNow(mapOf(round)), [round])
  const canvas = useRef<HTMLCanvasElement>(null)
  const run = useRef<{ s: State; cam: ReturnType<typeof carCam>; eye: Eye | null; bot: boolean; still: boolean; asked: boolean }>(null as never)
  const [shown, show] = useState<{ s: State; shot: Shot } | null>(null)

  useEffect(() => {
    const fresh = () => {
      const s = create(world, { ride: game.ride, seed: num('seed', 7), bugs: (query.get('bugs') ?? '').split(',').filter(Boolean) })
      s.game = game.begin(s, world, round, undefined)
      run.current = { s, cam: carCam(), eye: null, bot: query.get('bot') === '1', still: query.get('still') === '1', asked: true }
    }
    fresh()
    const paint = painter(canvas.current!)
    const live = new Sink()
    const one = (keys: Input) => {
      const { s, bot } = run.current
      const r = s.game as Rules
      const input = game.input!(r, s, world, bot ? game.bot(r, s, world) : keys)
      if (!game.holds!(r, s)) step(world, s, input)
      game.step(r, s, world, input)
    }
    const draw = () => {
      const { s, cam, eye } = run.current
      const node = canvas.current!
      const { clientWidth: w, clientHeight: h } = node
      const k = Math.min(2, num('dpr', devicePixelRatio))
      if (node.width !== Math.round(w * k)) node.width = Math.round(w * k)
      if (node.height !== Math.round(h * k)) node.height = Math.round(h * k)
      const r = s.game as Rules
      const look: Look = { style: game.style }
      const behind = carEye(world, s, cam, look)
      const from = eye ?? game.eye!(r, s, world, behind) ?? behind
      live.clear()
      for (const a of world.actors) if (s.cast[a.id] !== undefined) a.draw(s.cast[a.id], live, s, null as never)
      game.draw!(r, live, s, world, null as never)
      const hero = live.n / 10
      standIn(live, s)
      const shot = paint.draw(world, s, from, live, hero, look)
      if (shot) show({ s, shot })
    }
    const held = new Set<string>()
    const keys = (): Input => {
      const on = (a: string, b: string) => Number(held.has(`Key${a}`) || held.has(`Arrow${b}`))
      return { drive: on('W', 'Up') - on('S', 'Down'), lean: on('D', 'Right') - on('A', 'Left'), jump: held.has('Space'), squeak: held.has('KeyE') }
    }
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return
      if (e.code === 'KeyR') return fresh()
      if (e.code === 'KeyN') return setRound((n) => n + 1)
      e.preventDefault()
      held.add(e.code)
    }
    const up = (e: KeyboardEvent) => { held.delete(e.code) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    let id = 0, then = 0
    const loop = (now: number) => {
      id = requestAnimationFrame(loop)
      const me = run.current
      if (!me.still) {
        if (!then || now - then > 200) then = now - TICK
        while (then + TICK <= now) {
          then += TICK
          one(keys())
        }
      }
      draw()
    }
    id = requestAnimationFrame(loop)
    const door = {
      run(ticks: number, k?: string | Input) {
        run.current.still = true
        for (let i = 0; i < ticks; i++) {
          one(typed(k))
          if (i % 4 === 0) carEye(world, run.current.s, run.current.cam)
        }
        return door.where()
      },
      bot(ticks: number) {
        run.current.bot = true
        door.run(ticks)
        run.current.bot = false
        return door.where()
      },
      where: () => {
        const { s } = run.current, r = s.game as Rules
        return `${r.scene} t=${(r.time / 60).toFixed(1)} at ${s.ride.at.map((v) => v.toFixed(1))} v=${s.ride.v.toFixed(1)} greens=${r.greens} boxes=${r.boxes} says "${r.mouth.word}"`
      },
      eye(e: Eye | null) { run.current.eye = e },
      play() { run.current.still = false },
      state: () => run.current.s,
      cost: () => ({ ...paint.cost, live: live.n / 30 }),
      world,
    }
    Object.assign(window, { car: door })
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      paint.dispose()
    }
  }, [world, round])

  const [w, h] = [num('w', 0), num('h', 0)]
  const { Over } = game
  return <main style={{ position: 'fixed', inset: 0, background: '#251d31' }}>
    <div style={{ position: 'relative', width: w || '100%', height: h || '100%', overflow: 'hidden' }}>
      <canvas ref={canvas} style={{ display: 'block', width: '100%', height: '100%' }} />
      {shown && Over && <Over r={shown.s.game as Rules} s={shown.s} w={world} shot={shown.shot} press={() => {}} />}
      {!!w && query.get('face') !== '0' && <div style={{ position: 'absolute', right: 0, bottom: 0, width: '21.25%', height: '46.7%', background: '#3b2f4c' }} />}
    </div>
  </main>
}
