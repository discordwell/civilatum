import { dot, FLOATS, sub, unit, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF, type State, type World } from '../types'
import { saysAt } from '../signs/names'
import type { View } from './eye'
import { KEPT, UNCUT } from './kept'

// One thing to read at a time. Everything here has something written on it, and all of it at once is noise: so on every stretch of road one writing has a little more light on its board than all the
// others (surface.ts, legible), which can be read all the same when somebody looks at them. Until 2026-12-31 they were pale and half see-through, and a stranger could read none of them. Nobody keeps a list: where something is written is found in the corners themselves, for `write` gives them a stuff of their own (signs/hand.ts). Whoever says a stuff
// there writes something that is always there, as whoever speaks does.

/** A writing: its middle, which way it looks, how far it reaches from there, half of how wide it is, and how high all of it is. */
export interface Writing { mid: V3; out: V3; r: number; half: number; high: number; /** The words, where somebody checks them (signs/names.ts); and of several that are one the line with the largest letters, to stand before. */ says?: string; line?: Writing }
export const isWritten = (stuff: number): boolean => {
  const own = stuff >= KEPT && stuff < UNCUT ? stuff - KEPT : stuff
  return own === STUFF.written || own === STUFF.chalked || own === STUFF.marker
}

interface Run { from: number; to: number; low: [number, number, number]; high: [number, number, number]; out: [number, number, number] }
/** Metres from what has been written so far to the corner at `i`. */
const apart = ({ low, high }: Run, d: Float32Array, i: number): number => Math.hypot(...[0, 1, 2].map((a) => Math.max(low[a]! - d[i + a]!, 0, d[i + a]! - high[a]!)))
/** What is written between two numbers of a sink: words that lie one after the other in it, and those on the same board made one. */
export function writings(d: Float32Array, from: number, to: number): Writing[] {
  const runs: Run[] = []
  let run: Run | null = null
  for (let i = from; i < to; i += 3 * FLOATS) {
    if (!isWritten(d[i + 9]!)) {
      run = null
      continue
    }
    // The next word on the same board; or somebody has gone on somewhere else, or on its back.
    if (run && (apart(run, d, i) > Math.max(0.8, 1.2 * (run.high[1] - run.low[1])) || run.out[0] * d[i + 3]! + run.out[1] * d[i + 4]! + run.out[2] * d[i + 5]! < 0.7)) run = null
    if (!run) runs.push(run = { from: i, to: i, low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], out: [d[i + 3]!, d[i + 4]!, d[i + 5]!] })
    run.to = i + 3 * FLOATS
    for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) {
      const v = d[i + c * FLOATS + a]!
      if (v < run.low[a]!) run.low[a] = v
      if (v > run.high[a]!) run.high[a] = v
    }
  }
  return joined(runs.map(({ from: first, to: last, low, high, out }): Writing => ({
    mid: [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2], out: unit(out), r: Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2,
    half: Math.hypot(high[0] - low[0], high[2] - low[2]) / 2, high: high[1] - low[1], says: saysAt(d, first, (last - first) / FLOATS),
  })), 0.3)
}
/** Those on one board are one: they look the same way, lie in one plane, and are no farther apart, to the side and up, than `gap` of the lower one's height. */
export function joined(all: readonly Writing[], gap: number): Writing[] {
  const out: Writing[] = []
  for (let w of all) {
    for (let i = 0; i < out.length; i++) {
      const one = both(out[i]!, w, gap)
      if (!one) continue
      // It has grown: another one may belong to it now.
      out.splice(i, 1)
      w = one
      i = -1
    }
    out.push(w)
  }
  return out
}
/** What two lines say that are one. A name nobody knows begins with a question mark. */
const both_ = (a?: string, b?: string): string | undefined => (!a || !b || a === b ? a ?? b : a.startsWith('?') ? b : b.startsWith('?') ? a : `${a} | ${b}`)
function both(a: Writing, b: Writing, gap: number): Writing | null {
  // (A page that has been crumpled looks a little every way.)
  if (dot(a.out, b.out) < 0.75) return null
  const d = sub(b.mid, a.mid), l = Math.hypot(a.out[0], a.out[2]) || 1, side: V3 = [a.out[2] / l, 0, -a.out[0] / l], u = dot(d, side), near = gap * Math.max(0.3, Math.min(a.high, b.high))
  if (Math.abs(dot(d, a.out)) > 0.6 || Math.abs(u) > a.half + b.half + near || Math.abs(d[1]) > (a.high + b.high) / 2 + near) return null
  const [p, q] = [a.line ?? a, b.line ?? b], line = a.says === undefined ? undefined : q.high > p.high ? q : p
  const [x0, x1] = [Math.min(-a.half, u - b.half), Math.max(a.half, u + b.half)], [y0, y1] = [Math.min(-a.high / 2, d[1] - b.high / 2), Math.max(a.high / 2, d[1] + b.high / 2)], x = (x0 + x1) / 2
  return { mid: [a.mid[0] + side[0] * x, a.mid[1] + (y0 + y1) / 2, a.mid[2] + side[2] * x], out: a.out, r: Math.hypot(x1 - x0, y1 - y0) / 2, half: (x1 - x0) / 2, high: y1 - y0, says: both_(a.says, b.says), line }
}
/** The same writing in the frame of a copy: twelve numbers from `f` on, o, x, y and z, sized. */
export function placed({ mid, out, r, half, high, says, line }: Writing, d: ArrayLike<number>, f: number): Writing {
  const at = (v: V3, o: number): V3 => [0, 1, 2].map((a) => o * d[f + a]! + v[0] * d[f + 3 + a]! + v[1] * d[f + 6 + a]! + v[2] * d[f + 9 + a]!) as unknown as V3
  const k = Math.hypot(d[f + 6]!, d[f + 7]!, d[f + 8]!)
  return { mid: at(mid, 1), out: unit(at(out, 0)), r: r * k, half: half * k, high: high * k, says, line: line && placed(line, d, f) }
}

/** Ticks one is read at least before a better one takes over, how much better that has to be before and after, and how long it takes. */
const LEAST = 150, MUCH = 2.6, BETTER = 1.35, FADES = 18
/** Every so many ticks it looks for a better one: hundreds of writings are asked for that. */
const LOOKS = 5
/** So much of the picture's height it has to be to be read, and from how much on it is no better for being larger. */
const SMALL = 0.022, ENOUGH = 0.16

/** Which one is read: for the shaders the one now and the one before, each its middle and how far it reaches, and how far it has gone over to the one now; `blank`: nothing is written on any of them (CHECKED). */
export interface Reading { now: Writing | null; was: Writing | null; u: number; blank?: boolean }
interface Mine extends Reading { tick: number; since: number }
const kept = new WeakMap<State, Mine>()
/** For whoever checks the signs (scripts/signs.mjs): none of them is the one that is read; and with `blank` nothing is written on any of them, so that one sees the boards behind the letters. */
export const CHECKED = { on: false, blank: false }

/** How well one can read it from there, 0: not at all. */
function legible({ mid, out, half: broad, high }: Writing, { at, ahead, right, up, wide, high: tall }: View, him: V3): number {
  const v = sub(mid, at), deep = dot(v, ahead)
  if (deep < 1.5) return 0
  const far = Math.hypot(...v), faces = -dot(out, v) / far
  if (faces < 0.3) return 0
  const size = high / (2 * tall * deep)
  if (size < SMALL) return 0
  const x = dot(v, right) / (deep * wide), y = dot(v, up) / (deep * tall), half = Math.max(0.01, (broad * faces) / (deep * wide))
  // All of it has to be in the picture.
  const cut = Math.max(0, Math.abs(x) + half - 1) / Math.max(half, 1e-3) + Math.max(0, Math.abs(y) + size - 1) / size
  if (cut > 0.5) return 0
  // What he stands before nobody reads: black letters round his face are what one sees, and not his face. A corner of it he may cover.
  const h = sub(him, at), hd = dot(h, ahead), [hx, hw] = [dot(h, right) / (hd * wide), 0.5 / (hd * wide)]
  const over = hd < deep && Math.abs(dot(h, up) / (hd * tall) - y) < size + 1.7 / (hd * tall) ? Math.max(0, Math.min(x + half, hx + hw) - Math.max(x - half, hx - hw)) / (2 * half) : 0, hidden = 1 - 0.92 * Math.min(1, over * 5)
  return Math.min(size, ENOUGH) * (0.35 + 0.65 * faces) * (1 - 0.35 * Math.abs(x)) * (1 - cut) * hidden
}

/** The one to be read in this picture. `all` is asked for whatever is written anywhere now. */
export function reads(w: World, s: State, view: View, all: () => Iterable<Writing>): Reading {
  let me = kept.get(s)
  const gone = me ? s.tick - me.tick : -1
  if (CHECKED.on) return { now: null, was: null, u: 1, blank: CHECKED.blank }
  if (me && gone === 0) return me
  const anew = !me || gone < 0 || gone > 40
  if (!me || anew) kept.set(s, (me = { now: null, was: null, u: 1, tick: s.tick, since: -1e6 }))
  me.tick = s.tick
  me.u = Math.min(1, me.u + Math.max(0, gone) / FADES)
  if (!anew && Math.floor(s.tick / LOOKS) === Math.floor((s.tick - gone) / LOOKS)) return me
  const him: V3 = s.fall?.him.at ?? [s.ride.at[0], s.ride.at[1] + 1.9, s.ride.at[2]], mine = me.now ? legible(me.now, view, him) : 0
  const best: [number, Writing][] = []
  const least = mine * (s.tick - me.since < LEAST ? MUCH : BETTER)
  for (const o of all()) {
    const k = legible(o, view, him)
    if (k > least && k > (best[3]?.[0] ?? 0)) {
      best.push([k, o])
      best.sort((a, b) => b[0] - a[0])
      best.length = Math.min(best.length, 4)
    }
  }
  const same = (a: Writing | null, b: Writing): boolean => !!a && Math.hypot(...sub(a.mid, b.mid)) < 0.5
  // Not one behind a wall.
  const next = best.find(([, o]) => same(me!.now, o) || !w.solid.ray(view.at, [o.mid[0] + o.out[0] * 0.4, o.mid[1] + o.out[1] * 0.4, o.mid[2] + o.out[2] * 0.4]))?.[1]
  if (next && !same(me.now, next)) Object.assign(me, { was: me.now, now: next, since: s.tick, u: me.now || gone >= 0 && gone <= 40 ? 0 : 1 })
  else if (!mine && me.now) Object.assign(me, { was: me.now, now: null, since: s.tick, u: 0 })
  return me
}

/** 1 on the writing that is to be read now and on the board round it, 0 on all others. Needs AIR. */
export const READ = `
float readNow(vec3 p){
  float now_=1.-smoothstep(reads[0].w*1.03+.05,reads[0].w*1.03+.6,length(p-reads[0].xyz)), was_=1.-smoothstep(reads[1].w*1.03+.05,reads[1].w*1.03+.6,length(p-reads[1].xyz));
  return max(now_*moment.y,was_*(1.-moment.y));
}`
