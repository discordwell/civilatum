import { dice, hex, turned, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { cone } from '../../roll/props/road'
import { STUFF, type LooseKind, type Site, type V3 } from '../types'
import { slab, type P2 } from './cut'
import { glyph } from './glyphs'
import { INK, measure, RED, write } from './hand'
import { hopping } from './hop'
import { letter } from './stand'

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
  /** Across it, in marker pen: "UPDATE 2: NOW WITH SNOW". */
  update?: string
  seed?: number
}
/** Where a letter stands: its middle. */
export interface Stood { char: string; row: number; kind: LooseKind; at: V3; yaw: number }

const HIGH: Record<TitleKind, number> = { card: 3, dots: 5, cones: 5.6, hop: 5, cases: 3.4, cheese: 4.4 }
const cones = new Map<number, LooseKind>()
function coneOf(size: number): LooseKind {
  let k = cones.get(size)
  if (!k) cones.set(size, k = { id: `letter cone ${size}`, shape: 'post', half: [0.5 * size, 0.69 * size, 0.5 * size], mass: 0.09 * size ** 2, bounce: 0.4, noise: 'cone', back: 0,
    draw: (s) => cone(s, turned([0, -0.69 * size, 0], 0), size) })
  return k
}

/** One long piece of yellow paper, stuck on slightly askew. */
function sticker(text: string, seed: number): LooseKind {
  const high = 0.95, t = measure(text, high), [w, h] = [t.w + 2.2, high * 2]
  return {
    id: `sticker ${text}`, shape: 'box', half: [0.08, h / 2, w / 2], mass: 0.05, bounce: 0.1, noise: 'card', back: 0,
    draw(s) {
      const f: Frame = { o: [0.06, 0, 0], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }
      const zig = (x: number, k: number) => Array.from({ length: 8 }, (_, i): P2 => [x + (i % 2 ? 0.16 : -0.16) * k, k * (-h / 2 + (h * i) / 7)])
      slab(s, { ...f, o: [0, 0, 0] }, [...zig(w / 2 + 0.12, 1), ...zig(-w / 2 - 0.12, -1)], { thick: 0.06, front: RED, stuff: STUFF.paper })
      slab(s, f, [...zig(w / 2 - 0.08, 1), ...zig(-w / 2 + 0.08, -1)].map(([x, y]): P2 => [x, y * 0.86]), { thick: 0.06, front: hex(0xffdf4a), stuff: STUFF.paper })
      write(s, f, text, { high, seed, colour: INK, fat: 0.6 })
    },
  }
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

export function title(site: Site, words: string | readonly string[], kind: TitleKind, how: TitleAt): Stood[] {
  const rows = typeof words === 'string' ? [words] : words
  const { x, z, yaw, seed = 1 } = how
  const high = how.high ?? HIGH[kind]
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
    const up = (rows.length - 1 - row) * high
    const r = (i: number) => dice(seed * 17 + row * 31 + i) - 0.5
    const chars = [...text]
    if (kind === 'cones') {
      const unit = high / 7.2, size = Math.round(unit * 11.5) / 10
      const wide = chars.reduce((w, c) => w + glyph(c).wide + 2.4, -2.4)
      let u = -wide / 2
      chars.forEach((c) => {
        const g = glyph(c)
        // One in the other along the way of the pen, their tips up where it goes down.
        for (const { points } of g.lines) for (const [px, py, lean] of along(points, (size * 0.86) / unit))
          put(coneOf(size), c, row, (u + px) * unit, up + (py + 0.62) * unit, 0, Math.PI / 2, [0, -lean])
        u += g.wide + 2.4
      })
      front = size * 0.6
      return
    }
    const kinds = chars.map((c, i) => (c === ' ' ? null : letter(c, kind === 'cheese' ? (row < rows.length - 1 ? 'milk' : 'cheese') : kind === 'cases' ? 'case' : kind === 'hop' ? 'jelly' : kind, high, seed + row * 20 + i)))
    const gap = high * (kind === 'card' ? 0.02 : kind === 'cases' ? 0.05 : kind === 'hop' ? 0.12 : 0.09)
    const wide = kinds.reduce((w, k) => w + (k ? k.half[2] * 2 : high * 0.42) + gap, -gap)
    let u = -wide / 2
    if (kinds[0]) front = kinds[0].half[0]
    kinds.forEach((k, i) => {
      const w = k ? k.half[2] * 2 : high * 0.42
      if (k && kind === 'hop') out.push({ char: chars[i], row, kind: k, at: [x + fz * (u + w / 2), base + up + high / 2, z - fx * (u + w / 2)], yaw })
      // Nobody has set them quite straight.
      else if (k) put(k, chars[i], row, u + w / 2, up + k.half[1], r(i) * high * 0.05, r(i + 50) * 0.09)
      u += w + gap
    })
  })
  if (kind === 'hop') site.actor(hopping(`title.${Math.round(x)}.${Math.round(z)}`, out))
  if (how.update) {
    const k = sticker(how.update, seed)
    const y = rows.length > 1 ? high * (rows.length - 1) : high * 0.36
    put(k, '', -1, 0, y, front + 0.24, 0, [0, 0.075])
  }
  return out
}
