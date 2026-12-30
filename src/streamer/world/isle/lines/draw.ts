import { add, atIn, cross, FLOATS, hex, len, mix3, mul, Sink, smooth, stamp, sub, unit, WORLD, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { hero } from '../../hero'
import { MARK, PAPER } from '../../hero/bones'
import type { Shot, State, Wheel, World } from '../../types'
import { onBeat } from './beat'
import { open, playing } from './rules'
import { seenAt, unpack } from './track'
import type { LineDef, LineMe } from './types'

// What one sees of a line: strips of red rind, and himself as he was on his best run.

const RED = hex(0xd8302a), BRIGHT: RGB = [1.25, 0.42, 0.3], INNER = hex(0xffc34a)
const GLOSS = 1
/** Ticks in which one unrolls, and rolls itself up again when the tune dies. */
const T = { out: 44, in: 16, back: 60 }

/** A strip of cheese rind along these points, red above, yellow below: `u` of it lies there, the rest is rolled up at its end like a snail. */
export function rind(s: Sink, points: readonly V3[], wide: number, u: number, c: RGB = RED, ups: V3 = [0, 1, 0]): void {
  const far = [0]
  for (let i = 1; i < points.length; i++) far.push(far[i - 1]! + len(sub(points[i]!, points[i - 1]!)))
  const long = far.at(-1)!
  const out = Math.max(0.02, Math.min(1, u)) * long
  const n = Math.max(2, Math.ceil(out / 0.9))
  const at = (d: number): { o: V3; go: V3 } => {
    let i = 1
    while (i < far.length - 1 && far[i]! < d) i++
    const go = unit(sub(points[i]!, points[i - 1]!))
    return { o: add(points[i - 1]!, go, Math.min(d, long) - far[i - 1]!), go }
  }
  const thick = 0.07
  const edge = (d: number): { a: V3; b: V3; up: V3; go: V3; side: V3 } => {
    const { o, go } = at(d)
    const side = unit(cross(go, ups)), up = cross(side, go)
    // Nobody has cut it with a ruler.
    const w = wide * (1 + 0.07 * Math.sin(d * 2.3)) * (d < 0.4 ? 0.5 + d * 1.25 : 1)
    return { a: add(o, side, -w), b: add(o, side, w), up, go, side }
  }
  let was = edge(0)
  for (let i = 1; i <= n; i++) {
    const now = edge((i / n) * out)
    const lift = (p: V3, k: number, up: V3): V3 => add(p, up, k)
    s.quad(lift(was.a, thick, was.up), lift(was.b, thick, was.up), lift(now.b, thick, now.up), lift(now.a, thick, now.up), now.up, c, GLOSS)
    for (const k of [-1, 1] as const) {
      const [p, q] = k < 0 ? [was.a, now.a] : [was.b, now.b]
      s.quad(p, q, lift(q, thick, now.up), lift(p, thick, was.up), mul(now.side, k), INNER, 0)
    }
    was = now
  }
  // The rest of it, rolled up: red outside, and one sees the yellow in its turns.
  const rest = long - out
  const r = Math.sqrt((rest * thick * 1.7) / Math.PI + 0.012) + 0.05
  const { a, b, up, go, side } = was
  const mid = (p: V3): V3 => add(add(p, up, r + thick * 0.5), go, r * 0.4)
  const round = 12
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
    const p = q.rind?.(st, w)
    if (!p || p.length < 2) return
    const near = Math.min(...p.map((a) => Math.hypot(a[0] - shot.at[0], a[2] - shot.at[2])))
    if (near > 170) return
    const mine = i === me.got || i === me.on ? 1 : 0.4
    rind(s, p, q.wide ?? 0.34, u, mix3(RED, BRIGHT, Math.max(beat * 0.75 * mine, glad)))
  })
  if (lives) def.draw?.(s, st, me)
  if (me.since && !me.won && me.best) ghost(me, s, st, w, shot)
  if (me.done) def.after?.(s, st, (t - me.done) / 60)
}

const runs = new Map<string, number[] | null>()
const runOf = (best: string): number[] | null => {
  let r = runs.get(best)
  if (r === undefined) {
    if (runs.size > 8) runs.clear()
    runs.set(best, (r = unpack(best)))
  }
  return r
}
const PALE: RGB = [0.93, 0.9, 1]
/** He as he was then: all of him, but only his shape, as if he had been cut out of the paper the island is made of. */
function ghost(me: LineMe, sink: Sink, st: State, w: World, shot: Shot): void {
  const run = runOf(me.best)
  const was = run && seenAt(run, st.tick - me.since)
  if (!was) return
  const far = Math.hypot(was.at[0] - shot.at[0], was.at[1] - shot.at[1], was.at[2] - shot.at[2])
  const him = Math.hypot(was.at[0] - st.ride.at[0], was.at[1] - st.ride.at[1], was.at[2] - st.ride.at[2])
  if (far > 110 || him < 0.7 || st.ride.kind !== 'wheel') return
  const ride: Wheel = { ...st.ride, at: was.at, yaw: was.yaw, v: 5, side: 0, vy: 0, turn: was.gone, lean: was.lies ? 1.25 : was.lean, leanV: 0, up: [0, 1, 0], air: 0, crouch: 0, danger: 0, shift: 0, wet: 0, lip: 0, trouble: 0, wait: null, ring: undefined }
  // On a sheet of his own: what hangs loose on him swings by where he was a tick ago, and these are two.
  sheet.clear()
  hero(sheet, { ...st, ride, fall: null, rail: null, act: null, acting: undefined, hats: [], sway: [], swayV: [], rider: null, load: null, gifts: undefined, foot: null, held: null, input: { drive: 1, lean: 0, jump: false, squeak: false } }, w, shot)
  // The nearer he himself is to it the smaller it gets: it never stands before him.
  const small = Math.min(1, (him - 0.7) / 1.6)
  const d = sheet.data
  let bones = false
  for (let i = 0; i < sheet.n; i += FLOATS) {
    if (small < 1) for (let k = 0; k < 3; k++) d[i + k] = was.at[k]! + (d[i + k]! - was.at[k]!) * small
    // Where he hangs on bones their colours are no colours: he is told to be of paper instead.
    if (i % (3 * FLOATS) === 0) bones = d[i + 9]! <= MARK || (bones && flat(d, i))
    if (bones) {
      if (d[i + 9]! <= MARK) d[i + FLOATS + 9] = PAPER
      continue
    }
    const l = 0.86 + 0.14 * (d[i + 6]! * 0.3 + d[i + 7]! * 0.6 + d[i + 8]! * 0.1)
    d[i + 6] = PALE[0] * l
    d[i + 7] = PALE[1] * l
    d[i + 8] = PALE[2] * l
    d[i + 9] = 0
  }
  stamp(sink, sheet, WORLD)
}
const sheet = new Sink()
/** Bones are sent as triangles without any area: the last two corners of each are one (`bone`). */
const flat = (d: Float32Array, i: number): boolean => [0, 1, 2].every((k) => d[i + FLOATS + k] === d[i + 2 * FLOATS + k])

/** Points on a flat top: `f` its frame, `up` over its middle. */
export const onTop = (f: Frame, points: readonly (readonly [x: number, z: number])[], up: number): V3[] => points.map(([x, z]) => atIn(f, [x, up, z]))
