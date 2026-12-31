import { add, atIn, cross, FLOATS, hex, len, mix3, mul, Sink, smooth, stamp, sub, turned, unit, within, WORLD, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { block, line as rod } from '../../../roll/props/kit'
import { hero } from '../../hero'
import { MARK } from '../../hero/bones'
import { INK, write } from '../../signs'
import { STUFF, type Shot, type State, type Wheel, type World } from '../../types'
import { onBeat } from './beat'
import { THICK, thickOf } from './carpet'
import { open, playing } from './rules'
import { seenAt, unpack } from './track'
import type { LineDef, LineMe } from './types'

// What one sees of a line: strips of red rind, and himself as he was on his best run.

const RED = hex(0xd8302a), BRIGHT: RGB = [1.25, 0.42, 0.3], INNER = hex(0xffc34a)
const GLOSS = 1
/** Ticks in which one unrolls, and rolls itself up again when the tune dies. */
const T = { out: 44, in: 16, back: 60 }

/** How it lies across its width, from its middle (0) to its edge (1): how high, and how dark. It is limp: its hem is round, and lies on whatever is under it. */
const ACROSS = [[0, 0.036, 1], [0.45, 0.032, 0.98], [0.84, 0.03, 0.86], [0.96, 0.046, 0.94], [1, 0.004, 0.5]] as const
/** The shadow at its hem, in metres: what is under it is in the shade there, a little more of it on the side away from the sun. */
const SHADED = { c: hex(0x7a5650), to: 0.018, from: 0.05, sun: [-0.8, 0, 0.6] as V3 }
/** A strip of cheese rind along these points, red above, yellow below: `u` of it lies there, the rest is rolled up at its end like a snail, and `more` metres with it. `over` puts a point of it onto
 * what lies there, where that is not flat. */
export function rind(s: Sink, points: readonly V3[], wide: number, u: number, c: RGB = RED, more = 0, over: ((p: V3) => V3) | null = null, ups: V3 = [0, 1, 0]): void {
  const far = [0]
  for (let i = 1; i < points.length; i++) far.push(far[i - 1]! + len(sub(points[i]!, points[i - 1]!)))
  const long = far.at(-1)!
  const out = Math.max(0.02, Math.min(1, u)) * long
  // On a wire there is nothing under it to lie on.
  const lies = wide > 0.15, n = Math.max(2, Math.ceil(out / (lies ? 0.42 : 0.9)))
  const at = (d: number): { o: V3; go: V3 } => {
    let i = 1
    while (i < far.length - 1 && far[i]! < d) i++
    const go = unit(sub(points[i]!, points[i - 1]!))
    return { o: add(points[i - 1]!, go, Math.min(d, long) - far[i - 1]!), go }
  }
  const thick = THICK
  const edge = (d: number): { a: V3; b: V3; up: V3; go: V3; side: V3; row: V3[] } => {
    const { o, go } = at(d)
    const side = unit(cross(go, ups)), up = cross(side, go)
    // Nobody has cut it with a ruler.
    const w = wide * (1 + 0.07 * Math.sin(d * 2.3)) * (d < 0.4 ? 0.5 + d * 1.25 : 1)
    const on = (k: number, high: number): V3 => { const p = add(o, side, w * k); return add(over ? over(p) : p, up, high) }
    // Here and there it does not quite touch: on one side, and then on the other.
    const row = [...ACROSS.slice(1).reverse().map(([k, y]) => [-k, y] as const), ...ACROSS.map(([k, y]) => [k, y] as const)].map(([k, y]) => on(k, y + (Math.abs(k) < 1 ? 0.022 * Math.abs(k) * Math.max(0, Math.sin(d * 1.7 + k * 2.1)) : 0)))
    return { a: on(-1, 0), b: on(1, 0), up, go, side, row }
  }
  const tones = [...ACROSS.slice(1).reverse(), ...ACROSS].map(([, , k]) => k)
  let was = edge(0)
  for (let i = 1; i <= n; i++) {
    const now = edge((i / n) * out)
    for (let k = 1; k < now.row.length; k++) {
      const [p, q, r, t] = [was.row[k - 1]!, was.row[k]!, now.row[k]!, now.row[k - 1]!], nn = unit(cross(sub(t, p), sub(q, p)))
      const hem = k === 1 || k === now.row.length - 1, dark = (tones[k - 1]! + tones[k]!) / 2
      s.quad(p, q, r, t, nn[0] * now.up[0] + nn[1] * now.up[1] + nn[2] * now.up[2] < 0 ? mul(nn, -1) : nn, hem ? mul(INNER, 0.8) as RGB : mul(c, dark) as RGB, STUFF.cloth)
    }
    if (lies) for (const k of [-1, 1] as const) {
      const lee = Math.max(0, -k * (now.side[0] * SHADED.sun[0] + now.side[2] * SHADED.sun[2])), by = (f: typeof now): V3 => { const p = add(k < 0 ? f.a : f.b, f.side, k * (SHADED.to + (SHADED.from - SHADED.to) * lee)); return add(over ? over(p) : p, f.up, 0.003) }
      s.quad(add(k < 0 ? was.a : was.b, was.up, 0.003), add(k < 0 ? now.a : now.b, now.up, 0.003), by(now), by(was), now.up, SHADED.c, 0)
    }
    was = now
  }
  // The rest of it, rolled up: red outside, and one sees the yellow in its turns.
  const r = thickOf(long - out + more)
  const { a, b, up, go, side } = was
  const mid = (p: V3): V3 => add(add(p, up, r + thick * 0.5), go, r * 0.4)
  const round = r > 0.4 ? 20 : 12
  const on = (p: V3, i: number, k: number): V3 => add(add(mid(p), up, Math.cos((i / round) * 6.2832) * r * k), go, Math.sin((i / round) * 6.2832) * r * k)
  for (let i = 0; i < round; i++) {
    const m = ((i + 0.5) / round) * 6.2832
    const out3 = add(mul(up, Math.cos(m)), go, Math.sin(m))
    s.quad(on(a, i, 1), on(b, i, 1), on(b, i + 1, 1), on(a, i + 1, 1), out3, c, GLOSS)
    for (const [p, k] of [[a, -1], [b, 1]] as const) {
      const face = mul(side, k)
      s.quad(on(p, i, 1), on(p, i + 1, 1), on(p, i + 1, 0.62), on(p, i, 0.62), face, INNER, 0)
      s.quad(on(p, i, 0.62), on(p, i + 1, 0.62), on(p, i + 1, 0.3), on(p, i, 0.3), face, c, 0)
      s.quad(on(p, i, 0.3), on(p, i + 1, 0.3), mid(p), mid(p), face, INNER, 0)
    }
  }
}

/** How much of the strip on piece `i` lies there: that of the first one always, the next one's as soon as he is on the piece before. When he has come off they
 * roll up, and those come out again from which it goes on. */
function laid(def: LineDef, me: LineMe, i: number, t: number): number {
  if (i === 0) return 1
  if (!me.got || i > me.got) return 0
  // The newest has come with the last bar; those before it lie there already.
  const out = i === me.got ? smooth((t - me.came - 6) / T.out) : 1
  if (!me.off) return out
  const back = open(def, me, i) ? smooth((t - me.off - T.back) / T.out) : 0
  return Math.max(back, Math.min(out, 1 - smooth((t - me.off) / T.in)))
}

export function drawLine(def: LineDef, me: LineMe, s: Sink, st: State, w: World, shot: Shot): void {
  const t = st.tick
  const lives = playing(me)
  // On each beat they are a little brighter: one sees that it plays.
  const beat = lives ? onBeat(t, me.came, me.got) : 0
  const glad = me.won ? Math.max(0, 1 - (t - me.won) / 200) : 0
  def.pieces.forEach((q, i) => {
    const u = me.won && i <= me.got ? 1 : laid(def, me, i, t)
    if (u <= 0.01) return
    const p = q.rind?.(st, w, me.out[i]!)
    if (!p || p.length < 2) return
    const near = Math.min(...p.map((a) => Math.hypot(a[0] - shot.at[0], a[2] - shot.at[2])))
    if (near > 170) return
    const mine = i === me.got || i === me.on ? 1 : 0.4
    rind(s, p, q.wide ?? 0.34, u, mix3(RED, BRIGHT, Math.max(beat * 0.75 * mine, glad)), (q.rest ?? 0) * (1 - me.out[i]!), q.over?.(st) ?? null)
  })
  if (lives) def.draw?.(s, st, me)
  if (me.since && !me.won && me.best) ghost(def, me, s, st, w, shot)
  if (me.done) {
    def.after?.(s, st, (t - me.done) / 60)
    if (def.time) time(s, def.time, me, t)
  }
}

/** Seconds and a tenth, by hand on a piece of a carton that drops down on its string when he has bowed; red if nobody has been faster. That is all there is to say about it. */
const TIME = { half: [0.8, 0.42, 0.03] as V3, drops: 60, swings: 90 }
function time(s: Sink, f: Frame, me: LineMe, t: number): void {
  const u = Math.max(0, (me.won ? t - me.won : 1e6) - TIME.drops) / TIME.swings
  if (!u) return
  const k = Math.exp(-u * 3), up = 0.5 * Math.max(0, 1 - u * 6), g = within(f, turned([0, up - TIME.half[1], 0], 0, 0, -0.04 + 0.5 * k * Math.sin(u * 14))), old = me.last > me.took
  for (const x of [-1, 1]) rod(s, WORLD, atIn(g, [x * TIME.half[0] * 0.8, TIME.half[1], 0]), atIn(f, [x * TIME.half[0] * 0.3, 0.24, 0]), 0.014, INK, 3)
  block(s, g, TIME.half, CARTON, 0.02, STUFF.flat)
  write(s, { ...g, o: atIn(g, [0, old ? 0.13 : 0, TIME.half[2] + 0.004]) }, (me.last / 60).toFixed(1), { stuff: STUFF.flat, high: old ? 0.32 : 0.52, wide: 1.4, lines: 1, middle: true, seed: 3, fat: 0.8, ...(!old && { colour: RED }) })
  if (old) write(s, { ...g, o: atIn(g, [0, -0.23, TIME.half[2] + 0.004]) }, `best ${(me.took / 60).toFixed(1)}`, { stuff: STUFF.flat, high: 0.19, wide: 1.4, lines: 1, middle: true, seed: 5, colour: RED })
}
/** Not in the shade of whoever stands before it: one wants to read it at any hour. */
const CARTON = hex(0xe9c68c)

const runs = new Map<string, number[] | null>()
const runOf = (best: string): number[] | null => {
  let r = runs.get(best)
  if (r === undefined) {
    if (runs.size > 8) runs.clear()
    runs.set(best, (r = unpack(best)))
  }
  return r
}
/** How much of him is there at most; and where he fades: when he is so near to himself (metres), and when he is nearer to the eye than so much of the way to
 * himself. He is there for whoever is behind him or before him, and for nobody else. */
const PALE = { most: 0.85, him: [1.2, 3.6], eye: [0.62, 1.05] } as const
const ramp = ([from, to]: readonly [number, number], v: number): number => smooth((v - from) / (to - from))
/** He as he was then: a pale picture of him, and one sees through it. */
function ghost(def: LineDef, me: LineMe, sink: Sink, st: State, w: World, shot: Shot): void {
  const run = runOf(me.best)
  const seen = run && seenAt(run, st.tick - me.since)
  if (!seen || st.ride.kind !== 'wheel') return
  // On the car and on the wagons he is where they are now, and not where they were then.
  const whose = (on: number): Frame | null | undefined => (on ? def.pieces[on - 1]?.carries?.(st) : WORLD)
  const mine = whose(seen.on)
  if (!mine) return
  const was = { ...seen, at: atIn(mine, seen.at), yaw: seen.yaw + Math.atan2(-mine.x[2], mine.x[0]) }
  // Where the two of them are not beside each other this time he goes from one to the other as a ghost does.
  const jumps = Math.min(1, ...[seen.from, seen.to].map((q) => {
    const there = q && whose(q.on)
    return !q || (there && len(sub(atIn(there, q.there), atIn(mine, q.at))) < 3) ? 1 : smooth(q.far)
  }))
  const far = len(sub(was.at, shot.at)), own = len(sub(st.ride.at, shot.at))
  const much = PALE.most * jumps * ramp(PALE.him, len(sub(was.at, st.ride.at))) * ramp(PALE.eye, far / Math.max(own, 1)) * (1 - smooth((far - 80) / 30))
  if (much < 0.02) return
  const ride: Wheel = { ...st.ride, at: was.at, yaw: was.yaw, v: 5, side: 0, vy: 0, turn: was.gone, lean: was.lies ? 1.25 : was.lean, leanV: 0, up: [0, 1, 0], air: 0, crouch: 0, danger: 0, shift: 0, wet: 0, lip: 0, trouble: 0, wait: null, ring: undefined }
  // On a sheet of his own: what hangs loose on him swings by where he was a tick ago, and these are two.
  sheet.clear()
  hero(sheet, { ...st, ride, fall: null, rail: null, act: null, acting: undefined, hats: [], sway: [], swayV: [], rider: null, load: null, gifts: undefined, foot: null, held: null, input: { drive: 1, lean: 0, jump: false, squeak: false } }, w, shot)
  // Only what hangs on bones can be pale (draw/skin.ts): his whiskers stay away.
  const d = sheet.data, one = 3 * FLOATS
  let [bones, n] = [false, 0]
  for (let i = 0; i < sheet.n; i += one) {
    const first = d[i + 9]! <= MARK
    bones = first || (bones && flat(d, i))
    if (!bones) continue
    d.copyWithin(n, i, i + one)
    if (first) d[n + FLOATS + 9] = much
    n += one
  }
  sheet.n = n
  stamp(sink, sheet, WORLD)
}
const sheet = new Sink()
/** Bones are sent as triangles without any area: the last two corners of each are one (`bone`). */
const flat = (d: Float32Array, i: number): boolean => [0, 1, 2].every((k) => d[i + FLOATS + k] === d[i + 2 * FLOATS + k])

/** Points on a flat top: `f` its frame, `up` over its middle. */
export const onTop = (f: Frame, points: readonly (readonly [x: number, z: number])[], up: number): V3[] => points.map(([x, z]) => atIn(f, [x, up, z]))
