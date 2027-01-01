import { expect, it, vi } from 'vitest'
import { box, Sink, WORLD, type RGB } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../../alp/stuff'
import { packedUp } from '../../../land/blocks'
import { machine, plans } from '../../../rust'
import { JOBS } from '../../../rust/jobs'
import type { Crew } from '../../../rust/crew'
import type { Block, Copies, Look, State, V3, World } from '../../../types'
import { card, cubes, sizeOf, squaresOf } from './card'
import { feed } from './feed'
import { bounce, BOUNCE } from './index'
import { ACROSS, MOST, ROOM } from './glsl'
import { keepsRough, shaped } from '../../shapes'
import { triangles } from './triangles'

// A crew that works in this very thread, one after the other.
vi.mock('../../../rust/crew', () => ({
  async crew(): Promise<Crew> {
    const { machine, plans } = await import('../../../rust'), { JOBS } = await import('../../../rust/jobs'), all = await Promise.all([0, 1].map(async () => machine(await plans())))
    const does = (i: number, what: 'holds', of: null): Promise<never> => Promise.resolve().then(() => JOBS[what](all[i]!, of)) as Promise<never>
    return { hands: 2, ask: (what, of, _over, who = [0, 1]) => does(who[0]!, what as 'holds', of as null), tell: (what, of, who = [0, 1]) => Promise.all(who.map((i) => does(i, what as 'holds', of as null))), leave() {} }
  },
}))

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

/** A card that only remembers what was laid on it. */
const gl = (writes: number[][]): WebGL2RenderingContext => new Proxy({}, { get: (_, k) => (k === 'texSubImage3D' ? (...a: number[]) => writes.push(a) : k === 'canvas' ? new EventTarget() : typeof k === 'string' && /^[A-Z0-9_]+$/.test(k) ? 1 : () => ({})) }) as unknown as WebGL2RenderingContext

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
  const on = card(gl(writes)), taken = new Set<string>()
  for (const { bricks } of all) expect(on.lays(bricks, new Uint8Array(0))).toBe(0)
  for (const [, , x, y, z, w] of writes as unknown as [number, number, number, number, number, number][]) for (let q = x; q < x + w; q += 6 * ACROSS) {
    expect(taken.has(`${q} ${y} ${z}`)).toBe(false)
    taken.add(`${q} ${y} ${z}`)
  }
  expect(taken.size).toBe(bricks.length)
})

// (And where a page is so slow that the plan of the whole alp is there before the one of what is round him has been looked at, as here, it is the whole one that counts: an older one had been looked at last, 2027-01-01.)
it('when the rest of the alp has come its light comes too, and what was lit stays lit until then', async () => {
  const side = 9, land = { half: 32, side, cell: 8, y: new Float32Array(side * side).fill(20), tint: new Float32Array(side * side * 3).fill(0.5) }, { blocks, copies } = world()
  const map = { id: 'alp', places: [], weather: { top: [0.3, 0.5, 0.8], low: [0.9, 0.9, 0.9], sun: [0.3, 0.8, 0.2], glow: [1.1, 1, 0.9], shade: [0.7, 0.8, 1], clouds: 0, rain: 0, haze: [100, 1000] } }
  // The red wall with props to come, and then with them, on the same land.
  const first = { blocks, copies: [], land, ways: {}, rails: [], spots: { start: { at: [0, 21, 0], yaw: 0 } }, map: { ...map, places: [{ later: true }] } } as unknown as World, all = { ...first, map, copies } as unknown as World
  const s = { ride: { at: [0, 21, 0] }, cast: {} } as unknown as State, look = { style: 'alp', waits: true } as Look, it = bounce(gl([]))
  const is = (): { much: number; whole: boolean; lots: number; good: number } => BOUNCE.is() as never
  const until = async (w: World): Promise<void> => {
    for (let i = 0; i < 1000 && !(is().whole && is().good); i++) {
      it.follow(w, s, look, () => null)
      await new Promise((r) => setTimeout(r))
    }
    expect(is()).toMatchObject({ much: 1, whole: true })
  }
  await until(first)
  const had = is().lots
  // (The props as the painter keeps them for it.)
  keepsRough(triangles)
  done(shaped(new Sink(), copies[0]!.prop, []))
  it.follow(all, s, look, () => null)
  expect(is()).toMatchObject({ much: 1, whole: false })
  await until(all)
  expect(is().lots).toBeGreaterThan(had)
  it.dispose()
})

it('the lens opens slowly where he comes into the dark, half a second in and a second out, and is shut in the open', async () => {
  const side = 9, land = { half: 96, side, cell: 24, y: new Float32Array(side * side).fill(20), tint: new Float32Array(side * side * 3).fill(0.5) }, s = new Sink()
  // A hall in which it is night, with walls a metre thick: larger than bricks are, for each says how bright it is in all of it, and over land, where they are not the coarsest.
  const mid = [36, 40, 4] as const, half = 27
  for (let k = 0; k < 6; k++) box(s, { ...WORLD, o: [0, 1, 2].map((a) => mid[a as 0] + (a === k >> 1 ? half * (k % 2 ? 1 : -1) : 0)) as unknown as V3 }, [0, 1, 2].map((a) => (a === k >> 1 ? 0.5 : half)) as unknown as V3, RED, ALP.board)
  const block: Block = { place: 0, low: [8, 12, -24], high: [64, 68, 32], ...packedUp(s.data.slice(0, s.n)), seen: 600 }
  const map = { id: 'alp', places: [], weather: { top: [0.3, 0.5, 0.8], low: [0.9, 0.9, 0.9], sun: [0.3, 0.8, 0.2], glow: [1.1, 1, 0.9], shade: [0.7, 0.8, 1], clouds: 0, rain: 0, haze: [100, 1000] } }
  const w = { blocks: [block], copies: [], land, ways: {}, rails: [], spots: { start: { at: [-60, 21, 0], yaw: 0 }, in: { at: [36, 21, 4], yaw: 0 } }, map } as unknown as World
  const ride: { at: V3 } = { at: [-60, 21, 0] }, state = { ride, cast: {} } as unknown as State, it = bounce(gl([]))
  const is = (): { good: number; whole: boolean; open: number } => BOUNCE.is() as never
  for (let i = 0; i < 1000 && !(is().whole && is().good); i++) {
    it.follow(w, state, { style: 'alp', waits: true } as Look, () => null)
    await new Promise((r) => setTimeout(r))
  }
  const clock = vi.spyOn(performance, 'now'), from = performance.now()
  let now = from
  clock.mockImplementation(() => now)
  /** So many seconds of play, sixty pictures each. */
  const plays = (seconds: number): number => {
    for (let i = 0; i < seconds * 60; i++) { now += 1000 / 60; it.follow(w, state, { style: 'alp' } as Look, () => null) }
    return is().open
  }
  expect(plays(1)).toBe(0)
  ride.at = [36, 21, 4]
  const soon = plays(0.1), later = plays(0.4)
  expect(soon).toBeGreaterThan(0.2)
  expect(soon).toBeLessThan(1)
  expect(later).toBeGreaterThan(1.35)
  expect(later).toBeLessThanOrEqual(1.5)
  ride.at = [-60, 21, 0]
  expect(plays(0.5)).toBeGreaterThan(0.2)
  expect(plays(0.5)).toBeLessThan(0.1)
  clock.mockRestore()
  it.dispose()
})
