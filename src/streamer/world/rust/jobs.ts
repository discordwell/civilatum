// What the crew can be asked for, by name: what it gets, what it gives. Each is a few lines round one call into the Rust, and runs in a worker, or in Node for a test.
import { given, lent, type Machine } from './index'

/** Squares of four metres: the lowest corner of the first, in metres, and how many of them there are along x, y and z. */
export interface Room { low: readonly [number, number, number]; n: readonly [number, number, number] }
export interface Jobs {
  /** Whether they are there, and how much memory the Rust in one of them holds. */
  'holds': { of: null; gives: number }
  /** One of them lays the world into small blocks, piece by piece. */
  'begin': { of: { room: Room; /** Boxes in which things have gaps too narrow for a block, and how much of them is there: seven numbers each. */ gaps: Float32Array; /** Where he may be, three numbers each: only near those things are laid by the metre. */ eyes: Float32Array }; gives: null }
  /** Triangles, ten numbers each (draw/alp/bounce/feed.ts `packed`); with `frames`, fifteen numbers each, so many copies of them. */
  'lay': { of: { triangles: Float32Array; frames?: Float32Array }; gives: null }
  'land': { of: { y: Float32Array; tint: Float32Array; side: number; cell: number; half: number; /** Only so much of it: from x and z to x and z. */ part: readonly [x0: number, z0: number, x1: number, z1: number] }; gives: null }
  /** All that is laid, for everybody: it goes through the page without lying in its memory. `last`: nothing more will be laid. `eyes`: where he may be, three numbers each; what one sees from there is a front. */
  'settle': { of: { last: boolean; eyes: Float32Array }; gives: Blob }
  /** What is laid, learnt. `wishes`: boxes of the map (their lowest and highest corner) and how far apart points are wanted in them: 0 a metre, 1 two, 2 four. And where there are points in the air: each brick as one number, and for each square of the room which brick counts there. Null: it is more than there are numbers for. */
  'learn': { of: { room: Room; all: Blob; wishes: Float32Array; eyes: Float32Array }; gives: { bricks: Uint32Array; whose: Uint16Array } | null }
  /** The light in some bricks: twelve numbers say what shines (light.rs). `fine`: 1 as many rays as are good for a picture. */
  'shine': { of: { light: Float32Array; which: Uint32Array; fine: number }; gives: Uint8Array }
}

/** What lies in the memory of each: the blocks while they are laid, and then the world. */
const has = new WeakMap<Machine, { laying?: number; hand?: number }>()
const of = (m: Machine) => { if (!has.has(m)) has.set(m, {}); return has.get(m)! }
const NONE = new Float32Array(0)
/** How many squares, pieces and patches there are, and where its lists lie. */
function lists(m: Machine, settled: number): { many: Uint32Array; bytes: [at: number, bytes: number][] } {
  const d = given(m, m.lists(settled))
  return { many: d.slice(0, 3), bytes: Array.from({ length: 4 }, (_, i) => [d[3 + i * 2]!, d[4 + i * 2]!]) }
}

export const JOBS: { [K in keyof Jobs]: (m: Machine, of: Jobs[K]['of']) => Jobs[K]['gives'] | Promise<Jobs[K]['gives']> } = {
  'holds': (m) => m.memory.buffer.byteLength,
  'begin': (m, { room, gaps, eyes }) => {
    Object.assign(of(m), { laying: lent(m, Float32Array.of(...room.low, ...room.n), (at) => lent(m, gaps, (g) => lent(m, eyes, (e) => m.begin(at, g, gaps.length / 7, e, eyes.length / 3)))) })
    return null
  },
  'lay': (m, { triangles, frames = NONE }) => {
    lent(m, triangles, (t) => lent(m, frames, (f) => m.lay(of(m).laying!, t, triangles.length, f, frames.length / 15)))
    return null
  },
  'land': (m, { y, tint, side, cell, half, part }) => {
    lent(m, y, (h) => lent(m, tint, (t) => m.land(of(m).laying!, h, t, side, cell, half, ...part)))
    return null
  },
  'settle': (m, { eyes }) => {
    const it = lent(m, eyes, (at) => m.settle(of(m).laying!, at, eyes.length / 3))
    if (!it) throw new Error('more than there are numbers for')
    const all = lists(m, it), blob = new Blob([Uint32Array.of(...all.many), ...all.bytes.map(([at, n]) => new Uint8Array(m.memory.buffer, at, n))])
    m.drop_settled(it)
    return blob
  },
  'learn': async (m, { room, all, wishes, eyes }) => {
    const mine = of(m)
    if (mine.hand) m.forget(mine.hand)
    const many = new Uint32Array(await all.slice(0, 12).arrayBuffer()), it = lent(m, Float32Array.of(...room.low, ...room.n, ...many), (at) => m.blank(at))
    let from = 12
    for (const [at, n] of lists(m, it).bytes) {
      const part = new Uint8Array(await all.slice(from, (from += n)).arrayBuffer())
      new Uint8Array(m.memory.buffer, at, n).set(part)
    }
    mine.hand = lent(m, wishes, (at) => lent(m, eyes, (e) => m.learn(it, at, wishes.length / 7, e, eyes.length / 3)))
    if (!mine.hand) return null
    const plan = given(m, m.plan(mine.hand)), n = plan[0]!
    return { bricks: plan.slice(1, n + 1), whose: new Uint16Array(plan.slice(n + 1).buffer) }
  },
  'shine': (m, { light, which, fine }) => {
    if (!of(m).hand) throw new Error('it has not learnt the world yet')
    const bytes = which.length * m.brick(), out = m.take(bytes)
    lent(m, light, (l) => lent(m, which, (w) => m.shine(of(m).hand!, l, w, which.length, fine, out)))
    const all = new Uint8Array(m.memory.buffer, out, bytes).slice()
    m.give(out, bytes)
    return all
  },
}
/** After these a hand begins with an empty memory: what the Rust once had it never gives back, and laying the world takes five times as much as knowing it. */
export const RENEWS = (what: keyof Jobs, of: unknown): boolean => what === 'settle' && (of as Jobs['settle']['of']).last

/** What of an answer goes over for good and is not copied: every array in it that lies in a buffer of its own. */
export function buffers(of: unknown, into: ArrayBuffer[] = []): ArrayBuffer[] {
  if (ArrayBuffer.isView(of)) { if (of.buffer instanceof ArrayBuffer && !into.includes(of.buffer)) into.push(of.buffer) } else if (of && typeof of === 'object') for (const v of Object.values(of)) buffers(v, into)
  return into
}
