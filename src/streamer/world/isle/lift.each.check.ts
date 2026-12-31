// tsx src/streamer/world/isle/lift.each.check.ts near [who]: somebody rides at each of them with nothing but W, from 15 m, out of eight directions, straight at him and 10 and 20 degrees beside
// him: in how many of these tries has he him on top six seconds later?
// tsx src/streamer/world/isle/lift.each.check.ts [who] [seed]: somebody takes each passenger where he points: does he get on, how long does it take, how often do they fall, and where
// does it stick? He who steers looks at nothing but the way the passenger turns.
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { buildNow } from '../land/build'
import { create, step } from '../ride'
import { wrap } from '../ride/tuning'
import type { Input } from '../types'
import { liftsOf, type LiftMe } from './lift'

const near = process.argv[2] === 'near', [only, seed = '1'] = process.argv.slice(near ? 3 : 2)
const w = buildNow(bigCheese.map)
if (near) for (const { id } of liftsOf(w)) {
  if ((only && !id.startsWith(only)) || id.startsWith('stowaway') || /^ox[0-5]/.test(id)) continue
  const row: string[] = []
  for (const off of [0, 10, 20]) {
    let [tries, on] = [0, 0]
    for (let k = 0; k < 8; k++) {
      const s = create(w, { seed: Number(seed) + k, ride: 'wheel', found: id === 'duck-one' ? ['cone'] : ['cowboy'] })
      s.game = bigCheese.begin(s, w, 0)
      Object.assign(s.cast.first as object, { on: false })
      for (let i = 0; i < 3; i++) step(w, s)
      // Somebody has been on his hats before: the first one is easier.
      Object.assign(s.cast['stowaway-6'] as object, { rode: 1 })
      const at = (s.cast[id] as LiftMe).at, a = (k / 8) * Math.PI * 2, x = at[0] + Math.cos(a) * 15, z = at[2] - Math.sin(a) * 15, g = w.solid.under(x, at[1] + 6, z)
      if (!g || g.y < 0.2 || Math.abs(g.y - at[1]) > 7) continue
      tries++
      Object.assign(s.ride, { at: [x, g.y, z], yaw: a + Math.PI + ((off * Math.PI) / 180) * (k % 2 ? 1 : -1), v: 6 })
      for (let i = 0; i < 360 && !['hops', 'rides'].includes((s.cast[id] as LiftMe).does); i++) (step(w, s, { drive: 1 }), bigCheese.step(s.game as Rules, s, w, {}))
      if (['hops', 'rides'].includes((s.cast[id] as LiftMe).does)) on++
    }
    row.push(`${on} of ${tries}`)
  }
  console.log(`${id.padEnd(16)} straight ${row[0]}, 10 degrees off ${row[1]}, 20 degrees off ${row[2]}`)
} else for (const { id, lift: l } of liftsOf(w)) {
  if (only && !id.startsWith(only)) continue
  const s = create(w, { seed: Number(seed), ride: 'wheel', found: ['cowboy', 'duck'] })
  s.game = bigCheese.begin(s, w, 0)
  step(w, s)
  // From where the nearest road runs past him, twelve metres before he stands there.
  let road = { d: Infinity, x: 0, z: 0, yaw: 0, y: 0 }
  const at = (s.cast[id] as LiftMe).at
  for (const way of Object.values(w.ways)) way.points.forEach((p, i) => {
    const q = way.points[i + 1]
    const d = Math.hypot(p[0] - at[0], p[2] - at[2])
    if (q && d < road.d && Math.abs(p[1] - at[1]) < 3) road = { d, x: p[0], z: p[2], y: p[1], yaw: Math.atan2(p[2] - q[2], q[0] - p[0]) }
  })
  Object.assign(s.ride, { at: [road.x - Math.cos(road.yaw) * 12, 0, road.z + Math.sin(road.yaw) * 12], yaw: road.yaw })
  s.ride.at = [s.ride.at[0], w.solid.under(s.ride.at[0], road.y + 4, s.ride.at[2])?.y ?? road.y, s.ride.at[2]]
  let [falls, on, stuck, from, aside, side] = [0, 0, 0, s.tick, 0, 1]
  const where: string[] = []
  let was = s.ride.at
  for (; s.tick < from + 60 * 200; ) {
    const me = s.cast[id] as LiftMe
    if (me.does === 'there') break
    if (me.does === 'rides' && !on) on = s.tick
    // Before he has him he goes past him; then he goes where he points.
    const to = me.does === 'rides' ? me.yaw + (me.wrong > 0.5 ? Math.PI : 0) : on ? s.ride.yaw : Math.atan2(s.ride.at[2] - me.at[2], me.at[0] - s.ride.at[0])
    const off = wrap(to - s.ride.yaw)
    const v = s.ride.v
    const want = Math.abs(off) > 1 ? 3 : 7
    let i: Input = { drive: on && me.does !== 'rides' ? 0 : v < want ? 1 : v > want + 1.5 ? -1 : 0, lean: Math.max(-1, Math.min(1, -off * 2)) }
    // In front of something: back a little, and round it.
    if ((stuck > 90 || s.moments.some((m) => m.kind === 'toss' && m.tick === s.tick)) && !aside) [aside, side] = [210, -side]
    if (aside) i = aside-- > 130 ? { drive: -1, lean: 0 } : { drive: v < 4 ? 1 : 0, lean: Math.max(-1, Math.min(1, -(off + side * (aside > 60 ? 0.9 : 0)) * 2)) }
    step(w, s, i)
    bigCheese.step(s.game as Rules, s, w, i)
    if (s.moments.some((m) => m.kind === 'fall' && m.tick === s.tick)) {
      falls++
      where.push(`falls at ${s.ride.at.map(Math.round).join(',')}`)
    }
    if (s.tick % 60 === 0) {
      const d = Math.hypot(s.ride.at[0] - was[0], s.ride.at[2] - was[2])
      stuck = d < 1.2 && !s.fall && !aside ? stuck + 60 : 0
      if (stuck === 120) where.push(`sticks at ${s.ride.at.map(Math.round).join(',')}`)
      was = s.ride.at
    }
  }
  const me = s.cast[id] as LiftMe
  console.log(`${id}: ${on ? `on after ${((on - from) / 60).toFixed(0)} s` : `does not get on (${Math.hypot(s.ride.at[0] - at[0], s.ride.at[2] - at[2]).toFixed(1)} m)`}, ${me.does === 'there' ? `there after ${((s.tick - on) / 60).toFixed(0)} s` : `NOT THERE (${me.does}${s.fall ? ', he lies' : ''}), at ${s.ride.at.map(Math.round).join(',')}, wants ${typeof l.to === 'string' ? `${l.to} ${w.spots[l.to]?.at.map(Math.round).join(',')}` : l.to.map(Math.round).join(',')}`}, ${falls} falls. ${where.slice(0, 8).join('; ')}`)
}
