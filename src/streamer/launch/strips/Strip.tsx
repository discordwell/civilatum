// One picture of one of the seven, or of the card, for shoot.mjs: `window.strip(3)` asks for the fourth, `window.strip(3, true)` for a quick one that nobody keeps, and with as many more as there are for the same one a round later; `window.stripReady()` is true once it is there.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Loaded } from '../../builds/worldGame'
import { load } from '../../builds/worldLoad'
import { lightAt } from '../../world/alp/hours'
import { himself } from '../../world/land/stage'
import type { Actor, Look, State } from '../../world/types'
import { WorldView } from '../../world/view'
import { EVERY, ticksOf, type Scene } from './scene'
import { manyOf, SCENES, type Taken } from './scenes'

export default function Strip({ feed }: { feed: Taken }) {
  const [g, set] = useState<Loaded | null>(null)
  useEffect(() => void load(SCENES[feed].on).then(set), [])
  return g && <Pictures g={g} feed={feed} />
}

/** Drawn so often a picture is as it stays: what stands in it for the first time comes in the next one. */
const OFTEN = 2
function Pictures({ g: { w, create, step }, feed }: { g: Loaded; feed: Taken }) {
  const scene = SCENES[feed], alp = scene.on === 'alp', many = manyOf(feed)
  const run = useRef<{ of: Scene; s: State; ticks: number; i: number } | null>(null)
  const [nth, show] = useState(0), frame = nth % many
  const directed = useMemo(() => scene.directed?.(w, create), [scene, w])
  const asked = useRef(0), drawn = useRef(0), quick = useRef(false)
  useEffect(() => {
    Object.assign(window, { strip: (i: number, draft = false) => { drawn.current = 0; asked.current = i; quick.current = draft; show(i) }, stripReady: () => drawn.current > OFTEN, stripMany: many })
  }, [])
  const to = (i: number): State => {
    if (!run.current || run.current.of !== scene || run.current.i > i) {
      // The painter has got ready for this very world: whoever is there only for this comes into it.
      const all = w.actors as Actor[]
      for (const a of scene.extra ?? []) all.splice(all.findIndex((b) => b.id === a.id) >>> 0, 1, a)
      const s = create(w, { seed: 3, bugs: [], ride: 'wheel', at: scene.at, found: scene.hats })
      s.auto = true
      if (scene.hour !== undefined) Object.assign(s, { night: lightAt(scene.hour).night, gear: { head: 'helmet' } })
      scene.begin?.(s, w)
      run.current = { of: scene, s, ticks: 0, i }
    }
    const r = run.current
    r.i = i
    /** Which picture it is, and how far on to the next; before the first one it is the last ones once more, for they go round and round. */
    const at = (): number => (((r.ticks - ticksOf(scene, 0)) / EVERY) % many + many) % many
    for (; r.ticks < ticksOf(scene, i); r.ticks++) {
      scene.tick?.(r.s, at(), w, r.ticks)
      step(w, r.s, feed === 'code' ? { drive: 1 } : {})
    }
    scene.tick?.(r.s, at(), w, r.ticks)
    return r.s
  }
  const look = (s: State): Look => (alp ? { style: 'alp', fine: !quick.current, hour: lightAt(scene.hour ?? 0), ...scene.look?.(s, frame), ...directed?.(frame).look } : { style: 'trash', ...scene.look?.(s, frame) })
  return <div className="ln-strip">
    <WorldView world={w} hurry rests={() => (drawn.current > OFTEN ? 1e9 : 0)}
      frame={() => { if (nth === asked.current) drawn.current++; return directed ? directed(frame).s : to(nth) }}
      eye={(w, s) => directed?.(frame).eye ?? scene.eye(frame, s, w)} look={look}
      more={(sink, s, shot) => void (directed ? directed(frame).more?.(sink) : scene.more?.(sink, frame, s, shot, w))}
      him={(sink, s, shot) => (scene.him ? scene.him(sink, frame, s, shot, w) : himself(sink, w, s, shot, alp ? 'alp' : undefined))} />
    {scene.cloud && <Cloud at={scene.cloud(frame)} rises={scene.rises?.(frame) ?? 0} />}
  </div>
}

/** Where each of them is across, how far it is ahead of the others, how large. */
const SHREDS = [[6, 0.1, 34, 9], [196, 0.45, 40, 11], [70, 0.74, 26, 7], [330, 0.05, 52, 13], [262, 0.66, 30, 8], [392, 0.3, 46, 12]] as const
/** He falls through it: soft at its edges, its top in the last sun. */
function Cloud({ at, rises }: { at: number | null; rises: number }) {
  return <svg viewBox="0 0 400 294" preserveAspectRatio="none" className="ln-strip-cloud">
    <filter id="cloud" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".011 .019" numOctaves="5" seed="8" result="air" />
      <feDisplacementMap in="SourceGraphic" in2="air" scale="150" xChannelSelector="R" yChannelSelector="G" />
      <feGaussianBlur stdDeviation="5" />
    </filter>
    <linearGradient id="lit" x2="0" y2="1"><stop offset="0" stopColor="#f6c9c4" stopOpacity="0" /><stop offset=".22" stopColor="#f7cfc9" stopOpacity=".9" /><stop offset=".5" stopColor="#d9bcd3" /><stop offset=".8" stopColor="#a99bc8" stopOpacity=".92" /><stop offset="1" stopColor="#9a90c2" stopOpacity="0" /></linearGradient>
    <filter id="shred" x="-.6" y="-1.6" width="2.2" height="4.2" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".03 .05" numOctaves="3" seed="4" result="air" />
      <feDisplacementMap in="SourceGraphic" in2="air" scale="42" xChannelSelector="R" yChannelSelector="G" />
      <feGaussianBlur stdDeviation="3.4 5" />
    </filter>
    {SHREDS.map(([x, y, wide, high]) => <ellipse key={x} cx={x} cy={350 - ((y + rises) % 1) * 410} rx={wide} ry={high} fill="#fbd6d0" opacity=".55" filter="url(#shred)" />)}
    {at !== null && <rect x="-100" y={147 - 210 + at * 330} width="600" height="420" fill="url(#lit)" filter="url(#cloud)" />}
  </svg>
}
