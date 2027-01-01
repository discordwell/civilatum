// tsx src/streamer/world/alp/folk/ride.check.ts [v]: does he get up Greg, from the tail to the strap, does the bell ring, and is he still up there eight seconds later, when Greg looks round, though he goes on with whatever he does with his keys? Three hands, from the foot of the bank: one that only holds W, one that steers
// along the way as well as people do, one that never quite does and now and then presses a key for no reason. Each begins six times, up to four metres beside the way and turned away from it.
// And `waits`: only W, straight at it, begun one tick later each time, twenty-four times, for whoever comes a hand's breadth sooner or later to an edge falls or does not (2026-12-31: three ticks later he had bumped into a joint in the tail and gone off to the side).
import { dice } from '../../../deadwatch/ending/mesh'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { lastSaid } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import type { Input, State, Wheel } from '../../types'
import { stage } from './stage'

const loud = process.argv.includes('v'), w = buildNow(stage), way = Object.values(w.ways).find((p) => p.id.endsWith('greg.back'))!, from = w.spots['stage.greg']!
/** The point of the way `ahead` metres before him. */
function aim(s: State, ahead: number): readonly [number, number] {
  const [x, , z] = s.ride.at, near = way.points.reduce((b, p, i) => (Math.hypot(p[0] - x, p[2] - z) < Math.hypot(way.points[b]![0] - x, way.points[b]![2] - z) ? i : b), 0)
  let i = near
  while (i < way.points.length - 1 && Math.hypot(way.points[i]![0] - x, way.points[i]![2] - z) < ahead) i++
  return [way.points[i]![0], way.points[i]![2]]
}
const steers = (late: number, dead: number, slips = 0) => (seed: number) => {
  const seen: number[] = []
  let till = 0, slip = 0
  return (s: State): Input => {
    if (s.tick > till + 40 && dice(s.tick * 0.71 + seed * 13) < slips) [till, slip] = [s.tick + 22, dice(s.tick + seed) < 0.5 ? -1 : 1]
    if (s.tick < till) return { drive: 1, lean: slip }
    // Where the way ends nobody has anything to steer to any more.
    const end = way.points.at(-1)!
    if (Math.hypot(end[0] - s.ride.at[0], end[2] - s.ride.at[2]) < 2.5) return { drive: 1 }
    const [ax, az] = aim(s, 7), off = wrap(Math.atan2(-(az - s.ride.at[2]), ax - s.ride.at[0]) - s.ride.yaw)
    seen.push(off)
    const v = seen[Math.max(0, seen.length - 1 - late)]!
    return { drive: 1, lean: Math.abs(v) < dead ? 0 : v > 0 ? -1 : 1 }
  }
}
const HANDS: Record<string, (seed: number) => (s: State) => Input> = { 'only W': () => () => ({ drive: 1 }), people: steers(12, 0.1), clumsy: steers(20, 0.2, 0.012) }
for (const [name, hand] of Object.entries(HANDS)) {
  const got: string[] = []
  for (let k = 0; k < 6; k++) {
    const s = create(w, { seed: k + 1, ride: 'wheel', at: { ...from, at: [from.at[0] + Math.sin(from.yaw) * (k - 2.5) * 1.6, from.at[1] + 0.5, from.at[2] + Math.cos(from.yaw) * (k - 2.5) * 1.6], yaw: from.yaw + (((k * 5) % 6) - 2.5) * 0.16 } }), does = hand(k)
    let falls = 0, fell = false, high = 0, rang = 0, up = false
    for (let t = 0; t < 60 * 40 && !(rang && t > rang + 480); t++) {
      step(w, s, does(s))
      if (s.fall && !fell) falls++
      fell = !!s.fall
      high = Math.max(high, s.ride.at[1])
      if (loud && k === 2 && t % 30 === 0) console.log(name, (t / 60).toFixed(1), s.ride.at.map((v) => v.toFixed(1)).join(' '), 'v', (s.ride as Wheel).v.toFixed(1), 'lean', (s.ride as Wheel).lean?.toFixed(2), s.fall ? s.fall.kind : '')
      if (!rang && lastSaid(s, 'bell', 'greg')) rang = t
      up = !s.fall && s.ride.at[1] > from.at[1] + 15
    }
    got.push(rang ? `${(rang / 60).toFixed(1)} s${up ? '' : ', but not there when he looks'}${falls ? ` (${falls} falls)` : ''}` : `no, ${high.toFixed(0)} m high, ${falls} falls`)
  }
  console.log(name.padEnd(8), got.join(' | '))
}
const late: string[] = []
for (let k = 0; k < 24; k++) {
  const s = create(w, { seed: 1, ride: 'wheel', at: from })
  for (let t = 0; t < k; t++) step(w, s, {})
  let rang = false
  for (let t = 0; t < 60 * 20 && !rang; t++) { step(w, s, { drive: 1 }); rang = !!lastSaid(s, 'bell', 'greg') }
  if (!rang) late.push(`${k}`)
}
console.log('waits   ', late.length ? `NO BELL after ${late.join(', ')} ticks` : 'all 24 ring it')
