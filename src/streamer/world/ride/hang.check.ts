// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/hang.check.ts [who] [minutes] [seed] [list]
// Somebody rides about the island for so many minutes, from one way to the next (a beginner, an average or a good one, `busy` as in people.ts; or `W`, who holds nothing but that):
// how often he falls, how often there was an edge beside him, how often he hung from it by his paws, and what became of it. `list`: where.
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
import type { Input, State } from '../types'
import { create, step } from './engine'
import { HANG, ledge } from './hang'
import { person, type Person, type Who } from './people'
import { newWheel } from './state'

const [who = 'average', minutes = '20', seed0 = '1', list] = process.argv.slice(2)
const w = buildNow(MAPS.island!)
const ways = Object.values(w.ways).filter((y) => y.points.every((p) => p[1] > -5 && p[1] < 200) && y.points.length > 3 && !y.id.startsWith('under'))
const s: State = create(w, { seed: Number(seed0), ride: 'wheel' })
s.saves = who === 'beginner' ? 0 : 99
let n = Number(seed0) * 7919
const dice = (): number => { n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff; return n / 0x7fffffff }
let hand: Person | null = null
let till = 0
const out = { falls: 0, edges: 0, hangs: 0, hauled: 0, slipped: 0 }
const times: number[] = []
const took: number[] = []
const kinds: Record<string, number> = {}
const on = new Map<string, number>()
let at = ''
function sets(): void {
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
  const key: Input = who === 'W' ? { drive: 1 } : hand!(s)
  step(w, s, key)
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
    const deep = s.fall.kind === 'drop' || (s.fall.kind === 'tip' && !!ledge(w, s.fall.from.at, 2.6))
    if (deep) out.edges++
    if (list && deep) console.log(`${s.fall.kind.padEnd(5)} ${at.padEnd(16)} ${s.fall.from.at.map((x) => x.toFixed(1)).join(', ')}`)
  }
  ;[fell, hung] = [!!s.fall, !!s.hang]
}
const gaps = times.slice(1).map((t, i) => (t - times[i]!) / 60)
const all = out.edges + out.hangs
console.log(`${who.padEnd(14)} ${minutes} min, seed ${seed0}: fell ${out.falls + out.hangs} times (${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(', ')}), an edge there ${all} times; hung ${out.hangs} (${all ? Math.round((out.hangs / all) * 100) : 0} percent), `
  + `up again ${out.hauled}, slipped ${out.slipped}; ${took.length ? `${(took.reduce((a, b) => a + b, 0) / took.length).toFixed(2)} s each` : ''}; never sooner than ${gaps.length ? Math.min(...gaps).toFixed(0) : '-'} s (at least ${HANG.rests / 60}); ${[...on].map(([k, v]) => `${k} ${v}`).join(' ')}`)
