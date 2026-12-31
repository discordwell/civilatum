import { add, dot, len, mul, Sink, sub, type Frame } from '../../deadwatch/ending/mesh'
import { cloth as K } from '../draw/sculpt'
import { bonesIn, plain } from '../places/runner/rival/skinned'
import type { Shot, State, V3, World } from '../types'
import { framesOf } from './bones'
import { hero } from './index'

// What of him goes through what, counted on his skin as the graphics card bends it: for through.check.ts and through.test.ts, and for nobody in the game.

export const PAIRS = ['hand in helmet', 'ear in helmet', 'head out of helmet', 'hand in head', 'arm in ear'] as const
/** How deep, in his own measure: he is about 1 high. */
export type Deep = Record<(typeof PAIRS)[number], number>
export const none = (): Deep => ({ 'hand in helmet': 0, 'ear in helmet': 0, 'head out of helmet': 0, 'hand in head': 0, 'arm in ear': 0 })

const own = (f: Frame, p: V3): V3 => { const d = sub(p, f.o); return [dot(d, f.x) / dot(f.x, f.x), dot(d, f.y) / dot(f.y, f.y), dot(d, f.z) / dot(f.z, f.z)] }
/** How far inside of a ball of these radii, about its middle; below 0 outside. */
const inside = ([x, y, z]: V3, [a, b, c]: V3): number => (1 - Math.hypot(x / a, y / b, z / c)) * Math.min(a, b, c)
/** Shell and brim of the helmet, in its own frame (draw/portrait.ts `helmet`). */
const SHELL: V3 = [0.742, 0.6, 0.7]
const brim = ([x, y, z]: V3): number => 0.037 - Math.hypot((Math.hypot(x / 0.738, z / 0.72) - 1) * 0.72, y)
const LIMBS: ReadonlySet<number> = new Set([K.Paw, K.Finger, K.Wool])

/** `sink` remembers how he moved until now (springs.ts). Null: pressed flat, or without a helmet. */
export function deep(sink: Sink, s: State, w: World, shot: Shot): Deep | null {
  sink.clear()
  hero(sink, s, w, shot)
  const f = framesOf(sink), him = f && bonesIn(sink).find((b) => b.kind === 'mouse')
  // Pressed flat, or without a helmet, there is nothing to go through.
  if (!f || !him || him.all[2]!.act[0] > 0.5 || Math.max(...[f[0]!.x, f[0]!.y, f[0]!.z].map((a) => Math.abs(len(a) / len(f[0]!.x) - 1))) > 0.05) return null
  const lid = f[1]!, head = f[0]!, out = none(), sits = len(sub(lid.o, add(head.o, mul(head.y, 0.25)))) < 0.4 * len(head.x), arms = [5, 6].map((b) => f[b]!.o)
  // Along each forearm to the tips of its fingers, as thick as it is there.
  const size = len(head.x), along = [10, 13].flatMap((b) => [0.2, 0.5, 0.8, 1, 1.35].map((u) => add(f[b]!.o, sub(f[b + 1]!.o, f[b]!.o), u)))
  for (const p of plain(him)) {
    if (p.k === K.Ear) for (const a of along) out['arm in ear'] = Math.max(out['arm in ear'], 0.085 - len(sub(p.at, a)) / size)
    const v = own(lid, p.at), up = v[1] > 0
    if (LIMBS.has(p.k)) {
      // Legs are wool too: only what is nearer to a hand than to a foot.
      if (Math.min(...arms.map((a) => len(sub(p.at, a)))) > Math.min(...[7, 8].map((b) => len(sub(p.at, f[b]!.o))))) continue
      out['hand in helmet'] = Math.max(out['hand in helmet'], up ? inside(v, SHELL) : 0, brim(v))
      // Where it comes out of his chest an arm lies against his cheek.
      if (arms.every((a, i) => len(sub(p.at, a)) > 0.7 * len(sub(p.at, f[9 + 3 * i]!.o)))) continue
      const h = own(head, p.at)
      out['hand in head'] = Math.max(out['hand in head'], inside([h[0], h[1] + 0.045, h[2]], [0.6, 0.51, 0.64]))
    } else if (sits && (p.k === K.Ear || (p.k === K.Stitch && Math.min(len(sub(p.at, f[2]!.o)), len(sub(p.at, f[3]!.o))) < 0.5 * len(head.x)))) {
      out['ear in helmet'] = Math.max(out['ear in helmet'], v[1] > 0.02 ? inside(v, SHELL) : 0, v[1] > -0.02 ? brim(v) : 0)
    } else if (sits && p.k === K.Face && v[1] > 0.05) out['head out of helmet'] = Math.max(out['head out of helmet'], -inside(v, [0.745, 0.603, 0.728]))
  }
  return out
}
