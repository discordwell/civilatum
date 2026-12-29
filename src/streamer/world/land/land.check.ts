// tsx src/streamer/world/land/land.check.ts [map]: how long a map takes to build, what it weighs, and whether one can roll along its ways.
import { FLOATS } from '../../deadwatch/ending/mesh'
import { MAPS } from '../maps'
import { create, step } from '../ride'
import type { World } from '../types'
import { buildWorld } from './build'

const id = process.argv[2] ?? 'island'
const run = (): { w: World; all: number; longest: number; slices: number } => {
  const work = buildWorld(MAPS[id])
  let [all, longest, slices] = [0, 0, 0]
  for (;;) {
    const from = performance.now()
    const s = work.next()
    const took = performance.now() - from
    all += took
    longest = Math.max(longest, took)
    slices++
    if (s.done) return { w: s.value, all, longest, slices }
  }
}
const [cold, warm] = [run(), run()]
for (const [name, r] of Object.entries({ cold, warm })) console.log(`${name}: ${r.all.toFixed(0)} ms in ${r.slices} slices, the longest ${r.longest.toFixed(1)} ms`)
const { w } = warm
const still = w.blocks.reduce((n, b) => n + b.data.length / FLOATS / 3, 0)
console.log(`${w.blocks.length} blocks with ${still} triangles, ${w.copies.length} props in ${w.copies.reduce((n, c) => n + c.n, 0)} copies, ` +
  `${w.actors.length} actors, ${w.loose.length} loose, ${Object.keys(w.spots).length} spots`)
if (cold.w.land.y.some((v, i) => v !== w.land.y[i] && v === v)) console.log('NOT THE SAME TWICE')

/** Steers to a point 7 m on along the way; what the job `ride` calls a careful person. */
for (const way of Object.values(w.ways)) {
  const p = way.points
  let [long, steep] = [0, 0]
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])
    long += d
    steep = Math.max(steep, Math.abs(p[i][1] - p[i - 1][1]) / (d || 1))
  }
  const line = `${way.id.padEnd(12)} ${long.toFixed(0).padStart(5)} m, at most ${((Math.atan(steep) * 180) / Math.PI).toFixed(1)} degrees`
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: p[0], yaw: Math.atan2(p[0][2] - p[2][2], p[2][0] - p[0][0]) } })
  let [k, t, falls, stuck] = [0, 0, 0, 0]
  let fell = false
  while (k < p.length - 1 && t < 60 * 240 && stuck < 60 * 12) {
    const { at, yaw } = s.ride
    let on = k
    while (on < p.length - 1 && Math.hypot(p[on][0] - at[0], p[on][2] - at[2]) < 6) on++
    stuck = on === k ? stuck + 1 : 0
    k = on
    const turn = Math.atan2(at[2] - p[k][2], p[k][0] - at[0]) - yaw
    const off = Math.atan2(Math.sin(turn), Math.cos(turn))
    step(w, s, { drive: 1, lean: off > 0.1 ? -1 : off < -0.1 ? 1 : 0 })
    if (s.fall && !fell) falls++
    fell = !!s.fall
    t++
  }
  console.log(`${line}  ${k >= p.length - 1 ? `rolled in ${(t / 60).toFixed(0)} s` : `STUCK at ${s.ride.at.map((v) => v.toFixed(0))}`}, ${falls} falls`)
}
