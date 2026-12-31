// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/eye.check.ts forty|rides|danger|air|tower [seconds]     SHAPE=0.46 a phone, 1.565 the window on the desk (346 x 221)
//   rides: WAY=ring,gully only these roads, WHY=1 why one does not see where he will be in two seconds
// What the eye behind him makes of the game, as numbers: whoever changes ride/eye.ts lays them beside those from before.
// forty:  the forty moments that nobody has chosen (the eight ways in, the autopilot, every four seconds): where he stands in the picture, how large, and what is behind his head.
// rides:  three people on the island's roads: does one see where he will be in one second and in two, how fast and how evenly does the picture turn, how far does it lean.
// danger: he goes over, to either side and at three speeds, and is saved or not: how near, from which side, and whether left on the screen is still left.
// tower:  with none, four, seven and ten hats: is the top of them in the picture, and the foot of the cheese, in a window, on the desk and on a phone.
// air:    a tap, a jump, and off a roof: how high he is over the horizon, and whether one sees the ground he comes down on.
import { GAMES } from '../games'
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
import { heightAt, Shell, solidOf } from '../solid'
import { floorNo } from '../solid/floors'
import type { Eye, Input, Land, State, V3, Wheel, World } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { PEOPLE, person, type Who } from './people'
import { towerHigh } from './hats'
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
/** Along him, from the foot of the cheese (0) over his soles (2) to the top of his helmet (3.63). */
function him(s: State, high: number): V3 {
  if (s.fall) return add(s.fall.him.at, [0, high - 2.4, 0])
  const r = s.ride as Wheel, b = r.lean + (r.body?.over ?? 0) * 0.62, own = Math.max(0, high - 2) * (1 - 0.42 * (r.body?.squash ?? 0)), low = Math.min(2, high), a = r.air ? 0 : r.lean
  const side = low * Math.sin(a) + own * Math.sin(r.air ? 0 : b), up = low * Math.cos(a) + own * Math.cos(r.air ? 0 : b)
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
        f((level - head.y) * 100, 0).padStart(4), (back === Infinity ? 'sky' : `${f(back, 0)} m`).padStart(7), s.fall ? 'FALLS' : '     ', '|', f(Math.hypot(e.at[0] - r.at[0], e.at[2] - r.at[2])).padStart(5), f(e.at[1] - r.at[1]).padStart(5), f(e.wide * DEG, 0).padStart(4), f(Math.asin(a.ahead[1]) * DEG).padStart(6))
    }
  }
  const spread = (l: number[]): string => { const m = l.reduce((p, q) => p + q) / l.length, o = [...l].sort((p, q) => p - q); return `${f(o[2]!, 2)} to ${f(o.at(-3)!, 2)}, spread ${f(Math.sqrt(l.reduce((p, q) => p + (q - m) ** 2, 0) / l.length), 3)}` }
  console.log(`\nhis head over the horizon in ${all.filter((a) => a.over > 0).length} of ${all.length}, before the sky in ${all.filter((a) => a.sky).length}; where: ${spread(all.map((a) => a.x))}; how large: ${spread(all.map((a) => a.high))}`)
}

interface Seen { at: V3; e: Eye; s: { fall: boolean; tick: number; trouble: boolean } }
if (what === 'rides') {
  const w = buildNow(MAPS.island!)
  console.log('the road one second and two ahead: seen, out of the picture, hidden, behind himself (%) | the picture turns, degrees a second: half, 99 of 100, most | jolts, degrees a second in a tick: 99 of 100, most | leans at most')
  for (const id of (process.env.WAY ?? 'ring,gully,flips.tour,heap.wide,coast.along').split(',')) {
    const way = w.ways[id]
    if (!way) { console.log(id, 'is no way'); continue }
    const every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / (way.loop ? 110 : 50))) === 0 || i === way.points.length - 1)
    const route = { points: every.map((p): readonly [number, number] => [p[0], p[2]]), leaps: [], loop: !!way.loop }
    for (const who of Object.keys(PEOPLE) as Who[]) {
      const [a, b] = [every[0]!, every[1]!], s = create(w, { seed: 1, ride: 'wheel', at: { at: [a[0], a[1] + 0.5, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } }), keys = person(who, 1, route)
      const run: Seen[] = [], can: Record<number, Record<string, number>> = { 60: {}, 120: {} }
      const looks: { ahead: V3; e: Eye }[] = []
      const states: State[] = [], why: Record<string, number> = {}
      for (let i = 0; i < Number(most) * 60; i++) {
        step(w, s, keys(s))
        const e = eyeOf(w, s, SHAPE)
        run.push({ at: s.fall ? s.fall.him.at : s.ride.at, e, s: { fall: !!s.fall, tick: s.tick, trouble: !!(s.ride as Wheel).trouble } })
        looks.push({ ahead: axes(e).ahead, e })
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
      console.log(`${id.padEnd(12)} ${who.padEnd(9)} 1 s ${part(60)}   2 s ${part(120)} | ${at(turns, 0.5).padStart(3)} ${at(turns, 0.99).padStart(4)} ${at(turns, 1).padStart(5)} | ${at(jolts, 0.99).padStart(3)} ${at(jolts, 1).padStart(5)} | ${f(lean).padStart(4)}`)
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
    for (let i = 0; i < 170; i++) {
      if (i % 9 === 0) console.log(line((s.tick - from) / 60, s, eyeOf(w, s, SHAPE)))
      go({ drive: 1, lean: saves && i > 27 ? (i < 60 ? -side : 0) : side }, !saves || i < 27)
    }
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
