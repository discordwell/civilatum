// tsx src/streamer/world/land/land.check.ts [map] [starts]: how long a map takes to build, what it weighs, and whether one can roll along its ways.
// With `starts` it only builds, so many times in a process of its own each: on a busy machine the best of them tells what the code needs.
import { execFileSync } from 'node:child_process'
import { FLOATS } from '../../deadwatch/ending/mesh'
import { MAPS } from '../maps'
import { create, step } from '../ride'
import type { World } from '../types'
import { buildWorld } from './build'
import { follow } from './pilot'

const id = process.argv[2] ?? 'island'
const run = (): { w: World; all: number; slices: { ms: number; at: string }[] } => {
  const work = buildWorld(MAPS[id])
  const slices: { ms: number; at: string }[] = []
  for (;;) {
    const from = performance.now()
    const s = work.next()
    slices.push({ ms: performance.now() - from, at: s.done ? 'solid' : s.value })
    if (s.done) return { w: s.value, all: slices.reduce((n, q) => n + q.ms, 0), slices: slices.sort((a, b) => b.ms - a.ms) }
  }
}
const starts = Number(process.argv[3] ?? 0)
if (starts > 1) {
  for (let i = 0; i < starts; i++) console.log(execFileSync(process.execPath, [...process.execArgv, process.argv[1]!, id, '1'], { encoding: 'utf8' }).trim())
  process.exit()
}
const cold = run()
const tell = (name: string, r: typeof cold): void => console.log(`${name}: ${r.all.toFixed(0)} ms in ${r.slices.length} slices, the longest: ` +
  r.slices.slice(0, 6).map((q) => `${q.ms.toFixed(1)} ms up to ${q.at}`).join(', '))
tell('cold', cold)
if (starts) process.exit()
const warm = run()
tell('warm', warm)
/** What each part of the building takes in all. */
const parts = new Map<string, number>()
for (const { at, ms } of cold.slices) parts.set(at, (parts.get(at) ?? 0) + ms)
console.log([...parts].sort((a, b) => b[1] - a[1]).map(([at, ms]) => `${at} ${ms.toFixed(0)}`).join(', '))
const { w } = warm
const still = w.blocks.reduce((n, b) => n + b.data.length / FLOATS / 3, 0)
console.log(`${w.blocks.length} blocks with ${still} triangles, ${w.copies.length} props in ${w.copies.reduce((n, c) => n + c.n, 0)} copies, ` +
  `${w.actors.length} actors, ${w.loose.length} loose, ${Object.keys(w.spots).length} spots`)
if (cold.w.land.y.some((v, i) => v !== w.land.y[i] && v === v)) console.log('NOT THE SAME TWICE')

for (const way of Object.values(w.ways)) {
  const p = way.points
  let [long, steep] = [0, 0]
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2])
    long += d
    steep = Math.max(steep, Math.abs(p[i][1] - p[i - 1][1]) / (d || 1))
  }
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: p[0], yaw: Math.atan2(p[0][2] - p[2][2], p[2][0] - p[0][0]) } })
  let [k, t, falls, waits] = [0, 0, 0, 0]
  let fell = false
  while (k < p.length - 1 && t < 60 * 240 && waits < 60 * 12) {
    const go = follow(s, { ...way, loop: false }, k)
    waits = go.k === k ? waits + 1 : 0
    k = go.k
    step(w, s, go.input)
    if (s.fall && !fell) falls++
    fell = !!s.fall
    t++
  }
  console.log(`${way.id.padEnd(14)} ${long.toFixed(0).padStart(5)} m, at most ${((Math.atan(steep) * 180) / Math.PI).toFixed(1).padStart(4)} degrees  ` +
    `${k >= p.length - 1 ? `rolled in ${(t / 60).toFixed(0)} s` : `STUCK at ${s.ride.at.map((v) => v.toFixed(0))}`}, ${falls} falls`)
}
