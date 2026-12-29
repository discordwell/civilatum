import { glyph } from '../../signs/glyphs'

// The marker hand of the island as a picture in HTML: whoever wrote on the cones wrote on the tape over the picture too.

/** A soft line through points, with the corners it has. */
function sweep(points: readonly (readonly [number, number])[], corner: readonly boolean[]): string {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]
  let d = `M${at(0)[0]} ${-at(0)[1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    if (corner[i] && corner[i + 1]) {
      d += `L${c[0]} ${-c[1]}`
      continue
    }
    const k = 1 / 6, p = corner[i] ? b : a, q = corner[i + 1] ? c : e
    d += `C${b[0] + (c[0] - p[0]) * k} ${-(b[1] + (c[1] - p[1]) * k)} ${c[0] - (q[0] - b[0]) * k} ${-(c[1] - (q[1] - b[1]) * k)} ${c[0]} ${-c[1]}`
  }
  return d
}

const GAP = 1.62
const made = new Map<string, { d: string; wide: number }>()
/** One line of writing as a path, a capital 6 units high, its foot at 0. */
function pathOf(text: string): { d: string; wide: number } {
  let p = made.get(text)
  if (p) return p
  let x = 0, room = 0, d = ''
  for (const [i, c] of [...text].entries()) {
    const g = glyph(c)
    if (i) x += GAP - room - g.tuck[0]
    for (const l of g.lines) d += sweep(l.points.map(([a, b]) => [Math.round((a + x) * 100) / 100, b] as const), l.corner)
    x += g.wide
    room = g.tuck[1]
  }
  if (made.size > 400) made.clear()
  made.set(text, (p = { d, wide: x }))
  return p
}

/** Text in the marker hand. `high` is a capital's height in CSS units; `fat` the pen, where a capital is 6. */
export function Marker({ text, high, fat = 1.05, colour = 'currentColor', edge, fixed }: {
  text: string; high: string; fat?: number; colour?: string
  /** A second, wider pen under it. */
  edge?: string
  /** Room for so many of the widest digit, so that a clock does not jump about. */
  fixed?: number
}) {
  const { d, wide } = pathOf(text), pad = fat / 2 + (edge ? 0.9 : 0.1)
  const w = Math.max(wide, fixed ?? 0) + pad * 2, h = 6 + 1.9 + pad * 2
  return <svg viewBox={`${-pad} ${-6 - pad} ${w} ${h}`} style={{ height: `calc(${high} * ${h / 6})`, width: `calc(${high} * ${w / 6})`, display: 'block', overflow: 'visible' }} role="img" aria-label={text}>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {edge && <path d={d} stroke={edge} strokeWidth={fat + 1.5} />}
      <path d={d} stroke={colour} strokeWidth={fat} />
    </g>
  </svg>
}
