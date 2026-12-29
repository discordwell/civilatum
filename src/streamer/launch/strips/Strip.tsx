// One picture of one of the seven, for shoot.mjs: `window.stripReady` is true once it is there.
import { useEffect, useRef, useState } from 'react'
import { load } from '../../builds/worldLoad'
import type { Loaded } from '../../builds/worldGame'
import { himself } from '../../world/land/stage'
import type { State } from '../../world/types'
import { WorldView } from '../../world/view'
import { GREG, SCENES, ticksOf, type Feed } from './scenes'

export default function Strip({ feed }: { feed: Feed | 'greg' }) {
  const [g, set] = useState<Loaded | null>(null)
  useEffect(() => void load('bigCheese').then(set), [])
  return g && <Shown key={feed} g={g} feed={feed} />
}

function Shown({ g: { w, create, step }, feed }: { g: Loaded; feed: Feed | 'greg' }) {
  const scene = feed === 'greg' ? GREG : SCENES[feed]
  const run = useRef<{ s: State; ticks: number; i: number } | null>(null)
  const [frame, show] = useState(0)
  const drawn = useRef(0)
  useEffect(() => {
    Object.assign(window, { strip: (i: number) => { drawn.current = 0; show(i) }, stripReady: () => drawn.current > 3 })
  }, [])
  const to = (i: number): State => {
    if (!run.current || run.current.i > i) {
      const s = create(w, { seed: 3, bugs: [], ride: scene.ride ?? 'wheel', at: scene.at, found: scene.hats })
      s.auto = true
      if (scene.ride) s.gear = { head: 'helmet' }
      scene.begin?.(s, w)
      run.current = { s, ticks: 0, i }
    }
    const r = run.current
    r.i = i
    for (; r.ticks < ticksOf(scene, i); r.ticks++) {
      scene.tick?.(r.s, i, w, r.ticks)
      step(w, r.s, feed === 'code' ? { drive: 1 } : {})
    }
    scene.tick?.(r.s, i, w, r.ticks)
    return r.s
  }
  return <div className="ln-strip"><WorldView world={w} frame={() => { drawn.current++; return to(frame) }} eye={(_w, s) => scene.eye(frame, s)}
    look={(s) => ({ style: 'trash', ...scene.look?.(s) })}
    more={(sink, s, shot) => scene.more?.(sink, frame, s, shot, w)}
    him={(sink, s, shot) => (scene.him ? scene.him(sink, frame, s, shot) : himself(sink, w, s, shot))} /></div>
}
