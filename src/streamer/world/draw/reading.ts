import { dot, FLOATS, sub, unit, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF, type State, type World } from '../types'
import type { View } from './eye'

// One thing to read at a time. Everything here has something written on it, and all of it at once is noise: so on every stretch of road one writing can be read, and all the others stand pale on their
// boards until it is their turn. Nobody keeps a list: where something is written is found in the corners themselves, for `write` gives them a stuff of their own (signs/hand.ts). Whoever says a stuff
// there writes something that is always there, as whoever speaks does.

/** A writing: its middle, which way it looks, how far it reaches from there, and how high all of it is. */
export interface Writing { mid: V3; out: V3; r: number; high: number }
const isWritten = (stuff: number): boolean => stuff === STUFF.written || stuff === STUFF.chalked || stuff === STUFF.marker

interface Run { low: [number, number, number]; high: [number, number, number]; out: [number, number, number] }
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
    // The next word on the same board, or somebody has gone on somewhere else.
    if (run && apart(run, d, i) > Math.max(0.8, 1.2 * (run.high[1] - run.low[1]))) run = null
    if (!run) runs.push(run = { low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], out: [d[i + 3]!, d[i + 4]!, d[i + 5]!] })
    for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) {
      const v = d[i + c * FLOATS + a]!
      if (v < run.low[a]!) run.low[a] = v
      if (v > run.high[a]!) run.high[a] = v
    }
  }
  return joined(runs.map(({ low, high, out }): Writing => ({
    mid: [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2], out: unit(out), r: Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2, high: high[1] - low[1],
  })), 0.3)
}
/** Those that look the same way and are not farther apart than `gap` of their height are one. */
export function joined(all: readonly Writing[], gap: number): Writing[] {
  const out: Writing[] = []
  for (const w of all) {
    const i = out.findIndex((o) => dot(o.out, w.out) > 0.9 && Math.hypot(...sub(o.mid, w.mid)) < o.r + w.r + gap * Math.max(o.high, w.high))
    if (i < 0) {
      out.push(w)
      continue
    }
    const o = out[i]!, d = sub(w.mid, o.mid), far = Math.hypot(...d), r = Math.max(o.r, w.r, (far + o.r + w.r) / 2), u = far ? Math.max(0, Math.min(1, (r - o.r) / far)) : 0
    out[i] = { mid: [o.mid[0] + d[0] * u, o.mid[1] + d[1] * u, o.mid[2] + d[2] * u], out: o.out, r, high: Math.max(o.high, w.high, Math.abs(d[1]) + (o.high + w.high) / 2) }
  }
  return out
}
/** The same writing in the frame of a copy: twelve numbers from `f` on, o, x, y and z, sized. */
export function placed({ mid, out, r, high }: Writing, d: ArrayLike<number>, f: number): Writing {
  const at = (v: V3, o: number): V3 => [0, 1, 2].map((a) => o * d[f + a]! + v[0] * d[f + 3 + a]! + v[1] * d[f + 6 + a]! + v[2] * d[f + 9 + a]!) as unknown as V3
  const k = Math.hypot(d[f + 6]!, d[f + 7]!, d[f + 8]!)
  return { mid: at(mid, 1), out: unit(at(out, 0)), r: r * k, high: high * k }
}

/** How much a pale one is left out, 0 to 1: a quarter of it stays (of four samples of a pixel, one). */
const PALE = 0.75
/** Ticks one is read at least before a better one takes over, how much better that has to be before and after, and how long it takes. */
const LEAST = 150, MUCH = 2.6, BETTER = 1.35, FADES = 18
/** So much of the picture's height it has to be to be read, and from how much on it is no better for being larger. */
const SMALL = 0.022, ENOUGH = 0.16

/** Which one is read: for the shaders the one now and the one before, each its middle and how far it reaches, and how far it has gone over to the one now; `pale`: how pale the others are. */
export interface Reading { now: Writing | null; was: Writing | null; u: number; pale: number }
interface Mine extends Reading { tick: number; since: number }
const kept = new WeakMap<State, Mine>()

/** How well one can read it from there, 0: not at all. */
function legible({ mid, out, r, high }: Writing, { at, ahead, right, up, wide, high: tall }: View, him: V3): number {
  const v = sub(mid, at), deep = dot(v, ahead)
  if (deep < 1.5) return 0
  const far = Math.hypot(...v), faces = -dot(out, v) / far
  if (faces < 0.3) return 0
  const size = high / (2 * tall * deep)
  if (size < SMALL) return 0
  const x = dot(v, right) / (deep * wide), y = dot(v, up) / (deep * tall), half = (r * faces) / (deep * wide)
  // All of it has to be in the picture.
  const cut = Math.max(0, Math.abs(x) + half - 1) / Math.max(half, 1e-3) + Math.max(0, Math.abs(y) + size - 1) / size
  if (cut > 0.5) return 0
  // Behind him nobody reads it.
  const h = sub(him, at), hd = dot(h, ahead), hidden = hd < deep && Math.abs(dot(h, right) / (hd * wide) - x) < half * 0.6 + 1 / (hd * wide) && Math.abs(dot(h, up) / (hd * tall) - y) < size * 0.6 + 1.6 / (hd * tall) ? 0.3 : 1
  return Math.min(size, ENOUGH) * (0.35 + 0.65 * faces) * (1 - 0.35 * Math.abs(x)) * (1 - cut) * hidden
}

/** The one to be read in this picture. `all` is asked for whatever is written anywhere now. */
export function reads(w: World, s: State, view: View, all: () => Iterable<Writing>): Reading {
  let me = kept.get(s)
  const gone = me ? s.tick - me.tick : -1
  if (me && gone === 0) return me
  if (!me || gone < 0 || gone > 40) kept.set(s, (me = { now: null, was: null, u: 1, pale: PALE, tick: s.tick, since: -1e6 }))
  me.tick = s.tick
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
  me.u = Math.min(1, me.u + Math.max(0, gone) / FADES)
  return me
}

/** How much of a writing is left out where that is not the one to be read. Needs AIR. */
export const UNREAD = `
float unread(vec3 p){
  if(moment.z<=0.) return 0.;
  float now_=1.-smoothstep(reads[0].w*1.03+.05,reads[0].w*1.03+.35,length(p-reads[0].xyz)), was_=1.-smoothstep(reads[1].w*1.03+.05,reads[1].w*1.03+.35,length(p-reads[1].xyz));
  return moment.z*(1.-max(now_*moment.y,was_*(1.-moment.y)));
}`
