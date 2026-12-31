// tsx src/streamer/world/ride/thumb.check.ts [feel] [stranger] [let] [mouths] [v]: does he go where the thumb points? All of them without a word.
//   feel      on a bare field, by how many pixels the thumb is aside and how fast he is: ticks from the press to the first degree; degrees after half a second and after one; how fast and how tightly he turns then;
//             and from one side to the other, let go, and taken back to 8 pixels.
//   stranger  the three minutes a stranger played with a real thumb on an upright phone (2026-12-31, their moves tick by tick), six times: degrees he turned the way the thumb was aside, and the other way.
//   let       on the roads: a key tapped or held and let go, W held on: how far is he three seconds later from the way he was given?
//   mouths    before a tunnel, a gate, a ramp: somebody whose thumb goes to where he sees it, every half second and never quite right, and who begins early or late: how often is he in at once?
// In up to four processes, for all of it takes a minute.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { thumbed } from '../../cheese/hands'
import { begun, tick } from '../../cheese/run'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { TOYS } from '../isle/toys.list'
import { buildNow } from '../land/build'
import { GATES } from '../places/ring/gates'
import { trackAt, TUNNEL } from '../places/rally/line'
import { along, whereOn } from '../places/ring/road'
import { create, step } from '.'
import { diceOf } from './dice'
import { park } from './park'
import { roadAt } from './pull'
import { wrap } from './tuning'
import type { Input, State, V3, Wheel, World } from '../types'

const args = process.argv.slice(2), part = args.find((a) => a.startsWith('part='))?.slice(5), asked = args.filter((a) => !a.startsWith('part='))
const loud = asked.includes('v'), does = (what: string): boolean => !asked.some((a) => a !== 'v') || asked.includes(what)
const DEG = 180 / Math.PI, REACH = 58, UP = 52
const mean = (all: readonly number[]): number => all.reduce((n, v) => n + v, 0) / Math.max(1, all.length)
/** The thumb so many pixels aside, and pushed forward as far as people do. */
const at = (px: number, up = UP): Input => thumbed(px, -up)

// ---- on a bare field

function feel(): void {
  const w = buildNow({ ...park, id: 'bare', half: 300, sea: null, land: () => 0, paint: () => ({ floor: 'plate' }), places: [], roads: [], waters: [], build: undefined, start: { at: [0, 0, 0], yaw: 0 } })
  const rides = (v: number): State => {
    const s = create(w, { seed: 1, ride: 'wheel' })
    s.saves = 99
    ;(s.ride as Wheel).v = v
    for (let i = 0; i < 60; i++) goes(s, 0, v)
    return s
  }
  const goes = (s: State, px: number, v: number): void => { (s.ride as Wheel).v = v; step(w, s, at(px)) }
  /** Degrees to the right since then. */
  const since = (s: State, yaw: number): number => -wrap(s.ride.yaw - yaw) * DEG
  console.log('\nfeel: thumb    speed   first degree   after 0.5 s   after 1 s   then            leans   to the other side: nose goes there, a degree of it   let go: goes on   back to 8 px: in half a second')
  for (const px of [4, 8, 15, 30, 58]) for (const v of [3, 5, 8, 12]) {
    const s = rides(v), yaw = s.ride.yaw
    let [first, half, one] = [0, 0, 0]
    for (let i = 1; i <= 60; i++) {
      goes(s, px, v)
      const d = since(s, yaw)
      if (!first && d >= 1) first = i
      if (i === 30) half = d
      one = d
    }
    const over = structuredClone(s), lets = structuredClone(s), less = structuredClone(s)
    let was = s.ride.yaw
    for (let i = 0; i < 60 && !s.fall; i++) { was = s.ride.yaw; goes(s, px, v) }
    const fast = since(s, was) * 60, lean = (s.ride as Wheel).lean * DEG
    let [turned, there, most] = [0, 0, -Infinity]
    for (let i = 1, last = over.ride.yaw; i <= 120 && !there; i++) {
      goes(over, -px, v)
      const d = since(over, last) * 60
      last = over.ride.yaw
      if (!turned && d < 0) turned = i
      most = Math.max(most, since(over, yaw))
      if (turned && since(over, yaw) < most - 1) there = i
    }
    const left = lets.ride.yaw
    for (let i = 0; i < 90; i++) goes(lets, 0, v)
    const back = less.ride.yaw
    for (let i = 0; i < 30; i++) goes(less, 8, v)
    const ms = (n: number): string => (n ? `${Math.round((n * 1000) / 60)} ms` : 'never')
    console.log(`      ${String(px).padStart(2)} px   ${String(v).padStart(4)} m/s ${ms(first).padStart(10)} ${half.toFixed(1).padStart(12)} ${one.toFixed(1).padStart(12)}   ${`${fast.toFixed(0)}/s, ${((v / Math.max(0.1, fast)) * DEG).toFixed(1)} m`.padEnd(16)}${lean.toFixed(0).padStart(3)}${ms(turned).padStart(26)}${ms(there).padStart(22)}${since(lets, left).toFixed(1).padStart(20)}${since(less, back).toFixed(1).padStart(20)}${s.fall ? '  FELL' : ''}`)
  }
}

// ---- the stranger's thumb

/** When it was where on the glass; without a place it was lifted. And when the other one held the jump. */
const LEFT: readonly (readonly [tick: number, x?: number, y?: number])[] = [
  [120, 89, 702], [126, 89, 650], [383, 104, 654], [423, 94, 650], [483, 89, 650], [594, 97, 651], [634, 89, 650], [669, 95, 650], [704, 101, 652], [744, 95, 650], [814, 101, 652], [854, 92, 650], [884, 93, 650],
  [984, 108, 656], [1014, 97, 651], [1124, 101, 652], [1164, 92, 650], [1194, 80, 651], [1229, 87, 650], [1494, 97, 651], [1524, 89, 650], [1594, 58, 662], [1669, 40, 686], [1749, 38, 706], [1829, 80, 752], [1909],
  [2009, 89, 702], [2013, 89, 650], [2113, 92, 650], [2323, 94, 650], [2358, 89, 650], [2428, 76, 652], [2463, 87, 650], [2533, 103, 653], [2563, 95, 650], [2633, 102, 653], [2668, 97, 651], [2733, 101, 652],
  [2763, 95, 650], [2833, 94, 650], [3073, 97, 651], [3143, 98, 651], [3178, 95, 650], [3248, 92, 650], [3353, 98, 651], [3388, 95, 650], [3453, 90, 650], [3565, 103, 653], [3600, 98, 651], [3680, 100, 652],
  [3841, 96, 650], [3921, 90, 650], [4041, 97, 651], [4081, 94, 650], [4161, 66, 657], [4236, 82, 651], [4276, 86, 650], [4356, 56, 664], [4436, 75, 652], [4476, 74, 652], [4516, 84, 650], [4596, 44, 676],
  [4716, 89, 650], [4836, 92, 650], [4956, 93, 650], [5076, 89, 650], [5556, 88, 650], [5676, 90, 650], [5796, 94, 650], [5901, 106, 655], [5936, 100, 652], [6241, 142, 690], [6351, 89, 650], [6591, 94, 650],
  [6711, 92, 650], [6831, 98, 651], [6951, 96, 650], [7191, 108, 650], [7311, 94, 648], [7551, 104, 650], [7671, 98, 648], [8141, 62, 664], [8261, 134, 668], [8381, 64, 660], [8411, 92, 646], [8481, 72, 654],
  [8601, 116, 652], [8631, 98, 646], [8711, 102, 648], [8831, 50, 672], [8871, 86, 646], [8951, 92, 646], [9071, 60, 664], [9111, 92, 646], [9191, 84, 646], [9311, 88, 645], [9431, 60, 664], [9551, 66, 656],
  [9711, 104, 648], [9911, 114, 652], [9951, 98, 646], [10031, 130, 664], [10071, 104, 648], [10151, 120, 656], [10191, 104, 648], [10271, 84, 646], [10351, 120, 656], [10391, 60, 664], [10431, 88, 646],
  [10511, 40, 692], [10591, 70, 652], [10631, 144, 688], [10711, 130, 664], [10751, 58, 662],
]
const JUMPS = [[884, 924], [2833, 2875], [2943, 2983], [3453, 3495], [5756, 6006], [7791, 7831]] as const
const END = 10800
/** So near the middle a thumb means straight on. */
const STILL = 3

/** Where the thumb is from the middle of its stick, which comes along with one that goes too far (cheese/hands.ts `push`). */
function thumb(): (tick: number) => { dx: number; dy: number } | null {
  let [next, base]: [number, { x: number; y: number } | null] = [0, null]
  let now: { dx: number; dy: number } | null = null
  return (tick) => {
    for (; LEFT[next] && LEFT[next]![0] <= tick; next++) {
      const [, x, y] = LEFT[next]!
      if (x === undefined || y === undefined) { base = now = null; continue }
      base ??= { x, y }
      const far = Math.hypot(x - base.x, y - base.y), k = far > REACH ? 1 - REACH / far : 0
      base = { x: base.x + (x - base.x) * k, y: base.y + (y - base.y) * k }
      now = { dx: x - base.x, dy: y - base.y }
    }
    return now
  }
}

const KINDS = [[STILL, 10], [10, 20], [20, 99]] as const, TIMES = 6
interface Told { sums: { to: number; off: number; ticks: number; bad: number }[]; falls: number; nobody: number; places: Record<string, number> }
/** He plays it, each time a little later: it takes him somewhere else each time. */
function stranger(w: World, k: number): Told {
  const out: Told = { sums: KINDS.map(() => ({ to: 0, off: 0, ticks: 0, bad: 0 })), falls: 0, nobody: 0, places: {} }
  const s = begun(w, 0), late = k * 7, his = thumb()
  for (let i = 0; i < END + late; i++) {
    const t = i - late, on = his(t), keys: Input = on ? thumbed(on.dx, on.dy) : {}
    const yaw = s.ride.yaw, before = s.ride.at
    tick(w, s, { ...keys, jump: JUMPS.some(([a, b]) => t >= a && t < b) })
    if (s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')) out.falls++
    const r = s.ride as Wheel
    // What turns him while he falls, hangs, or is in somebody's hands is not the steering; and whoever is set down somewhere else has not turned.
    if (!on || on.dy > -5 || s.fall || s.held || s.rail || s.hang || r.air || Math.hypot(r.at[0] - before[0], r.at[2] - before[2]) > 1) continue
    const by = -wrap(r.yaw - yaw) * DEG, aside = Math.abs(on.dx), sum = out.sums[KINDS.findIndex(([a, b]) => aside >= a && aside < b)]
    if (!sum) { out.nobody += Math.abs(by); continue }
    sum.ticks++
    if (by * on.dx >= 0) { sum.to += Math.abs(by); continue }
    sum.off += Math.abs(by)
    if (Math.abs(by) < 0.05) continue
    sum.bad++
    const where = `${s.place ?? 'ring'}${Math.abs(r.nudge) > 0.2 ? ' (a wall)' : ''}`
    out.places[where] = (out.places[where] ?? 0) + Math.abs(by)
  }
  return out
}
function strangers(all: readonly Told[]): void {
  const n = all.length, of = (f: (t: Told) => number): number => all.reduce((sum, t) => sum + f(t), 0)
  console.log(`\nstranger: three minutes with a stranger's thumb, on average of ${n} (${(of((t) => t.falls) / n).toFixed(1)} falls)`)
  for (const [i, [a, b]] of KINDS.entries()) {
    const ticks = of((t) => t.sums[i]!.ticks)
    console.log(`      ${`${a} to ${b === 99 ? 'all' : b} px aside`.padEnd(18)} ${(ticks / n / 60).toFixed(0).padStart(4)} s   ${(of((t) => t.sums[i]!.to) / n).toFixed(0).padStart(5)} degrees with it  ${(of((t) => t.sums[i]!.off) / n).toFixed(0).padStart(5)} against it   ${((of((t) => t.sums[i]!.bad) / Math.max(1, ticks)) * 100).toFixed(0).padStart(3)} % of the time against it`)
  }
  const every = (f: (s: Told['sums'][number]) => number): string => (of((t) => t.sums.reduce((m, s) => m + f(s), 0)) / n).toFixed(0).padStart(5)
  console.log(`      all of it                  ${every((s) => s.to)} degrees with it  ${every((s) => s.off)} against it; ${(of((t) => t.nobody) / n).toFixed(0)} with the thumb straight`)
  const places: Record<string, number> = {}
  for (const t of all) for (const [p, d] of Object.entries(t.places)) places[p] = (places[p] ?? 0) + d
  if (loud) console.log(`      against it by place: ${Object.entries(places).sort((a, b) => b[1] - a[1]).map(([p, d]) => `${p} ${(d / n).toFixed(0)}`).join(', ')}`)
}

// ---- let go

/** He stands there on his cheese and has some speed; the island is as at the beginning. */
function put(w: World, p: V3, yaw: number, v: number, seed: number): State {
  const s = create(w, { ride: 'wheel', seed, at: { at: p, yaw } })
  s.game = bigCheese.begin(s, w, 0)
  s.saves = 99
  // Not in his first minutes any more, or the arrow has him.
  s.tick = 60 * 60 * 3
  ;(s.ride as Wheel).v = v
  return s
}
const floor = (w: World, x: number, z: number, from = 60): V3 | null => { const g = w.solid.under(x, from, z); return g && [x, g.y, z] }

const LETS = [['a tap of a key, 0.08 s', 5, { drive: 1, lean: 1 }], ['a tap of a key, 0.13 s', 8, { drive: 1, lean: 1 }], ['a key for 0.4 s', 25, { drive: 1, lean: 1 }], ['8 px for a second', 60, at(8)], ['15 px for a second', 60, at(15)]] as const
function letGo(w: World, k: number): string {
  const [name, ticks, input] = LETS[k]!, [given, kept, off]: [number[], number[], number[]] = [[], [], []]
  for (let i = 0; i < 28; i++) {
    const p = along(20 + i * 37), side = i % 2 ? 1 : -1, o = floor(w, p.x, p.z)
    if (!o) continue
    const s = put(w, o, p.yaw + (i % 4 > 1 ? Math.PI : 0), 8, i)
    for (let t = 0; t < 40; t++) step(w, s, { drive: 1 })
    const was = s.ride.yaw
    for (let t = 0; t < ticks; t++) step(w, s, { ...input, lean: (input.lean ?? 0) * side })
    for (let t = 0; t < 20; t++) step(w, s, { drive: 1 })
    const turned = -wrap(s.ride.yaw - was) * side * DEG
    let bumped = false
    for (let t = 0; t < 160 && !bumped; t++) { step(w, s, { drive: 1 }); bumped = !!(s.fall || s.held || s.rail || Math.abs((s.ride as Wheel).nudge) > 0.2) }
    if (bumped) continue
    given.push(turned)
    kept.push(-wrap(s.ride.yaw - was) * side * DEG)
    off.push(roadAt(w, s.ride as Wheel) ? 0 : 1)
  }
  return `      ${name.padEnd(24)} turned him ${mean(given).toFixed(0).padStart(3)} degrees; ${mean(kept).toFixed(0).padStart(4)} are left of them; off the road ${(mean(off) * 100).toFixed(0).padStart(3)} %   (${given.length} times)`
}

// ---- into what stands before him

/** Somebody with a thumb: he looks every so often, puts it where he thinks, and it is there a moment later. It is never quite where he wants it. */
function person(seed: number, off: (s: State) => number): (s: State) => Input {
  const dice = diceOf(seed, 'thumb'), queue: number[] = []
  let [px, next] = [0, 0]
  return (s) => {
    if (s.tick >= next) {
      const a = off(s), wide = Math.abs(a)
      const to = wide < 0.07 ? 0 : wide < 0.22 ? 9 : wide < 0.5 ? 18 : wide < 1 ? 33 : 50
      px = Math.sign(a) * to * (0.75 + dice() * 0.5) + (dice() - 0.5) * 5
      next = s.tick + 24 + Math.round(dice() * 16)
    }
    queue.push(px)
    return at(queue.length > 12 ? queue.shift()! : 0)
  }
}

type Kind = 'tunnel' | 'gate' | 'ramp'
/** `via`: where he looks until he is near that: one sees a cone from the side, and goes to where it opens. */
interface Goal { id: string; kind: Kind; at: readonly [number, number]; via?: readonly [number, number]; from: readonly [number, number]; y?: number; in(s: State, was: V3, w: World): boolean; before?(s: State, w: World): void }
const RAMPS = ['loop', 'seesaws', 'rainbow', 'belt', 'bridge', 'billboard']
const flatAt = (s: number): readonly [number, number] => [trackAt(s).at[0], trackAt(s).at[2]]
const BEFORE: readonly [number, number] = flatAt(TUNNEL.mouth - 9)
const GOALS: readonly Goal[] = [
  ...GATES.flatMap(([id, , x, z]) => {
    const { s } = whereOn(x, z), c = along(s), yaw = Math.atan2(c.z - z, x - c.x)
    // Through between its posts, 4 m to either side.
    const across = (p: V3): number => Math.abs((p[0] - x) * Math.sin(yaw) + (p[2] - z) * Math.cos(yaw)), deep = (p: V3): number => (p[0] - x) * Math.cos(yaw) - (p[2] - z) * Math.sin(yaw)
    return ([['the road', along(s - 40)], ['the road back', along(s + 40)]] as const).map(([name, p]): Goal => ({ id: `gate ${id}, ${name}`, kind: 'gate', at: [x, z], from: [p.x, p.z], in: ({ ride: { at } }, was) => deep(was) < 0 !== deep(at) < 0 && across(at) < 4.4 }))
  }),
  ...TOYS.filter((t) => t.id === 'cone' || RAMPS.includes(t.id)).flatMap((t) => Object.entries(t.from).map(([name, from]): Goal => ({ id: `${t.id}, ${name}`, kind: t.id === 'cone' ? 'tunnel' : 'ramp', at: t.at, from, y: t.y, before: t.before, in: (s, _, w) => t.in(s, w) }))),
  // Round the bend of the track, and over the grass on either side of it: one sees the cone as large as a house, and from the side. (From the infield and from the verge tyres stand before it.)
  ...([['the bend', flatAt(118)], ['the slope', [228, 26]]] as const).map(([name, from]): Goal => { const cone = TOYS.find((t) => t.id === 'cone')!; return { id: `cone, ${name}`, kind: 'tunnel', at: cone.at, via: BEFORE, from, y: cone.y, in: (s, _, w) => cone.in(s, w) } }),
  // The board on Grandma's hill, with the ring over it.
  ...([['the hill', [-100, -280]], ['the way up', [-86, -262]]] as const).map(([name, from]): Goal => ({ id: `dive, ${name}`, kind: 'ramp', at: [-77, -286], from, in: (s) => !s.fall && s.ride.at[0] > -71 && s.ride.at[0] < -58 && Math.abs(s.ride.at[2] + 285) < 3 && s.ride.at[1] > 8 })),
]
const BEGINS = [30, 14], TRIES = 8
/** How often of how many he is in at the first go, when his thumb begins to go there at each of `BEGINS`; and how near the others came. */
interface Went { got: number[]; tried: number[]; lost: string[][] }
function mouths(w: World, g: Goal): Went {
  const out: Went = { got: [0, 0], tried: [0, 0], lost: [[], []] }, [gx, gz] = g.at
  const away = Math.hypot(g.from[0] - gx, g.from[1] - gz), far = Math.min(32, away), [x, z] = [gx + ((g.from[0] - gx) / away) * far, gz + ((g.from[1] - gz) / away) * far], o = floor(w, x, z, g.y ?? 40)
  if (o) for (const [k, begins] of BEGINS.entries()) for (let i = 0; i < TRIES; i++) {
    // He looks past it, more or less, to one side or the other.
    const s = put(w, o, Math.atan2(z - gz, gx - x) + (i % 2 ? 1 : -1) * (0.25 + (i % 4) * 0.14), 7, i * 7 + 3)
    g.before?.(s, w)
    let [near, is, on, fell, there] = [Infinity, false, false, false, !g.via]
    const off = (s: State): number => { const [x, z] = there ? g.at : g.via!; return -wrap(Math.atan2(s.ride.at[2] - z, x - s.ride.at[0]) - s.ride.yaw) }, hand = person(i, off), start = s.tick
    while (s.tick - start < 60 * 10) {
      const was = s.ride.at, d = Math.hypot(was[0] - gx, was[2] - gz)
      there ||= Math.hypot(was[0] - g.via![0], was[2] - g.via![1]) < 6
      // Whoever looks far past it is never so near: then after as long as it would take him.
      on ||= d < begins || (s.tick - start) * 7 > (far - begins) * 60
      // Right before it he looks through it, and no longer at it.
      const now = bigCheese.input!(s.game as Rules, s, w, on && d > 4 && Math.abs(off(s)) < 2 ? hand(s) : at(0))
      step(w, s, now)
      bigCheese.step(s.game as Rules, s, w, now)
      if ((is = g.in(s, was, w))) break
      near = Math.min(near, d)
      fell ||= !!s.fall
      // Past it: he has had his go.
      if (d > near + 18 && !s.held && !s.rail) break
    }
    out.tried[k]!++
    if (is) out.got[k]!++
    else out.lost[k]!.push(`${i}: ${near.toFixed(1)} m${s.fall ? ` fell ${s.fall.kind}` : ''}${s.held ? ` held ${s.held}` : ''}${s.rail ? ` ${s.rail.id}` : ''}${fell && !s.fall ? ' had fallen' : ''}${s.tick - start >= 60 * 10 ? ' too long' : ''}`)
  }
  return out
}
function allMouths(all: readonly Went[]): void {
  console.log('\nmouths: how often he is in at the first go, of a hundred, when the thumb begins to go there at 30 m, and at 14 m')
  const share = (went: readonly Went[], k: number): string => String(Math.round((went.reduce((n, t) => n + t.got[k]!, 0) / Math.max(1, went.reduce((n, t) => n + t.tried[k]!, 0))) * 100)).padStart(5)
  for (const [i, g] of GOALS.entries()) console.log(`      ${g.id.padEnd(28)}${BEGINS.map((_, k) => `${share([all[i]!], k)}${loud && all[i]!.lost[k]!.length ? ` (${all[i]!.lost[k]!.slice(0, 4).join(', ')})` : ''}`).join('')}`)
  for (const kind of ['tunnel', 'gate', 'ramp'] as const) console.log(`   all ${`${kind}s`.padEnd(27)}${BEGINS.map((_, k) => share(all.filter((_, i) => GOALS[i]!.kind === kind), k)).join('')}`)
}

// ---- who does it

const JOBS = [...(does('stranger') ? Array.from({ length: TIMES }, (_, k) => ['stranger', k] as const) : []), ...(does('let') ? LETS.map((_, k) => ['let', k] as const) : []), ...(does('mouths') ? GOALS.map((_, k) => ['mouths', k] as const) : [])]
const HELPERS = Math.max(1, Math.min(Number(process.env.HELPERS ?? 4), availableParallelism() - 2, JOBS.length))
if (part !== undefined) {
  const w = buildNow(bigCheese.map)
  for (const [i, [what, k]] of JOBS.entries()) if (i % HELPERS === Number(part)) {
    // Whoever started them is gone: so are they.
    if (process.ppid === 1) process.exit(1)
    console.log(JSON.stringify([i, what === 'stranger' ? stranger(w, k) : what === 'let' ? letGo(w, k) : mouths(w, GOALS[k]!)]))
  }
} else {
  if (does('feel')) feel()
  const done: unknown[] = []
  if (JOBS.length) await Promise.all(Array.from({ length: HELPERS }, (_, k) => new Promise<void>((go, no) => {
    const one = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...asked, `part=${k}`], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    one.stdout.on('data', (d: Buffer) => { text += String(d) })
    one.on('close', (code) => {
      for (const line of text.split('\n')) if (line) { const [i, is] = JSON.parse(line) as [number, unknown]; done[i] = is }
      code ? no(new Error(`part ${k} ended with ${code}`)) : go()
    })
  })))
  const of = <T>(what: string): T[] => JOBS.flatMap(([is], i) => (is === what ? [done[i] as T] : []))
  if (does('stranger')) strangers(of<Told>('stranger'))
  if (does('let')) console.log(['\nlet: on the ring road, W held all the time; three seconds after he let go', ...of<string>('let')].join('\n'))
  if (does('mouths')) allMouths(of<Went>('mouths'))
}
