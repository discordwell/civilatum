import { add, cross, dot, mul, Sink, stamp, sub, unit } from '../../deadwatch/ending/mesh'
import { madeWay, seenOf } from '../draw/strip'
import { framesOf } from '../hero/bones'
import { cornersOf, STRIDE } from '../land/blocks'
import type { Eye, State, V3, World } from '../types'
import { chunk, edges, partOf, type Chunk } from './coarse'

// Is his outline free: what with a hard edge runs through a box round his head and his hats, a quarter of his wheel larger on each side, before him or behind him? For the check (games/alp/all.check.ts): the triangles are asked, and not what is solid.

/** A quarter of his wheel, in metres; his ears reach so far from the middle of his head; and so far beyond him one asks. */
const MORE = 0.5, EARS = 1, BEYOND = 22, SMALL = 0.3
/** What grows, lies about or is as thin as a wire has no hard edge, nor has a roof he rides on, shingle beside shingle: neither of two art directors has ever marked one of those behind his head. */
const SOFT = /bean|lettuce|strawberry|carrot|pumpkin|parasol|sedge|thistle|leaf|butterbur|nettle|straw|grass|fern|flower|reed|moss|twig|hay|herb|\.net|\.lies\.|alp\.stone|shingles|\.row\./

export function outlines(w: World) {
  const made = new Map<string, Chunk & { id: string }>(), one = new Sink()
  const blocks = w.blocks.map((b) => ({ b, data: null as Float32Array | null }))
  /** `sink`: he as he is drawn there (figureOf); `tops`: his hats, and whoever sits on him. */
  return (s: State, eye: Eye, shape: number, sink: Sink, tops: readonly V3[]): { long: number; what: string } | null => {
    const head = framesOf(sink)?.[0]
    if (!head) return null
    const back = unit(sub(eye.at, eye.aim)), right = unit(cross(eye.up, back)), up = cross(back, right), to = sub(head.o, eye.at), far = -dot(to, back)
    if (far < 1) return null
    const at = (p: V3): [number, number] => { const d = sub(p, eye.at), z = Math.max(0.5, -dot(d, back)); return [dot(d, right) / z, dot(d, up) / z] }, [hx, hy] = at(head.o), e = EARS / far, m = MORE / far
    let [x0, x1, y0, y1] = [hx - e, hx + e, hy - e * 0.75, hy + e]
    for (const p of tops) { const [x, y] = at(p); if (Math.abs(x - hx) < 4 * e && y > hy - e) [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), y0, Math.max(y1, y)] }
    ;[x0, x1, y0, y1] = [x0 - m, x1 + m, y0, y1 + m]
    const go = add(add(mul(back, -1), right, (x0 + x1) / 2), up, (y0 + y1) / 2), near: Eye = { ...eye, aim: add(eye.at, go, far), wide: 2 * Math.atan((y1 - y0) / 2) }, chunks: (Chunk & { id: string })[] = []
    const reach = far + BEYOND
    for (const k of blocks) {
      const { b } = k
      if ((b.there && !b.there(s)) || Math.hypot(...[0, 1, 2].map((i) => Math.max(b.low[i]! - eye.at[i]!, 0, eye.at[i]! - b.high[i]!))) > reach) continue
      chunks.push({ id: `built in ${w.map.places[b.place]?.id ?? b.place}`, data: (k.data ??= cornersOf(b)), from: 0, to: b.n * STRIDE, each: STRIDE, o: [0, 1, 2].map((i) => (b.low[i]! + b.high[i]!) / 2) as unknown as V3, r: Math.hypot(...sub(b.high, b.low)) / 2, built: true })
    }
    for (const [j, { prop, at: f, n }] of w.copies.entries()) if (!SOFT.test(prop.id)) for (let i = 0; i < n * 15; i += 15) {
      if (Math.abs(f[i]! - eye.at[0]) > reach + 12 || Math.abs(f[i + 2]! - eye.at[2]) > reach + 12) continue
      const key = `${j} ${i}`
      let c = made.get(key)
      if (!c) { one.clear(); stamp(one, partOf(prop), { o: [f[i]!, f[i + 1]!, f[i + 2]!], x: [f[i + 3]!, f[i + 4]!, f[i + 5]!], y: [f[i + 6]!, f[i + 7]!, f[i + 8]!], z: [f[i + 9]!, f[i + 10]!, f[i + 11]!] }); made.set(key, (c = Object.assign(chunk(one.data.slice(0, one.n), 0, one.n), { id: prop.id, built: true }))) }
      if (c.r > SMALL && Math.hypot(...sub(c.o, eye.at)) - c.r < reach) chunks.push(c)
    }
    const { long, i } = edges(near, (x1 - x0) / (y1 - y0), chunks, far, madeWay(eye, seenOf(s, sink), shape))
    return { long, what: chunks[i]?.id ?? '' }
  }
}
