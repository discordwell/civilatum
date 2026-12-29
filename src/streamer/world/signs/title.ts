import { dice, FLOATS, hex, Sink, turned, type Frame } from '../../deadwatch/ending/mesh'
import { cone } from '../../roll/props/road'
import { STUFF, type LooseKind, type Site, type V3 } from '../types'
import { slab, type P2 } from './cut'
import { glyph } from './glyphs'
import { balanced, INK, measure, RED, write } from './hand'
import { hopping } from './hop'
import { kicked } from './kick'
import { letter, type Material } from './stand'

// The name of a game stands in its world, in letters taller than he is, and he goes straight through it.

export type TitleKind =
  /** Boxes with a letter each, out of dots, out of traffic cones, hopping by themselves, suitcases, and the logo's own: a row above in white, the last in cheese. */
  'card' | 'dots' | 'cones' | 'hop' | 'cases' | 'cheese'

export interface TitleAt {
  /** The middle of its foot. */
  x: number
  z: number
  /** Which way it faces: he comes from there. */
  yaw: number
  /** Above the land. */
  y?: number
  /** How high a letter is, in metres. */
  high?: number
  /** Metres of room: longer words break into rows, and get smaller until all of them fit. */
  wide?: number
  tall?: number
  /** Across it, in marker pen: "UPDATE 2: NOW WITH SNOW". */
  update?: string
  seed?: number
}
/** Where a letter stands: its middle. */
export interface Stood { char: string; row: number; kind: LooseKind; at: V3; yaw: number }

const HIGH: Record<TitleKind, number> = { card: 3, dots: 5, cones: 6.5, hop: 5, cases: 3.4, cheese: 4.4 }
const cones = new Map<number, LooseKind>()
/** A cone without its black foot: many of those break a letter up. */
function coneOf(size: number): LooseKind {
  let k = cones.get(size)
  if (!k) cones.set(size, k = { id: `letter cone ${size}`, shape: 'post', half: [0.5 * size, 0.69 * size, 0.5 * size], mass: 0.09 * size ** 2, bounce: 0.4, noise: 'cone', back: 0,
    draw(s) {
      const from = s.n
      cone(s, turned([0, -0.69 * size, 0], 0), size)
      for (let i = from; i < s.n; i += FLOATS) if (s.data[i + 6] < 0.4) s.data.set(FOOT, i + 6)
    } })
  return k
}
const FOOT = hex(0xc23f0e)

/** A long piece of yellow paper, stuck on askew, and one half of it: he goes through the middle and it tears, letters and all. `high`: its letters. */
function sticker(text: string, high: number, seed: number, side: -1 | 1): { kind: LooseKind; w: number } {
  const t = measure(text, high), [w, h] = [t.w + high * 2.2, high * 1.8]
  const kind: LooseKind = {
    id: `sticker ${text} ${high} ${side}`, shape: 'box', half: [0.08, h / 2, w / 4], mass: 0.05, bounce: 0.1, noise: 'card', back: 0,
    draw(s) {
      const f: Frame = { o: [0, 0, 0], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, top: Frame = { ...f, o: [0.06, 0, 0] }
      const from = s.n
      const zig = (x: number, tall: number) => Array.from({ length: 8 }, (_, i): P2 => [x + (i % 2 ? 0.17 : -0.17) * high, -tall / 2 + (tall * i) / 7])
      for (const [g, tall, less, front] of [[f, h, -0.1, RED], [top, h * 0.86, 0.1, hex(0xffdf4a)]] as const)
        slab(s, g, [...zig(0, tall), ...zig(side * (w / 2 - less * high), tall).reverse()], { thick: 0.06, front, stuff: STUFF.paper })
      const all = new Sink()
      write(all, top, text, { high, seed, colour: INK, fat: 0.6 })
      const three = FLOATS * 3
      for (let i = 0; i < all.n; i += three) {
        if ((all.data[i + 2] + all.data[i + FLOATS + 2] + all.data[i + 2 * FLOATS + 2]) * side > 0) continue
        s.room(3)
        s.data.set(all.data.subarray(i, i + three), s.n)
        s.n += three
      }
      for (let i = from; i < s.n; i += FLOATS) s.data[i + 2] += (side * w) / 4
    },
  }
  return { kind, w }
}

/** Evenly along a line of the pen: across, up, and how far it leans over to the right there. */
function along(points: readonly (readonly [number, number])[], step: number): [x: number, y: number, lean: number][] {
  const long = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]))
  const all = long.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(all / step))
  return Array.from({ length: n + (all < step * 0.5 ? 0 : 1) }, (_, k) => {
    let d = (all * k) / n, i = 0
    while (i < long.length - 1 && d > long[i]) d -= long[i++]
    const [a, b] = [points[i], points[i + 1]], u = Math.min(1, d / (long[i] || 1))
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const down = dy < -0.35 * long[i] ? -1 : 1
    return [a[0] + dx * u, a[1] + dy * u, Math.atan2(dx * down, dy * down)]
  })
}

/** Between two letters, as a share of their height; and a space. */
const GAP: Record<TitleKind, number> = { card: 0.02, dots: 0.12, cones: 0, hop: 0.12, cases: 0.05, cheese: 0.09 }, SPACE = 0.42
/** From one row to the next: dots of one colour need air between them, and what hops needs room. */
const LINE: Record<TitleKind, number> = { card: 1, dots: 1.17, cones: 1, hop: 1.3, cases: 1, cheese: 1 }
/** Cones are thicker than a pen: the letters are wider, and farther apart. In units of the marker hand, whose capitals are 6 high; a row takes 8.5. */
const BROAD = 1.22, APART = 3.1, ROW = 8.5
const materialOf = (kind: Exclude<TitleKind, 'cones'>, last: boolean): Material => (kind === 'cheese' && !last ? 'milk' : kind === 'cases' ? 'case' : kind === 'hop' ? 'jelly' : kind)
/** How wide a row is, for each metre it is high. */
function wideOf(text: string, kind: TitleKind): number {
  if (kind === 'cones') return [...text].reduce((w, c) => w + glyph(c).wide * BROAD + APART, -APART) / ROW
  // No two suitcases are of one width; this is what they come to.
  const one = (c: string) => (c === ' ' ? SPACE : kind === 'cases' ? 1.1 : letter(c, materialOf(kind, true), 1).half[2] * 2)
  return [...text].reduce((w, c) => w + GAP[kind] + one(c), -GAP[kind])
}
/** In as many rows as make the letters highest, and how high they are. */
function fitted(rows: readonly string[], kind: TitleKind, high: number, wide = Infinity, tall = Infinity): { rows: readonly string[]; high: number } {
  const highIn = (r: readonly string[]) => Math.min(high, wide / Math.max(...r.map((l) => wideOf(l, kind))), tall / (1 + (r.length - 1) * LINE[kind]))
  const parts = rows.filter((r) => r.trim()).map((r) => (kind === 'cones' ? r.toUpperCase() : r))
  let best = { rows: parts, high: highIn(parts) }
  for (let n = 2; n <= 8 && best.high < high; n++) {
    const next = parts.flatMap((p) => balanced(p, n))
    if (highIn(next) > best.high * 1.05) best = { rows: next, high: highIn(next) }
  }
  return best
}

export function title(site: Site, words: string | readonly string[], kind: TitleKind, how: TitleAt): Stood[] {
  const { x, z, yaw, seed = 1 } = how
  const { rows, high } = fitted(typeof words === 'string' ? [words] : words, kind, how.high ?? HIGH[kind], how.wide, how.tall)
  const [fx, fz] = [Math.cos(yaw), -Math.sin(yaw)]
  const base = (site.land(x, z) || 0) + (how.y ?? 0)
  const out: Stood[] = []
  const put = (k: LooseKind, char: string, row: number, along: number, y: number, toward = 0, more = 0, tilt?: readonly [number, number]) => {
    const at: V3 = [x + fz * along + fx * toward, base + y, z - fx * along + fz * toward]
    out.push({ char, row, kind: k, at, yaw: yaw + more })
    site.loose(k, at[0], at[2], { y: at[1], abs: true, yaw: yaw + more, tilt })
  }
  let front = high * 0.2
  rows.forEach((text, row) => {
    const up = (rows.length - 1 - row) * high * LINE[kind]
    const r = (i: number) => dice(seed * 17 + row * 31 + i) - 0.5
    const chars = [...text]
    if (kind === 'cones') {
      const unit = high / ROW, size = Math.round(unit * 14) / 10
      let u = -(wideOf(text, kind) * ROW) / 2
      chars.forEach((c) => {
        const g = glyph(c)
        // One in the other along the way of the pen, their tips up where it goes down.
        for (const { points } of g.lines) for (const [px, py, lean] of along(points.map(([a, b]) => [a * BROAD, b]), (size * 0.8) / unit))
          put(coneOf(size), c, row, (u + px) * unit, up + py * unit + size * 0.68, 0, Math.PI / 2, [0, -lean])
        u += g.wide * BROAD + APART
      })
      front = size * 0.6
      return
    }
    const material = materialOf(kind, row === rows.length - 1)
    const kinds = chars.map((c, i) => (c === ' ' ? null : letter(c, material, high, seed + row * 20 + i)))
    const gap = high * GAP[kind]
    const wide = kinds.reduce((w, k) => w + (k ? k.half[2] * 2 : high * SPACE) + gap, -gap)
    let u = -wide / 2
    if (kinds[0]) front = kinds[0].half[0]
    kinds.forEach((k, i) => {
      const w = k ? k.half[2] * 2 : high * SPACE
      if (k && kind === 'hop') out.push({ char: chars[i], row, kind: k, at: [x + fz * (u + w / 2), base + up + high / 2, z - fx * (u + w / 2)], yaw })
      // Nobody has set them quite straight.
      else if (k) put(k, chars[i], row, u + w / 2, up + k.half[1], r(i) * high * 0.05, r(i + 50) * 0.09)
      u += w + gap
    })
  })
  const id = `title.${Math.round(x)}.${Math.round(z)}`
  if (kind === 'hop') site.actor(hopping(id, out))
  if (how.update) {
    // Low, so that one still reads what it is stuck on, and he rolls right through it. Letters of cones are too thin to stick anything on:
    // there it leans on two more, a few metres before them, and hides nothing.
    const alone = kind === 'cones', tilt = alone ? 0 : 0.05
    for (const side of [-1, 1] as const) {
      const { kind: half, w } = sticker(how.update, alone ? 0.72 : Math.min(0.72, high * 0.17), seed, side)
      const y = alone ? half.half[1] : high * 0.2
      put(half, '', -1, (side * w * Math.cos(tilt)) / 4, y + (side * w * Math.sin(tilt)) / 4, front + (alone ? 3.4 : 0.16), 0, [tilt, 0])
      if (alone) put(coneOf(1), '', -1, side * w * 0.36, 0.69, front + 2.75)
    }
  }
  const lie = out.filter((l) => kind !== 'hop' || l.row < 0)
  if (lie.length) site.actor(kicked(`${id}.kick`, lie, kind === 'dots'))
  return out
}
