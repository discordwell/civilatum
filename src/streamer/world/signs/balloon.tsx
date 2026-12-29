// What a speech bubble is drawn with: its paper, and the marks of a voice that one does not understand.

/** How somebody sounds, as a line of the pen: quick and pointed, small loops, long waves, short knocks, a single dot. */
export type Mumble = 'zigzag' | 'loops' | 'waves' | 'knocks' | 'dot'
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
export function Mumbled({ text, kind, h, wide }: { text: string; kind: Mumble; h: number; wide: number }) {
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

/** A soft box drawn in one line, and a tail that ends a little before his mouth. */
export function Balloon({ w, h, tail, colour }: { w: number; h: number; tail: { x: number; y: number }; colour: string }) {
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
