// node node_modules/tsx/dist/cli.mjs src/streamer/world/places/runner/runner.check.ts [seeds] [who] [first seed]
// Four hands down the road, from the foot of the belt to the ring: W alone, a beginner, somebody average, somebody good. How long, how often they fall, what they get out of it.
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import { person, type Who } from '../../ride/people'
import type { Input, State, Wheel, World } from '../../types'
import { find, HOLLOWS, LIPS, LONG, on } from './line'
import { FOOT } from './ways'

const [seeds = '20', only = '', first = '1'] = process.argv.slice(2)
const f = (x: number, n = 1): string => x.toFixed(n)
export const w = buildNow(MAPS.island!)
const mean = (l: readonly number[]): number => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN)

export interface Went { time: number; down: number; falls: string[]; saves: number; thrown: number; thunks: number; flows: number; quiet: number; tops: number; there: boolean }
/** Moments that are an answer; what is only heard all the time is none. */
const DULL = new Set(['thunk', 'rail', 'off', 'squeak', 'place'])

export function goes(world: World, seed: number, hand: (s: State) => Input, see?: (s: State, here: { s: number; u: number } | null) => void): Went {
  const s = create(world, { seed, ride: 'wheel', at: { at: [FOOT.x - Math.cos(FOOT.yaw) * 8, world.solid.under(FOOT.x, 40, FOOT.z)!.y, FOOT.z + Math.sin(FOOT.yaw) * 8], yaw: FOOT.yaw } })
  ;(s.ride as Wheel).v = 6
  s.saves = seed % 2 ? 0 : 99
  const out: Went = { time: 0, down: 0, falls: [], saves: 0, thrown: 0, thunks: 0, flows: 0, quiet: 0, tops: 0, there: false }
  let [from, last, air, answered] = [0, 0, 0, 0]
  const end = world.ways['runner.out']!.points.at(-1)!
  for (let i = 0; i < 60 * 90; i++) {
    const [fell, r] = [!!s.fall, s.ride as Wheel]
    step(world, s, hand(s))
    const here = s.rail ? null : find(r.at[0], r.at[2])
    if (!from && here && here.s < 6 && !s.rail && r.at[1] > 20) from = answered = s.tick
    see?.(s, here)
    if (!from) continue
    if (s.fall && !fell) out.falls.push(`${s.fall.kind}@${f(here?.s ?? -1, 0)}`)
    for (const m of s.moments) if (m.tick === s.tick) {
      if (m.kind === 'save') out.saves++
      if (m.kind === 'flow') out.flows++
      if (m.kind === 'thunk' && m.weight > 3 && here && LIPS.some((l) => Math.abs(l - here.s) < 3)) out.thunks++
      if (!DULL.has(m.kind) || m.weight > 3) answered = s.tick
    }
    // A bend with some lean in it, the air, and a hollow answer too.
    if (r.air || Math.abs(r.lean) > 0.25) answered = s.tick
    out.quiet = Math.max(out.quiet, (s.tick - answered) / 60)
    if (r.air > 12 && air <= 12) out.thrown++
    air = r.air
    out.tops = Math.max(out.tops, r.v)
    if (!last && here && here.s > LONG - 2) last = s.tick
    if (Math.hypot(r.at[0] - end[0], r.at[2] - end[2]) < 7) {
      out.there = true
      break
    }
  }
  out.time = (s.tick - from) / 60
  out.down = last ? (last - from) / 60 : NaN
  return out
}

const W: Input = { drive: 1 }
const out = w.ways['runner.out']!.points
const route = { points: [...Array.from({ length: Math.floor(LONG / 5) }, (_, i): readonly [number, number] => { const p = on(3 + i * 5); return [p.x, p.z] }), ...out.filter((_, i) => i > 6 && i % 3 === 0).map((p): readonly [number, number] => [p[0], p[2]]), [out.at(-1)![0], out.at(-1)![2]] as const],
  leaps: LIPS.map((l) => ({ from: [on(l).x, on(l).z] as const, to: [on(l + 12).x, on(l + 12).z] as const, need: 'held' as const })), loop: false }
export /** Somebody good, once he knows this road: he crouches into each hollow and lets go where it rises, and off each lip he kicks the cheese round. A little early or late, as people are. */
function knows(seed: number): (s: State) => Input {
  const p = person('good', seed, route), late = Array.from({ length: 6 }, (_, i) => Math.sin(seed * 7.3 + i * 2.1) * 0.55)
  let [tap, tapped] = [0, -1]
  return (s) => {
    const k = p(s), r = s.ride as Wheel, here = s.rail ? null : find(r.at[0], r.at[2])
    if (!here) return s.rail || p.at === 0 ? W : k
    const i = HOLLOWS.findIndex(([a, b]) => here.s > a - 5 && here.s < b)
    if (i >= 0 && !r.air) return { ...k, jump: here.s < HOLLOWS[i]![0] + 1.3 + late[i]! }
    const lip = LIPS.findIndex((l) => here.s > l && here.s < l + 8)
    if (r.air > 3 && lip >= 0 && tapped !== lip) [tap, tapped] = [4, lip]
    if (r.air && tap > 0) return { ...k, jump: tap-- > 1 }
    return r.air ? { ...k, jump: false } : k
  }
}
export const HANDS: Record<string, (seed: number) => (s: State) => Input> = {
  'W alone': () => () => W,
  ...Object.fromEntries((['beginner', 'average', 'good'] as Who[]).map((who) => [who, (seed: number) => {
    const p = person(who, seed, route)
    if (who === 'good') return knows(seed)
    return (s: State): Input => (s.rail || s.ride.at[1] < 8 && !find(s.ride.at[0], s.ride.at[2]) && p.at === 0 ? W : p(s))
  }])),
}
if (process.argv[1]?.endsWith('runner.check.ts')) for (const [name, hand] of Object.entries(HANDS)) {
  if (only && !name.startsWith(only)) continue
  const all = Array.from({ length: Number(seeds) }, (_, i) => goes(w, i + Number(first), hand(i + Number(first))))
  // On the road itself; what happens to him behind it, on the ring, is the ring's.
  const falls = all.map((a) => a.falls.filter((f) => !f.endsWith('@-1')).length)
  console.log(`${name.padEnd(9)} ${f(mean(all.filter((a) => a.there).map((a) => a.time)))} s to the ring (road ${f(mean(all.map((a) => a.down).filter((x) => x === x)))}), ${all.filter((a) => a.there).length} of ${all.length} there; falls on it ${falls.reduce((a, b) => a + b, 0)}, most ${Math.max(...falls)}: ${all.flatMap((a) => a.falls).join(' ')}`)
  console.log(`${''.padEnd(9)} thrown ${f(mean(all.map((a) => a.thrown)))}, saves ${f(mean(all.map((a) => a.saves)))}, thunk on a lip ${f(mean(all.map((a) => a.thunks)))} of ${LIPS.length}, good moves ${f(mean(all.map((a) => a.flows)))}, top ${f(mean(all.map((a) => a.tops)))} m/s, longest without an answer ${f(Math.max(...all.map((a) => a.quiet)))} s`)
}
