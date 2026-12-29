import { memo, useRef } from 'react'
import { glyph } from '../../signs/glyphs'
import type { Shot } from '../../types'
import { spell, type Mouth } from './mouth'

// The word he is saying, beside his head, with the marker pen that wrote everything else. Half of those who watch have no sound.

const GAP = 1.5
/** A word as lines of the pen: x to the right, y down, a capital is 6 high. */
export function lined(word: string): { d: string; wide: number } {
  let x = 0, room = 0
  const out: string[] = []
  ;[...word].forEach((c, i) => {
    const g = glyph(c)
    if (i) x += GAP - room - g.tuck[0]
    // Each a little higher or lower than the one before.
    const up = Math.sin(i * 2.4 + word.length) * 0.28
    for (const { points, corner } of g.lines) {
      const p = points.map(([a, b]) => [x + a, 6 - b + up] as const)
      let d = `M${p[0]![0].toFixed(2)} ${p[0]![1].toFixed(2)}`
      for (let k = 1; k < p.length; k++) {
        const q = p[k]!
        // Between two corners a straight line, else a soft one through the middles.
        const n = p[k + 1]
        if (corner[k] || !n) d += `${corner[k] && corner[k - 1] ? 'L' : 'T'}${q[0].toFixed(2)} ${q[1].toFixed(2)}`
        else d += `Q${q[0].toFixed(2)} ${q[1].toFixed(2)} ${((q[0] + n[0]) / 2).toFixed(2)} ${((q[1] + n[1]) / 2).toFixed(2)}`
      }
      out.push(d.replaceAll('T', 'L'))
    }
    x += g.wide
    room = g.tuck[1]
  })
  return { d: out.join(''), wide: x }
}

export const Written = memo(function Written({ word }: { word: string }) {
  const { d, wide } = lined(word)
  return <svg viewBox={`-1.6 -2.2 ${wide + 3.2} 11.4`} style={{ width: `${(wide + 3.2) / 11.4}em` }} aria-hidden>
    <path d={d} className="cg-paper" />
    <path d={d} className="cg-pen" />
  </svg>
})

/** The motor is always there, so it stays small; what happens is large. */
const LOUD: Partial<Record<Mouth['kind'], number>> = { motor: 0.6, brm: 0.75, air: 0.7, hum: 0.8, back: 0.75, fanfare: 0.85 }

/** Half as wide as his box is with its ears, in metres; and what the streamer's face covers, from the right and from below. */
const HEAD = 0.68, FACE = { x: 0.7875, y: 0.533 }
type Side = 'right' | 'left' | 'over'

export function Said({ m, tick, x, y, far, shot }: { m: Mouth; tick: number; x: number; y: number; far: number; shot: Shot }) {
  const began = useRef<{ tick: number; side: Side }>({ tick: -1, side: 'right' })
  if (!m.word) return null
  const { w, h } = shot
  // As loud as he says it; and it has to fit beside his head with all it will grow to, in ems.
  const now = lined(m.word).wide / 11.4 + 0.28
  const most = Math.max(now, lined(m.kind === 'box' ? 'bobobobobob' : spell(m, 200)).wide / 11.4 + 0.28)
  const loud = Math.min((w * 0.4) / most, h * (0.075 + 0.075 * m.loud) * (LOUD[m.kind] ?? 1) * Math.min(1.2, Math.max(0.85, 12 / far)))
  const head = (HEAD / far / Math.tan(shot.wide / 2)) * (h / 2)
  const room = { right: (y + loud * 0.6 > h * FACE.y ? w * FACE.x : w) - 8 - x - head, left: x - head - 8, over: w - 16 }
  const fits = (side: Side) => Math.min(loud, room[side] / most)
  // To the right of his head, or to its left if there is more room; over it if there is none on either side. It stays where it began.
  if (began.current.tick !== m.tick) {
    const side = fits('right') >= Math.min(loud, fits('left')) ? 'right' : 'left'
    began.current = { tick: m.tick, side: fits(side) < loud * 0.5 && y - head > loud * 1.3 ? 'over' : side }
  }
  const { side } = began.current
  const size = Math.max(h * 0.03, fits(side)), long = now * size
  const left = side === 'right' ? x + head : side === 'left' ? x - head - long : Math.min(w - 8 - long, Math.max(8, x - long / 2))
  const top = Math.min(h * 0.8, Math.max(size * 0.2, side === 'over' ? y - head - size * 1.2 : y - size * 0.35))
  const age = tick - m.tick, pop = age < 5 ? 0.7 + age * 0.08 : 1
  const shake = m.kind === 'motor' ? Math.sin(tick * 1.9) * 1.4 * m.loud : 0
  return <div className="cg-said" data-kind={m.kind}
    style={{ fontSize: size, transform: `translate(${left}px, ${top + shake}px) rotate(${(side === 'right' ? -5 : 1) + (m.tick % 7) * 0.7}deg) scale(${pop})` }}>
    <Written word={m.word} />
  </div>
}
