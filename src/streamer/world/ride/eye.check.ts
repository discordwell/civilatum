// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/eye.check.ts forty|framed|rides|danger|air|tower|before|falls|back|cuts [seconds, minutes or places]     SHAPE=0.46 a phone, 1.565 the window on the desk (346 x 221)
//   rides: WAY=ring,gully only these roads, WHY=1 why one does not see where he will be in two seconds
// What the eye behind him makes of the game, as numbers: whoever changes ride/eye.ts lays them beside those from before.
// forty:  the forty moments that nobody has chosen (the eight ways in, the autopilot, every four seconds): where he stands in the picture, how large, and what is behind his head.
// framed: how large he is in the picture, foot and ears, and the lines at his nose and helmet: over the forty and so many minutes of a beginner (framed.check.ts).
// rides:  three people on the island's roads: does one see where he will be in one second and in two, how fast and how evenly does the picture turn, how far does it lean.
// danger: he goes over, to either side and at three speeds, and is saved or not: how near, from which side, and whether left on the screen is still left.
// before: three roads and eight times somebody who goes wherever he likes: for how long something nearer than he covers more than an eighth of the picture, and what.
// falls:  from so many places: is he in the picture until he sits on his cheese again, and how large. back: S held: does one see where he rolls to. cuts: an eye that jumps, or comes and goes within a second.
// tower:  with none, four, seven and ten hats: is the top of them in the picture, and the foot of the cheese, in a window, on the desk and on a phone.
// air:    a tap, a jump, and off a roof: how high he is over the horizon, and whether one sees the ground he comes down on.
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { GAMES } from '../games'
import { unpacked } from '../land/blocks'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { MAPS } from '../maps'
import { heightAt, Shell, solidOf } from '../solid'
import { floorNo } from '../solid/floors'
import { STUFF, type Eye, type Input, type Land, type LooseKind, type State, type V3, type Wheel, type World } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { beginFall } from './fall'
import { aloneOf, framed } from './framed.check'
import { lentOf } from './lent'
import { PEOPLE, person, type Who } from './people'
import { past, sightOf } from './sight'
import { towerHigh } from './hats'
import { eachLoose } from './loose'
import { FEEL, wrap } from './tuning'

const [what = 'forty', most = '60'] = process.argv.slice(2)
const SHAPE = Number(process.env.SHAPE ?? 1600 / 900)
const f = (x: number, n = 1): string => x.toFixed(n)
const DEG = 180 / Math.PI

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
interface Axes { ahead: V3; right: V3; up: V3 }
const axes = (e: Eye): Axes => { const ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)); return { ahead, right, up: cross(right, ahead) } }
/** Where a point is in the picture: 0 to 1 from its left and from its top; `far` below nought is behind the eye. */
function on(e: Eye, p: V3, shape = SHAPE): { x: number; y: number; far: number } {
  const { ahead, right, up } = axes(e), d = sub(p, e.at), far = dot(d, ahead), k = 0.5 / Math.tan(e.wide / 2) / Math.abs(far || 1e-6)
  return { x: 0.5 + (dot(d, right) * k) / shape, y: 0.5 - dot(d, up) * k, far }
}
/** From the horizon up, in degrees, and how far the picture leans. */
const rolls = (e: Eye): number => { const { ahead, right } = axes(e), flat = unit(cross(ahead, [0, 1, 0])); return Math.asin(Math.max(-1, Math.min(1, dot(cross(flat, right), ahead)))) * DEG }

const HIS = 1.63
/** Along him as he is drawn, from the foot of the cheese (0) over his soles (2) to the top of his helmet (3.63): it tips about its middle, and he bends the other way (hero/wheel.ts, hero/balance.ts). */
function him(s: State, high: number): V3 {
  if (s.fall) return add(s.fall.him.at, [0, high - 2.4, 0])
  const r = s.ride as Wheel, a = r.air ? 0 : r.lean, b = r.trouble ? a * 0.25 : a * 0.6, own = Math.max(0, high - 2) * (1 - 0.42 * (r.body?.squash ?? 0)), low = Math.min(2, high) - 1
  const side = low * Math.sin(a) + own * Math.sin(b), up = Math.cos(a) + 0.45 * Math.abs(Math.sin(a)) + low * Math.cos(a) + own * Math.cos(b)
  return [r.at[0] + Math.sin(r.yaw) * side, r.at[1] + up, r.at[2] + Math.cos(r.yaw) * side]
}
const TOP = 2 + HIS, HEAD = 3.05
/** What is behind a point, seen from there: metres to it, or Infinity for the sky. */
function behind(w: World, e: Eye, p: V3): number {
  const d = unit(sub(p, e.at)), from = add(p, d, 1.2), hit = w.solid.ray(from, add(from, d, 260))
  if (hit) return Math.hypot(...sub(hit.at, p))
  for (let k = 4; k < 700; k += k < 80 ? 2 : 8) { const q = add(p, d, k); if (q[1] < heightAt(w.land, q[0], q[2])) return k; if (q[1] < 0) return k }
  return Infinity
}
/** Whether one sees a point: in the picture, nothing before it, and not he himself. */
function sees(w: World, s: State, e: Eye, p: V3): 'yes' | 'out' | 'hidden' | 'himself' {
  const q = on(e, p)
  if (q.far < 0.3 || q.x < 0.01 || q.x > 0.99 || q.y < 0.01 || q.y > 0.99) return 'out'
  const hit = w.solid.ray(e.at, p)
  if (hit && Math.hypot(...sub(hit.at, p)) > 1.2) return 'hidden'
  const a = on(e, him(s, 0)), b = on(e, him(s, TOP)), size = Math.hypot((a.x - b.x) * SHAPE, a.y - b.y)
  const [ux, uy, vx, vy] = [(b.x - a.x) * SHAPE, b.y - a.y, (q.x - a.x) * SHAPE, q.y - a.y], t = Math.max(0, Math.min(1, (ux * vx + uy * vy) / (ux * ux + uy * uy || 1)))
  return Math.hypot(vx - ux * t, vy - uy * t) < size * 0.16 && q.far > a.far ? 'himself' : 'yes'
}

if (what === 'framed') await framed(Number(process.argv[3] ?? 20))
if (what === 'forty') {
  const game = (await GAMES.bigCheese!())!, w = buildNow(MAPS.island!)
  console.log(`${'picture'.padEnd(18)} m/s  lean   air  over | head x   y   high  | over the horizon, behind his head | the eye: back   up  lens  pitch`)
  const all: { x: number; high: number; over: number; sky: boolean }[] = []
  let n = 0
  for (const g of Object.keys(w.spots).filter((k) => /^[^.]+\.gate$/.test(k))) {
    const s = create(w, { seed: 1, ride: 'wheel', at: w.spots[g]!, bugs: [], found: [] })
    s.feel = { ...FEEL }
    s.game = game.begin(s, w, 0)
    const eye = (): Eye => eyeOf(w, s, SHAPE, false, game.eye && ((own) => game.eye!(s.game, s, w, own, SHAPE)))
    eye()
    for (let i = 1; i <= 5; i++) {
      for (let k = 0; k < 240; k++) {
        const key = game.bot(s.game, s, w), input = game.input?.(s.game, s, w, key) ?? key
        if (!game.holds?.(s.game, s)) step(w, s, input)
        game.step(s.game, s, w, input)
      }
      const e = eye(), r = s.ride as Wheel, foot = on(e, him(s, 0)), top = on(e, him(s, TOP)), head = on(e, him(s, HEAD)), a = axes(e)
      const level = on(e, add(e.at, unit([a.ahead[0], 0, a.ahead[2]]), 5000)).y, back = behind(w, e, him(s, HEAD + 0.2)), high = Math.hypot((foot.x - top.x) * SHAPE, foot.y - top.y)
      all.push({ x: head.x, high, over: level - head.y, sky: back > 200 })
      console.log(`${String(++n).padStart(2, '0')}-${g.split('.')[0]}-${i * 4}s`.padEnd(18), f(r.v).padStart(4), f(r.lean * DEG, 0).padStart(4), String(r.air).padStart(5), f(r.danger, 2).padStart(5), '|', f(head.x, 2).padStart(5), f(head.y, 2), `${f(high * 100, 0)}%`.padStart(5), ' |',
        f((level - head.y) * 100, 0).padStart(4), (back === Infinity ? 'sky' : `${f(back, 0)} m`).padStart(7), s.fall ? 'FALLS' : e.at[1] < heightAt(w.land, e.at[0], e.at[2]) + 0.25 ? 'GROUND' : '     ', '|', f(Math.hypot(e.at[0] - r.at[0], e.at[2] - r.at[2])).padStart(5), f(e.at[1] - r.at[1]).padStart(5), f(e.wide * DEG, 0).padStart(4), f(Math.asin(a.ahead[1]) * DEG).padStart(6))
    }
  }
  const spread = (l: number[]): string => { const m = l.reduce((p, q) => p + q) / l.length, o = [...l].sort((p, q) => p - q); return `${f(o[2]!, 2)} to ${f(o.at(-3)!, 2)}, spread ${f(Math.sqrt(l.reduce((p, q) => p + (q - m) ** 2, 0) / l.length), 3)}` }
  console.log(`\nhis head over the horizon in ${all.filter((a) => a.over > 0).length} of ${all.length}, before the sky in ${all.filter((a) => a.sky).length}; where: ${spread(all.map((a) => a.x))}; how large: ${spread(all.map((a) => a.high))}`)
}

interface Seen { at: V3; e: Eye; s: { fall: boolean; tick: number; trouble: boolean } }
if (what === 'rides') {
  const w = buildNow(MAPS.island!)
  console.log('the road one second and two ahead: seen, out of the picture, hidden, behind himself (%) | the picture turns, degrees a second: half, 99 of 100, most | jolts, degrees a second in a tick: 99 of 100, most | leans at most | his foot is cut off, his head is, he is not in it (% of the time he rides)')
  for (const id of (process.env.WAY ?? 'ring,gully,flips.tour,heap.wide,coast.along').split(',')) {
    const way = w.ways[id]
    if (!way) { console.log(id, 'is no way'); continue }
    const every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / (way.loop ? 110 : 50))) === 0 || i === way.points.length - 1)
    const route = { points: every.map((p): readonly [number, number] => [p[0], p[2]]), leaps: [], loop: !!way.loop }
    for (const who of Object.keys(PEOPLE) as Who[]) {
      const [a, b] = [every[0]!, every[1]!], s = create(w, { seed: 1, ride: 'wheel', at: { at: [a[0], a[1] + 0.5, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } }), keys = person(who, 1, route)
      const run: Seen[] = [], can: Record<number, Record<string, number>> = { 60: {}, 120: {} }
      const looks: { ahead: V3; e: Eye }[] = []
      const states: State[] = [], why: Record<string, number> = {}, cut = { foot: 0, head: 0, all: 0, n: 0 }, where: string[] = []
      for (let i = 0; i < Number(most) * 60; i++) {
        step(w, s, keys(s))
        const e = eyeOf(w, s, SHAPE)
        run.push({ at: s.fall ? s.fall.him.at : s.ride.at, e, s: { fall: !!s.fall, tick: s.tick, trouble: !!(s.ride as Wheel).trouble } })
        looks.push({ ahead: axes(e).ahead, e })
        if (!s.fall && !s.hang && !s.held) {
          const [a, b] = [on(e, him(s, 0)), on(e, him(s, TOP))]
          cut.n++
          if (a.y > 1.01) cut.foot++
          if (b.y < 0) cut.head++
          if (b.far < 0 || b.y > 1 || b.x < 0 || b.x > 1) cut.all++
          if (process.env.WHY && (a.y > 1.01 || b.y < 0) && i % 60 === 0) where.push(`${s.ride.at.map((q) => f(q, 0)).join(' ')} (${f(a.y, 2)} ${f(b.y, 2)}${(s.ride as Wheel).trouble ? ' all but over' : ''}${s.rail ? ` ${s.rail.id}` : ''})`)
        }
        if (i % 10 === 0) states[i] = structuredClone({ ...s, cast: {}, loose: [], moments: [], game: undefined }) as State
      }
      const turns: number[] = [], jolts: number[] = []
      let lean = 0, was: V3 | null = null
      looks.forEach(({ ahead, e }, i) => {
        lean = Math.max(lean, Math.abs(rolls(e)))
        if (!i) return
        const c = cross(looks[i - 1]!.ahead, ahead), v: V3 = [c[0] * 60 * DEG, c[1] * 60 * DEG, c[2] * 60 * DEG]
        turns.push(Math.hypot(...v))
        if (was) jolts.push(Math.hypot(...sub(v, was)))
        was = v
      })
      for (const t of [60, 120]) run.forEach((k, i) => {
        const to = run[i + t]
        if (i % 10 || !to || run.slice(i, i + t).some((q) => q.s.fall) || Math.hypot(...sub(to.at, k.at)) > 40) return
        const how = sees(w, states[i]!, k.e, add(to.at, [0, 0.35, 0]))
        can[t]![how] = (can[t]![how] ?? 0) + 1
        if (process.env.WHY && t === 120 && (how === 'out' || how === 'hidden')) {
          const q = on(k.e, add(to.at, [0, 0.35, 0])), r = states[i]!.ride as Wheel, side = how === 'hidden' ? '' : q.far < 0.3 ? 'behind the eye' : q.x < 0 ? 'left' : q.x > 1 ? 'right' : q.y > 1 ? 'below' : 'above'
          const key = `${how} ${side}, ${r.air ? 'in the air' : r.trouble ? 'all but over' : Math.abs(r.lean) > 0.3 ? 'deep in a bend' : Math.abs(r.v) < 3 ? 'slow' : 'rolling'}`
          why[key] = (why[key] ?? 0) + 1
        }
      })
      const at = (l: number[], u: number): string => f([...l].sort((p, q) => p - q)[Math.min(l.length - 1, Math.floor(l.length * u))] ?? 0, 0)
      const part = (t: number): string => { const c = can[t]!, all = Object.values(c).reduce((p, q) => p + q, 0) || 1; return ['yes', 'out', 'hidden', 'himself'].map((k) => f(((c[k] ?? 0) / all) * 100, 0).padStart(3)).join(' ') }
      console.log(`${id.padEnd(12)} ${who.padEnd(9)} 1 s ${part(60)}   2 s ${part(120)} | ${at(turns, 0.5).padStart(3)} ${at(turns, 0.99).padStart(4)} ${at(turns, 1).padStart(5)} | ${at(jolts, 0.99).padStart(3)} ${at(jolts, 1).padStart(5)} | ${f(lean).padStart(4)} | ${[cut.foot, cut.head, cut.all].map((k) => f((k / cut.n) * 100).padStart(4)).join(' ')}`)
      if (where.length) console.log(`     cut at ${where.join('; ')}`)
      if (process.env.WHY) console.log(`     ${Object.entries(why).sort((p, q) => q[1] - p[1]).slice(0, 7).map(([k, n]) => `${k} ${n}`).join('; ')}`)
    }
  }
}

/** A bare field. */
function bare(y: (x: number, z: number) => number): World {
  const [half, cell, side] = [400, 2, 401], at = (k: number): number => k * cell - half
  const land: Land = { half, side, cell, y: Float32Array.from({ length: side * side }, (_, k) => y(at(k % side), at(Math.floor(k / side)))),
    floor: new Uint8Array(side * side).fill(floorNo('plate')), tint: new Float32Array(0), place: new Uint8Array(side * side), road: new Float32Array(side * side) }
  return { map: { id: 'bare', half, sea: null, places: [], start: { at: [0, 0, 0], yaw: 0 } } as unknown as World['map'], land, solid: solidOf(land, new Shell()),
    blocks: [], copies: [], loose: [], actors: [], rails: [], airs: [], waters: [], hats: [], lenses: [], spots: {}, ways: {} }
}
/** One line for a moment: how far the eye is from his head, how far round him it is (0 behind, 90 beside, 180 before him), and the picture. */
function line(t: number, s: State, e: Eye): string {
  const r = s.ride as Wheel, h = him(s, HEAD), a = axes(e), yaw = s.fall ? s.fall.from.yaw : r.yaw, his: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
  const foot = on(e, him(s, 0)), top = on(e, him(s, TOP)), head = on(e, h), level = on(e, add(e.at, unit([a.ahead[0], 0, a.ahead[2]]), 5000)).y
  const round = Math.abs(wrap(Math.atan2(h[2] - e.at[2], e.at[0] - h[0]) - yaw - Math.PI)) * DEG
  return `${f(t, 2).padStart(6)} s  lean ${f(r.lean * DEG, 0).padStart(4)}  over ${f(r.danger, 2)}  up ${f(r.at[1], 1).padStart(4)} | ${f(Math.hypot(...sub(h, e.at))).padStart(4)} m off, ${f(round, 0).padStart(3)} round, ${f(e.at[1]).padStart(4)} up, lens ${f(e.wide * DEG, 0)}, leans ${f(rolls(e)).padStart(5)} | head ${f(head.x, 2)} ${f(head.y, 2)}, ${f(Math.hypot((foot.x - top.x) * SHAPE, foot.y - top.y) * 100, 0).padStart(3)}% high, foot ${f(foot.y, 2)}, horizon ${f(level, 2)}, to his right is ${f(dot(a.right, his), 2)} right${s.fall ? '  FALLS' : ''}`
}
if (what === 'danger') {
  const w = bare(() => 0)
  for (const [v, side, saves] of [[8, 1, true], [8, -1, true], [8, 1, false], [8, -1, false], [4, 1, true], [13, -1, true]] as const) {
    console.log(`\n-- ${v} m/s, ${side > 0 ? 'D' : 'A'} held${saves ? ', and the other key 0.45 s after the wobble has begun' : ' to the end'}`)
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 } }), r = (): Wheel => s.ride as Wheel
    const go = (key: Input, hold = true): void => { if (hold && !s.fall) r().v = v; step(w, s, key); eyeOf(w, s, SHAPE) }
    for (let i = 0; i < 200; i++) go({ drive: 1 })
    let from = 0
    for (let i = 0; i < 900 && !from; i++) { go({ drive: 1, lean: side }); if (r().trouble) from = s.tick }
    let [least, runs] = [180, 0]
    for (let i = 0; i < 170; i++) {
      if (r().trouble && !s.fall) { const e = eyeOf(w, s, SHAPE), a = on(e, him(s, 0)), b = on(e, him(s, HEAD)), l = Math.atan2((b.x - a.x) * SHAPE, a.y - b.y) * DEG * side; least = Math.min(least, l); runs++ }
      if (i % 9 === 0) console.log(line((s.tick - from) / 60, s, eyeOf(w, s, SHAPE)))
      go({ drive: 1, lean: saves && i > 27 ? (i < 60 ? -side : 0) : side }, !saves || i < 27)
    }
    console.log(`all but over for ${f(runs / 60, 2)} s, and on the screen he leans to ${side > 0 ? 'the right' : 'the left'} by ${f(least, 0)} degrees at least`)
  }
}
if (what === 'air') {
  for (const [name, hold, w, x] of [['a tap', 3, bare(() => 0), 0], ['held for half a second', 31, bare(() => 0), 0], ['off a roof, eight metres', 0, bare((x) => (x < 60 ? 8 : 0)), 32]] as const) {
    console.log(`\n-- ${name}`)
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: [x, w.solid.under(x, 99, 0)!.y, 0], yaw: 0 } }), r = (): Wheel => s.ride as Wheel
    const go = (key: Input): void => { step(w, s, key); eyeOf(w, s, SHAPE) }
    for (let i = 0; i < 150; i++) go({ drive: 1 })
    r().turn = Math.PI
    for (let i = 0; i < hold; i++) go({ drive: 1, jump: true })
    for (let i = 0; i < 600 && !r().air; i++) go({ drive: 1 })
    const from = s.tick
    for (let i = 0; i < 110; i++) {
      if (i % 6 === 0) {
        const e = eyeOf(w, s, SHAPE), y = w.solid.under(s.ride.at[0], s.ride.at[1] + 0.3, 0)?.y ?? 0, q = on(e, [s.ride.at[0], y, s.ride.at[2]])
        console.log(`${line((s.tick - from) / 60, s, e)}, the ground under him ${q.y < 0.99 && q.y > 0 ? f(q.y, 2) : 'is not in it'}`)
      }
      go({ drive: 1 })
    }
  }
}
if (what === 'tower') {
  const w = bare(() => 0), HATS = ['duck', 'cowboy', 'teapot', 'pancakes', 'viking', 'crown', 'propeller', 'box', 'cone', 'cake']
  for (const n of [0, 4, 7, 10]) for (const [shape, name] of [[16 / 9, 'a window'], [346 / 221, 'the desk'], [390 / 844, 'a phone']] as const) {
    const cells: string[] = []
    for (const [doing, v, keys, ticks] of [['stands', 0, {}, 200], ['8 m/s', 8, { drive: 1 }, 200], ['14 m/s', 14, { drive: 1 }, 200], ['jumps', 8, { drive: 1, jump: true }, 0], ['all but over', 8, { drive: 1, lean: 1 }, -1]] as const) {
      const s = create(w, { seed: 3, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 }, found: HATS.slice(0, n) }), r = s.ride as Wheel
      const go = (key: Input): void => { if (!s.fall && !r.air) (s.ride as Wheel).v = v; step(w, s, key); eyeOf(w, s, shape) }
      for (let i = 0; i < 260; i++) go({ drive: v ? 1 : 0 })
      if (ticks > 0) for (let i = 0; i < ticks; i++) go(keys)
      else if (!ticks) { for (let i = 0; i < 31; i++) go(keys); for (let i = 0; i < 30; i++) go({ drive: 1 }) } else for (let i = 0; i < 900 && r.danger < 0.6 && !s.fall; i++) go(keys)
      const e = eyeOf(w, s, shape), top = on(e, him(s, TOP + towerHigh(s)), shape), foot = on(e, him(s, 0), shape)
      cells.push(`${doing} ${f(top.y, 2)} ${f(foot.y, 2)}${top.y < 0 || foot.y > 1.02 || Math.min(top.x, foot.x) < 0 || Math.max(top.x, foot.x) > 1 ? ' OUT' : ''}`.padEnd(27))
    }
    console.log(`${String(n).padStart(2)} hats, ${name}`.padEnd(20), cells.join(''))
  }
}

// ---- what stands before the lens

const [PW, PH] = [64, 36]
/** Triangles near the eye with a depth, and whose they are. The ground, floors and whatever one looks down upon are no obstacle. */
class Before {
  z = new Float32Array(PW * PH)
  whose = new Int16Array(PW * PH)
  names: string[] = []
  /** Where he is, and how near leaves are gone. */
  to: V3 = [0, 0, 0]
  leaves = 0
  private a!: Axes
  private e!: Eye
  begin(e: Eye): void { this.leaves = 0; this.to = e.on ?? e.aim; this.z.fill(Infinity); this.whose.fill(-1); this.e = e; this.a = axes(e) }
  of(name: string): number { const i = this.names.indexOf(name); return i < 0 ? this.names.push(name) - 1 : i }
  /** `d`: corners of ten numbers; `m`: a frame of twelve, sized, or null. */
  add(d: ArrayLike<number>, from: number, to: number, who: number, m: ArrayLike<number> | null = null, o = 0): void {
    const { e, a } = this, k = 0.5 / Math.tan(e.wide / 2), p: V3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
    for (let i = from; i < to; i += 30) {
      for (let c = 0; c < 3; c++) {
        const q = i + c * 10, [x, y, z] = [d[q]!, d[q + 1]!, d[q + 2]!]
        const v: V3 = m ? [m[o]! + m[o + 3]! * x + m[o + 6]! * y + m[o + 9]! * z, m[o + 1]! + m[o + 4]! * x + m[o + 7]! * y + m[o + 10]! * z, m[o + 2]! + m[o + 5]! * x + m[o + 8]! * y + m[o + 11]! * z] : [x, y, z]
        p[c] = v
      }
      if (this.leaves && Math.abs(d[i + 9]! - STUFF.leaves) < 0.5 && Math.hypot(...sub(p[0]!, e.at)) < this.leaves) continue
      const n = unit(cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!)))
      if (Math.abs(n[1]) > 0.75 && p[0]![1] < e.at[1] - 0.8) continue
      const s = p.map((v) => { const r = sub(v, e.at); return [dot(r, a.right), dot(r, a.up), dot(r, a.ahead)] as const })
      if (s.every((v) => v[2] < 0.22)) continue
      if (s.some((v) => v[2] < 0.22)) { this.clipped(s, who, k); continue }
      this.fill(s.map((v) => [PW * (0.5 + (v[0] / v[2]) * k / SHAPE), PH * (0.5 - (v[1] / v[2]) * k), 1 / v[2]] as const), who)
    }
  }
  private clipped(p: readonly (readonly [number, number, number])[], who: number, k: number): void {
    const out: [number, number, number][] = []
    for (let i = 0; i < 3; i++) {
      const [a, b] = [p[i]!, p[(i + 1) % 3]!]
      if (a[2] >= 0.22) out.push([...a])
      if (a[2] >= 0.22 !== b[2] >= 0.22) { const u = (0.22 - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0.22]) }
    }
    const s = out.map((v) => [PW * (0.5 + (v[0] / v[2]) * k / SHAPE), PH * (0.5 - (v[1] / v[2]) * k), 1 / v[2]] as const)
    for (let c = 2; c < s.length; c++) this.fill([s[0]!, s[c - 1]!, s[c]!], who)
  }
  private fill([a, b, c]: readonly (readonly [number, number, number])[], who: number): void {
    const all = (b![0] - a![0]) * (c![1] - a![1]) - (b![1] - a![1]) * (c![0] - a![0])
    if (Math.abs(all) < 1e-6) return
    const [x0, x1] = [Math.max(0, Math.ceil(Math.min(a![0], b![0], c![0]) - 0.5)), Math.min(PW - 1, Math.floor(Math.max(a![0], b![0], c![0]) - 0.5))]
    const [y0, y1] = [Math.max(0, Math.ceil(Math.min(a![1], b![1], c![1]) - 0.5)), Math.min(PH - 1, Math.floor(Math.max(a![1], b![1], c![1]) - 0.5))]
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const [px, py] = [i + 0.5 - a![0], j + 0.5 - a![1]]
      const u = (px * (c![1] - a![1]) - py * (c![0] - a![0])) / all, v = ((b![0] - a![0]) * py - (b![1] - a![1]) * px) / all
      if (u < 0 || v < 0 || u + v > 1) continue
      const depth = 1 / (a![2] + (b![2] - a![2]) * u + (c![2] - a![2]) * v), at = j * PW + i
      if (depth < this.z[at]!) { this.z[at] = depth; this.whose[at] = who }
    }
  }
  /** Which part of the picture lies nearer than `far`, and most of it whose. */
  much(far: number): { part: number; who: string } {
    const by = new Map<number, number>()
    let n = 0
    for (let i = 0; i < this.z.length; i++) if (this.z[i]! < far) { n++; by.set(this.whose[i]!, (by.get(this.whose[i]!) ?? 0) + 1) }
    const [who = -1] = [...by].sort((p, q) => q[1] - p[1])[0] ?? []
    return { part: n / this.z.length, who: this.names[who] ?? '' }
  }
}
/** All that stands still, in squares of eight metres, and what goes with him. */
function around(w: World): (b: Before, s: State, e: Eye) => void {
  const CELL = 8, NEAR = 11
  const cells = new Map<string, { d: Float32Array; from: number; to: number; m: Float32Array | null; o: number; who: string; at: V3; r: number }[]>()
  const put = (at: V3, r: number, one: { d: Float32Array; from: number; to: number; m: Float32Array | null; o: number; who: string }): void => {
    for (let x = Math.floor((at[0] - r) / CELL); x <= Math.floor((at[0] + r) / CELL); x++) for (let z = Math.floor((at[2] - r) / CELL); z <= Math.floor((at[2] + r) / CELL); z++) {
      const key = `${x},${z}`
      ;(cells.get(key) ?? cells.set(key, []).get(key)!).push({ ...one, at, r })
    }
  }
  for (const c of w.copies) {
    const one = new Sink()
    c.prop.draw(one)
    const d = one.data.slice(0, one.n)
    let r = 0
    for (let q = 0; q < d.length; q += FLOATS) r = Math.max(r, Math.hypot(d[q]!, d[q + 1]!, d[q + 2]!))
    for (let i = 0; i < c.n; i++) { const o = i * 15, m = c.at, size = Math.hypot(m[o + 6]!, m[o + 7]!, m[o + 8]!); put([m[o]!, m[o + 1]!, m[o + 2]!], r * size, { d, from: 0, to: d.length, m, o, who: c.prop.id }) }
  }
  for (const { d, b } of w.blocks.map((b) => ({ d: unpacked(b), b }))) for (let q = 0; q < d.length; q += 30) {
    const t = [0, 10, 20].map((k): V3 => [d[q + k]!, d[q + k + 1]!, d[q + k + 2]!]), at: V3 = [(t[0]![0] + t[1]![0] + t[2]![0]) / 3, (t[0]![1] + t[1]![1] + t[2]![1]) / 3, (t[0]![2] + t[1]![2] + t[2]![2]) / 3]
    put(at, Math.min(40, Math.max(...t.map((v) => Math.hypot(...sub(v, at))))), { d, from: q, to: q + 30, m: null, o: 0, who: `(${w.map.places[b.place]?.id ?? 'island'})` })
  }
  const kinds = new Map<LooseKind, Float32Array>(), sink = new Sink()
  return (b, s, e) => {
    b.begin(e)
    const seen = new Set<unknown>()
    for (let x = Math.floor((e.at[0] - NEAR) / CELL); x <= Math.floor((e.at[0] + NEAR) / CELL); x++) for (let z = Math.floor((e.at[2] - NEAR) / CELL); z <= Math.floor((e.at[2] + NEAR) / CELL); z++) for (const one of cells.get(`${x},${z}`) ?? []) {
      const key = one.m ? one.o * 4096 + w.copies.findIndex((c) => c.at === one.m) : one.from + one.d.length * 1e6
      if (Math.hypot(...sub(one.at, e.at)) > one.r + NEAR || seen.has(key)) continue
      seen.add(key)
      // What has a foot of its own makes room (draw/shade.ts, atLens).
      const l = Math.hypot(b.to[0] - e.at[0], b.to[2] - e.at[2])
      if (e.near && one.m && Math.hypot(one.at[0] - e.at[0], one.at[2] - e.at[2]) < 0.55 * l) continue
      b.leaves = e.near && one.m ? 0.75 * l : 0
      b.add(one.d, one.from, one.to, b.of(one.who), one.m, one.o)
    }
    eachLoose(w, s, (kind, g) => {
      if (Math.hypot(...sub(g.o, e.at)) > 9) return
      let d = kinds.get(kind)
      if (!d) { const k = new Sink(); kind.draw(k); kinds.set(kind, (d = k.data.slice(0, k.n))) }
      b.add(d, 0, d.length, b.of(`loose ${kind.id}`), [...g.o, ...g.x, ...g.y, ...g.z])
    })
    const shot = lens(e, 1600, 900)
    for (const a of w.actors) {
      const me = s.cast[a.id]
      if (me === undefined || Math.hypot(a.at[0] - e.at[0], a.at[2] - e.at[2]) > (a.wakes ?? 120)) continue
      sink.clear()
      a.draw(me, sink, s, shot, w)
      b.add(sink.data, 0, sink.n, b.of(`who ${a.id}`))
    }
  }
}
if (what === 'before') {
  const w = buildNow(MAPS.island!), all = around(w), pic = new Before(), EIGHTH = 1 / 8, EVERY = 6
  const total: Record<string, number> = {}
  let [looks, covered, long, longest] = [0, 0, 0, 0]
  const one = (name: string, s: State, keys: (s: State) => Input): void => {
    let [n, bad, run, most] = [0, 0, 0, 0]
    const who: Record<string, number> = {}, spells: string[] = []
    for (let i = 0; i < Number(most_) * 60; i++) {
      step(w, s, keys(s))
      const e = eyeOf(w, s, SHAPE)
      if (i % EVERY) continue
      all(pic, s, e)
      const h = s.fall ? s.fall.him.at : him(s, 2.6), { part, who: whose } = pic.much(dot(sub(h, e.at), axes(e).ahead) - 1.2)
      n++
      if (part > EIGHTH) { bad++; run++; most = Math.max(most, run); who[whose] = (who[whose] ?? 0) + 1; total[whose] = (total[whose] ?? 0) + 1; if (run === 3) { long++; spells.push(`${whose} at ${s.ride.at.map((q) => f(q, 0)).join(' ')} t ${s.tick} (${f(part * 100, 0)}%)`) } } else run = 0
    }
    looks += n; covered += bad; longest = Math.max(longest, most)
    console.log(`${name.padEnd(24)} ${f((bad / n) * 100).padStart(5)}% of the time, longest ${f((most * EVERY) / 60)} s: ${Object.entries(who).sort((p, q) => q[1] - p[1]).slice(0, 5).map(([k, v]) => `${k} ${f((v * EVERY) / 60)} s`).join(', ')}${process.env.WHY ? `\n      ${spells.slice(0, 6).join('; ')}` : ''}`)
  }
  const most_ = most
  for (const id of (process.env.WAY ?? 'ring,gully,flips.tour,heap.wide,coast.along').split(',').filter(Boolean)) {
    const way = w.ways[id]!, every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / (way.loop ? 110 : 50))) === 0 || i === way.points.length - 1), [a, b] = [every[0]!, every[1]!]
    one(`beginner on ${id}`, create(w, { seed: 1, ride: 'wheel', at: { at: [a[0], a[1] + 0.5, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } }), person('beginner', 1, { points: every.map((p): readonly [number, number] => [p[0], p[2]]), leaps: [], loop: !!way.loop }))
  }
  // Somebody who goes wherever he likes, from every way in.
  for (const id of (process.env.FROM ?? 'start,ring.bell,plate.gate,trail.gate,exit.gate,coast.gate,rally.gate,ring.hill').split(',').filter(Boolean)) {
    let n = id.length * 7919 + 13, key: Input = {}, left = 0
    const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
    one(`about from ${id}`, create(w, { seed: 1, ride: 'wheel', at: w.spots[id] ?? w.spots.start! }), () => {
      if (left-- <= 0) { [key, left] = [{ drive: dice() < 0.88 ? 1 : -1, lean: dice() < 0.5 ? 0 : dice() < 0.5 ? 1 : -1, jump: dice() < 0.1 }, 15 + dice() * 60] }
      return key
    })
  }
  console.log(`\nmore than an eighth of the picture is covered by what is nearer than he: ${f((covered / looks) * 100)}% of the time, ${long} times for longer than 0.2 s, ${f((longest * EVERY) / 60)} s at the longest; by ${Object.entries(total).sort((p, q) => q[1] - p[1]).slice(0, 12).map(([k, v]) => `${k} ${f((v * EVERY) / 60)} s`).join(', ')}`)
}

/** From a hundred and twenty places on the roads of the island, `each` sixth of them; what he does there from then on. */
function places(w: World, n: number): { at: V3; yaw: number }[] {
  const all = ['ring', 'gully', 'flips.tour', 'heap.wide', 'coast.along'].flatMap((id) => { const p = w.ways[id]!.points; return p.slice(0, -1).map((a, i) => ({ at: [a[0], a[1] + 0.3, a[2]] as V3, yaw: Math.atan2(-(p[i + 1]![2] - a[2]), p[i + 1]![0] - a[0]) })) })
  return Array.from({ length: n }, (_, i) => all[Math.floor(((i + 0.5) / n) * all.length)]!)
}
/** Is he himself in the picture, and nothing solid before him? */
function seen(w: World, s: State, e: Eye): 'yes' | 'not in it' | 'at its edge' | 'hidden' {
  const h: V3 = s.fall ? add(s.fall.him.at, [0, 0.2, 0]) : him(s, 2.7), q = on(e, h)
  if (q.far < 0.3 || q.x < 0 || q.x > 1 || q.y < 0 || q.y > 1) return 'not in it'
  if (past(sightOf(w, s), h, e.at) < 1) return 'hidden'
  return q.x < 0.06 || q.x > 0.94 || q.y < 0.06 || q.y > 0.95 ? 'at its edge' : 'yes'
}
if (what === 'falls') {
  const w = buildNow(MAPS.island!), n = Number(most)
  const by: Record<string, Record<string, number>> = {}, worst: string[] = []
  const large: Record<string, { share: number; to: number }[]> = {}
  let again = 0
  places(w, n).forEach((spot, i) => {
    const s = create(w, { seed: i + 1, ride: 'wheel', at: spot }), r = s.ride as Wheel
    for (let k = 0; k < 45; k++) { if (!s.fall) (s.ride as Wheel).v = 5 + (i % 3) * 3; step(w, s, { drive: 1 }); eyeOf(w, s, SHAPE) }
    if (!s.fall) { Object.assign(r, { lean: 1.2 * (i % 2 ? 1 : -1), leanV: 2 * (i % 2 ? 1 : -1) }); beginFall(w, s, (['tip', 'tip', 'bonk'] as const)[i % 3]!) }
    let [gone, after] = [0, 0]
    for (let k = 0; k < 520 && after < 45; k++) {
      step(w, s, { drive: 1 })
      const e = eyeOf(w, s, SHAPE), fl = s.fall, how = seen(w, s, e)
      if (!fl) after++
      const when = !fl ? 'on it again' : s.tick < fl.still ? 'flies' : s.tick < fl.up ? 'lies' : 'runs'
      ;(by[when] ??= {})[how] = (by[when]![how] ?? 0) + 1
      const his = fl && k % 4 === 0 && how === 'yes' ? aloneOf(w, s, e) : null
      if (his) (large[when === 'lies' && fl!.up - s.tick < 12 ? 'before he runs' : when] ??= []).push(his)
      if (how === 'not in it' || how === 'hidden') gone++
    }
    if (gone > 20) { again++; worst.push(`${gone} ticks from ${spot.at.map((q) => f(q, 0)).join(' ')}`) }
  })
  for (const [when, c] of Object.entries(by)) { const all = Object.values(c).reduce((p, q) => p + q, 0); console.log(when.padEnd(12), Object.entries(c).map(([k, v]) => `${k} ${f((v / all) * 100)}%`).join(', ')) }
  for (const [when, l] of Object.entries(large)) { const o = l.map((x) => x.share).sort((p, q) => p - q), at = (u: number): string => `${f(o[Math.floor(o.length * u)]! * 100, 0)}%`; console.log(when.padEnd(15), `he alone takes ${at(0.5)} of the height (${at(0.1)} to ${at(0.9)}), and has turned his face to one in ${f((l.filter((x) => x.to > 0.3).length / l.length) * 100, 0)}%`) }
  console.log(`in ${again} of ${n} falls one does not see him for more than a third of a second: ${worst.slice(0, 8).join('; ')}`)
}
if (what === 'back') {
  // S held, on the level and wherever a road goes up: does one see where he will be?
  const w = buildNow(MAPS.island!), n = Number(most), can: Record<number, Record<string, number>> = { 60: {}, 120: {} }
  places(w, n).forEach((spot, i) => {
    const s = create(w, { seed: i + 1, ride: 'wheel', at: spot }), run: { at: V3; v: number; e: Eye; s: State }[] = []
    for (let k = 0; k < 300; k++) { step(w, s, { drive: k < 30 ? 1 : -1 }); if (s.fall) break; run.push({ at: s.ride.at, v: s.ride.v, e: eyeOf(w, s, SHAPE), s: k % 6 ? s : structuredClone({ ...s, cast: {}, loose: [], moments: [], game: undefined }) as State }) }
    for (const t of [60, 120]) run.forEach((k, j) => { const to = run[j + t]; if (j % 6 || !to || k.v > -0.8 || (run[j - 60]?.v ?? 0) > -0.8 || Math.hypot(...sub(to.at, k.at)) < 1.5) return; const how = sees(w, k.s, k.e, add(to.at, [0, 0.35, 0])); can[t]![how] = (can[t]![how] ?? 0) + 1 })
  })
  for (const t of [60, 120]) { const c = can[t]!, all = Object.values(c).reduce((p, q) => p + q, 0) || 1; console.log(`rolling back for a second or longer he sees where he will be in ${t / 60} s: ${['yes', 'out', 'hidden', 'himself'].map((k) => `${{ yes: 'seen', out: 'out of the picture', hidden: 'hidden', himself: 'behind himself' }[k]} ${f(((c[k] ?? 0) / all) * 100, 0)}%`).join(', ')}`) }
}
if (what === 'cuts') {
  // An eye that is somewhere else from one picture to the next, and eyes that come and go within a second. With the rules of the game, and the hands of the autopilot and of somebody who goes where he likes.
  const game = (await GAMES.bigCheese!())!, w = buildNow(MAPS.island!), tell: Record<string, number> = {}, where: string[] = []
  const lost: Record<string, number> = {}, edge: Record<string, number> = {}, spots: string[] = []
  let [ticks, cuts, soon, gone] = [0, 0, 0, 0]
  for (const id of (process.env.FROM ?? 'ring.bell,heap.gate,plate.gate,trail.gate,exit.gate,coast.gate,flips.gate,rally.gate,runner.gate').split(',')) for (const free of process.env.FREE ? [true] : [false, true]) {
    if (!w.spots[id]) { console.log('no spot', id); continue }
    const s = create(w, { seed: 1, ride: 'wheel', at: w.spots[id]!, bugs: [], found: [] })
    s.feel = { ...FEEL }
    s.game = game.begin(s, w, 0)
    let n = id.length * 7919 + 13, key: Input = {}, left = 0, last: Eye | null = null, lens = '', since = -999
    const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
    for (let i = 0; i < Number(most) * 60; i++) {
      if (left-- <= 0) [key, left] = [{ drive: dice() < 0.9 ? 1 : -1, lean: dice() < 0.5 ? 0 : dice() < 0.5 ? 1 : -1, jump: dice() < 0.08 }, 15 + dice() * 60]
      const own = free ? key : game.bot(s.game, s, w), input = game.input?.(s.game, s, w, own) ?? own, was = s.fall?.him.at ?? s.ride.at
      if (!game.holds?.(s.game, s)) step(w, s, input)
      game.step(s.game, s, w, input)
      const e = eyeOf(w, s, SHAPE, false, game.eye && ((o) => game.eye!(s.game, s, w, o, SHAPE))), now = s.fall?.him.at ?? s.ride.at
      ticks++
      if (last && Math.hypot(...sub(now, was)) < 2) {
        const far = Math.hypot(...sub(sub(e.at, last.at), sub(now, was))), turn = Math.acos(Math.min(1, dot(axes(e).ahead, axes(last).ahead))) * DEG
        if (far > 1.5 || turn > 9) { cuts++; const k = s.fall ? 'in a fall' : lentOf(s) || 'his own'; tell[k] = (tell[k] ?? 0) + 1; if (where.length < 14) where.push(`${k} at ${now.map((q) => f(q, 0)).join(' ')} (${f(far)} m, ${f(turn, 0)} degrees)`) }
      }
      const lent = lentOf(s)
      if (e.at[1] < heightAt(w.land, e.at[0], e.at[2]) + 0.25 && now[1] > heightAt(w.land, now[0], now[2]) - 1) { const n = `the eye is in the ground, ${lent || 'his own'}`; edge[n] = (edge[n] ?? 0) + 1 }
      if (!s.fall && !s.held && !s.hang) { const [a, b] = [on(e, him(s, 0)), on(e, him(s, TOP))], k = a.y > 1.02 ? 'his foot' : b.y < -0.02 ? 'his head' : ''; if (k) { const n = `${k}, ${lent || 'his own'}`; edge[n] = (edge[n] ?? 0) + 1 } }
      const how = seen(w, s, e)
      if (how === 'not in it' || how === 'hidden') { const k = `${how}${s.fall ? ' in a fall' : ''}, ${lent || 'his own'}`; lost[k] = (lost[k] ?? 0) + 1; if (++gone === 20 && spots.length < 16) spots.push(`${k} at ${now.map((q) => f(q, 0)).join(' ')} tick ${s.tick} from ${id}${free ? ' free' : ''}`) } else gone = 0
      if (lent !== lens) { if (i - since < 60 && !s.fall) { soon++; tell[`${lens || 'own'} > ${lent || 'own'}`] = (tell[`${lens || 'own'} > ${lent || 'own'}`] ?? 0) + 1 } lens = lent; since = i }
      last = e
    }
  }
  console.log(`${f(ticks / 3600)} minutes: ${cuts} cuts, ${soon} times an eye came or went within a second of the last\n${Object.entries(tell).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${v}`).join(', ')}\n${where.join('; ')}\none does not see him ${f((Object.values(lost).reduce((p, q) => p + q, 0) / ticks) * 100)}% of the time: ${Object.entries(lost).sort((p, q) => q[1] - p[1]).slice(0, 10).map(([k, v]) => `${k} ${f(v / 60)} s`).join('; ')}\n${spots.join('; ')}\ncut off by the edge of the picture: ${Object.entries(edge).sort((p, q) => q[1] - p[1]).slice(0, 12).map(([k, v]) => `${k} ${f(v / 60)} s`).join('; ')}`)
}
