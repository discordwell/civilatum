// node node_modules/tsx/dist/cli.mjs src/streamer/world/places/coast/coast.check.ts [seconds] [seed]
// Somebody who holds W and steers along the boards, the water and the pier: what happens to him on the beach, and when.
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { MapDef, World } from '../../types'
import { coast } from './index'

const only: MapDef = { ...MAPS.island!, places: MAPS.island!.places.filter((p) => p.id === coast.id || !p.rx) }
const w: World = buildNow(process.argv.includes('all') ? MAPS.island! : only)
const [seconds, seed] = [Number(process.argv[2] ?? 75), Number(process.argv[3] ?? 1)]
const s = create(w, { seed, ride: 'wheel', at: w.spots['coast.view'] })
const way = w.ways['coast.along']!.points
const QUIET = ['thunk', 'plastic', 'jump', 'land', 'clack', 'pop']
let [cost, worst] = [0, 0]
let k = 0
for (let t = 0; t < seconds * 60; t++) {
  const { at, yaw } = s.ride
  while (k < way.length - 1 && Math.hypot(way[k]![0] - at[0], way[k]![2] - at[2]) < 6) k++
  const p = way[k]!
  const off = Math.atan2(Math.sin(Math.atan2(at[2] - p[2], p[0] - at[0]) - yaw), Math.cos(Math.atan2(at[2] - p[2], p[0] - at[0]) - yaw))
  const from = performance.now()
  step(w, s, { drive: 1, lean: Math.max(-1, Math.min(1, -off * 2.4 - (s.ride.kind === 'wheel' ? s.ride.lean : 0) * 1.1)) })
  const took = performance.now() - from
  cost += took
  if (t > 60) worst = Math.max(worst, took)
  for (const m of s.moments) if (m.tick === s.tick && (!QUIET.includes(m.kind) || m.weight > 1))
    console.log(`${(t / 60).toFixed(1).padStart(5)} s  ${m.kind.padEnd(10)} ${m.what ?? ''}  ${m.at.map((v) => v.toFixed(0)).join(' ')}  at ${s.ride.v.toFixed(1)} m/s`)
}
console.log(`he is at ${s.ride.at.map((v) => v.toFixed(1)).join(' ')}; a tick ${(cost / seconds / 60).toFixed(3)} ms, the longest ${worst.toFixed(2)}`)
console.log(`his part of the state: ${JSON.stringify(Object.fromEntries(Object.entries(s.cast).filter(([id]) => id.startsWith('coast')))).length} bytes`)
