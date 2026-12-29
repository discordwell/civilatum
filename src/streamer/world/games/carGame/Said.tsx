import { memo } from 'react'
import { glyph } from '../../signs/glyphs'
import type { Shot } from '../../types'
import type { Mouth } from './mouth'

// The word he is saying, beside his head, with the marker pen that wrote everything else. Half of those who watch have no sound.

const GAP = 1.5
/** A word as lines of the pen: x to the right, y down, a capital is 6 high. */
function lined(word: string): { d: string; wide: number } {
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

const Written = memo(function Written({ word }: { word: string }) {
  const { d, wide } = lined(word)
  return <svg viewBox={`-1.6 -2.2 ${wide + 3.2} 11.4`} style={{ width: `${(wide + 3.2) / 11.4}em` }} aria-hidden>
    <path d={d} className="cg-paper" />
    <path d={d} className="cg-pen" />
  </svg>
})

export function Said({ m, tick, x, y, far, shot }: { m: Mouth; tick: number; x: number; y: number; far: number; shot: Shot }) {
  if (!m.word) return null
  const age = tick - m.tick
  // As loud as he says it, never so small that one has to look for it.
  const size = shot.h * (0.062 + 0.075 * m.loud) * Math.min(1.25, Math.max(0.8, 12 / far))
  const pop = age < 5 ? 0.7 + age * 0.08 : 1
  const shake = m.kind === 'motor' ? Math.sin(tick * 1.9) * 1.4 * m.loud : 0
  const lines = lined(m.word).wide * size / 11.4
  // To the right of his head, or over it when it would run out of the picture.
  const left = Math.min(shot.w - lines - 14, Math.max(6, x + size * 0.5))
  const top = Math.min(shot.h * 0.8, Math.max(size * 0.9, y - size * 0.35))
  return <div className="cg-said" data-kind={m.kind}
    style={{ fontSize: size, transform: `translate(${left}px, ${top + shake}px) rotate(${-5 + (m.tick % 7)}deg) scale(${pop})` }}>
    <Written word={m.word} />
  </div>
}
