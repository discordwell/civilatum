import { expect, it } from 'vitest'
import { box, Sink, WORLD, type RGB } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../../alp/stuff'
import { packedUp } from '../../../land/blocks'
import { machine, plans } from '../../../rust'
import { JOBS } from '../../../rust/jobs'
import type { Block, Copies, World } from '../../../types'
import { card, cubes, sizeOf, squaresOf } from './card'
import { feed } from './feed'
import { ACROSS, MOST, ROOM } from './glsl'

const done = <T>(g: Generator<unknown, T>): T => { for (;;) { const x = g.next(); if (x.done) return x.value } }
/** A box that stands there once, and one that is a prop and set down with a frame. */
const RED: RGB = [0.8, 0.1, 0.1], GREEN: RGB = [0.1, 0.8, 0.1]
function world(): World {
  const s = new Sink()
  box(s, { ...WORLD, o: [6, 24, 0] }, [1, 6, 8], RED, ALP.board)
  const block: Block = { place: 0, low: [5, 18, -8], high: [7, 30, 8], ...packedUp(s.data.slice(0, s.n)), seen: 600 }
  const green: Copies = { prop: { id: 'green', draw: (t) => box(t, WORLD, [8, 6, 1], GREEN, ALP.board) }, place: new Uint8Array(1), n: 1, at: Float32Array.of(-6, 24, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 1) }
  return { blocks: [block], copies: [green] } as unknown as World
}

it('a red wall throws red at whoever faces it, a green one green, whether it is there once or is a prop', async () => {
  const m = await machine(await plans()), eyes = Float32Array.of(0, 24, 0), low = ROOM.low
  await JOBS.begin(m, { room: ROOM, gaps: new Float32Array(0), eyes })
  for (const { piece } of done(feed(world(), [0, 24, 0]))) {
    const p = piece()
    if (p) await JOBS.lay(m, p)
  }
  const plan = (await JOBS.learn(m, { room: ROOM, all: await JOBS.settle(m, { last: true, eyes }), wishes: new Float32Array(0), eyes }))!
  // The finest brick that has the point between the two, and the point in it that is nearest.
  const at = [0, 24, 0].map((v, a) => Math.floor((v - low[a]!) / 4)), b = plan.bricks[plan.whose[(at[1]! * ROOM.n[2] + at[2]!) * ROOM.n[0] + at[0]!]!]!, [x, y, z, wide] = squaresOf(b)
  const texels = await JOBS.shine(m, { light: Float32Array.of(0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0), which: Uint32Array.of(b), fine: 1 })
  // What the card takes for one brick (card.ts) is what the Rust writes for one.
  expect(texels.length).toBe(6 * ACROSS ** 3 * 4)
  const [i, j, k] = [x, y, z].map((v, a) => Math.round((([0, 24, 0][a]! - low[a]!) / 4 - v) / wide * (ACROSS - 1))) as [number, number, number]
  const told = (way: number): number[] => Array.from(texels.subarray(((k * ACROSS + j) * 6 * ACROSS + way * ACROSS + i) * 4).subarray(0, 3), (v) => (v / 255) ** 3 * MOST)
  const [east, west] = [told(0), told(1)]
  expect(east[0]! / east[1]!).toBeGreaterThan(3)
  expect(west[1]! / west[0]!).toBeGreaterThan(3)
})

it('every brick is asked for once, in a cube of eight at the most, and there is one place on the card for each', () => {
  const bricks = Uint32Array.from({ length: 300 }, (_, i) => ((i % 3) << 30) | ((i % 5) << 20) | ((i % 7) << 10) | i), all = done(cubes(bricks)), writes: number[][] = []
  expect(all.flatMap((c) => c.bricks).sort((a, b) => a - b)).toEqual([...bricks].sort((a, b) => a - b))
  for (const { bricks } of all) {
    expect(bricks.length).toBeLessThanOrEqual(8)
    expect(new Set(bricks.map(sizeOf)).size).toBe(1)
  }
  const gl = new Proxy({}, { get: (_, k) => (k === 'texSubImage3D' ? (...a: number[]) => writes.push(a) : typeof k === 'string' && /^[A-Z0-9_]+$/.test(k) ? 1 : () => ({})) }) as unknown as WebGL2RenderingContext
  const on = card(gl), taken = new Set<string>()
  for (const { bricks } of all) expect(on.lays(bricks, new Uint8Array(0))).toBe(0)
  for (const [, , x, y, z, w] of writes as unknown as [number, number, number, number, number, number][]) for (let q = x; q < x + w; q += 6 * ACROSS) {
    expect(taken.has(`${q} ${y} ${z}`)).toBe(false)
    taken.add(`${q} ${y} ${z}`)
  }
  expect(taken.size).toBe(bricks.length)
})
