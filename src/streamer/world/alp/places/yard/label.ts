import { add, cross, hex, mul, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { label as printed } from '../../../draw/alp/label'
import { ALP } from '../../stuff'

// THE LAUGHING MOUSE as it is printed on the cheeses in the cellar, in corners: what stands on a shelf has no picture of its own to show. It is the very drawing of draw/alp/label.ts, whichever that is: it gets a canvas that only remembers
// what is filled and stroked on it, and each of those shapes is cut into strips. (Clips, gradients and the letters of a font it does not know, and leaves out.)

type P2 = readonly [x: number, y: number]
/** One colour, and the lines round it: what lies inside an odd number of them is filled. */
interface Flat { c: RGB; lines: P2[][]; large: number }
/** As wide as it is on a cheese of radius 1. */
export const WIDE = 0.62
const SIZE = 1000

/** A curve by its points, the first of them where it begins, in so many pieces. */
const curve = (ends: readonly P2[], k: number): P2[] => Array.from({ length: k }, (_, n) => {
  let on = ends
  for (const t = (n + 1) / k; on.length > 1;) on = on.slice(1).map(([x, y], j): P2 => [on[j]![0] + (x - on[j]![0]) * t, on[j]![1] + (y - on[j]![1]) * t])
  return on[0]!
})
/** A line so broad, as what lies round it. */
function broad(line: readonly P2[], half: number): P2[][] {
  const n = line.length, shut = n > 2 && Math.hypot(line[0]![0] - line[n - 1]![0], line[0]![1] - line[n - 1]![1]) < 1e-3, p = shut ? line.slice(0, -1) : line, m = p.length
  const side = (k: number): P2[] => p.map(([x, y], i) => { const [a, b] = shut ? [p[(i + m - 1) % m]!, p[(i + 1) % m]!] : [p[Math.max(0, i - 1)]!, p[Math.min(m - 1, i + 1)]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * half * k, y + ((b[0] - a[0]) / l) * half * k] })
  return m < 2 ? [] : shut ? [side(1), side(-1)] : [[...side(1), ...side(-1).reverse()]]
}
/** What is written in a path. */
function path(d: string, k: number): P2[][] {
  const out: P2[][] = [], words = d.match(/[a-zA-Z]|-?[\d.]+(?:e-?\d+)?/g) ?? []
  let [i, by, at, line] = [0, '', [0, 0] as P2, [] as P2[]]
  const num = (): number => Number(words[i++]), point = (): P2 => [num(), num()]
  while (i < words.length) {
    if (/[a-zA-Z]/.test(words[i]!)) by = words[i++]!
    if (by === 'Z' || by === 'z') { by = ''; continue }
    if (by === 'M') { line = [(at = point())]; out.push(line); by = 'L'; continue }
    if (by === 'L') { line.push((at = point())); continue }
    const many = by === 'C' ? 2 : by === 'Q' ? 1 : 0
    if (!many) return out
    const ends = [at, ...Array.from({ length: many + 1 }, point)]
    line.push(...curve(ends, k))
    at = ends.at(-1)!
  }
  return out
}

/** Everything the drawing fills, the lowest first. `k`: in how many pieces each of its curves is. */
function flats(k: number): Flat[] {
  const out: Flat[] = [], kept: (readonly number[])[] = []
  let [m, lines]: [readonly number[], P2[][]] = [[1, 0, 0, 1, 0, 0], []]
  const on = ([x, y]: P2): P2 => [m[0]! * x + m[2]! * y + m[4]!, m[1]! * x + m[3]! * y + m[5]!]
  const by = (a: number, b: number, c: number, d: number, e: number, f: number): void => void (m = [m[0]! * a + m[2]! * b, m[1]! * a + m[3]! * b, m[0]! * c + m[2]! * d, m[1]! * c + m[3]! * d, m[0]! * e + m[2]! * f + m[4]!, m[1]! * e + m[3]! * f + m[5]!])
  const last = (): P2[] => lines.at(-1) ?? (lines.push([]), lines.at(-1)!), wide = (): number => Math.sqrt(Math.abs(m[0]! * m[3]! - m[1]! * m[2]!)), colour = (c: unknown): RGB => { const [, h] = /^#([0-9a-f]{6})/i.exec(String(c)) ?? [, String(c).replace(/^#(.)(.)(.)$/, '$1$1$2$2$3$3')]; return mul(hex(parseInt(h!, 16) || 0), 0.84) }
  const paint = (c: unknown, own: P2[][]): void => {
    const area = own.reduce((n, l) => n + Math.abs(l.reduce((a, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]!; return a + x * v - u * y }, 0)) / 2, 0)
    if (area > 0) out.push({ c: colour(c), lines: own, large: area / (SIZE * SIZE) })
  }
  const told = (what: unknown): P2[][] => (what && typeof what === 'object' ? path((what as { d: string }).d, k).map((l) => l.map(on)) : lines), bends = (...ends: P2[]): void => { const l = last(); l.push(...curve([l.at(-1) ?? on(ends[0]!), ...ends.map(on)], k)) }
  const canvas: Record<string, unknown> = {
    fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1,
    save: () => void kept.push(m), restore: () => void (m = kept.pop() ?? m),
    scale: (x: number, y: number) => by(x, 0, 0, y, 0, 0), translate: (x: number, y: number) => by(1, 0, 0, 1, x, y), rotate: (a: number) => by(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0), transform: by,
    beginPath: () => void (lines = []), closePath() { const l = last(); if (l.length) { l.push(l[0]!); lines.push([]) } },
    moveTo: (x: number, y: number) => void lines.push([on([x, y])]), lineTo: (x: number, y: number) => void last().push(on([x, y])),
    quadraticCurveTo: (a: number, b: number, x: number, y: number) => bends([a, b], [x, y]), bezierCurveTo: (a: number, b: number, c: number, d: number, x: number, y: number) => bends([a, b], [c, d], [x, y]),
    ellipse(x: number, y: number, w: number, h: number, turn = 0, from = 0, to = 2 * Math.PI) {
      const part = Math.min(1, Math.abs(to - from) / (2 * Math.PI)), n = Math.ceil(part * Math.max(8, Math.min(12 * k, Math.round(k * 2.2 * Math.sqrt(Math.max(w, h)))))), [c, s] = [Math.cos(turn), Math.sin(turn)]
      const round = Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n, [u, v] = [Math.cos(a) * w, Math.sin(a) * h]; return on([x + u * c - v * s, y + u * s + v * c]) })
      if (part < 1) last().push(...round); else lines.push(round)
    },
    arc: (x: number, y: number, r: number, from?: number, to?: number) => (canvas.ellipse as (...a: unknown[]) => void)(x, y, r, r, 0, from, to),
    rect: (x: number, y: number, w: number, h: number) => void lines.push(([[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as P2[]).map(on)),
    fill: (what?: unknown) => paint(canvas.fillStyle, told(what)),
    stroke: (what?: unknown) => { for (const l of told(what)) paint(canvas.strokeStyle, broad(l, (Number(canvas.lineWidth) * wide()) / 2)) },
  }
  // A path is made of its words, and a real one never tells them again.
  const all = globalThis as unknown as Record<string, unknown>, was = all.Path2D
  all.Path2D = class { constructor(readonly d: string) {} }
  // (Whatever else is asked of it is left out: a label that lacks something is better than no cellar.)
  try { printed(new Proxy(canvas, { get: (o, key) => o[key as string] ?? (() => undefined) }) as unknown as CanvasRenderingContext2D, SIZE) } finally { all.Path2D = was }
  return out
}

/** A flat in strips that lie one over the other, each with a straight left and right side: [left and right at its top, left and right at its foot, top, foot]. `grid`: no strip is lower than this. */
function strips({ lines }: Flat, grid: number): [number, number, number, number, number, number][] {
  const snap = (y: number): number => Math.round(y / grid) * grid, edges = lines.flatMap((l) => l.map(([x, y], i) => { const [u, v] = l[(i + 1) % l.length]!; return [x, snap(y), u, snap(v)] as const })).filter((e) => e[1] !== e[3])
  const rows = [...new Set(edges.flatMap((e) => [e[1], e[3]]))].sort((a, b) => a - b), out: ReturnType<typeof strips> = []
  for (let i = 0; i + 1 < rows.length; i++) {
    const [top, foot] = [rows[i]!, rows[i + 1]!], mid = (top + foot) / 2, at = (e: (typeof edges)[number], y: number): number => e[0] + ((e[2] - e[0]) * (y - e[1])) / (e[3] - e[1])
    const cut = edges.filter((e) => Math.min(e[1], e[3]) < mid && Math.max(e[1], e[3]) > mid).sort((a, b) => at(a, mid) - at(b, mid))
    for (let j = 0; j + 1 < cut.length; j += 2) out.push([at(cut[j]!, top), at(cut[j + 1]!, top), at(cut[j]!, foot), at(cut[j + 1]!, foot), top, foot])
  }
  return out
}

/** For each of three sizes: pieces to a curve; how low a strip may be and how small a shape, in thousandths; and how high one layer of print lies over the next: from thirty metres away two that lie closer fight for the same point. */
const FINE = [{ k: 1, grid: 42, least: 9, over: 0.004 }, { k: 2, grid: 11, least: 0.8, over: 0.0012 }, { k: 3, grid: 4, least: 0, over: 0.0006 }] as const
const cut: (undefined | { c: RGB; all: ReturnType<typeof strips> }[])[] = []
/** `f`: the middle of a flat side, x to the right and y up as one reads it, z to whoever does, in measures of the cheese. `fine` 2: from so near that one reads it; 0: from the other end of the cellar. */
export function label(s: Sink, f: Frame, fine: 0 | 1 | 2): void {
  const { k, grid, least, over } = FINE[fine], shapes = (cut[fine] ??= flats(k).filter((a) => a.large * 1000 >= least).map((a) => ({ c: a.c, all: strips(a, grid) })))
  const n = unit(f.z), on = (x: number, y: number, layer: number): V3 => add(add(add(f.o, f.x, ((x - SIZE / 2) * 2 * WIDE) / SIZE), f.y, ((SIZE / 2 - y) * 2 * WIDE) / SIZE), n, over * (layer + 1))
  for (const [i, { c, all }] of shapes.entries()) for (const [a, b, u, v, top, foot] of all) s.quad(on(u, foot, i), on(v, foot, i), on(b, top, i), on(a, top, i), n, c, ALP.wax)
}
/** The flat side of a cheese that looks along `z`, its picture turned round by `turn`. */
export function side(o: V3, z: V3, turn = 0): Frame {
  const n = unit(z), x0 = unit(cross(Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0], n)), y0 = cross(n, x0), [c, d] = [Math.cos(turn), Math.sin(turn)]
  return { o, x: add(mul(x0, c), y0, d), y: add(mul(y0, c), x0, -d), z: n }
}
