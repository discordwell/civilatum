// ?game=streamer&only=world-draw: the painter alone, on a piece of country of its own.
//   &style=trash|grey|1985|card|toy|sunset|storm  &light=(any style)  &finish=0.4  &t=(ticks)  &still=1  &bare=1  &w=346&h=221  &dpr=2
//   &night=1  &eaten=(x, behind which the world is gone)  &mirror=1  &map=island (a real one, with &from and &to)  &round=(radians round him)  &back=(metres)  &up=(metres)  &from=x,y,z&to=x,y,z for an eye that stands still
import { useEffect, useMemo, useRef, useState } from 'react'
import { Sink } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
import { create } from '../ride'
import type { Eye, State, Style } from '../types'
import { LIGHTS, painter } from '.'
import { alive, follow, PLACES, ride, sample } from './sample'
import { sampleEye, swatches } from './samples'
import './part.css'

const query = new URLSearchParams(location.search)
const materials = query.has('materials')
const num = (key: string, or: number) => (query.get(key) === null ? or : Number(query.get(key)))
const point = (key: string) => query.get(key)?.split(',').map(Number) as [number, number, number] | undefined
const STYLES = Object.keys(LIGHTS).sort((a, b) => +(b === 'trash') - +(a === 'trash')) as Style[]

const first = {
  style: (query.get('style') ?? 'trash') as Style, light: query.get('light') as Style | null, finish: num('finish', 1), place: num('place', 0),
  round: num('round', 0.62), back: num('back', 7.6), up: num('up', 3), speed: num('speed', 8), night: num('night', 0), eaten: num('eaten', -210), mirror: query.get('mirror') === '1', from: point('from'), to: point('to'), wide: num('wide', 0.86),
}

export default function DrawPart() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const told = useRef<HTMLOutputElement>(null)
  const [set, setAll] = useState(first)
  const [going, setGoing] = useState(query.get('still') !== '1')
  const now = useRef({ set, going, tick: num('t', 0), dirty: true })
  Object.assign(now.current, { set, going, dirty: true })
  const change = (part: Partial<typeof first>) => setAll((s) => ({ ...s, ...part }))
  const world = useMemo(() => {
    if (query.get('map')) return buildNow(MAPS[query.get('map')!]!)
    const w = sample()
    return materials ? { ...w, blocks: [swatches()], copies: [] } : w
  }, [])

  useEffect(() => {
    const node = canvas.current!
    const paint = painter(node)
    const live = new Sink()
    const mine = world.map.id === 'sample'
    const at = (): State => mine ? ride(world, Math.floor(now.current.tick), now.current.set.speed) : { ...create(world, { ride: 'wheel', seed: 1, bugs: [] }), tick: Math.floor(now.current.tick) }
    const moves = (s: State): number => mine ? alive(live, world, s) : live.n / 10
    const from = (s: State): Eye => {
      const { set } = now.current
      if (materials && !set.from) return sampleEye
      return set.from && set.to ? { at: set.from, aim: set.to, on: materials ? set.to : undefined, up: [0, 1, 0], wide: set.wide } : { ...follow(s, world, set.round, set.back, set.up), wide: set.wide }
    }
    let id = 0, last = 0, ms = 0, gap = 16
    const frame = (time: number) => {
      id = requestAnimationFrame(frame)
      const me = now.current
      if (me.going) me.tick += Math.min(6, last ? (time - last) * 0.06 : 1)
      else if (!me.dirty && !('__play' in window)) return
      const k = num('dpr', devicePixelRatio)
      const [w, h] = [Math.round(node.clientWidth * k), Math.round(node.clientHeight * k)]
      if (node.width !== w) node.width = w
      if (node.height !== h) node.height = h
      me.dirty = false
      const { set } = me
      const s = { ...at(), night: set.night }
      live.clear()
      const hero = moves(s)
      paint.draw(world, s, from(s), live, hero, { style: set.style, weather: LIGHTS[set.light ?? set.style], finish: set.finish < 1 ? { [PLACES[set.place]!.id]: set.finish } : undefined,
        front: set.eaten > -210 ? { x: set.eaten, way: 1 } : null,
        inset: set.mirror ? { eye: follow(s, world, Math.PI - 0.5, 4.5, 1.2), x: node.clientWidth * 0.36, y: 14, w: node.clientWidth * 0.28, h: node.clientWidth * 0.075 } : null })
      ms += (paint.cost.ms - ms) * 0.1
      gap += ((last ? time - last : 16) - gap) * 0.05
      last = time
      if (told.current) told.current.textContent = `${Math.round(paint.cost.triangles / 1000)} k triangles, ${paint.cost.calls} calls, ${ms.toFixed(2)} ms ours, ${Math.round(1000 / gap)} a second`
    }
    id = requestAnimationFrame(frame)
    Object.assign(window, { painting: {
      set: change,
      /** What it takes to get ready for this world on a new canvas: milliseconds in all, and which pieces of it are the longest. */
      warm() {
        const other = painter(document.createElement('canvas'))
        const work = other.warm(world, now.current.set.style)
        let all = 0, pieces = 0
        const slow: [piece: number, ms: number][] = []
        for (let done = false; !done; pieces++) {
          const begun = performance.now()
          done = !!work.next().done
          const took = performance.now() - begun
          all += took
          slow.push([pieces, +took.toFixed(1)])
        }
        other.dispose()
        return { all: +all.toFixed(1), pieces, slowest: slow.sort((a, b) => b[1] - a[1]).slice(0, 12) }
      },
      /** Milliseconds a picture takes, the graphics card's share too: many in a row, and then it has to answer. */
      time(n = 60) {
        const s = at()
        live.clear()
        const hero = moves(s), { set } = now.current
        const gl = node.getContext('webgl2')!, dot = new Uint8Array(4)
        const run = (k: number) => {
          const begun = performance.now()
          for (let i = 0; i < k; i++) paint.draw(world, { ...s, tick: s.tick + i }, from(s), live, hero, { style: set.style, weather: LIGHTS[set.light ?? set.style] })
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot)
          return (performance.now() - begun) / k
        }
        run(5)
        return { ms: +run(n).toFixed(2), ours: +paint.cost.ms.toFixed(2), triangles: paint.cost.triangles, w: node.width, h: node.height }
      }, tick: (t: number) => { now.current.tick = t; now.current.dirty = true }, cost: () => ({ ...paint.cost }), canvas: node,
    } })
    return () => {
      cancelAnimationFrame(id)
      paint.dispose()
    }
  }, [world])

  const size = { width: query.get('w') ? num('w', 0) : undefined, height: query.get('h') ? num('h', 0) : undefined }
  return <main className={`draw${query.get('bare') ? ' draw-bare' : ''}`}>
    <canvas ref={canvas} style={size} aria-label="The painter's sample" />
    <aside>
      <div>{STYLES.map((s) => <button key={s} aria-pressed={set.style === s} onClick={() => change({ style: s })}>{s}</button>)}</div>
      <div>Light {STYLES.map((s) => <button key={s} aria-pressed={set.light === s} onClick={() => change({ light: set.light === s ? null : s })}>{s}</button>)}</div>
      <div>
        <button aria-pressed={going} onClick={() => setGoing(!going)}>{going ? 'Stop' : 'Drive'}</button>
        <label>Finish of <select value={set.place} onChange={(e) => change({ place: +e.target.value })}>{PLACES.map((p, i) => <option key={p.id} value={i}>{p.id}</option>)}</select>
          <input type="range" min={0} max={1} step={0.005} value={set.finish} onChange={(e) => change({ finish: +e.target.value })} /></label>
        <label>Round <input type="range" min={-3.1} max={3.1} step={0.01} value={set.round} onChange={(e) => change({ round: +e.target.value })} /></label>
        <label>Away <input type="range" min={3} max={60} step={0.1} value={set.back} onChange={(e) => change({ back: +e.target.value })} /></label>
        <label>Up <input type="range" min={0.5} max={60} step={0.1} value={set.up} onChange={(e) => change({ up: +e.target.value })} /></label>
        <label>Night <input type="range" min={0} max={1} step={0.01} value={set.night} onChange={(e) => change({ night: +e.target.value })} /></label>
        <label>Eaten <input type="range" min={-210} max={200} step={1} value={set.eaten} onChange={(e) => change({ eaten: +e.target.value })} /></label>
        <button aria-pressed={set.mirror} onClick={() => change({ mirror: !set.mirror })}>Mirror</button>
        <label>Speed <input type="range" min={0} max={30} step={0.5} value={set.speed} onChange={(e) => change({ speed: +e.target.value })} /></label>
      </div>
      <output ref={told} />
    </aside>
  </main>
}
