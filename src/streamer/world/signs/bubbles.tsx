// Speech bubbles: up to four people at once, each with his own beside him, its tail at his mouth. Whoever only mumbles gets the marks
// of his voice instead of words.
import { useRef } from 'react'
import type { Shot, State, V3 } from '../types'
import { Balloon, Mumbled, type Mumble } from './balloon'
import { measure } from './hand'
import { Ink } from './ink'
import { faceOf, himOn, lap, TILE, type Box } from './room'
import './words.css'

export type { Mumble }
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
interface Held { x: number; y: number; tick: number }
export function Bubbles({ s, shot, talk, face = faceOf(shot), card = null }: { s: State; shot: Shot; talk: readonly Talk[]; face?: Box | null; card?: Box | null }) {
  const held = useRef(new Map<string, Held>())
  if (shot.h < TILE) return null
  const high = Math.max(9.5, HIGH * Math.min(shot.h, shot.w * 0.6)), wide = Math.min(shot.w * 0.26, high * 17)
  // Whoever begins a new line has done with the old one.
  const latest = new Map<string, Talk>()
  for (const t of talk) if (s.tick >= t.tick && s.tick < t.tick + (t.lasts ?? reading(t.text)) && t.tick >= (latest.get(t.who)?.tick ?? -1)) latest.set(t.who, t)
  const now = [...latest.values()].slice(-4)
  for (const who of held.current.keys()) if (!now.some((t) => t.who === who)) held.current.delete(who)
  const him = himOn(s, shot)
  // Where each would like to be: over whoever says it. Then they make room for each other.
  const boxes = now.map((t) => {
    const p = shot.see(t.at), room = t.mumble ? { w: Math.min(wide, high * 0.45 * (t.text.length + 4)), h: high * 2.4 } : measure(t.text, { high, wide })
    const [w, h] = [room.w + high * 2.1, room.h + high * 1.9]
    const mouth = { x: Math.max(8, Math.min(shot.w - 8, p?.x ?? shot.w / 2)), y: Math.max(8, Math.min(shot.h - 8, p?.y ?? shot.h - 8)) }
    // Whoever is not in the picture: his tail goes out of it, or it would point at somebody who is.
    const out = !p || p.y > shot.h ? 'below' : p.x < 0 ? 'left' : p.x > shot.w ? 'right' : null
    const up = shot.see([t.at[0], t.at[1] + 1, t.at[2]]), big = p && up && !out ? Math.min(shot.h * 0.4, Math.hypot(up.x - p.x, up.y - p.y)) : 0
    const head: Box | null = big ? { x: mouth.x - big * 0.5, y: mouth.y - big * 0.6, w: big, h: big } : null
    const k = held.current.get(t.who)
    // Over his head; beside the picture's edge lower down, where nobody's face is.
    const over = out === 'left' || out === 'right' ? high * 1.5 : -h - high * 3.2
    return { t, w, h, mouth, out, over, head, x: k && k.tick === t.tick ? k.x : mouth.x - w * 0.3, y: k && k.tick === t.tick ? k.y : mouth.y + over, box: { x: 0, y: 0, w, h } as Box }
  })
  for (let round = 0; round < 24; round++) {
    boxes.forEach((b, i) => {
      // Back towards its owner, away from the others, from his head and from the streamer's face.
      b.x += (b.mouth.x - b.w * 0.35 - b.x) * 0.06
      b.y += (b.mouth.y + b.over - b.y) * 0.06
      const push = (o: Box, only: number) => {
        const [dx, dy] = [b.x + b.w / 2 - o.x - o.w / 2, b.y + b.h / 2 - o.y - o.h / 2]
        const [px, py] = [(b.w + o.w) / 2 + 6 - Math.abs(dx), (b.h + o.h) / 2 + 6 - Math.abs(dy)]
        if (px <= 0 || py <= 0) return
        if (px < py && !b.out) b.x += Math.sign(dx || i - 0.5) * px * only
        else b.y += (dy > 0 ? 1 : -1) * py * only
      }
      boxes.forEach((o, j) => { if (o !== b) push(o, j < i ? 0.7 : 0.35) })
      boxes.forEach((o) => { if (o !== b && o.head) push(o.head, 0.8) })
      if (him) push({ ...him, h: him.h * 0.5 }, 0.6)
      if (face) push(face, 1)
      if (card) push(card, 1)
      b.x = Math.max(6, Math.min(shot.w - b.w - 6, b.x))
      b.y = Math.max(6, Math.min(shot.h - b.h - 6, b.y))
    })
  }
  return (
    <div className="signs-over">
      {boxes.map(({ t, w, h, mouth, out, x, y }) => {
        const k = held.current.get(t.who)
        // It follows softly, but a new line is there at once.
        const at = k && k.tick === t.tick ? { x: k.x + (x - k.x) * 0.25, y: k.y + (y - k.y) * 0.25 } : { x, y }
        held.current.set(t.who, { ...at, tick: t.tick })
        const tail = out === 'below' ? { x: at.x + w * 0.5, y: shot.h + 30 } : out ? { x: out === 'left' ? -30 : shot.w + 30, y: at.y + h * 0.62 } : mouth
        const age = s.tick - t.tick, left = t.tick + (t.lasts ?? reading(t.text)) - s.tick
        const pop = age < 7 ? 0.5 + 0.62 * (age / 7) : age < 12 ? 1.12 - 0.12 * ((age - 7) / 5) : left < 6 ? 0.7 + 0.05 * left : 1
        return (
          <div key={t.who} style={{ width: w, height: h, transform: `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`, opacity: left < 6 ? left / 6 : 1, zIndex: Math.round(at.y) }}>
            <div className="signs-bubble" style={{ transform: `scale(${pop.toFixed(3)})`, transformOrigin: `${tail.x - at.x}px ${tail.y - at.y}px` }}>
              <Balloon w={w} h={h} tail={{ x: tail.x - at.x, y: tail.y - at.y }} colour={t.colour ?? '#302035'} />
              {t.mumble
                ? <Mumbled text={t.text} kind={t.mumble} h={high * 0.95} wide={wide} />
                : <Ink text={t.text} high={high} wide={wide} wobble={0.6} seed={1 + (t.tick % 97)} shown={Math.ceil(age * 0.9)} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}
