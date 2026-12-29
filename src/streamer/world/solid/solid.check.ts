// node node_modules/tsx/dist/cli.mjs src/streamer/world/solid/solid.check.ts [triangles]
// What `solid/` costs in a world as full as the island may get: a million triangles, most of them in the Heap.
import { Sink, ball, box, turned } from '../../deadwatch/ending/mesh'
import type { Land, Solid } from '../types'
import { Shell, solidIn } from './index'

const want = Number(process.argv[2] ?? 1_000_000)
const [half, cell, side] = [340, 2, 341]
const y = Float32Array.from({ length: side * side }, (_, k) => 3 * Math.sin((k % side) / 9) * Math.cos(k / side / 7))
const land: Land = { half, side, cell, y, floor: new Uint8Array(side * side), tint: new Float32Array(0), place: new Uint8Array(0) }
let seed = 7
const dice = (): number => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296
const timed = (f: () => void): number => {
  const t = performance.now()
  f()
  return performance.now() - t
}

const s = new Sink()
while (s.n < want * 30) {
  const [r, a] = [80 * Math.sqrt(dice()), dice() * 6.283]
  const f = turned([r * Math.cos(a), dice() * 60, r * Math.sin(a)], dice() * 6, dice())
  if (dice() < 0.5) ball(s, f, [1, 1, 1], [1, 1, 1])
  else box(s, f, [1 + dice(), 0.3, 1], [1, 1, 1])
}
const shell = new Shell()
console.log(`taken over in ${timed(() => shell.add(s, 'wood')).toFixed(0)} ms, ${shell.n} triangles`)
const work = solidIn(land, shell)
const slices: number[] = []
let solid: Solid | null = null
while (!solid) slices.push(timed(() => {
  const r = work.next()
  if (r.done) solid = r.value
}))
console.log(`sorted in ${slices.reduce((a, b) => a + b, 0).toFixed(0)} ms, the longest slice ${Math.max(...slices).toFixed(1)}`)
const it: Solid = solid
const spot = (): [number, number, number] => [dice() * 100 - 50, dice() * 60, dice() * 100 - 50]
const asks: Record<string, (p: [number, number, number]) => unknown> = {
  'under': ([x, h, z]) => it.under(x, h, z),
  'touch, 0.6 m': (p) => it.touch(p, 0.6),
  'ray, 9 m': ([x, h, z]) => it.ray([x, h, z], [x + 6, h + 3, z + 6]),
}
for (const [name, ask] of Object.entries(asks)) {
  for (let i = 0; i < 20_000; i++) ask(spot())
  console.log(`${name}: ${(timed(() => { for (let i = 0; i < 50_000; i++) ask(spot()) }) / 50).toFixed(2)} us`)
}
