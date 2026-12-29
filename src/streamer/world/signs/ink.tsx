// The marker hand in HTML: over the picture he writes as he does on his signs.
import { memo, useMemo } from 'react'
import { traced, type Hand } from './hand'

export type InkLook = Omit<Hand, 'high' | 'colour' | 'far' | 'stuff' | 'long'> & {
  /** How high a capital is, in CSS pixels, and `wide` the pixels before it breaks. */
  high: number
  colour?: string
  /** So many letters are written so far. Left out: all. */
  shown?: number
  /** A pale line round the ink, in pixels, for a picture that has any colour. */
  edge?: number
}

/** As big as its text: a word on the picture, a line in a bubble, a time on a piece of cardboard. */
export const Ink = memo(function Ink({ text, colour = '#302035', shown, edge = 0, ...hand }: InkLook & { text: string }) {
  const { high, seed, wobble, wide, tall, lines, crowd, middle, fat } = hand
  const t = useMemo(() => traced(text, { high, seed, wobble, wide, tall, lines, crowd, middle, fat }), [text, high, seed, wobble, wide, tall, lines, crowd, middle, fat])
  const pad = t.pen * 0.4 + edge
  const [w, h] = [t.w + 2 * pad, t.h + 2 * pad]
  const [left, top] = middle === false ? [-pad, -pad] : [-w / 2, -h / 2]
  const done = shown === undefined ? t.paths : t.paths.slice(0, shown)
  return (
    <svg className="signs-ink" role="img" aria-label={text} width={w} height={h} viewBox={`${left} ${top} ${w} ${h}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {edge > 0 && <path d={done.join('')} stroke="#fffaf0" strokeWidth={t.pen + 2 * edge} />}
      <path d={done.join('')} stroke={colour} strokeWidth={t.pen} />
    </svg>
  )
})
