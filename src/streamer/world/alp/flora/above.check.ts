// What flowers on the alp, seen from above, and how many of each: node node_modules/tsx/dist/cli.mjs src/streamer/world/alp/flora/above.check.ts out.ppm [x] [z] [metres]
import { writeFileSync } from 'node:fs'
import { buildNow } from '../../land/build'
import { alp } from '../map'
import { flora, floraOf } from './grows'
import { FLOWERS, MOST } from './sown'

const [out, ...box] = process.argv.slice(2), w = buildNow(alp), from = performance.now()
let longest = 0
for (const work = flora(w); ;) { const t = performance.now(), { done } = work.next(); longest = Math.max(longest, performance.now() - t); if (done) break }
console.log(`worked out in ${Math.round(performance.now() - from)} ms, the longest piece ${longest.toFixed(1)}`)
const { layers, flowers } = floraOf(w), { side, cell, half, road } = w.land, [cx = 0, cz = 0, r = half] = box.map(Number), N = 1600, k = (2 * r) / N
const COLOURS = { daisy: [255, 255, 255], clock: [200, 190, 170], buttercup: [255, 220, 0], bellflower: [150, 110, 255], poppy: [255, 50, 30], gentian: [40, 70, 255], edelweiss: [225, 235, 215] } as Record<string, number[]>
const pic = new Uint8Array(N * N * 3), sum = FLOWERS.map(() => 0)
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = cx - r + (i + 0.5) * k, z = cz - r + (j + 0.5) * k, a = Math.round((x + half) / cell), b = Math.round((z + half) / cell), q = b * side + a, o = (j * N + i) * 3
  if (a < 0 || b < 0 || a >= side || b >= side) continue
  const tall = (layers[q * 4]! / 255) * MOST, thick = layers[q * 4 + 1]! / 255, y = w.land.y[q]!
  const c = !(y === y) ? [20, 20, 25] : (road?.[q] ?? 24) < 0.5 ? [120, 92, 62] : thick < 0.1 ? [66, 60, 54] : [70 - tall * 6, 102 - tall * 5, 50 - tall * 4]
  for (let n = 0; n < 3; n++) pic[o + n] = Math.max(0, c[n]!)
}
for (const yard of flowers.values()) yard.forEach((list, n) => { for (let q = 0; q < list.length; q += 4) {
  sum[n]!++
  const i = Math.floor((list[q]! - cx + r) / k), j = Math.floor((list[q + 1]! - cz + r) / k)
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (i + a! >= 0 && j + b! >= 0 && i + a! < N && j + b! < N) for (let m = 0; m < 3; m++) pic[((j + b!) * N + i + a!) * 3 + m] = COLOURS[FLOWERS[n]!]![m]!
} })
console.log(FLOWERS.map((f, n) => `${f} ${sum[n]}`).join(', '), '; all', sum.reduce((a, b) => a + b))
if (out) writeFileSync(out, Buffer.concat([Buffer.from(`P6\n${N} ${N}\n255\n`), pic]))
