import { clamp, len, mul, smooth, sub, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { heightAt } from '../../solid'
import type { State, World } from '../../types'
import { told, type Guide } from '../now'
import type { DawMe } from './fetch'
import { jackdaw } from './jackdaw'
import type { Staged, Wish } from './staged'

// The jackdaw shows him where the next bell is (fetch.ts says who she is). She sits on it and calls; she comes to him, lands before him and looks; she flies ahead of him. She never comes a third time to somebody who has gone elsewhere twice, not for a good while.
// Here is what she does, and where she would be if nobody looked (`me.at`): on the way, ahead of him. Where one sees her do it is in the picture, and that is worked out as it is drawn (staged.ts).

const DAW = 'jackdaw'
/** Metres from the bell, as he rides them, to which she goes on sitting there, if it goes straight to it; and from which on she is there already when he comes: she shows him every bend up to there. */
const FAR = 52, THERE = 8
/** So near to him, in metres, she no longer sits on the bell: then it is his, and nothing flies before the two of them. */
const HIS = 15
/** Ticks he has stood until she comes; so long she looks at him; and so long she waits for him to come along. */
const STOOD = 130, LOOKS = 62, WAITS = 60 * 24
/** Before him she stands for so many ticks, and then on the way, where he has to look round for her. */
const SHOWS = [190, 260] as const
/** So far before him she lands, and is, in metres, at a walk and at speed; and so near where he could cut a corner. Up on something narrow it is the point of the way that is so near: whoever steers at her there does not steer across it; and on a rail, where nobody has to steer, it is where he looks. */
const LANDS = 8.5, LEADS = [9.5, 15] as const, CLOSE = 6.5, NOSE = 3
/** So far beside the way he looks, in radians, one still sees her in the picture. */
const SEEN = 1.05
/** How fast she is, metres a second, by herself; and where he does not see her. So near she has to be before one sees her come. */
const FAST = 27, UNSEEN = { fast: 62, far: 130 }, COMES = 34
/** When he has stood for so many ticks she does not fly on the spot before him: she sits down. */
const RESTS = 36
/** So often she looks whether he comes along; so many metres he has to have come nearer meanwhile, or the way goes on no farther round from where he looks than that, in radians; and so long she leaves him in peace if not, each time longer. */
const ASKS = 60 * Number(process.env.ASKS ?? 10), NEARER = 6, TURNED = 0.9, PEACE = 60 * 22
/** Seconds from one call to the next, on the bell and before him, and ticks as she flies; and how long one takes. */
const CALLS = [4.6, 3.2] as const, FLYING = { every: 330, at: 120 } as const, CALL = 0.5

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const top = (w: World, x: number, from: number, z: number): number => w.solid.under(x, from, z)?.y ?? -1e3

/** The point of the way so many metres on from where he is, and which way it goes there. */
function ahead(way: readonly V3[], at: V3, metres: number): { at: V3; yaw: number } {
  let k = 0
  for (let i = 1; i < way.length; i++) if (flat(way[i]!, at) < flat(way[k]!, at)) k = i
  let left = metres
  for (; k < way.length - 1; k++) {
    const a = way[k]!, b = way[k + 1]!, d = flat(a, b)
    // Where something lifts him up she waits beside it, and does not fly up without him.
    if (b[1] - a[1] > 5 && b[1] - a[1] > d * 1.6 && b[1] - at[1] > 5) return { at: a, yaw: Math.atan2(at[2] - a[2], a[0] - at[0]) }
    if (d >= left || k === way.length - 2) { const u = clamp(left / (d || 1)); return { at: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) } }
    left -= d
  }
  return { at: way.at(-1)!, yaw: 0 }
}
/** She goes there, no faster than that; true when she is there. */
function goes(me: DawMe, to: V3, fast: number): boolean {
  const d = sub(to, me.at), l = len(d), u = Math.min(1, fast / 60 / (l || 1))
  me.at = [me.at[0] + d[0] * u, me.at[1] + d[1] * u, me.at[2] + d[2] * u]
  return l * (1 - u) < 0.5
}
const now = (me: DawMe, s: State, does: DawMe['does']): void => { me.does = does; me.since = s.tick; me.from = me.at; me.sat = undefined }

/** Whether it is this that she is about. */
export const shows = (me: DawMe): boolean => me.does === 'perches' || me.does === 'comes' || me.does === 'waits' || me.does === 'leads'
/** One tick of it. */
export function guides(me: DawMe, s: State, w: World, g: Guide): void {
  const r = s.ride, p = r.at, t = s.tick - me.since, busy = !!s.fall || !!s.held || !!s.hang || (r.kind === 'wheel' && r.wet > 0.4)
  me.idle = Math.abs(r.v) < 0.7 && !r.air && !busy ? (me.idle ?? 0) + 1 : 0
  const wants = !g.stays && !busy && s.tick >= (me.peace ?? 0) && ((g.left > (bends(g, p) ? THERE * 1.6 : FAR) && !s.rail) || me.idle > STOOD) && g.left > THERE
  if (g.stays && me.does !== 'perches') now(me, s, 'perches')
  const fast = flat(me.at, p) > UNSEEN.far ? UNSEEN.fast : FAST
  const calls = (every: number): void => { if (me.sat && t % Math.round(every * 60) === 30) say(s, DAW, 2, me.at, 1, DAW) }
  switch (me.does) {
    case 'perches': {
      me.sat = goes(me, g.sits, fast) || undefined
      calls(CALLS[0])
      // She has sat there long enough for him to see it.
      if (wants && (t > 90 || me.idle > STOOD)) { now(me, s, 'comes'); me.on = false; me.came = s.tick }
      return
    }
    case 'comes': {
      if (!wants && g.left < THERE) return now(me, s, 'perches')
      // He rolls: she comes along with him and is before him, without a stop.
      const rolls = Math.abs(r.v) > 3.5, to = ahead(g.way, p, rolls ? LEADS[0] + 3 : LANDS).at
      if (rolls) { if (goes(me, to, fast)) { now(me, s, 'leads'); me.left = g.left; me.asked = s.tick } }
      else if (goes(me, [to[0], Math.max(to[1] - 3, top(w, to[0], to[1] + 3, to[2])), to[2]], fast)) { say(s, 'jackdaw-sets-down', 1, me.at, 0.6, DAW); now(me, s, 'waits'); me.sat = true }
      return
    }
    case 'waits': {
      me.sat = true
      calls(CALLS[1])
      // First she looks at him. Then he comes along, or he has already ridden past her.
      if ((t > LOOKS && Math.abs(r.v) > 1.2) || flat(me.at, p) > 14 || (Math.abs(r.v) > 2 && flat(me.at, p) < 4.5)) { now(me, s, 'leads'); me.left = g.left; me.asked = s.tick }
      // He stands there still: then she shows him where it goes, a little way ahead on it, and comes back before him, in turns.
      else if (t > (me.on ? SHOWS[1] : SHOWS[0]) && me.idle > 60 && s.tick - (me.came ?? 0) < WAITS) { const on = !me.on; now(me, s, 'comes'); me.on = on }
      else if (t > WAITS || (t > SHOWS[1] && s.tick - (me.came ?? 0) >= WAITS)) { me.peace = s.tick + PEACE; now(me, s, 'perches') }
      return
    }
    case 'leads': {
      if (g.left < THERE) return now(me, s, 'perches')
      if (me.idle > STOOD) { now(me, s, 'comes'); me.on = false; me.came = s.tick; return }
      const ground = heightAt(w.land, p[0], p[2]), high = Number.isFinite(ground) && p[1] - ground > 2.5
      // He has slipped off it on his way up: then he wants it, and she begins again with him from the foot.
      if (me.high && (s.fall || (!high && !r.air))) { me.asked = s.tick; me.left = Infinity; me.not = 0 }
      if (!r.air && !s.fall) me.high = high
      if (s.tick - (me.asked ?? 0) > ASKS) {
        // Or he has only just turned round, and now he comes.
        if (!busy && g.left > (me.left ?? 0) - NEARER && Math.abs(asideOf(s, before(s, w, g).at)) > TURNED) { me.not = (me.not ?? 0) + 1; me.peace = s.tick + PEACE * me.not; return now(me, s, 'perches') }
        me.not = 0
        me.left = g.left
        me.asked = s.tick
      }
      me.at = before(s, w, g).at
      if (t % FLYING.every === FLYING.at) say(s, DAW, 2, me.at, 0.8, DAW)
    }
  }
}
/** Up there on something: not on the ground. */
const isHigh = (s: State, w: World): boolean => { const [x, y, z] = s.ride.at, ground = heightAt(w.land, x, z); return Number.isFinite(ground) && y - ground > 2.5 }
/** The point of the way at which whoever wants to go on should look now; `exactly`: up there, where beside it is over the edge. */
function before(s: State, w: World, g: Guide): { at: V3; exactly: boolean } {
  const { at: p, yaw, v } = s.ride, way = (a: V3, b: V3): number => Math.atan2(a[2] - b[2], b[0] - a[0])
  if (s.rail) return { at: [p[0] + Math.cos(yaw) * CLOSE, p[1], p[2] - Math.sin(yaw) * CLOSE], exactly: true }
  // Up on planks and ridges it is nearer, or he would cut the corner; and where it bends, and before a plank or a leaf that he has to meet.
  if (isHigh(s, w) || g.climbs) { const nose = way(p, ahead(g.way, p, NOSE).at); return { at: [p[0] + Math.cos(nose) * CLOSE, ahead(g.way, p, CLOSE).at[1], p[2] - Math.sin(nose) * CLOSE], exactly: true } }
  const long = ahead(g.way, p, clamp(LEADS[0] + Math.abs(v) * 0.7, LEADS[0], LEADS[1])), short = ahead(g.way, p, CLOSE)
  return { at: Math.abs(turn(way(short.at, long.at) - way(p, short.at))) > 0.4 || long.at[1] - short.at[1] > 2 ? short.at : long.at, exactly: false }
}
/** Where one should see her now. */
export function wishOf(me: DawMe, s: State, w: World): Wish {
  const g = told(s).guide, { at } = s.ride
  if (!g || me.does === 'leaves' || s.held) return { is: 'away' }
  if (s.fall || s.hang) return { is: 'looks' }
  if (me.does === 'perches') return !g.stays && flat(at, g.sits) < HIS ? { is: 'away' } : { is: 'there', at: g.sits, stays: g.stays }
  if (me.does === 'comes' && g.left < HIS * 1.6) return { is: 'away' }
  if (me.does === 'comes' && flat(me.at, at) > COMES) return { is: 'there', at: me.from }
  if (me.does === 'waits' || (me.idle ?? 0) > RESTS) return { is: 'waits', on: round(s, g.way, !!me.on) }
  const { at: to, exactly } = before(s, w, g)
  return { is: 'leads', round: asideOf(s, to), exactly, way: g.way }
}
/** From here to the bell it is not simply straight on. */
const bends = (g: Guide, p: V3): boolean => flat(g.sits, p) < g.left * 0.8 || Math.abs(g.sits[1] - p[1]) > 7
/** Before him, where he stands, a little to the side to which the way goes; or nearer, or farther round, where something stands. `on`: on the way, where it goes on. */
function round(s: State, way: readonly V3[], on: boolean): V3[] {
  const { at, yaw } = s.ride, side = Math.sign(asideOf(s, ahead(way, at, 14).at)) || 1, to = ahead(way, at, LANDS).at
  const all = (on ? [[SEEN, LANDS], [SEEN, 6.4], [0.8, LANDS], [0.8, 6.4], [0.55, LANDS]] : [[0.18, LANDS], [-0.16, LANDS], [0.42, LANDS], [-0.42, LANDS], [0.3, 11.5], [-0.3, 11.5], [0.1, 6.4], [0.62, 11.5], [-0.62, 11.5], [0.8, LANDS], [-0.8, LANDS], [0.2, 15], [-0.4, 15], [0.6, 15]]).map(([a, far]): V3 => [at[0] + Math.cos(yaw + side * a!) * far!, at[1], at[2] - Math.sin(yaw + side * a!) * far!])
  return on && Math.abs(asideOf(s, to)) < SEEN ? [to, ...all] : all
}
/** How far beside the way he looks it is, to the left above 0. */
const asideOf = ({ ride: { at, yaw } }: State, to: V3): number => turn(Math.atan2(at[2] - to[2], to[0] - at[0]) - yaw)
/** How she is held for it. On the bell and before him she calls with all of her: wings out, head up. */
export function showsHer(me: DawMe, sink: Sink, s: State, { frame, mid, flies, works, tuck, feet }: Staged, shut: number): void {
  const t = (s.tick - me.since) / 60, time = s.tick / 60, { at: [x, y, z] } = s.ride, head: V3 = [mid[0] + frame.x[0] * 1.2, mid[1] + 0.7, mid[2] + frame.x[2] * 1.2], d = sub([x, y + 2.4, z], head), to = turn(Math.atan2(-d[2], d[0]) - Math.atan2(-frame.x[2], frame.x[0])), up = Math.atan2(d[1], Math.hypot(d[0], d[2]))
  const common = { me, now: time, shut, step: undefined, reach: 0, frame, tuck, feet }
  if (!flies) {
    const every = me.does === 'perches' ? CALLS[0] : CALLS[1], c = (t - 0.5 + every) % every, calls = me.sat && t > 0.4 && c < CALL * 1.9 ? Math.sin(clamp(c / (CALL * 1.9)) * Math.PI) : 0, says = me.sat && t > 0.4 ? Math.max(0, Math.sin(clamp(c / CALL) * Math.PI), 0.7 * Math.sin(clamp((c - CALL * 0.8) / CALL) * Math.PI)) : 0
    // One eye, and then the other.
    const other = smooth((Math.sin(time * 0.9) + 0.25) * 3)
    return jackdaw(sink, { ...common, flies: 0.5 * calls, flap: time * 4.2, works: calls, gape: says, look: [clamp(to - 0.9 + 1.5 * other, -1.7, 1.7) * (1 - 0.6 * says), 0.16 + 0.34 * says + clamp(up, -0.7, 0.4) * (1 - says), 0.4 * (1 - 2 * other) * (1 - says)] })
  }
  // Ahead of him she looks back whether he comes, and only now and then where she flies; and when she calls it is to him.
  const c = ((s.tick - me.since - FLYING.at) % FLYING.every) / 60, calls = me.does === 'leads' && c >= 0 && c < CALL * 2 ? Math.abs(Math.sin((c / CALL) * Math.PI)) : 0, back = Math.max(smooth((Math.sin(time * 1.3) + 0.55) * 4), Math.min(1, calls * 3))
  jackdaw(sink, { ...common, flies: 1, flap: time * 1.9, works, gape: calls * 0.9, look: [clamp(to, -2, 2) * back, clamp(up, -0.5, 0.3) * 0.6 * back, 0] })
}
