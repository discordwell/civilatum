// tsx src/streamer/world/places/heap/heap.check.ts [what]: the three ways up the mountain, rolled by somebody who only steers; the wide one by somebody who can (way/way.check.ts has the others).
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import { climbOf } from './gate'
import { climbs } from './way/hands'
import type { Input, State, V3, Wheel } from '../../types'

const w = buildNow(MAPS.island!)
const what = process.argv[2] ?? 'all'
const wants = (name: string): boolean => what === 'all' || what === name

/** Steers for the points one after the other, and says how that went. `keys` may add to it. */
function roll(name: string, points: readonly V3[], at: { at: V3; yaw: number }, near = 5, keys: (s: State, k: number) => Input = () => ({}), v = 0, most = 90): State {
  const s = create(w, { seed: 1, ride: 'wheel', at })
  s.ride.v = v
  let [k, falls, was, kinds] = [0, 0, false, [] as string[]]
  while (k < points.length && !climbOf(s) && s.tick < most * 60) {
    const { at: p, yaw } = s.ride
    while (k < points.length && Math.hypot(points[k]![0] - p[0], points[k]![2] - p[2]) < near && Math.abs(points[k]![1] - p[1]) < 6) k++
    // Under the ramp: back to where it begins.
    if (k < points.length && points[k]![1] > p[1] + 3 && Math.hypot(points[k]![0] - p[0], points[k]![2] - p[2]) < 4) k = Math.max(0, points.length - gate.length - 1)
    const to = points[Math.min(k, points.length - 1)]!
    const turn = Math.atan2(p[2] - to[2], to[0] - p[0]) - yaw
    const off = Math.atan2(Math.sin(turn), Math.cos(turn))
    step(w, s, { drive: 1, lean: off > 0.08 ? -1 : off < -0.08 ? 1 : 0, ...keys(s, k) })
    if (s.fall && !was) {
      falls++
      kinds.push(`${s.fall.kind} at ${s.ride.at.map((v) => v.toFixed(0))}`)
    }
    was = !!s.fall
  }
  console.log(`${name.padEnd(14)} ${k >= points.length || climbOf(s) ? `${climbOf(s) ? 'in the climb' : 'there'} in ${(s.tick / 60).toFixed(1)} s` : `NOT THERE: point ${k} of ${points.length}, at ${s.ride.at.map((v) => v.toFixed(1))}`}, ${falls} falls ${kinds.join('; ')}`)
  return s
}
const from = (name: string) => w.spots[name]!
const gate = w.ways['heap.gate']!.points
if (wants('wide')) roll('the wide way', [...w.ways['heap.wide']!.points.slice(2), ...gate], { at: [-7, 7, 122], yaw: Math.PI / 2 - 0.2 }, 6, (s) => climbs(s) ?? {})
if (wants('tape')) roll('the tape', [[78, 18, 38], [27, 40, 0]], from('heap.tape'), 9, () => ({ lean: 0 }))
if (wants('pad')) {
  const button: V3 = [-9.6, 7, -74.3]
  // While the pad is on its way up he stays on the button: that point counts once it is all the way up.
  roll('the pad', [[-9.6, 32.2, -74.3]], from('heap.pad'), 2.6, ({ ride, cast }) => {
    const { at, yaw, v, vy, air, crouch } = ride as Wheel
    const [x, z] = [button[0] - at[0], button[2] - at[2]]
    if (Math.hypot(x, z) > 1.4 && !air) return v > 2.4 ? { drive: 0 } : {}
    const ahead = x * Math.cos(yaw) - z * Math.sin(yaw)
    const done = (cast['heap.pad'] as { up: number }).up === 3
    return { drive: Math.abs(v) > 0.4 ? -Math.sign(v) : Math.abs(ahead) > 0.8 ? Math.sign(ahead) : 0, lean: 0,
      jump: !done && Math.abs(vy) < 0.3 && !air && crouch < 0.6 }
  })
  roll('and over it', [[-8, 32, -60], [-9.4, 32, -52.5], [-8.6, 34, -46], [-7.8, 36, -40], [-19, 38, -31], [-26, 40, -20], ...gate],
    { at: [-4, 32, -69], yaw: -1.9 }, 3.5, (s) => (s.ride.v > 5 && s.ride.at[1] < 39.5 ? { drive: 0 } : {}), 5)
}
