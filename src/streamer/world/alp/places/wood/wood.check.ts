// tsx src/streamer/world/alp/places/wood/wood.check.ts [what,...] [tries]: does one get there, with three hands: a beginner's, an average one's, a good one's? `ride`: up from the fork of the path to the wall, over the stack, down through the
// sawdust and out of the log again. `larch`: out along it to the bell, and what comes after: thrown, caught, down in the moss. `in`: the path through the wood from one end to the other. `W`: the ride by whoever holds W and does nothing else.
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { wrap } from '../../../ride/tuning'
import type { Input, State, V3, Wheel } from '../../../types'
import { BELLS, type BellMe } from '../../bells'
import { LARCH } from './larch'
import { LOG } from './plan'
import { webOf } from './web'

const f = (v: number): string => v.toFixed(1)
/** Seconds until he does something about what he sees, how far off he lets it get, how long he holds a key at least. */
const HANDS = { beginner: { late: 0.36, dead: 0.22, holds: 0.2 }, average: { late: 0.24, dead: 0.13, holds: 0.12 }, good: { late: 0.15, dead: 0.07, holds: 0.06 } } as const
type Skill = keyof typeof HANDS
const w = buildNow(MAPS.alp!)
const [what = 'all', tries = '5'] = process.argv.slice(2), wants = (name: string): boolean => what === 'all' || what.split(',').includes(name)
type Point = readonly [x: number, z: number]
interface Way { from: { at: V3; yaw: number }; points: readonly Point[]; done(s: State): boolean; most: number; alone?: boolean }
const on = (x: number, z: number, yaw: number): Way['from'] => ({ at: [x, w.solid.under(x, 140, z)!.y, z], yaw })
function goes(way: Way, skill: Skill, seed: number): { there: boolean; seconds: number; falls: number; at: V3 } {
  const h = HANDS[skill], s = create(w, { seed, ride: 'wheel', at: way.from }), seen: number[] = []
  let [k, falls, was, lean, till] = [0, 0, false, 0, 0]
  while (s.tick < way.most * 60) {
    const r = s.ride as Wheel, [x, , z] = r.at
    while (k < way.points.length - 1 && Math.hypot(way.points[k]![0] - x, way.points[k]![1] - z) < 5.5) k++
    const to = way.points[k]!
    seen.push(wrap(Math.atan2(z - to[1], to[0] - x) - r.yaw))
    const off = seen[Math.max(0, seen.length - 1 - Math.round(h.late * 60))]!
    if (s.tick >= till) { const key = s.rail || s.held || way.alone ? 0 : Math.abs(r.lean) > 0.55 ? -Math.sign(r.lean) : off > h.dead ? -1 : off < -h.dead ? 1 : 0; if (key !== lean) till = s.tick + Math.round(h.holds * 60); lean = key }
    step(w, s, { drive: 1, lean } satisfies Input)
    if (process.env.TRACE && s.tick % 30 === 0) console.log(skill, f(s.tick / 60), s.ride.at.map(f).join(' '), 'v', f(r.v), 'k', k, s.fall?.kind ?? '', s.held ?? '', s.rail?.id ?? '')
    if (s.fall && !was) falls++
    was = !!s.fall
    if (way.done(s)) return { there: true, seconds: s.tick / 60, falls, at: s.ride.at }
  }
  return { there: false, seconds: s.tick / 60, falls, at: s.ride.at }
}
function tell(name: string, way: Way): void {
  for (const skill of (way.alone ? ['good'] : Object.keys(HANDS)) as Skill[]) {
    const all = Array.from({ length: Number(tries) }, (_, i) => goes(way, skill, i + 1)), got = all.filter((a) => a.there), lost = all.find((a) => !a.there)
    console.log(`${name.padEnd(8)} ${(way.alone ? 'W alone' : skill).padEnd(9)} ${got.length} of ${all.length}${got.length ? `  ${f(got.reduce((n, a) => n + a.seconds, 0) / got.length)} s` : ''}  falls ${f(all.reduce((n, a) => n + a.falls, 0) / all.length)}${lost ? `  lost at ${lost.at.map(f).join(' ')}` : ''}`)
  }
}
const path = (id: string): Point[] => w.ways[id]!.points.filter((_, i) => i % 4 === 0).map(([x, , z]) => [x, z] as const)
const foot: Point[] = [...path('wood.up').slice(1), ...path('wood.ramp')]
/** Out of the log, and past its mouth. */
const out = (s: State): boolean => { const [x, , z] = s.ride.at; return Math.hypot(x - LOG.to[0], z - LOG.to[1]) < 7 && z > LOG.to[1] + 1 }
const begin = on(-113.6, -184, Math.PI / 2 + 0.15)
// (The path to the wall, up to where ours leaves it, is the round's: places/alp/way.check.ts.)
if (wants('ride')) tell('ride', { from: on(-109, -238, Math.PI / 2 + 0.3), points: [...foot, [-236, -287]], done: out, most: 60 })
if (wants('W')) tell('ride', { from: begin, points: [[0, 0]], done: out, most: 90, alone: true })
if (wants('larch')) {
  let rang = false
  tell('larch', { from: on(-113.6, -196, Math.PI / 2 + 0.15), points: [...path('to-wall').filter(([, z]) => z < -196 && z > -216), [-117, -225.5]], most: 60, done: (s) => {
    rang = ((s.cast[`${BELLS}wood`] as BellMe | undefined)?.rang ?? 0) > 0
    // Rung, thrown, caught, and on his wheel again in the moss.
    return rang && !!webOf(s)?.hit && !s.held && !s.fall && !(s.ride as Wheel).air && s.cast[LARCH] !== undefined
  } })
}
if (wants('in')) { const p = path('wood.in'), end = p.at(-1)!; tell('in', { from: on(...p[1]!, Math.PI), points: p.slice(2), done: (s) => Math.hypot(s.ride.at[0] - end[0], s.ride.at[2] - end[1]) < 5, most: 60 }) }
