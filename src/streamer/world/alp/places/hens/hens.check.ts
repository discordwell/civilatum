// node node_modules/tsx/dist/cli.mjs src/streamer/world/alp/places/hens/hens.check.ts [chase|bell|egg|all] [seeds] [list]
// Three hands (W alone, a beginner, somebody average, somebody good) come in through the hole and take grain: does it come to a chase, how long is it, how near are they, who gets away? And who gets up to the bell?
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { person, type Who } from '../../../ride/people'
import type { Input, State, V3, Wheel, World } from '../../../types'
import { flockOf } from './flock'
import { FLIGHT, HOUSE, OVER, PLANKS, ROOF, SOUTH, WAY_IN } from './plan'

const [what = 'all', count = '8', list = ''] = process.argv.slice(2), seeds = +count
const began = performance.now(), w: World = buildNow(MAPS.alp!)
console.log(`built in ${((performance.now() - began) / 1000).toFixed(1)} s`)
const f = (x: number, n = 1): string => (Number.isFinite(x) ? x.toFixed(n) : '-'), mean = (l: readonly number[]): number => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN)
const flat = (l: readonly (readonly number[])[]): (readonly [number, number])[] => l.map((p) => (p.length === 3 ? [p[0]!, p[2]!] : [p[0]!, p[1]!]))
type Hand = Who | 'W'
const W: Input = { drive: 1 }
const hand = (who: Hand, seed: number, points: readonly (readonly [number, number])[]): ((s: State) => Input) => (who === 'W' ? () => W : person(who, seed, { points, leaps: [], loop: false }))
const start = (seed: number, at: V3, yaw: number, v = 0): State => { const s = create(w, { seed, ride: 'wheel', at: { at: [at[0], w.solid.under(at[0], at[1] + 3, at[2])?.y ?? at[1], at[2]], yaw } }); (s.ride as Wheel).v = v; s.saves = seed % 2 ? 0 : 99; return s }

const HANDS: readonly Hand[] = ['W', 'beginner', 'average', 'good']
if (what === 'chase' || what === 'all') for (const who of HANDS) {
  const got = { away: 0, caught: 0, forgot: 0, none: 0 }, times: number[] = [], hatch: number[] = [], gaps: number[] = [], falls: string[] = []
  for (let seed = 1; seed <= (who === 'W' ? 1 : seeds); seed++) {
    const a = WAY_IN[0]!, b = WAY_IN[1]!, s = start(seed, [a[0], 23, a[1]], Math.atan2(a[1] - b[1], b[0] - a[0]), 4), go = hand(who, seed, [...flat(WAY_IN), ...flat(FLIGHT)])
    let [near, entered, say] = [Infinity, 0, '']
    for (let i = 0; i < 60 * 60; i++) {
      step(w, s, go(s))
      const me = flockOf(s)!, r = s.ride as Wheel
      if (!me) continue
      if (me.alarm && !me.ended) { near = Math.min(near, me.long - me.hens.find((h) => h.rank === 0)!.at); if (!entered && r.at[2] < SOUTH && r.at[1] > HOUSE.floor - 0.5) entered = s.tick }
      if (me.alarm && !me.ended && s.fall && !say.includes('!')) { falls.push(`${s.fall.kind}@${f(s.ride.at[0], 0)},${f(s.ride.at[1], 0)},${f(s.ride.at[2], 0)}`); say += '!' }
      if (me.ended) { got[me.ended.how]++; times.push((me.ended.tick - me.alarm) / 60); if (entered) hatch.push((entered - me.alarm) / 60); gaps.push(near); if (list) console.log(who, seed, me.ended.how, f((me.ended.tick - me.alarm) / 60), 'near', f(near), r.at.map((v) => f(v, 0)).join(' ')); break }
      if (i === 60 * 60 - 1) { got.none++; if (list) console.log(who, seed, 'nothing', me.alarm, r.at.map((v) => f(v, 0)).join(' '), me.grain.length) }
    }
  }
  console.log(`${who.padEnd(9)} away ${got.away}  caught ${got.caught}  forgot ${got.forgot}  nothing ${got.none}   to the hatch ${f(mean(hatch))} s   to the window ${f(mean(times))} s   nearest ${f(mean(gaps))} m   falls ${falls.join(' ')}`)
}
// Whoever holds nothing but W is led to the grain; up to the bell one has to steer a little.
if (what === 'bell' || what === 'all') for (const who of HANDS.slice(1)) {
  let rang = 0
  const times: number[] = [], tries: number[] = [], off: string[] = []
  for (let seed = 1; seed <= seeds; seed++) {
    // Whoever is down in the yard again tries once more, from the foot of the plank.
    let done = false
    for (let n = 1; n <= 5 && !done; n++) {
      const [from, yaw]: [V3, number] = [[-103.6, 23, 125], 2.3], s = start(seed * 10 + n, from, yaw, 3), route: [number, number][] = [[-105.4, 120.6], [-106.2, 117], ...PLANKS.flatMap(([a, b]) => [[(a[0] + b[0]) / 2, (a[2] + b[2]) / 2], [b[0], b[2]]] as [number, number][]), ...OVER.map((p): [number, number] => [p[0], p[2]]), [-161, HOUSE.z], [ROOF.west - 1, HOUSE.z]], go = hand(who, seed * 10 + n, route)
      let [up, at] = [false, s.ride.at as V3]
      for (let i = 0; i < 60 * 40 && !done; i++) {
        step(w, s, go(s))
        const y = s.fall?.him.at[1] ?? s.ride.at[1]
        if (y > 27) { up = true; if (!s.fall && (s.ride as Wheel).air < 2) at = s.ride.at }
        if ((s.cast['bell.hens'] as { rang: number } | undefined)?.rang) { done = true; rang++; times.push(i / 60); tries.push(n) } else if (up && y < 24) { off.push(at.map((v) => f(v, 0)).join(',')); break }
      }
    }
  }
  console.log(`${who.padEnd(9)} rings ${rang} of ${seeds}   after ${f(mean(times))} s, at the ${f(mean(tries))}. try   falls off at ${off.slice(0, 9).join('  ')}`)
}
