import { add, clamp, len, mul, smooth, sub, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { heightAt } from '../../solid'
import type { State, World } from '../../types'
import type { Guide } from '../now'
import type { DawMe } from './fetch'
import { jackdaw, standing } from './jackdaw'

// The jackdaw shows him where the next bell is (fetch.ts says who she is). She sits on it and calls; she comes to him, lands before him and looks; she flies ahead of him. She never flies faster than he rides, and she never comes a third time to somebody who has gone elsewhere twice, not for a good while.

const DAW = 'jackdaw'
/** Metres from the bell, as he rides them, to which she goes on sitting there, if it goes straight to it; and from which on she is there already when he comes: she shows him every bend up to there. */
const FAR = 52, THERE = 8
/** Ticks he has stood until she comes; so long she looks at him; and so long she waits for him to come along. */
const STOOD = 130, LOOKS = 62, WAITS = 60 * 24
/** Before him she stands for so many ticks, and then on the way, where he has to look round for her. */
const SHOWS = [190, 260] as const
/** So far before him she lands, and flies, in metres, at a walk and at speed; so high, and to one side: never between him and where he goes; and so near where he could cut a corner. Up on something narrow she is straight before him, so far, towards the point of the way that is so near: whoever steers at her there does not steer across it; and on a rail, where nobody has to steer, exactly where he looks. */
const LANDS = 8.5, LEADS = [9.5, 15] as const, CLOSE = 6.5, NOSE = 3, BEFORE = 5, HIGH = 3.1, ASIDE = 2.3
/** So far beside the way he looks, in radians, one still sees her in the picture. Where the way goes on behind him she is there, on that side, and draws him round. */
const SEEN = 1.05, BEHIND = 1.6
/** How fast she is, metres a second, by herself; and where he does not see her. */
const FAST = 27, UNSEEN = { fast: 62, far: 130 }
/** So often she looks whether he comes along; so many metres he has to have come nearer meanwhile; and so long she leaves him in peace if not, each time longer. */
const ASKS = 60 * 8, NEARER = 6, PEACE = 60 * 22
/** Seconds from one call to the next, on the bell and before him; and how long one takes. */
const CALLS = [4.6, 3.2] as const, CALL = 0.5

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
/** She flies there, no faster than that: up over whatever lies between, and down onto it; `close`: she keeps exactly to it. True when she is there, and stands. */
function flies(me: DawMe, w: World, to: V3, fast: number, lands: boolean, close = false): boolean {
  const v = me.v ?? [0, 0, 0], d = sub(to, me.at), far = Math.hypot(d[0], d[2]), l = len(d)
  if (lands && l < 0.5 && len(v) < 5) { me.at = to; me.v = [0, 0, 0]; me.sat = true; return true }
  me.sat = undefined
  // Hardly behind it, or whoever steers at her steers a little beside where he has to, all the way round the trunk, and tips.
  if (close && l < 4) {
    me.at = add(me.at, d, 0.4)
    me.v = mul(d, 0.4 * 60)
    me.yaw += turn(Math.atan2(-me.v[2], me.v[0]) - me.yaw) * 0.14
    return false
  }
  // Far off she rises first, and keeps over roofs and trees.
  const over = far > 14 ? Math.max(to[1] + Math.min(16, far * 0.22), top(w, me.at[0], 400, me.at[2]) + 4, top(w, me.at[0] + (d[0] / far) * 12, 400, me.at[2] + (d[2] / far) * 12) + 4) - me.at[1] : d[1]
  const want = Math.min(fast, lands ? 2 + l * 2.1 : l * (close ? 7 : 2.6)), q = Math.hypot(far, over) || 1, go: V3 = [(d[0] / q) * want, (over / q) * want, (d[2] / q) * want], soft = far > 14 ? 0.06 : close ? 0.3 : 0.14
  me.v = [v[0] + (go[0] - v[0]) * soft, v[1] + (go[1] - v[1]) * soft, v[2] + (go[2] - v[2]) * soft]
  me.at = add(me.at, me.v, 1 / 60)
  if (Math.hypot(me.v[0], me.v[2]) > 1) me.yaw += turn(Math.atan2(-me.v[2], me.v[0]) - me.yaw) * 0.14
  return false
}
const faces = (me: DawMe, p: V3, by = 0, much = 0.07): void => { me.yaw += turn(Math.atan2(me.at[2] - p[2], p[0] - me.at[0]) + by - me.yaw) * much }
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
      if (flies(me, w, g.sits, fast, true)) faces(me, p, 0.5)
      calls(CALLS[0])
      // She has sat there long enough for him to see it.
      if (wants && (t > 90 || me.idle > STOOD)) { now(me, s, 'comes'); me.on = false; me.came = s.tick }
      return
    }
    case 'comes': {
      if (!wants && g.left < THERE) return now(me, s, 'perches')
      // He rolls: she comes along beside the way and is before him, without a stop.
      if (Math.abs(r.v) > 3.5) { const to = draws(w, s, beside(ahead(g.way, p, LEADS[0] + 3))); if (flat(me.at, to) < 9) { now(me, s, 'leads'); me.left = g.left; me.asked = s.tick } ; flies(me, w, add(to, [0, 1, 0], HIGH + over(me, s)), fast, false); return }
      const to = ahead(g.way, p, LANDS).at, lies: V3 = (me.on && Math.abs(asideOf(s, to)) < SEEN ? null : inSight(w, s, g.way, !!me.on)) ?? [to[0], top(w, to[0], to[1] + 3, to[2]), to[2]]
      if (flies(me, w, lies[1] > -900 ? lies : to, fast, true)) { say(s, 'jackdaw-sets-down', 1, me.at, 0.6, DAW); now(me, s, 'waits'); me.sat = true }
      return
    }
    case 'waits': {
      me.sat = true
      faces(me, p, 0.35, 0.12)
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
        if (!busy && g.left > (me.left ?? 0) - NEARER) { me.not = (me.not ?? 0) + 1; me.peace = s.tick + PEACE * me.not; return now(me, s, 'perches') }
        me.not = 0
        me.left = g.left
        me.asked = s.tick
      }
      // Up on planks and ridges she is nearer before him, or he would cut the corner.
      const long = ahead(g.way, p, clamp(LEADS[0] + Math.abs(r.v) * 0.7, LEADS[0], LEADS[1])), short = ahead(g.way, p, CLOSE), way = (a: V3, b: V3): number => Math.atan2(a[2] - b[2], b[0] - a[0])
      // And where it bends, and before a plank or a leaf that he has to meet.
      const bends = Math.abs(turn(way(short.at, long.at) - way(p, short.at))) > 0.4 || long.at[1] - short.at[1] > 2, climbs = high || !!s.rail || !!g.climbs, close = climbs || bends, nose = s.rail ? r.yaw : way(p, ahead(g.way, p, NOSE).at), to = climbs ? { at: [p[0] + Math.cos(nose) * BEFORE, short.at[1], p[2] - Math.sin(nose) * BEFORE] as V3, yaw: nose } : close ? short : long
      // Never faster than he; only to get before him again she may hurry a little, and where it goes round a trunk.
      flies(me, w, add(climbs ? to.at : draws(w, s, close ? to.at : beside(to)), [0, 1, 0], HIGH + (close ? 0.9 : over(me, s)) + 0.5 * Math.sin(s.tick * 0.05)), climbs ? 20 : Math.max(5, Math.abs(r.v) * 1.25 + 1.5), false, climbs)
      if (t % 330 === 120) say(s, DAW, 2, me.at, 0.8, DAW)
    }
  }
}
/** From here to the bell it is not simply straight on. */
const bends = (g: Guide, p: V3): boolean => flat(g.sits, p) < g.left * 0.8 || Math.abs(g.sits[1] - p[1]) > 7
/** Right before him, where whoever plays sees her, a little to the side to which the way goes; or nearer, or farther round, where something stands. Null: there is no room. */
function inSight(w: World, s: State, way: readonly V3[], on: boolean): V3 | null {
  const { at, yaw } = s.ride, side = Math.sign(asideOf(s, ahead(way, at, 14).at)) || 1
  for (const [round, far] of on ? ([[SEEN, LANDS], [SEEN, 6.4], [0.8, LANDS], [0.8, 6.4], [0.55, LANDS]] as const) : [[0.18, LANDS], [-0.16, LANDS], [0.42, LANDS], [0.1, 6.4], [-0.42, LANDS], [0.3, 11.5], [-0.3, 11.5], [0.8, LANDS]] as const) {
    const x = at[0] + Math.cos(yaw + side * round) * far, z = at[2] - Math.sin(yaw + side * round) * far, y = top(w, x, at[1] + 3.5, z)
    if (Math.abs(y - at[1]) < 2.6 && !w.solid.touch([x, y + 2, z], 1).length && !w.solid.ray([at[0], at[1] + 2.4, at[2]], [x, y + 2.6, z])) return [x, y, z]
  }
  return null
}
/** So much higher she flies as long as she is not before him yet: there the lens is, and her wing had filled a third of the picture (a stranger, 2027-01-01). */
const over = (me: DawMe, s: State): number => (flat(me.at, s.ride.at) < 16 && Math.abs(asideOf(s, me.at)) > 0.9 ? 5 : 0)
/** How far beside the way he looks it is, to the left above 0. */
const asideOf = ({ ride: { at, yaw } }: State, to: V3): number => turn(Math.atan2(at[2] - to[2], to[0] - at[0]) - yaw)
/** There, or, when that is behind him, as far round to it as one sees her, if he can ride a bend there: not where it goes down beside him. */
function draws(w: World, s: State, to: V3): V3 {
  const a = asideOf(s, to), { at, yaw } = s.ride
  if (Math.abs(a) < BEHIND) return to
  const b = yaw + Math.sign(a) * SEEN, far = clamp(flat(to, at), CLOSE, LEADS[0]), by = (u: number): V3 => [at[0] + Math.cos(b) * far * u, at[1], at[2] - Math.sin(b) * far * u]
  return [0.5, 1, 1.6].every((u) => { const [x, , z] = by(u); return Math.abs(top(w, x, at[1] + 3, z) - at[1]) < 1.2 + u }) ? by(1) : to
}
/** To the right of the way, where he does not ride through her and she does not hide where it goes. */
const beside = ({ at, yaw }: { at: V3; yaw: number }): V3 => [at[0] + Math.sin(yaw) * ASIDE, at[1], at[2] + Math.cos(yaw) * ASIDE]

/** How she is held for it. On the bell and before him she calls with all of her: wings out, head up. */
export function showsHer(me: DawMe, sink: Sink, s: State, shut: number): void {
  const t = (s.tick - me.since) / 60, time = s.tick / 60, p = add(s.ride.at, [0, 1, 0], 2), d = sub(p, add(me.at, [0, 1, 0], 3.6)), to = turn(Math.atan2(-d[2], d[0]) - me.yaw), fast = len(me.v ?? [0, 0, 0])
  const every = me.does === 'perches' ? CALLS[0] : CALLS[1], c = (t - 0.5 + every) % every, calls = me.sat && t > 0.4 && c < CALL * 1.9 ? Math.sin(clamp(c / (CALL * 1.9)) * Math.PI) : 0, says = me.sat && t > 0.4 ? Math.max(0, Math.sin(clamp(c / CALL) * Math.PI), 0.7 * Math.sin(clamp((c - CALL * 0.8) / CALL) * Math.PI)) : 0
  const common = { me, now: time, shut, step: undefined, reach: 0, frame: standing(me.at, me.yaw) }
  if (me.sat) {
    // One eye, and then the other.
    const other = smooth((Math.sin(time * 0.9) + 0.25) * 3)
    return jackdaw(sink, { ...common, flies: 0.5 * calls, flap: time * 4.2, works: calls, gape: says, look: [clamp(to - 0.9 + 1.5 * other, -1.5, 1.5) * (1 - 0.6 * says), 0.16 + 0.34 * says + clamp(Math.atan2(d[1], Math.hypot(d[0], d[2])), -0.7, 0.4) * (1 - says), 0.4 * (1 - 2 * other) * (1 - says)] })
  }
  // Ahead of him she looks back whether he comes: with the eye on his side.
  const looks = me.does === 'leads' ? smooth((Math.sin(time * 1.7) - 0.1) * 4) : 0
  jackdaw(sink, { ...common, flies: 1, flap: time * (1.5 + 0.9 * clamp(1.4 - fast / 20)), works: clamp(0.45 + 0.35 * Math.sin(time * 1.1) + clamp((me.v?.[1] ?? 0) / 4), 0.25, 1), gape: looks * Math.max(0, Math.sin(time * 5.3)) * 0.6, look: [clamp(to, -2.1, 2.1) * looks, -0.1 * looks, 0] })
}
