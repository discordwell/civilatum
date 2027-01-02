import { add, FLOATS, len, Sink, sub } from '../../deadwatch/ending/mesh'
import { found, lengthOf, outline } from '../cast/craft/flesh'
import { cheeseOf, framesOf, kinds, MARK } from '../hero/bones'
import { himself } from '../land/stage'
import type { Shot, State, V3, World } from '../types'

/** All of him as he is drawn: points all round him, round his cheese, and of whatever he wears and whoever rides along. For the checks that ask whether all of that is in the picture. */
export interface Figure { him: V3[]; cheese: V3[]; /** Hats, and whoever sits on him. */ tops: V3[]; /** The middle between his eyes, and his soles. */ eyes: V3; soles: V3[] }

/** His parts as balls, which bone and how large, as in draw/focus.ts; and his ears, paws and soles as they are seen. */
const PARTS = [[0, 0.6], [1, 0.62], [2, 0.42], [3, 0.42], [4, 0.48], [5, 0.16], [6, 0.16], [7, 0.2], [8, 0.2]] as const
/** What the painter reads and nobody sees: so many corners a bone has, and so many bones he. */
const CORNERS = 6, OURS = 40, BROAD = 0.45
/** Farther than that from his head his helmet has left him, and is somebody else (draw/focus.ts). */
const LOST = 0.9
const around = (o: V3, r: number): V3[] => [[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]].map((d) => add(o, d as unknown as V3))

export function figureOf(w: World, s: State, shot: Shot, sink = new Sink(), one = new Sink()): Figure | null {
  sink.clear()
  himself(sink, w, s, shot, 'alp')
  const bones = framesOf(sink), d = sink.data, wheel = cheeseOf(sink), tops: V3[] = [], r = s.ride.kind === 'wheel' ? s.ride.radius : 1, p = (i: number): V3 => [d[i]!, d[i + 1]!, d[i + 2]!]
  if (!bones || !wheel) return null
  for (let i = 0; i < sink.n;) {
    const v = d[i + FLOATS - 1]!, it = v < -500 ? found(d, i) : null
    if (v <= MARK && v > MARK - kinds.length) i += (v === MARK ? OURS : 1) * CORNERS * FLOATS
    else if (it) {
      one.clear()
      outline(one, it)
      for (let k = 0; k < one.n; k += FLOATS * 5) tops.push([one.data[k]!, one.data[k + 1]!, one.data[k + 2]!])
      i += lengthOf(it.it)
    } else {
      // Three corners in one point say how large he may be, and are no thing (hero/bones.ts, `bounds`).
      const all = [p(i), p(i + FLOATS), p(i + 2 * FLOATS)]
      if (all.some((q) => q.some((n, k) => Math.abs(n - all[0]![k]!) > 1e-5))) tops.push(...all)
      i += FLOATS * 3
    }
  }
  const rim = Array.from({ length: 24 }, (_, i): V3 => { const a = (i * Math.PI) / 12, side = i % 2 ? BROAD : -BROAD; return add(add(add(wheel.o, wheel.x, Math.cos(a) * r), wheel.y, Math.sin(a) * r), wheel.z, side) })
  const his = PARTS.filter(([b]) => b !== 1 || len(sub(bones[1]!.o, bones[0]!.o)) < LOST)
  return { him: his.flatMap(([b, k]) => around(bones[b]!.o, k)), cheese: rim, tops, eyes: add(bones[0]!.o, bones[0]!.x, 0.4), soles: [bones[7]!.o, bones[8]!.o] }
}
