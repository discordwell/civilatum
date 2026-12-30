// Big Cheese on a page of its own: the world of Streamer Mode's last game over the whole window, and nothing of the desk it was made at.
import { useEffect, useRef, useState } from 'react'
import { buildWorld } from '../world/land/build'
import { create, eyeOf, step } from '../world/ride'
import type { Input, State, World } from '../world/types'
import { WorldView } from '../world/view'
import { cheese } from './game'
import { start } from './film'
import './page.css'

const TICK = 1000 / 60
/** So long at once it builds the island: whoever waits for the first picture has no use for a page that answers meanwhile, and what moves until then needs none of it. */
const SLICE = 40

/** Lets the browser draw, and what waits have its turn: a timer would wait four milliseconds each time. */
const rest = (): Promise<void> => new Promise((go) => {
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = () => go()
  port2.postMessage(0)
})
async function built(level: number): Promise<World> {
  const work = buildWorld(cheese.maps!(level))
  for (;;) {
    const until = performance.now() + SLICE
    while (performance.now() < until) {
      const slice = work.next()
      if (slice.done) return slice.value
    }
    await rest()
  }
}
const island = built(0)

export function Cheese() {
  const [world, setWorld] = useState<World | null>(null)
  useEffect(() => { void island.then(setWorld) }, [])
  return world && <Play w={world} />
}

function begun(w: World): State {
  const s = create(w, { seed: 2, ride: 'wheel', at: start(w) })
  s.game = cheese.begin(s, w, 0)
  s.lit = true
  return s
}

function Play({ w }: { w: World }) {
  const [run] = useState(() => ({ s: begun(w), time: 0, held: new Set<string>() }))
  const [calm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const boot = useRef(document.getElementById('boot'))
  useEffect(() => {
    const down = (e: KeyboardEvent) => { run.held.add(e.code) }
    const up = (e: KeyboardEvent) => { run.held.delete(e.code) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [run])
  const tick = (i: Input): void => {
    const { s } = run
    const r = s.game as never
    const keys = cheese.input!(r, s, w, i)
    if (!cheese.holds!(r, s)) step(w, s, keys)
    cheese.step(r, s, w, keys)
  }
  const frame = (now: number): State => {
    const on = (a: string, b: string): number => Number(run.held.has(a) || run.held.has(b))
    const i: Input = { drive: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), lean: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), jump: run.held.has('Space'), squeak: run.held.has('KeyE') }
    if (!run.time || run.time < now - 200) run.time = now - TICK / 4
    while (run.time + TICK <= now) {
      run.time += TICK
      tick(i)
    }
    return run.s
  }
  const first = (): void => {
    if (!boot.current) return
    boot.current.dataset.gone = ''
    performance.mark('cheese:first')
    const it = boot.current
    boot.current = null
    window.setTimeout(() => it.remove(), 700)
  }
  const { Over } = cheese
  return <div className="cheese">
    <WorldView world={w} frame={frame} eye={(_, s, shape) => eyeOf(w, s, shape, calm, (own) => cheese.eye!(s.game as never, s, w, own, shape))}
      look={(s) => ({ style: 'trash', ...cheese.look!(s.game as never, s, w) })}
      more={(sink, s, shot) => cheese.draw!(s.game as never, sink, s, w, shot)} him={(sink, s, shot) => cheese.hero!(s.game as never, sink, s, w, shot)} drawn={first}>
      {(s, shot, look) => Over && <Over r={s.game as never} s={s} w={w} shot={shot} look={look} press={(k) => cheese.key!(s.game as never, k, s, w)} />}
    </WorldView>
  </div>
}
