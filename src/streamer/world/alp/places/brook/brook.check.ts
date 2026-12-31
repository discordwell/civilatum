// tsx src/streamer/world/alp/places/brook/brook.check.ts [what,...] [tries]: does one get there, with three hands: a beginner's, an average one's, a good one's? `mill`: from the path down the channel, up in the wheel, over the roof to the bell.
// `fall`: along the ledge behind the water to its bell. `stones`, `trunk`, `bridge`, `lower`: over the brook. `leaf`: down the pools. `wet`: whoever has fallen in, in every pool: how long until he stands on the gravel.
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { wrap } from '../../../ride/tuning'
import type { Input, State, V3, Wheel } from '../../../types'
import { BELLS, type BellMe } from '../../bells'
import { brook, LONG, middle } from '../../stream'
import { BRIDGES, TRUNK } from './bridges'
import { leafAt } from './leaf'
import { LEDGE, onLedge } from './rocks'
import { STONES } from './stones'
import { onMill } from './works'

const f = (v: number): string => v.toFixed(1)
/** Seconds until he does something about what he sees, how far off he lets it get, how long he holds a key at least, and how fast he dares to go where it is narrow. */
const HANDS = { beginner: { late: 0.36, dead: 0.22, holds: 0.2, dares: 3.4 }, average: { late: 0.24, dead: 0.13, holds: 0.12, dares: 4.6 }, good: { late: 0.15, dead: 0.07, holds: 0.06, dares: 6.5 } } as const
type Skill = keyof typeof HANDS
const w = buildNow(MAPS.alp!)
const [what = 'all', tries = '5'] = process.argv.slice(2), wants = (name: string): boolean => what === 'all' || what.split(',').includes(name)

interface Way { from: { at: V3; yaw: number }; points: readonly (readonly [x: number, z: number])[]; near?: number; /** Metres a second he may go at a point. */ slow?: boolean; done(s: State): boolean; keys?(s: State, k: number, said: Input): Input; /** Not on to the next point before this holds. */ first?(s: State, k: number): boolean; most?: number }
function goes(way: Way, skill: Skill, seed: number): { there: boolean; seconds: number; falls: number; at: V3 } {
  const h = HANDS[skill], s = create(w, { seed, ride: 'wheel', at: way.from }), seen: number[] = [], near = way.near ?? 1.7
  let [k, falls, was, lean, till] = [0, 0, false, 0, 0]
  while (s.tick < (way.most ?? 60) * 60) {
    const r = s.ride as Wheel, [x, , z] = r.at
    while (k < way.points.length - 1 && Math.hypot(way.points[k]![0] - x, way.points[k]![1] - z) < near && (way.first?.(s, k) ?? true)) k++
    if (k === 1 && way.first?.(s, k)) k++
    const to = way.points[k]!
    seen.push(wrap(Math.atan2(z - to[1], to[0] - x) - r.yaw))
    const off = seen[Math.max(0, seen.length - 1 - Math.round(h.late * 60))]!
    if (s.tick >= till) { const key = Math.abs(r.lean) > 0.55 ? -Math.sign(r.lean) : off > h.dead ? -1 : off < -h.dead ? 1 : 0; if (key !== lean) till = s.tick + Math.round(h.holds * 60); lean = key }
    const said: Input = { drive: way.slow && r.v > h.dares ? 0 : 1, lean }
    step(w, s, way.keys?.(s, k, said) ?? said)
    if (process.env.TRACE && (s.tick % 20 === 0 || (s.fall && !was))) console.log(skill, (s.tick / 60).toFixed(1), s.ride.at.map(f).join(' '), 'v', f(r.v), 'yaw', f(r.yaw), 'lean', f(r.lean), 'k', k, 'wet', f(r.wet), s.fall?.kind ?? '', s.held ?? '', s.moments.filter((m) => m.tick > s.tick - 20 && !['thunk', 'splash', 'peep', 'plank', 'water'].includes(m.kind)).map((m) => m.kind).join())
    if (s.fall && !was) { falls++; k = Math.max(0, k - 2) }
    was = !!s.fall
    if (way.done(s)) return { there: true, seconds: s.tick / 60, falls, at: s.ride.at }
  }
  return { there: false, seconds: s.tick / 60, falls, at: s.ride.at }
}
function tell(name: string, way: Way): void {
  for (const skill of Object.keys(HANDS) as Skill[]) {
    const all = Array.from({ length: Number(tries) }, (_, i) => goes(way, skill, i + 1)), got = all.filter((a) => a.there), lost = all.find((a) => !a.there)
    console.log(`${name.padEnd(8)} ${skill.padEnd(9)} ${got.length} of ${all.length}${got.length ? `  ${f(got.reduce((n, a) => n + a.seconds, 0) / got.length)} s` : ''}  falls ${f(all.reduce((n, a) => n + a.falls, 0) / all.length)}${lost ? `  and once only as far as ${lost.at.map(f).join(' ')}` : ''}`)
  }
}
const rang = (id: string) => (s: State): boolean => ((s.cast[BELLS + id] as BellMe | undefined)?.rang ?? 0) > 0
const toMill = [onMill(0, 0, 1), onMill(0, 0, -4), onMill(0, 0, -8), onMill(0, 0, -11.4)].map(([x, , z]) => [x, z] as const)
if (wants('mill')) tell('mill', { from: w.spots['brook.pool']!, points: [[157.4, -226.4], [164, -231.2], ...toMill], near: 2.2, done: rang('mill'), most: 75, first: (s, k) => k !== 1 || !!s.rail,
  // Once he has been thrown off the wheel he steers for the ridge; before that he holds W and nothing else.
  keys: (s, k, said) => (s.rail || s.held ? { drive: 1 } : k < 2 ? said : { ...said, drive: (s.ride as Wheel).v > 4.5 ? 0 : 1 }) })
if (wants('fall')) tell('fall', { from: w.spots['brook.ledge']!, points: [180, 188, 196, 204, 212, 220, 230, 240, 250, 260, 268, 272].map((a) => { const [x, , z] = onLedge(a); return [x, z] as const }), slow: true, near: 1.6, done: rang('fall') })
if (wants('through')) tell('through', { from: w.spots['brook.ledge']!, points: Array.from({ length: 24 }, (_, i) => { const [x, , z] = onLedge(LEDGE.from + 4 + ((LEDGE.to - LEDGE.from) * i) / 23); return [x, z] as const }), slow: true, near: 1.6, done: (s) => s.ride.at[0] > 199 && s.ride.at[2] > -240 })
const flat = STONES.filter((q) => q.flat).map((q) => [q.x, q.z] as const)
if (wants('stones')) tell('stones', { from: w.spots['brook.stones']!, points: [...flat, [195, -169.6], [199, -167.5]], near: 1.3, slow: true, done: (s) => s.ride.at[0] > 196.5, most: 45,
  // Space at the edge of each: he lets go of it where the stone ends.
  keys: (s, k, said) => { const r = s.ride as Wheel, b = brook(r.at[0], r.at[2]), from = flat[k - 1], out = from ? Math.hypot(r.at[0] - from[0], r.at[2] - from[1]) : 9; return { ...said, jump: k > 0 && b.d < b.wide + 1 && !r.air && out < 1.1 && r.wet < 0.2 } } })
for (const b of BRIDGES) if (wants(b.id === 'brook.bridge' ? 'bridge' : 'lower')) { const l = Math.hypot(b.b[0] - b.a[0], b.b[2] - b.a[2]), [x, z] = [(b.b[0] - b.a[0]) / l, (b.b[2] - b.a[2]) / l]; tell(b.id.slice(6), { from: { at: [b.a[0] - x * 7, w.solid.under(b.a[0] - x * 7, 60, b.a[2] - z * 7)!.y, b.a[2] - z * 7], yaw: Math.atan2(-z, x) }, points: [[b.a[0], b.a[2]], [b.b[0], b.b[2]], [b.b[0] + x * 4, b.b[2] + z * 4]], done: (s) => (s.ride.at[0] - b.b[0]) * x + (s.ride.at[2] - b.b[2]) * z > 1, most: 20 }) }
if (wants('trunk')) { const [a, b] = [TRUNK[0]!, TRUNK[1]!], yaw = Math.atan2(a[2] - b[2], b[0] - a[0]); tell('trunk', { from: { at: [a[0] - Math.cos(yaw) * 6, w.solid.under(a[0] - Math.cos(yaw) * 6, 80, a[2] + Math.sin(yaw) * 6)!.y, a[2] + Math.sin(yaw) * 6], yaw }, points: [...TRUNK.map(([x, , z]) => [x, z] as const), [217, -147]], slow: true, near: 2, done: (s) => s.ride.at[0] > 213 && s.ride.at[1] > 66, most: 45 }) }
if (wants('leaf')) { const [x, y, z] = leafAt(); tell('leaf', { from: { at: [x - 9, w.solid.under(x - 9, y + 8, z + 3)!.y, z + 3], yaw: 0.3 }, points: [[x, z]], near: 0.1, keys: (s, _k, said) => (s.held ? { drive: 1 } : said), done: (s) => s.moments.some((m) => m.kind === 'jump' && m.tick === s.tick) && s.ride.at[2] > 55, most: 80 }) }
if (wants('wet')) {
  // Dropped into every pool, and not touching a key; and with W alone.
  for (const drive of [0, 1]) {
    const all: { i: number; seconds: number }[] = []
    for (let i = 22; i < LONG[1] - 14; i += 11) {
      const m = middle(1, i), s = create(w, { seed: i, ride: 'wheel', at: { at: [m.x, m.y + 1, m.z], yaw: i } })
      let dry = 0
      while (s.tick < 1500 && dry < 20) { step(w, s, { drive }); const r = s.ride as Wheel; dry = !s.fall && r.wet < 0.4 && !r.air ? dry + 1 : 0 }
      all.push({ i, seconds: s.tick / 60 })
    }
    const slow = all.filter((a) => a.seconds > 6)
    console.log(`wet, ${drive ? 'W' : 'hands off'}: ${all.length} pools, out in ${f(all.reduce((n, a) => n + a.seconds, 0) / all.length)} s, at most ${f(Math.max(...all.map((a) => a.seconds)))}${slow.length ? `; longer than six: metre ${slow.map((a) => `${a.i} (${f(a.seconds)})`).join(', ')}` : ''}`)
  }
}
