// tsx src/streamer/world/alp/places/garden/garden.check.ts [ride|bell|W] [tries] [trace]: three pairs of hands in the garden, a beginner's, an average one's and a good one's.
//   ride   down the furrow from the gate, under the pumpkins, through the can: how many come out of it without a fall, and how long it takes
//   bell   from the gate onto the leaf, along the string and his arm to the bell: how many tries, how long, where they come off
//   W      whoever holds nothing but W from the gate: where he is after ten seconds
import { alp } from '../../map'
import { buildNow } from '../../../land/build'
import { create, step } from '../../../ride'
import { hand, HANDS, type Goal, type Hand } from '../../../isle/lines/hands'
import type { Input, State, V3, Wheel } from '../../../types'
import type { BellMe } from '../../bells'
import { AHEAD, CAN, from, put, RUN } from './lay'
import { inCan } from './tools'
import { him } from './scarecrow'

const [what = 'all', tries = '12', trace] = process.argv.slice(2), N = Number(tries), w = buildNow(alp)
const begin = (spot: string, seed: number, v = 0): State => {
  const s = create(w, { ride: 'wheel', seed, at: w.spots[spot]! })
  s.game = { bells: [], hour: 0 }
  s.saves = 99
  ;(s.ride as Wheel).v = v
  return s
}
const place = (p: V3): string => { const [a, b] = from(p[0], p[2]); return `${a.toFixed(0)},${b.toFixed(0)},${p[1].toFixed(0)}` }
const line = (points: readonly V3[], reach: number) => { let i = 0; return (s: State): Goal | null => { while (i < points.length && Math.hypot(points[i]![0] - s.ride.at[0], points[i]![2] - s.ride.at[2]) < reach) i++; return points[i] ? { to: points[i]! } : null } }
const play = (s: State, seconds: number, keys: (s: State) => Input, done: (s: State) => boolean, falls: string[] = []): number | null => {
  let down = false
  for (let i = 0; i < seconds * 60; i++) {
    step(w, s, keys(s))
    if (s.fall && !down) falls.push(place(s.ride.at))
    down = !!s.fall
    if (trace && i % 15 === 0) console.log((i / 60).toFixed(2), place(s.ride.at), 'v', s.ride.v.toFixed(1), s.rail?.id ?? '', s.fall ? 'FALL' : '', s.ride.kind === 'wheel' ? s.ride.lean.toFixed(2) : '')
    if (done(s)) return (i + 1) / 60
  }
  return null
}
const table = (name: string, one: (who: Hand, seed: number) => { t: number | null; falls: string[] }): void => {
  for (const who of Object.keys(HANDS) as Hand[]) {
    const all = Array.from({ length: N }, (_, k) => one(who, k + 1)), there = all.filter((a) => a.t !== null), clean = there.filter((a) => !a.falls.length)
    const off = new Map<string, number>()
    for (const f of all.flatMap((a) => a.falls)) off.set(f, (off.get(f) ?? 0) + 1)
    console.log(`${name.padEnd(5)}${who.padEnd(9)} there ${there.length}/${N}, without a fall ${clean.length}, ${(there.reduce((sum, a) => sum + a.t!, 0) / (there.length || 1)).toFixed(1)} s; falls (ahead, right, height): ${[...off].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([p, n]) => `${p}${n > 1 ? ` x${n}` : ''}`).join('  ') || 'none'}`)
  }
}
const furrow = (): V3[] => [...RUN.slice(1).map(([s, t]) => put(s, t)), inCan(1), inCan(CAN.long + 2)]
if (what === 'ride' || what === 'all') table('ride', (who, seed) => {
  const s = begin('garden.run', seed), falls: string[] = [], end = inCan(CAN.long + 1.5)
  return { t: play(s, 40, hand(who, seed, line(furrow(), 4.5)), (q) => !q.fall && !q.rail && Math.hypot(q.ride.at[0] - end[0], q.ride.at[2] - end[2]) < 4 && from(q.ride.at[0], q.ride.at[2])[0] > CAN.s + 5, falls), falls }
})
if (what === 'bell' || what === 'all') table('bell', (who, seed) => {
  const s = begin('garden.leap', seed), falls: string[] = [], leaf = put(-31.6, 6.9), high = him(0, 0)[1] + 9
  const up = [him(9, 16), him(5, 17), him(2.4, 17.5), him(0.5, 18)]
  let [i, again] = [0, false]
  // Up there from one point of his arm to the next; and below back to the leaf, round by the gate.
  const goal = (q: State): Goal | null => {
    const at = q.ride.at
    if (at[1] > high) { while (i < up.length - 1 && Math.hypot(up[i]![0] - at[0], up[i]![2] - at[2]) < 2) i++; return { to: up[i]!, most: 4 } }
    i = 0
    const [a, b] = from(at[0], at[2])
    if (a > -28.5) again = true
    if (a < -44) again = false
    return { to: !again ? leaf : Math.abs(b) > 5 && a > -40 ? put(a - 4, 0) : put(-47, 0) }
  }
  return { t: play(s, 150, hand(who, seed, goal), (q) => !!(q.cast['bell.garden'] as BellMe | undefined)?.rang, falls), falls }
})
if (what === 'W' || what === 'all') for (const [spot, yaw] of [['garden.view', AHEAD], ['garden.gate', AHEAD], ['garden.run', AHEAD - 0.6], ['garden.run', AHEAD - 1.1]] as const) {
  const s = begin(spot, 1, 5), way: string[] = []
  s.ride.yaw = yaw
  for (let i = 0; i < 15; i++) { play(s, 1, () => ({ drive: 1 }), () => false); way.push(`${place(s.ride.at)}${s.fall ? '!' : ''}${s.rail ? '~' : ''}`) }
  console.log(`W     from ${spot}: ${way.join('  ')}`)
}
