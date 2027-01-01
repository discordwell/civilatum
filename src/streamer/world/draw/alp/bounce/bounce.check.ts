// What the light that comes back from everything takes, in Node and with one hand: node node_modules/tsx/dist/cli.mjs src/streamer/world/draw/alp/bounce/bounce.check.ts [save=<file>]
// The alp is laid, settled and learnt as on the page (index.ts), and a part of its bricks is worked out. Run it after you have built something large: there is room for so many bricks and no more. `save` only writes down what is laid, for the tests in rust/src/points.rs that look at the real alp.
// (The crown of the apple tree is not in it: only the painter has that. It takes some four hundred bricks.)
import { Sink } from '../../../../deadwatch/ending/mesh'
import { alp } from '../../../alp/map'
import { buildNow } from '../../../land/build'
import { machine, plans } from '../../../rust'
import { JOBS } from '../../../rust/jobs'
import { keepsRough, roughOf, shaped } from '../../shapes'
import { cubes, ROOMS, sizeOf } from './card'
import { eyes, feed, gaps, wishes } from './feed'
import { ROOM } from './glsl'
import { triangles } from './triangles'

const run = <T>(g: Generator<unknown, T>): { it: T; longest: number; took: number } => {
  let [longest, took] = [0, 0]
  for (;;) {
    const from = performance.now(), x = g.next(), ms = performance.now() - from
    longest = Math.max(longest, ms)
    took += ms
    if (x.done) return { it: x.value, longest, took }
  }
}
const ms = (v: number): string => `${v.toFixed(v < 10 ? 1 : 0)} ms`, MB = (v: number): string => `${(v / 1e6).toFixed(1)} MB`
const timed = async <T>(what: string, work: () => T | Promise<T>): Promise<T> => {
  const from = performance.now(), it = await work()
  console.log(`${what}: ${ms(performance.now() - from)}`)
  return it
}
const w = buildNow(alp), { land } = w, him = [8, 24, -31] as const, one = await machine(await plans())
// As the painter makes them, before the first picture.
keepsRough(triangles)
for (const { prop } of w.copies) run(shaped(new Sink(), prop, []))
const seen = run(eyes(w)), list = run(feed(w, him, roughOf))
await JOBS.begin(one, { room: ROOM, gaps: gaps(), eyes: seen.it })
await timed('the land is laid', () => JOBS.land(one, { y: land.y, tint: land.tint, side: land.side, cell: land.cell, half: land.half, part: [-1e4, -1e4, 1e4, 1e4] }))
let [bytes, rust] = [0, 0]
for (const { piece } of list.it) {
  const p = piece()
  if (!p) continue
  bytes += p.triangles.byteLength + (p.frames?.byteLength ?? 0)
  const from = performance.now()
  await JOBS.lay(one, p)
  rust += performance.now() - from
}
console.log(`${list.it.length} pieces, ${MB(bytes)}, are laid: ${ms(rust)}`)
const all = await timed('all of it is settled', () => JOBS.settle(one, { last: true, eyes: seen.it }))
console.log(`  ${MB(all.size)} for everybody to learn; whoever lays has ${MB(one.memory.buffer.byteLength)}, and is begun anew afterwards`)
const save = process.argv.find((a) => a.startsWith('save='))
if (save) for (const [end, what] of [['', await all.arrayBuffer()], ['.eyes', seen.it.buffer], ['.wishes', wishes().buffer]] as const) (await import('node:fs')).writeFileSync(save.slice(5) + end, Buffer.from(what as ArrayBuffer))
if (save) process.exit()
const hand = await machine(await plans()), plan = (await timed('it is learnt', () => JOBS.learn(hand, { room: ROOM, all, wishes: wishes(), eyes: seen.it })))!
const sizes = [0, 0, 0, 0]
for (const b of plan.bricks) sizes[sizeOf(b)]!++
console.log(`  ${plan.bricks.length} bricks (${sizes.join(', ')} with points 1, 2, 4 and 16 m apart), room for ${ROOMS}`)
// The north-east of it, or the whole would take a minute.
const light = Float32Array.of(0.77, 0.22, 0.6, 2.6, 1.6, 0.7, 0.45, 0.55, 0.95, 1.2, 0.9, 0.8), some = run(cubes(plan.bricks)).it.filter(({ mid: [x, , z] }) => x > 20 && z < -60), many = some.reduce((n, c) => n + c.bricks.length, 0)
for (const fine of [0.3, 1]) {
  const from = performance.now()
  for (const { bricks } of some) await JOBS.shine(hand, { light, which: Uint32Array.from(bricks), fine })
  const took = performance.now() - from
  console.log(`${many} bricks with ${fine * 100} % of the rays: ${ms(took)}, ${ms(took / some.length)} for what is asked together; all of them some ${((took * plan.bricks.length) / many / 1000).toFixed(0)} s of one hand`)
}
console.log(`  a hand that knows the world and its light has ${MB(hand.memory.buffer.byteLength)}`)
