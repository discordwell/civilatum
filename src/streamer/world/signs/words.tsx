// What just happened, in the letters of the logo, where it happened: THUNK, HONK, SPLASH. Gone in half a second, never over him, the
// streamer's face or the way ahead, and never one on the other.
import { useRef, type CSSProperties } from 'react'
import { spread, TALL, Word } from '../../roll/letters'
import type { Moment, Shot, State, V3 } from '../types'
import { aheadOf, faceOf, himOn, lap, TILE, type Box } from './room'
import './words.css'

/** A word and how high its letters are, as a share of the picture: 0.08 is small, 0.19 is the most there is. */
export type Shout = readonly [text: string, size: number]
/** For most of what happens there is no word. */
export function shoutFor(m: Moment, s: State): Shout | null {
  const { kind, weight, power } = m
  if (kind === 'thunk') return weight > 1 ? ['THUNK', 0.115] : null
  if (kind === 'boing' || kind === 'bounce') return power > 0.35 && weight > 1 ? ['BOING', 0.1 + 0.08 * power] : null
  if (kind === 'squeak') return s.ride.kind === 'car' ? ['HONK', 0.115] : null
  if (kind === 'knock') return power > 0.55 && (m.what === 'wood' || m.what === 'metal') ? ['WHACK', 0.08 + 0.05 * power] : null
  if (kind === 'bump') return weight > 1 ? ['BONK', 0.08 + 0.05 * power] : null
  if (kind === 'splash') return power > 0.3 ? ['SPLASH', 0.15] : null
  if (kind === 'land') return power > 0.8 ? ['THUD', 0.13] : null
  if (kind === 'waits') return [m.what?.endsWith('ducks') ? 'QUACK' : 'HONK', 0.1]
  if (kind === 'strike' && m.what === 'ducks') return ['STRIKE', 0.19]
  if (kind === 'fall' && m.what === 'squash') return ['SPLAT', 0.17]
  return null
}

interface Said { text: string; at: V3; size: number; tick: number; turn: number; id: number; box: Box | null; from: { x: number; y: number } }
const LASTS = 32, BIG = 0.15, MOST = 3
/** The world goes by under a word at this share of its pace: long enough to be read, and it still belongs to the place. */
const DRIFT = 0.4
const mix = (a: number, b: number, u: number) => a + (b - a) * Math.max(0, Math.min(1, u))

/**
 * For a game's `Over`: it reads the state's moments and shows a word for each that has one. `words` is asked first and may say
 * other words, or null for none. `card`: cardOf(...), room.ts.
 */
export function Shouts({ s, shot, face = faceOf(shot), card = null, words = shoutFor, calm = false }: {
  s: State
  shot: Shot
  face?: Box | null
  card?: Box | null
  words?: (m: Moment, s: State) => Shout | null
  calm?: boolean
}) {
  const mem = useRef({ told: -1, said: [] as Said[], count: 0, map: s.map })
  const m = mem.current
  // Moments come in order of their ticks; a page that has just come up says nothing of what was before.
  if (m.told < 0 || m.told > s.tick || m.map !== s.map) Object.assign(m, { told: s.tick, said: [], map: s.map })
  const letters = Math.min(shot.h, shot.w * 0.72)
  if (shot.h < TILE) {
    m.told = s.tick
    return null
  }
  for (const k of s.moments) {
    if (k.tick <= m.told) continue
    const says = words(k, s)
    if (!says) continue
    const [text, size] = says
    // The same word once more is the same word; a small one gives way to a big one.
    const twin = m.said.find((q) => q.text === text && s.tick - q.tick < 14)
    if (twin && twin.size >= size) continue
    m.said = m.said.filter((q) => q !== twin)
    if (m.said.length >= MOST) m.said.sort((a, b) => b.size - a.size).length = MOST - 1
    m.count++
    m.said.push({ text, size, at: k.at, tick: k.tick, id: m.count, turn: (m.count % 2 ? 1 : -1) * (6 + ((m.count * 5) % 6)), box: null, from: { x: 0, y: 0 } })
  }
  m.told = s.tick
  m.said = m.said.filter((q) => s.tick - q.tick < LASTS + (q.size > BIG ? 12 : 0))
  const him = himOn(s, shot), ahead = aheadOf(s, shot)

  return (
    <div className="signs-over" aria-hidden>
      {m.said.map((q) => {
        const px = q.size * letters, [w, h] = [spread(q.text) * px, TALL * px]
        const at = shot.see(q.at) ?? { x: him ? him.x : shot.w / 2, y: him ? him.y : shot.h / 2 }
        if (!q.box) {
          q.from = at
          q.box = place(at, w, h, shot, him, [[him, 12], [face, 9], [card, 9], [ahead, 4], ...m.said.filter((o) => o !== q && o.box).map((o): [Box, number] => [o.box!, 11])])
        }
        const age = (s.tick - q.tick) / 60, lasts = (LASTS + (q.size > BIG ? 12 : 0)) / 60
        const grow = calm ? 1 : age < 0.06 ? mix(0.35, 1.22, age / 0.06) : mix(1.22, 1, (age - 0.06) / 0.09)
        const out = Math.max(0, (age - lasts + 0.13) / 0.13), jolt = calm ? 0 : 5 * Math.sin(age * 90) * Math.max(0, 1 - age / 0.16)
        const x = q.box.x + w / 2 + (at.x - q.from.x) * DRIFT, y = q.box.y + h / 2 + (at.y - q.from.y) * DRIFT + out * 10
        const style: CSSProperties = { width: w, height: h, opacity: 1 - out,
          transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${(q.turn + jolt).toFixed(1)}deg) scale(${(grow * (1 - 0.25 * out)).toFixed(3)})` }
        return <div key={q.id} style={style}><Word text={q.text} /></div>
      })}
    </div>
  )
}

/** Of the places round it the one that hides least. */
function place(at: { x: number; y: number }, w: number, h: number, shot: Shot, him: Box | null, keep: [Box | null, number][]): Box {
  const tries: [number, number][] = [[at.x, at.y - h * 0.7], [at.x, at.y + h * 0.6]]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI
    tries.push([at.x + Math.cos(a) * w * 0.75, at.y - Math.sin(a) * h * 1.3])
  }
  if (him) tries.push([him.x - w / 2, him.y + h * 0.4], [him.x - w / 2, him.y + him.h * 0.6], [him.x + him.w / 2, him.y - h * 0.6], [him.x + him.w + w / 2, him.y])
  let least = Infinity
  let best: Box = { x: 0, y: 0, w, h }
  tries.forEach(([x, y], i) => {
    const box = { x: Math.max(6, Math.min(shot.w - w - 6, x - w / 2)), y: Math.max(6, Math.min(shot.h - h - 6, y - h / 2)), w, h }
    const off = Math.hypot(box.x + w / 2 - at.x, box.y + h / 2 - at.y) / shot.h
    const cost = keep.reduce((sum, [k, much]) => sum + (k ? (much * lap(box, k)) / (w * h) : 0), 0) + off * 1.4 + i * 0.01
    if (cost < least) [least, best] = [cost, box]
  })
  return best
}
