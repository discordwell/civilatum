// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/hang.check.ts [who] [minutes] [seed] [list]
// Somebody rides about the island for so many minutes, from one way to the next (a beginner, an average or a good one, `busy` as in people.ts; `stray`, an average one who goes wherever he has not been and climbs on everything; or `W`, who holds nothing but that):
// how often he falls, how often he went over an edge from which he could hang, how often he did, and what became of it. `list`: where.
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
import type { Input, State } from '../types'
import { create, step } from './engine'
import { HANG } from './hang'
import { person, type Person, type Who } from './people'
import { newWheel } from './state'

const [who = 'average', minutes = '20', seed0 = '1', list] = process.argv.slice(2)
const w = buildNow(MAPS.island!)
const ways = Object.values(w.ways).filter((y) => y.points.every((p) => p[1] > -5 && p[1] < 200) && y.points.length > 3 && !y.id.startsWith('under'))
let s: State = create(w, { seed: Number(seed0), ride: 'wheel' })
s.saves = who === 'beginner' ? 0 : 99
let n = Number(seed0) * 7919
const dice = (): number => { n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff; return n / 0x7fffffff }
let hand: Person | null = null
let till = 0
const out = { falls: 0, could: 0, hangs: 0, hauled: 0, slipped: 0 }
const times: number[] = []
const took: number[] = []
const kinds: Record<string, number> = {}
const on = new Map<string, number>()
let at = ''
/** Somebody who has seen something over there, high up if he can: roofs, piers, walls of brick. */
function strays(): void {
  const spots = Object.entries(w.spots).filter(([k, v]) => !k.startsWith('under') && v.at[1] < 90 && v.at[1] > -1)
  const [id, spot] = spots[Math.floor(dice() * spots.length)]!
  s.ride = newWheel({ at: [spot.at[0], spot.at[1] + 0.4, spot.at[2]], yaw: spot.yaw })
  Object.assign(s, { fall: null, rail: null, held: null, hang: null })
  const points: [number, number][] = []
  let [x, z] = [spot.at[0], spot.at[2]]
  for (let i = 0; i < 12; i++) {
    let best: [number, number] | null = null, high = -99
    for (let k = 0; k < 6; k++) {
      const [a, d] = [dice() * 6.283, 8 + dice() * 16]
      const to: [number, number] = [x + Math.cos(a) * d, z + Math.sin(a) * d], y = w.solid.under(to[0], 90, to[1])?.y ?? -99
      if (y > high) [best, high] = [to, y]
    }
    points.push((best ?? [x, z]))
    ;[x, z] = points.at(-1)!
  }
  hand = person('average', Math.floor(dice() * 1e6), { points, leaps: [], loop: false })
  till = s.tick + 40 * 60
  at = id
}
function sets(): void {
  if (who === 'stray') return strays()
  const way = ways[Math.floor(dice() * ways.length)]!
  const every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / 60)) === 0 || i === way.points.length - 1)
  const [a, b] = [every[0]!, every[1]!]
  s.ride = newWheel({ at: [a[0], a[1] + 0.4, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) })
  Object.assign(s, { fall: null, rail: null, held: null, hang: null })
  hand = person((who === 'W' ? 'average' : who.replace('busy ', '')) as Who, Math.floor(dice() * 1e6), { points: every.map((p) => [p[0], p[2]] as const), leaps: [], loop: false }, who.startsWith('busy') ? 'keeps' : false)
  till = s.tick + 75 * 60
  at = way.id
}
sets()
let [fell, hung] = [false, false]
let begun = 0
for (let i = 0; i < Number(minutes) * 3600; i++) {
  if (!s.fall && !s.hang && !s.held && (s.tick > till || hand!.laps > 0)) sets()
  // The gate on top of the Heap takes him into the climb and does not give him back: he begins anew somewhere else.
  else if (s.tick > till + 600 || s.held === 'heap.gate') {
    s = Object.assign(create(w, { seed: Number(seed0) + s.tick, ride: 'wheel' }), { tick: s.tick, saves: s.saves, hung: s.hung })
    sets()
    fell = hung = false
  }
  const key: Input = who === 'W' ? { drive: 1 } : hand!(s)
  step(w, s, key)
  if (s.ride.kind === 'wheel' && s.ride.passed === s.tick) out.could++
  if (s.hang && !hung) {
    out.hangs++
    begun = s.tick
    times.push(s.tick)
    on.set(at, (on.get(at) ?? 0) + 1)
    if (list) console.log(`hang  ${at.padEnd(16)} ${s.hang.edge.map((x) => x.toFixed(1)).join(', ')}  out ${s.hang.out.map((x) => x.toFixed(2)).join(', ')}  ${s.hang.deep > 900 ? 'nothing' : s.hang.deep.toFixed(1) + ' m'} deep, tick ${s.tick}`)
  }
  if (hung && !s.hang) (s.fall ? out.slipped++ : out.hauled++), took.push((s.tick - begun) / 60)
  if (s.fall && !fell && !hung) {
    out.falls++
    kinds[s.fall.kind] = (kinds[s.fall.kind] ?? 0) + 1
  }
  ;[fell, hung] = [!!s.fall, !!s.hang]
}
const gaps = times.slice(1).map((t, i) => (t - times[i]!) / 60)
console.log(`${who.padEnd(14)} ${minutes} min, seed ${seed0}: fell ${out.falls + out.hangs} times (${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(', ')}), went over an edge from which he could hang, half a minute or more after the last time, ${out.could} times; hung ${out.hangs}, `
  + `up again ${out.hauled}, slipped ${out.slipped}; ${took.length ? `${(took.reduce((a, b) => a + b, 0) / took.length).toFixed(2)} s each` : ''}; never sooner than ${gaps.length ? Math.min(...gaps).toFixed(0) : '-'} s (at least ${HANG.rests / 60}); ${[...on].map(([k, v]) => `${k} ${v}`).join(' ')}`)
