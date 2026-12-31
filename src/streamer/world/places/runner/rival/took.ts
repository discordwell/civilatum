import { add, clamp, cross, lerp, mix3, mul, smooth, stamp, unit, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { beats, quiet, which } from '../../../isle/beat'
import { wears } from '../../../hero/worn'
import { say } from '../../../ride'
import { regard } from '../../../ride/regard'
import { heightAt } from '../../../solid'
import type { State, Wheel, World } from '../../../types'
import { behind, beyond, LINE } from '../finish'
import { bends, BIG, soft } from './linen'
import { meOf, type Me } from './state'
import { timeOf } from './way'

// He goes through the washing, and it stays on him. The first time one sock of his own time, over his eyes, with its figure where his face is; whoever comes again has the whole line round his neck, and the rulers
// bend until it lets go.

/** A figure of his time on the line: the how-manieth it is, how far to the right it hangs, how wide it is, and how large. */
export interface Figure { i: number; c: string; at: number; wide: number; k: number }
const WIDE = 2.02, POINT = 0.92
export function figures({ last, before, other }: Pick<Me, 'last' | 'before' | 'other'>): Figure[] {
  if (!last) return []
  const k = other ? 1 : BIG, text = [...timeOf(last.ticks)], of = (c: string): number => (c === '.' ? POINT : WIDE) * k
  let x = (other ? 3.4 : before ? -1.1 : 1.5) - text.reduce((a, c) => a + of(c), 0) / 2
  return text.map((c, i) => { x += of(c); return { i, c, at: x - of(c) / 2 - (c === '.' ? 0.1 : 0.32) * k, wide: (c === '.' ? 0.18 : 0.44) * k, k } })
}

/** Ticks he wears the sock; ticks the rulers hold the line, and for how many he drags it behind him. */
const WORN = 84, HOLDS = 15, DRAGS = 88
/** So far before the line his nose is in it; beside this there is none; and nobody who flies over it. */
const NOSE = 0.8, ENDS = 6.2

export function takes(me: Me, s: State): void {
  const r = s.ride as Wheel, it = me.took
  if (it && !it.off) {
    const t = s.tick - it.tick
    if (it.what === 'line' && t === HOLDS) say(s, 'sproing', 2, r.at, 1)
    // He turns to whoever may know what has happened, and one reads it off him.
    if (it.what === 'sock' && t === 5) regard(r, WORN / 60, 0)
    if (it.what === 'line' && t === HOLDS + 20) regard(r)
    if (t < (it.what === 'sock' ? WORN : DRAGS) && !s.fall && !s.held && !s.rail) return
    it.off = { tick: s.tick, at: r.at, yaw: r.yaw, v: r.v }
    say(s, 'leaf', 1, r.at, 1)
    if (!s.fall) regard(r)
    return
  }
  if (it || !me.last || s.tick === me.last.tick || s.fall || s.held || r.v < 1.5) return
  const { far, right } = beyond(r.at), [fx] = [beyond([r.at[0] + Math.cos(r.yaw), 0, r.at[2] - Math.sin(r.yaw)]).far - far]
  if (far < LINE.far - NOSE || far > LINE.far + 0.8 || Math.abs(right) > ENDS || fx < 0.4 || r.at[1] > behind(0, 0)[1] + LINE.high - 3.4) return
  const near = figures(me).filter((f) => f.c !== '.').sort((a, b) => Math.abs(a.at + 0.2 - right) - Math.abs(b.at + 0.2 - right))[0]
  if (!near) return
  if (!beats((me.beat ??= quiet()), s)) return
  me.took = { tick: s.tick, what: which(me.beat, 2) ? 'line' : 'sock', i: near.i, figure: near.c, right, off: null }
  say(s, me.took.what === 'sock' ? 'fwip' : 'canvas', 3, r.at, 1)
}

// ---- the sock

/** Down over his helmet and before his eyes, and from his chin on it flies: so many of its metres for one of his head's, how round it lies about him, where it begins, and from where on it is loose. */
const K = 1.4, ROUND = 0.82, TOP: V3 = [0.42, 0.93, 0], LOOSE = 1.9
const slope = (u: number, t: number): number => -1.32 * smooth((u + 0.14) / 0.5) + (u > LOOSE ? (u - LOOSE) * (0.75 + 0.5 * Math.sin(t * 0.55 - u * 4)) : 0)
/** Its middle line, a point every so often: ahead of his head's middle and up, and which way it goes there. */
function middle(t: number): { x: number; y: number; a: number }[] {
  let [x, y] = [TOP[0], TOP[1]]
  return Array.from({ length: 45 }, (_, i) => { const a = slope(i * 0.05, t), p = { x, y, a }; x += Math.cos(a) * 0.05; y += Math.sin(a) * 0.05; return p })
}
const blind = (s: State): number => { const it = meOf(s)?.took; return it?.what === 'sock' && !it.off ? s.tick - it.tick : -1 }
wears('runner.sock', { pose(p, s) {
  const t = blind(s)
  if (t < 0) return
  // He sees nothing, and feels for where it goes on.
  const k = smooth(t / 9), feels = 0.16 * Math.sin(t * 0.22)
  p.hands = [mix3(p.hands[0], [0.72, 0.42 + feels, -0.46], k), mix3(p.hands[1], [0.72, 0.42 - feels, 0.46], k)]
  Object.assign(p, { splay: k, cock: p.cock + 0.12 * k * Math.sin(t * 0.17), you: 1 })
}, draw(sink, s, { head }) {
  const it = meOf(s)?.took
  if (it?.what !== 'sock' || it.off) return
  const t = s.tick - it.tick, line = middle(t), long = 1 - 0.45 * Math.exp(-t / 2.5) * Math.cos(t * 0.9)
  const at = (x: number, y: number, out: number): { at: V3; n: V3 } => {
    const u = Math.max(0, -y * K * long) / 0.05, i = Math.min(line.length - 2, Math.floor(u)), [p, q] = [line[i]!, line[i + 1]!], f = u - i
    // On top it is flat, and before his face it goes round to his cheeks.
    const a = lerp(p.a, q.a, f), w = (x * K) / ROUND, up = Math.cos(a), n: V3 = unit([-Math.sin(a) * Math.cos(w), up * Math.cos(w * 0.8), Math.sin(w)]), o = -ROUND * (1 - Math.cos(w)) + out * Math.cos(w)
    const v: V3 = [lerp(p.x, q.x, f) - Math.sin(a) * o, lerp(p.y, q.y, f) + up * o, -Math.sin(w) * (ROUND + out)]
    const dir = (w: V3): V3 => add(add(mul(head.x, w[0]), head.y, w[1]), head.z, w[2])
    return { at: add(head.o, dir(v)), n: unit(dir([n[0], n[1], -n[2]])) }
  }
  bends(sink, soft(it.figure, it.i), at)
} })

/** What has come off him: it stays behind in the air, turns, and lies there. */
export function left(sink: Sink, me: Me, s: State, w: World, part: Sink, k: number): void {
  const it = me.took
  if (it?.what !== 'sock' || !it.off) return
  const t = (s.tick - it.off.tick) / 60, [c, n] = [Math.cos(it.off.yaw), -Math.sin(it.off.yaw)], goes = it.off.v * 0.42 * (1 - Math.exp(-t * 1.6)) / 1.6
  const x = it.off.at[0] + c * goes + n * 0.9 * Math.min(t, 1.4), z = it.off.at[2] + n * goes - c * 0.9 * Math.min(t, 1.4), floor = heightAt(w.land, x, z) + 0.06, y = it.off.at[1] + 3.4 + 2.2 * t - 3.1 * t * t
  const lies = smooth(clamp(1.6 - (y - floor))), a = it.off.yaw + 2 + t * 5 * (1 - lies), tip = (1 - lies) * t * 6
  const flat: Frame = { o: [x, Math.max(floor, y), z], x: [Math.cos(a), 0, -Math.sin(a)], y: [Math.sin(a), 0, Math.cos(a)], z: [0, 1, 0] }, up: V3 = unit([Math.sin(tip) * 0.8, Math.cos(tip), 0.3 * Math.sin(tip * 0.7)])
  const zz = unit(mix3(up, flat.z, lies)), xx = unit(cross(flat.y, zz))
  stamp(sink, part, { o: flat.o, x: xx, y: cross(zz, xx), z: zz }, k)
}

// ---- the whole line

/** How far the rulers lean after him: until it lets go, and then they swing. */
export function leans(me: Me, tick: number): number {
  const t = me.took?.what === 'line' ? tick - me.took.tick : -1
  return t < 0 ? 0 : t < HOLDS ? 0.27 * (t / HOLDS) ** 1.5 : 0.27 * Math.cos((t - HOLDS) * 0.42) * Math.exp(-(t - HOLDS) / 24)
}
/** Is it off its rulers? */
const loose = (me: Me, tick: number): boolean => me.took?.what === 'line' && tick - me.took.tick >= HOLDS
/** So much smaller what hangs on it is once he has it: three metres of socks before his nose are too many. */
export const shrinks = (me: Me, tick: number): number => (loose(me, tick) ? 1 - 0.42 * smooth((tick - me.took!.tick - HOLDS) / 16) : 1)

/** Where a point of the rope is, `x` metres to the right of its middle, and which way what hangs there hangs: `rests` where it is when nobody has it. */
export function dragged(me: Me, s: State, w: World, x: number, rests: V3, tops: readonly [V3, V3]): { at: V3; down: V3 | null } {
  const it = me.took
  if (it?.what !== 'line') return { at: rests, down: null }
  const t = s.tick - it.tick, { at, yaw } = it.off ?? s.ride, [c, n] = [Math.cos(yaw), -Math.sin(yaw)], side = x < it.right ? 0 : 1, u = Math.min(1, Math.abs(x - it.right) / (side ? LINE.right - it.right : it.right - LINE.left)), k = side * 2 - 1
  const neck: V3 = [at[0] + c * 0.35, at[1] + 2.75, at[2] + n * 0.35]
  const held = mix3(rests, add(mix3(neck, tops[side]!, u), [0, -0.5 * u * (1 - u), 0]), smooth(t / 5))
  if (t < HOLDS) return { at: held, down: null }
  // It hangs from him to both sides like a garland: behind him it would be between him and whoever looks.
  const wave = 0.16 * u * Math.sin(s.tick * 0.4 - u * 5 + side), v = Math.min(u, 0.7), ends = u - v, back = 0.9 * v, out = k * (0.75 + 2.5 * v + 0.6 * ends + wave)
  const flies: V3 = [neck[0] - c * back - n * out, neck[1] - 0.15 - 0.5 * v + wave - 3.4 * ends, neck[2] - n * back + c * out]
  let p = mix3(held, flies, smooth((t - HOLDS) / 13))
  let down = unit([-c * (0.42 + wave) - n * 0.2 * k, -1, -n * (0.42 + wave) + c * 0.2 * k])
  if (it.off) {
    const f = (s.tick - it.off.tick) / 60, floor = heightAt(w.land, p[0], p[2]) + 0.07, y = p[1] - 7.5 * f * f
    if (y < floor + 0.5) down = unit(mix3([down[0], 0, down[2]], down, clamp((y - floor) * 2)))
    p = [p[0] + c * it.off.v * 0.25 * Math.min(f, 0.7), Math.max(floor, y), p[2] + n * it.off.v * 0.25 * Math.min(f, 0.7)]
  }
  return { at: p, down }
}
