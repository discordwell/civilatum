// Speech bubbles: up to four people at once, each with his own beside him, its tail at his mouth. Whoever only mumbles gets the marks
// of his voice instead of words.
import { useRef } from 'react'
import type { Shot, State, V3 } from '../types'
import { measure } from './hand'
import { Ink } from './ink'
import { faceOf, himOn, lap, TILE, type Box } from './room'
import './words.css'

/** How somebody sounds, as a line of the pen: quick and pointed, small loops, long waves, short knocks, a single dot. */
export type Mumble = 'zigzag' | 'loops' | 'waves' | 'knocks' | 'dot'
export interface Talk {
  /** Who says it: he has one bubble, and a new line replaces the old one. */
  who: string
  /** His mouth, in the world. */
  at: V3
  text: string
  /** The tick at which he began, and how many he takes; left out, as long as one needs to read it. */
  tick: number
  lasts?: number
  /** The edge of his bubble. */
  colour?: string
  /** He does not say it so that one could understand it. */
  mumble?: Mumble
}
/** Ticks to read it: 1.2 s, and 0.05 s a letter. */
export const reading = (text: string): number => 72 + 3 * text.length

const HIGH = 0.026
/** One squiggle for a word of `n` letters, `h` high. */
function squiggle(kind: Mumble, n: number, h: number): { d: string; w: number } {
  if (kind === 'dot') return { d: `M${h * 0.4} 0h.01`, w: h }
  const w = h * 0.42 * (n + 1.2)
  const steps = Math.max(2, Math.round(kind === 'waves' ? n * 0.55 : n * 0.9)), d = w / steps
  if (kind === 'zigzag') return { d: 'M0 0' + Array.from({ length: steps }, (_, i) => `L${(i * d + d / 2).toFixed(1)} ${(i % 2 ? 0.3 : -0.5) * h}L${((i + 1) * d).toFixed(1)} ${(i % 2 ? -0.1 : 0.34) * h}`).join(''), w }
  if (kind === 'waves') return { d: 'M0 0' + Array.from({ length: steps }, (_, i) => `q${d / 2} ${(i % 2 ? 0.95 : -0.95) * h} ${d} 0`).join(''), w }
  if (kind === 'knocks') return { d: Array.from({ length: steps }, (_, i) => `M${(i * d + d * 0.2).toFixed(1)} ${(i % 2 ? -0.3 : -0.45) * h}v${(i % 2 ? 0.6 : 0.9) * h}`).join(''), w }
  return { d: 'M0 .1' + Array.from({ length: steps }, () => `c${d * 1.3} ${h * 0.5} ${d * 1.15} ${-h * 1.15} ${d * 0.45} ${-h * 0.55}s${d * 0.1} ${h * 0.55} ${d * 0.55} ${h * 0.55}`).join(''), w }
}

/** The words of a line that he mumbles, broken as if they were words. */
function Mumbled({ text, kind, h, wide }: { text: string; kind: Mumble; h: number; wide: number }) {
  const rows: { d: string; x: number; y: number }[] = []
  let [x, y, most] = [0, h * 0.7, 0]
  for (const word of text.split(' ')) {
    const { d, w } = squiggle(kind, word.length, h)
    if (x && x + w > wide) [x, y] = [0, y + h * 1.7]
    rows.push({ d, x, y })
    most = Math.max(most, x + w)
    x += w + h * 0.7
  }
  return <svg className="signs-ink" width={most + h * 0.4} height={y + h * 0.8} viewBox={`${-h * 0.2} ${-h * 0.05} ${most + h * 0.4} ${y + h * 0.8}`} fill="none" stroke="#302035" strokeWidth={h * 0.17} strokeLinecap="round"
    strokeLinejoin="round" role="img" aria-label="mumbling">{rows.map((r, i) => <path key={i} d={r.d} transform={`translate(${r.x} ${r.y})`} />)}</svg>
}

interface Held { x: number; y: number; tick: number }
export function Bubbles({ s, shot, talk, face = faceOf(shot) }: { s: State; shot: Shot; talk: readonly Talk[]; face?: Box | null }) {
  const held = useRef(new Map<string, Held>())
  if (shot.h < TILE) return null
  const high = Math.max(9.5, HIGH * Math.min(shot.h, shot.w * 0.6)), wide = Math.min(shot.w * 0.26, high * 17)
  const now = talk.filter((t) => s.tick >= t.tick && s.tick < t.tick + (t.lasts ?? reading(t.text))).slice(-4)
  for (const who of held.current.keys()) if (!now.some((t) => t.who === who)) held.current.delete(who)
  const him = himOn(s, shot)
  // Where each would like to be: over whoever says it. Then they make room for each other.
  const boxes = now.map((t) => {
    const p = shot.see(t.at), room = t.mumble ? { w: Math.min(wide, high * 0.45 * (t.text.length + 4)), h: high * 2.4 } : measure(t.text, { high, wide })
    const [w, h] = [room.w + high * 2.1, room.h + high * 1.9]
    const mouth = { x: Math.max(8, Math.min(shot.w - 8, p?.x ?? shot.w / 2)), y: Math.max(8, Math.min(shot.h - 8, p?.y ?? shot.h - 8)) }
    const k = held.current.get(t.who)
    return { t, w, h, mouth, x: k && k.tick === t.tick ? k.x : mouth.x - w * 0.3, y: k && k.tick === t.tick ? k.y : mouth.y - h - high * 3.2, box: { x: 0, y: 0, w, h } as Box }
  })
  for (let round = 0; round < 24; round++) {
    boxes.forEach((b, i) => {
      // Back towards its owner, away from the others, from his head and from the streamer's face.
      b.x += (b.mouth.x - b.w * 0.35 - b.x) * 0.06
      b.y += (b.mouth.y - b.h - high * 3.2 - b.y) * 0.06
      const push = (o: Box, only: number) => {
        const [dx, dy] = [b.x + b.w / 2 - o.x - o.w / 2, b.y + b.h / 2 - o.y - o.h / 2]
        const [px, py] = [(b.w + o.w) / 2 + 6 - Math.abs(dx), (b.h + o.h) / 2 + 6 - Math.abs(dy)]
        if (px <= 0 || py <= 0) return
        if (px < py) b.x += Math.sign(dx || i - 0.5) * px * only
        else b.y += (dy > 0 ? 1 : -1) * py * only
      }
      boxes.forEach((o, j) => { if (o !== b) push(o, j < i ? 0.7 : 0.35) })
      if (him) push({ ...him, h: him.h * 0.5 }, 0.6)
      if (face) push(face, 1)
      b.x = Math.max(6, Math.min(shot.w - b.w - 6, b.x))
      b.y = Math.max(6, Math.min(shot.h - b.h - 6, b.y))
    })
  }
  return (
    <div className="signs-over">
      {boxes.map(({ t, w, h, mouth, x, y }) => {
        const k = held.current.get(t.who)
        // It follows softly, but a new line is there at once.
        const at = k && k.tick === t.tick ? { x: k.x + (x - k.x) * 0.25, y: k.y + (y - k.y) * 0.25 } : { x, y }
        held.current.set(t.who, { ...at, tick: t.tick })
        const age = s.tick - t.tick, left = t.tick + (t.lasts ?? reading(t.text)) - s.tick
        const pop = age < 7 ? 0.5 + 0.62 * (age / 7) : age < 12 ? 1.12 - 0.12 * ((age - 7) / 5) : left < 6 ? 0.7 + 0.05 * left : 1
        return (
          <div key={t.who} style={{ width: w, height: h, transform: `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`, opacity: left < 6 ? left / 6 : 1 }}>
            <div className="signs-bubble" style={{ transform: `scale(${pop.toFixed(3)})`, transformOrigin: `${mouth.x - at.x}px ${mouth.y - at.y}px` }}>
              <Balloon w={w} h={h} tail={{ x: mouth.x - at.x, y: mouth.y - at.y }} colour={t.colour ?? '#302035'} />
              {t.mumble ? <Mumbled text={t.text} kind={t.mumble} h={high * 0.95} wide={wide} /> : <Ink text={t.text} high={high} wide={wide} wobble={0.6} seed={1 + (t.tick % 97)} shown={Math.ceil(age * 0.9)} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** A soft box drawn in one line, and a tail that ends a little before his mouth. */
function Balloon({ w, h, tail, colour }: { w: number; h: number; tail: { x: number; y: number }; colour: string }) {
  const [cx, cy] = [w / 2, h / 2]
  const [dx, dy] = [tail.x - cx, tail.y - cy], far = Math.hypot(dx, dy) || 1
  const inside = Math.abs(dx) < w / 2 && Math.abs(dy) < h / 2
  // Corners rounder than a box and squarer than an egg.
  const at = (a: number): [number, number] => {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    return [cx + (Math.sign(c) * Math.abs(c) ** 0.5 * w) / 2, cy + (Math.sign(s) * Math.abs(s) ** 0.5 * h) / 2]
  }
  const way = Math.atan2(dy / h, dx / w), n = 40, gap = 0.16
  const points = Array.from({ length: n + 1 }, (_, i) => at(way + gap + ((2 * Math.PI - 2 * gap) * i) / n))
  const long = Math.min(far, Math.hypot(w, h) * 0.5 + 60) * 0.94
  const tip = inside ? null : [cx + (dx / far) * long, cy + (dy / far) * long]
  const d = 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + (tip ? `Q${((points[n][0] + tip[0]) / 2 + 4).toFixed(1)} ${((points[n][1] + tip[1]) / 2).toFixed(1)} ${tip[0].toFixed(1)} ${tip[1].toFixed(1)}` : '') + 'Z'
  return <svg width={w} height={h} aria-hidden><path d={d} fill="#fffaf0" stroke={colour} strokeWidth="3.2" strokeLinejoin="round" /></svg>
}
