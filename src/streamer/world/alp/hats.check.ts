// tsx src/streamer/world/alp/hats.check.ts [hat]: can he get them? For each hat that lies on the alp (hats.ts): how steep it is there, how far from the nearest path, what it lies on, and how often of twelve somebody gets it within eight seconds who stands 16 m away (6 m on something), any way round,
// points no better than 12 degrees beside it and holds only W. Those on something begin on it. Whoever builds a place asks it afterwards: a wall before a hat shows here.
import { buildNow } from '../land/build'
import { game } from '../games/alp'
import { create, step } from '../ride'
import { LIE } from './hats'
import type { State, Wheel } from '../types'

const w = buildNow(game.map), only = process.argv[2]
/** The land there: whatever stands on it is not asked. */
const high = (x: number, z: number): number => { const { half, side, cell, y } = w.land, [u, v] = [(x + half) / cell, (z + half) / cell], [i, j] = [Math.floor(u), Math.floor(v)], at = (a: number, b: number): number => y[b * side + a]!; return (at(i, j) * (1 - u + i) + at(i + 1, j) * (u - i)) * (1 - v + j) + (at(i, j + 1) * (1 - u + i) + at(i + 1, j + 1) * (u - i)) * (v - j) }
/** Metres to the edge of the nearest path. */
const path = (x: number, z: number): number => { const { half, side, cell, road } = w.land; return road?.[Math.round((z + half) / cell) * side + Math.round((x + half) / cell)] ?? NaN }
let bad = 0
for (const { hat, at: [x, z], y } of LIE) {
  if (only && only !== hat) continue
  const land = high(x, z), under = w.solid.under(x, (y ?? land) + 2.5, z), slope = Math.hypot(high(x + 1, z) - high(x - 1, z), high(x, z + 1) - high(x, z - 1)) / 2
  let got = 0, tried = 0
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, far = y === undefined ? 16 : 6, px = x + Math.cos(a) * far, pz = z + Math.sin(a) * far, ground = w.solid.under(px, (y ?? high(px, pz)) + 1.4, pz)
    // Nobody stands on what is not there, nor in a wall.
    if (!ground || Math.abs(ground.y - (y ?? high(px, pz))) > (y === undefined ? 1.2 : 0.8)) continue
    tried++
    const off = (((i * 7) % 5) - 2) * 0.1, s: State = create(w, { ride: 'wheel', seed: i + 1, at: { at: [px, ground.y + 1, pz], yaw: Math.atan2(z - pz, -(x - px)) + Math.PI + off } })
    s.game = game.begin(s, w, 0)
    ;(s.ride as Wheel).v = 2
    for (let t = 0; t < 480 && !s.found.includes(hat); t++) step(w, s, { drive: 1, lean: 0, jump: false, squeak: false })
    if (s.found.includes(hat)) got++
  }
  const poor = !under || Math.abs(under.y - (y ?? land)) > 0.35 || got < Math.min(tried, 12) * 0.5 || !tried
  if (poor) bad++
  console.log(`${poor ? '!' : ' '} ${hat.padEnd(11)} land ${land.toFixed(1).padStart(5)}  under it ${under ? under.y.toFixed(2).padStart(6) : ' none '} (${under?.floor})  slope ${slope.toFixed(2)}  path ${path(x, z).toFixed(0).padStart(3)}  ${got}/${tried}`)
}
console.log(bad ? `${bad} of them somebody would miss` : 'he can get all of them')
