// ?game=streamer&only=world-places-exit: what the desert and Last Exit are made of, one by one.
//   &look=<name>  &round=<radians round it>  &up=<0 to 1>  &away=<times its size>  &bare=1 the picture alone
import { useMemo, useState } from 'react'
import { buildNow } from '../../land/build'
import { create } from '../../ride'
import type { Eye } from '../../types'
import { WorldView } from '../../view'
import { SHELF, shelf } from './shelf'

const query = new URLSearchParams(location.search)
const num = (key: string, or: number): number => (query.get(key) === null ? or : Number(query.get(key)))

export default function ExitPart() {
  const world = useMemo(() => buildNow(shelf), [])
  const state = useMemo(() => ({ ...create(world, { ride: 'wheel', seed: 1 }), tick: 40 }), [world])
  const [name, setName] = useState(query.get('look') ?? 'station')
  const [round, setRound] = useState(num('round', 0.6))
  const [up, setUp] = useState(num('up', 0.35))
  const [away, setAway] = useState(num('away', 1.5))
  const eye = (): Eye => {
    const [, x, z, size] = SHELF.find(([n]) => n === name) ?? SHELF[0]!
    const mid = size * 0.36
    return { at: [x + Math.sin(round) * size * away, mid + size * away * up, z + Math.cos(round) * size * away], aim: [x, mid, z], up: [0, 1, 0], wide: 0.7 }
  }
  Object.assign(window, { shelf: { look: (n: string, r = round, u = up, a = away) => { setName(n); setRound(r); setUp(u); setAway(a) } } })
  return <main className="world-page">
    <div className="world-stage"><WorldView world={world} frame={() => state} eye={eye} /></div>
    {!query.get('bare') && <aside><div className="world-panel">
      <div className="world-row">{SHELF.map(([n]) => <button key={n} aria-pressed={n === name} onClick={() => setName(n)}>{n}</button>)}</div>
      <label>Round <input type="range" min={-3.2} max={3.2} step={0.01} value={round} onChange={(e) => setRound(+e.target.value)} /></label>
      <label>Up <input type="range" min={0} max={2} step={0.01} value={up} onChange={(e) => setUp(+e.target.value)} /></label>
      <label>Away <input type="range" min={0.5} max={5} step={0.01} value={away} onChange={(e) => setAway(+e.target.value)} /></label>
    </div></aside>}
  </main>
}
