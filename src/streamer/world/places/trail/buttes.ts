import { hex, WORLD, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, sides } from '../../../roll/props/kit'
import { STUFF, type Prop } from '../../types'
import { at, tinted } from './bake'
import type { P2 } from '../plate/shape'

// The mountains of the west: cut out of cardboard with a knife, one row behind the other, on battens that stand in the sea. They lie on their
// backs like the town, and are the last to stand up (rise.ts).

export interface Butte { id: string; x: number; y: number; z: number; yaw: number; prop: Prop }

const torn = hex(0xf6d9ab), kraft = hex(0xc4874f)
/** One far off, only its shape. */
const low = (x: number, top: number, high: number, skirt: number): P2[] => [[x - top - skirt, 2.4], [x - top, high * 0.8], [x - top * 0.6, high], [x + top * 0.7, high * 0.96], [x + top, high * 0.7], [x + top + skirt, 2.2]]
/** A table mountain: flat on top, steep, and then a skirt of rubble. `at` its middle, `top` half its width up there, in metres. */
const table = (x: number, top: number, high: number, skirt: number): P2[] => [
  [x - top - skirt, high * 0.2], [x - top - skirt * 0.55, high * 0.36], [x - top - skirt * 0.2, high * 0.5], [x - top - 0.8, high * 0.56], [x - top - 0.4, high * 0.78], [x - top + 0.9, high * 0.8], [x - top + 1.1, high * 0.96],
  [x - top + 2.4, high], [x + top - 3, high * 0.985], [x + top - 1.4, high * 0.95], [x + top - 1, high * 0.74], [x + top + 0.5, high * 0.71], [x + top + 0.9, high * 0.54], [x + top + skirt * 0.3, high * 0.45], [x + top + skirt * 0.7, high * 0.3], [x + top + skirt, high * 0.18],
]
/** All that is cut out of one sheet: its foot, and each mountain down into that. One outline round all of them would cross itself where two skirts meet, and there one saw the sky. */
const shapes = (half: number, tables: readonly P2[][]): P2[][] => [[[-half, -4], [-half, 2], [half, 1.5], [half, -4]], ...tables.map((t): P2[] => [[t[0]![0], -4], ...t, [t[t.length - 1]![0], -4]])]

/** Cut into level strips, each in the tone of its height: `tone(up)`. What an outline encloses between two heights is a few pieces with straight sides. */
function strips(outline: readonly P2[], cuts: readonly number[], put: (a: P2, b: P2, c: P2, d: P2) => void): void {
  const ys = [...new Set([...outline.map(([, y]) => y), ...cuts])].sort((a, b) => a - b)
  for (let i = 1; i < ys.length; i++) {
    const [y0, y1] = [ys[i - 1]!, ys[i]!]
    if (y1 - y0 < 0.01) continue
    const sides_: [low: number, high: number][] = []
    outline.forEach(([ax, ay], k) => {
      const [bx, by] = outline[(k + 1) % outline.length]!
      if (Math.min(ay, by) > y0 + 1e-6 || Math.max(ay, by) < y1 - 1e-6 || ay === by) return
      const x = (y: number): number => ax + ((y - ay) / (by - ay)) * (bx - ax)
      sides_.push([x(y0), x(y1)])
    })
    sides_.sort((p, q) => p[0] + p[1] - q[0] - q[1])
    for (let k = 1; k < sides_.length; k += 2) put([sides_[k - 1]![0], y0], [sides_[k]![0], y0], [sides_[k]![1], y1], [sides_[k - 1]![1], y1])
  }
}
function sheet(s: Sink, pieces: readonly (readonly P2[])[], front: RGB, half: number, high: number, bands: readonly (readonly [y: number, k: number])[]): void {
  const X = 0.35, P = ([a, u]: P2, x: number): V3 => [x, u, -a]
  for (const outline of pieces) {
    // Painted in bands with a broad brush: the rock lies in layers.
    strips(outline, bands.map(([y]) => y * high), (a, b, c, d) => {
      const mid = (a[1] + c[1]) / 2, k = bands.find(([y]) => mid < y * high)?.[1] ?? 1.06
      s.quad(P(a, X), P(b, X), P(c, X), P(d, X), [1, 0, 0], tinted(front, k), STUFF.card)
      s.quad(P(a, -X), P(b, -X), P(c, -X), P(d, -X), [-1, 0, 0], kraft, STUFF.card)
    })
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length]!, long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      s.quad(P(p, -X), P(p, X), P(q, X), P(q, -X), [0, (q[0] - p[0]) / long, (q[1] - p[1]) / long], torn, STUFF.card)
    })
  }
  for (const k of [-0.6, 0, 0.6]) block(s, at(WORLD, [-0.8, high * 0.12, k * half]), [0.35, high * 0.12 + 3, 0.5], tinted(kraft, 0.8), 0.05, STUFF.wood)
  for (const k of sides) block(s, at(WORLD, [-0.75, high * 0.16, k * half * 0.3], 0, k * 0.16), [0.25, 0.45, half * 0.34], tinted(kraft, 0.86), 0.05, STUFF.wood)
}
const LAYERS = [[0.18, 0.86], [0.34, 1], [0.44, 0.9], [0.56, 1.08], [0.7, 0.94], [0.78, 1.1], [0.9, 0.98]] as const

const make = (id: string, half: number, high: number, paint: RGB, tables: readonly P2[][], layers: readonly (readonly [number, number])[] = LAYERS): Prop =>
  ({ id: `butte ${id}`, seen: 700, plain: 700, draw: (s) => sheet(s, shapes(half, tables), paint, half, high, layers) })
/** From the folder one sees the first to the left of the sun and the second to its right, and the sun goes down between them. The nearest is the reddest; the last one is already half sky. */
export const BUTTES: readonly Butte[] = [
  { id: 'butte0', x: -328, y: -1, z: 93, yaw: 0.05, prop: make('0', 36, 50, hex(0xb84a26), [table(-14, 11, 50, 10), table(16, 4.5, 36, 8)]) },
  { id: 'butte1', x: -347, y: -1, z: 30, yaw: -0.28, prop: make('1', 24, 40, hex(0xb5566a), [table(-9, 3, 40, 6), table(9, 4.5, 26, 7)]) },
  { id: 'butte2', x: -330, y: -1, z: 156, yaw: 0.4, prop: make('2', 50, 46, hex(0xa65a78), [table(-30, 8, 32, 10), table(-4, 3.4, 46, 6), table(24, 13, 38, 11)]) },
  // And low hills behind them all: between their feet one saw the sky.
  { id: 'butte3', x: -358, y: -1, z: 98, yaw: 0.12, prop: make('3', 88, 13, hex(0xb88aa0), [low(-70, 9, 8, 7), low(-43, 11, 11.5, 8), low(-12, 14, 9, 6), low(20, 9, 13, 9), low(48, 12, 9.5, 7), low(74, 6, 7.5, 6)], [[0.4, 0.94], [0.75, 1.04]]) },
]
/** Whoever comes nearer to them than this (it is an x) finds out that nobody has built anything there yet: they lie down before him, and he has the sea and the sun. */
export const NOTHING = -249.5
