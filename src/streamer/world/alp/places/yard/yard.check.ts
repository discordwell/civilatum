// Can it be done? Three people ride what there is to ride in the yard and at the edge, a few times each: whether they get there, and how long it takes them.
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/alp/places/yard/yard.check.ts [tries] [name of one]
import { alp } from '../../map'
import { buildNow } from '../../../land/build'
import { create, step } from '../../../ride'
import { wrap } from '../../../ride/tuning'
import type { Spot, State } from '../../../types'
import { BELL as LAST, CROSS, RAIL, SEAT } from '../edge/things'
import { BASKET, BENCH } from './bench'
import { BELLY } from './cans'
import { BOARD, TROUGH } from './water'

/** Seconds until he sees that he is off, how far off he lets it get, and for how long he holds a key at least. */
const HANDS = { beginner: { late: 0.42, dead: 0.17, holds: 0.24 }, average: { late: 0.26, dead: 0.1, holds: 0.13 }, good: { late: 0.15, dead: 0.05, holds: 0.07 } } as const
type Point = readonly [x: number, z: number]
interface Ride { name: string; from: string | Spot; by: readonly Point[]; done(s: State): boolean; within: number }
const S = -Math.PI / 2, said = (kind: string, what?: string) => (s: State): boolean => s.moments.some((m) => m.kind === kind && m.what === what && m.tick > s.tick - 3)
const [a, b] = BOARD, RIM = TROUGH.z - (TROUGH.half + TROUGH.inner) / 2
const RIDES: readonly Ride[] = [
  { name: 'from the aisle out at the door, and the first bell', from: 'cellar.begin', by: [[9, 0], [12, 30], [14, 47], [14, 60]], done: said('bell', 'yard'), within: 20 },
  { name: 'up the board and along the rim of the trough', from: { at: [13.6, 22.2, 51], yaw: S }, by: [[11.5, 56], [a[0], a[2]], [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2], [b[0], b[2]], [-14, RIM], [-20, RIM], [-27, RIM], [-34, RIM]], done: (s) => s.ride.at[0] < -28 && Math.abs(s.ride.at[1] - TROUGH.rim) < 0.6 && s.ride.air === 0, within: 30 },
  { name: 'down the logs into the trough', from: { at: [-60, 46.5, -40], yaw: S }, by: [[-60, -33], [-60, 0]], done: (s) => s.ride.kind === 'wheel' && s.ride.wet > 0.5 && Math.abs(s.ride.at[2] - TROUGH.z) < 4, within: 40 },
  { name: 'up over the boots and along the bench into the basket', from: { at: [-68, 21.6, 57.5], yaw: 0 }, by: [[-58.6, 54.4], [BENCH.x0 + 0.5, 51.3], [BENCH.x0 + 3, 50.6], [BENCH.x1, 50.2], [BASKET.x, BASKET.z]], done: (s) => Math.hypot(s.ride.at[0] - BASKET.x, s.ride.at[2] - BASKET.z) < BASKET.r && s.ride.at[1] > 25.5 && s.ride.at[1] < 29 && !s.fall && s.ride.air === 0, within: 25 },
  { name: 'into the can and out', from: { at: [18, 22.4, 64], yaw: 0.2 }, by: [[25, 61.8], [31, 60.6]], done: (s) => s.moments.some((m) => m.kind === 'off' && m.what === BELLY.id), within: 20 },
  { name: 'down to the edge, over the gap, to its bell', from: { at: [4, 20, 146], yaw: S }, by: [[7, 156], [2, 184], [0.4, 192], [-1.8, 202.4], [-4.6, 207.6], [-8.9, 212.2], [-14.4, 215.6], [SEAT.x1 - 8, SEAT.z], [SEAT.x0 + 3, SEAT.z], ...RAIL.slice(1, -1).map((p): Point => [p[0], p[2]]), [LAST[0], LAST[2]], [CROSS[0], CROSS[2]]], done: said('bell', 'edge'), within: 60 },
]

const w = buildNow(alp), tries = Number(process.argv[2] ?? 8), only = process.argv[3]
function ride({ from, by, done, within }: Ride, hand: keyof typeof HANDS, seed: number): { took: number; falls: number; at: readonly number[] } | null {
  const h = HANDS[hand], s = create(w, { ride: 'wheel', seed, bugs: [], at: typeof from === 'string' ? w.spots[from]! : from })
  s.saves = hand === 'beginner' ? 0 : 99
  let i = 0, key = 0, till = 0, falls = 0, fell = false
  const seen: number[] = [], trail: string[] = []
  for (let t = 0; t < within * 60 * 2.5; t++) {
    const r = s.ride, [x, , z] = r.at
    while (i < by.length - 1 && Math.hypot(by[i]![0] - x, by[i]![1] - z) < 3.4) i++
    const [px, pz] = by[i]!
    seen.push(wrap(Math.atan2(z - pz, px - x) - r.yaw))
    const err = seen[Math.max(0, seen.length - 1 - Math.round(h.late * 60))]!
    if (t >= till) {
      const lean = r.kind === 'wheel' && Math.abs(r.lean) > 0.5 ? -Math.sign(r.lean) : err > h.dead ? -1 : err < -h.dead ? 1 : 0
      if (lean !== key) [key, till] = [lean, t + h.holds * 60 * (1 + ((seed * 7 + t) % 5) / 5)]
    }
    step(w, s, { drive: 1, lean: s.rail ? 0 : key })
    if (process.env.WHERE && t % 30 === 0) trail.push(`${r.at.map((v) => v.toFixed(0)).join(',')}${key ? (key > 0 ? 'd' : 'a') : ''}`)
    if (s.fall && !fell) {
      falls++
      // Back at the beginning of it he begins again.
      i = 0
    }
    fell = !!s.fall
    if (!fell && falls && i === 0) i = by.reduce((best, p, k) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(by[best]![0] - x, by[best]![1] - z) ? k : best), 0)
    if (done(s)) return { took: t / 60, falls, at: r.at }
  }
  if (process.env.WHERE) console.log(hand, seed, trail.slice(0, 90).join(' '))
  return null
}
let bad = 0
for (const what of RIDES) if (!only || what.name.includes(only)) {
  const all = (Object.keys(HANDS) as (keyof typeof HANDS)[]).map((hand) => {
    const runs = Array.from({ length: tries }, (_, k) => ride(what, hand, k + 1)), got = runs.filter((r) => r !== null)
    const inTime = got.filter((r) => r.took <= what.within).length
    if (got.length < tries * (hand === 'beginner' ? 0.5 : 0.75)) bad++
    return `${hand} ${got.length}/${tries} (${inTime} within ${what.within} s, ${got.length ? (got.reduce((n, r) => n + r.took, 0) / got.length).toFixed(0) : '-'} s, ${(got.reduce((n, r) => n + r.falls, 0) / (got.length || 1)).toFixed(1)} falls)`
  })
  console.log(`${what.name}\n   ${all.join('\n   ')}`)
}
console.log(bad ? `${bad} too hard` : 'all of it can be done')
process.exitCode = bad ? 1 : 0
