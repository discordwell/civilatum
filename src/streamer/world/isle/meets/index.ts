import { along, cross } from '../../ride/turns'
import { catchHim, say } from '../../ride'
import { headway, untilDown } from '../../ride/splat'
import { clamp } from '../../ride/tuning'
import { waterAt } from '../../ride/water'
import type { Actor, Fall, State, V3, World } from '../../types'
import { arrow } from './arrow'
import { flock, gull } from './birds'
import { balloon, dragged, kite } from './toys'
import { pane } from './pane'

// Whoever falls from very high up meets somebody on the way: one of six, each time the next. And whoever comes down hard has been seen: a gull sets down beside him, looks
// at him, and then looks as if it had not. Somebody who stands about right there gets him in his arms.

export type Kind = 'gull' | 'balloon' | 'flock' | 'kite' | 'arrow' | 'pane'
export const ORDER: readonly Kind[] = ['gull', 'pane', 'balloon', 'kite', 'flock', 'arrow']
/** `at` is a height or a point it has in the world; `met` the tick at which he was there; `floor` the ground under him. */
export interface MeetsMe {
  n: number
  kind: Kind | null
  since: number
  met: number
  at: V3
  side: 1 | -1
  floor: number
  done: boolean
  /** The gull that has seen it: since when it is on its way, where it stands, and since when he is rolling again. */
  seen: { tick: number; at: V3; off: number } | null
}
/** Metres that must be left when it begins, and out of the sky at most so many. */
const HIGH = { least: 24, mirror: 40, sky: 135 }
/** The two with the mirror go down with it, so much slower than he falls that one has time to see who is in it; seconds until he is there. */
const MIRROR = { falls: 0.62, takes: 1.15 }
/** It has come from so high that somebody has seen it; ticks from then until the gull is there; and how long it stays once he is up. */
const SEEN = { high: 3.2, comes: 34, stays: 150 }

export const floorUnder = (w: World, [x, y, z]: V3): number => Math.max(w.solid.under(x, y, z)?.y ?? -40, waterAt(w, x, z) ?? -1e9)
/** Where his head lies, and to its side. */
export const sides = (f: Fall, side: number): { a: V3; b: V3 } => {
  const a = along(headway(f)), b = cross(a, [0, 1, 0])
  return { a, b: [b[0] * side, 0, b[2] * side] }
}
export const from = (o: V3, a: V3, x: number, b: V3, z: number, y: number): V3 => [o[0] + a[0] * x + b[0] * z, o[1] + y, o[2] + a[2] * x + b[2] * z]

const falls = (s: State, f: Fall): boolean => f.still > s.tick && !f.wet && !f.shot && !f.caught && f.him.v[1] < -9 && (!s.held || s.held === 'sky') && s.place !== 'under'

function begins(me: MeetsMe, s: State, f: Fall): void {
  const { at, v } = f.him
  const left = at[1] - me.floor
  if (left < HIGH.least || (s.held === 'sky' && left > HIGH.sky)) return
  me.done = true
  const story = (s.cast.story as { show?: unknown } | undefined)?.show
  let kind = ORDER[(me.n++ + s.seed) % ORDER.length]!
  // There is only one arrow; and the mirror takes its time.
  if ((kind === 'arrow' && story) || (kind === 'pane' && left < HIGH.mirror)) kind = ORDER[(me.n++ + s.seed) % ORDER.length]!
  const soon = kind === 'pane' ? -v[1] * (1 - MIRROR.falls) * MIRROR.takes : Math.min(left * 0.55, -v[1] * 0.95)
  Object.assign(me, { kind, since: s.tick, met: 1e9, side: s.tick % 2 ? 1 : -1, at: [at[0] + v[0] * 0.9, at[1] - soon, at[2] + v[2] * 0.9] })
  say(s, 'meets', 3, at, 1, kind)
}

/** He goes down into the arms of whoever is there. */
function lap(s: State, w: World, f: Fall, floor: number): void {
  const { at, v } = f.him
  if (f.from.at[1] - floor < SEEN.high || at[1] - floor > 4 || at[1] - floor < 1.6) return
  const t = untilDown(at, v, floor)
  for (const a of w.actors) {
    const me = a.lap && s.cast[a.id]
    const to = me ? a.lap!(me) : null
    if (to && Math.hypot(at[0] + v[0] * t - to[0], at[2] + v[2] * t - to[2]) < 3 && Math.abs(to[1] - floor) < 2.5) return catchHim(s, to)
  }
}

function watched(me: MeetsMe, s: State, w: World): void {
  const f = s.fall, h = f?.hit
  // Not where his cheese comes down.
  const own = f ? sides(f, 1).b : null, it = f?.thing.at
  const free = own && it && (it[0] - f.him.at[0]) * own[0] + (it[2] - f.him.at[2]) * own[2] > 0 ? -1 : 1
  if (h && h.tick === s.tick && h.high > SEEN.high && !f.wet) for (const side of [free, -free]) {
    const { a, b } = sides(f, side)
    const at = from(h.at, a, 0.9, b, 2.7, 0), g = w.solid.under(at[0], at[1] + 1.2, at[2])
    if (!g || Math.abs(g.y - h.at[1]) > 1.1 || g.n[1] < 0.85 || (waterAt(w, at[0], at[2]) ?? -99) > g.y || w.solid.touch([at[0], g.y + 1, at[2]], 0.6).length) continue
    me.seen = { tick: s.tick, at: [at[0], g.y, at[2]], off: 1e9 }
    break
  }
  const g = me.seen
  if (!g) return
  if (s.tick === g.tick + SEEN.comes) say(s, 'gull', 1, g.at, 0.7)
  if (!s.fall && g.off > 1e8) g.off = s.tick
  if (s.tick > g.off + SEEN.stays + 60) me.seen = null
}

export const meets: Actor<MeetsMe> = {
  id: 'meets', at: [0, 0, 0], wakes: 1e5, seen: 1e5, roams: true,
  begin: () => ({ n: 0, kind: null, since: 0, met: 1e9, at: [0, 0, 0], side: 1, floor: 0, done: false, seen: null }),
  step(me, s, w) {
    if (s.ride.kind !== 'wheel') return
    watched(me, s, w)
    const f = s.fall
    if (!f) {
      me.done = false
      // What he has brought down with him lies there a while.
      if (me.kind && s.tick - me.since > 60 * 9) me.kind = null
      return
    }
    if (!falls(s, f)) return
    me.floor = floorUnder(w, f.him.at)
    if (!me.done) begins(me, s, f)
    lap(s, w, f, me.floor)
    if (me.kind === 'pane' && me.met > 1e8) me.at = [f.him.at[0], me.at[1] + (f.him.v[1] * MIRROR.falls) / 60, f.him.at[2]]
    if (me.kind === 'kite' && me.met < 1e8) me.at = dragged(me, f, s.tick - me.met)
    if (!me.kind || (me.met < 1e8 && me.kind !== 'balloon')) return
    if (me.met > 1e8 && (me.kind === 'gull' ? s.tick === me.since + 24 : f.him.at[1] < me.at[1] + 0.5)) {
      me.met = s.tick
      if (me.kind === 'gull') say(s, 'gull', 1, f.him.at)
      if (me.kind === 'flock') say(s, 'flutter', 2, f.him.at)
      if (me.kind === 'kite') say(s, 'flap', 2, f.him.at)
      if (me.kind === 'pane') say(s, 'knock', 3, f.him.at, 1, 'glass')
      if (me.kind === 'balloon') say(s, 'rub', 2, f.him.at)
    }
    if (me.kind !== 'balloon') return
    // It bears him for a moment: he sinks into it, thinks that this is it, and it bursts.
    const t = s.tick - me.met
    if (t >= 0 && t < SITS) {
      const v = -Math.max(0, 9 * (1 - t / 14))
      f.him = { ...f.him, at: [f.him.at[0], f.him.at[1] - (f.him.v[1] - v) / 60, f.him.at[2]], v: s.held ? f.him.v : [f.him.v[0] * 0.9, v, f.him.v[2] * 0.9] }
      s.ride.at = [f.him.at[0], f.him.at[1] - 0.6, f.him.at[2]]
    } else if (t === SITS) say(s, 'bursts', 3, f.him.at)
  },
  draw(me, sink, s, shot) {
    if (me.seen) gull(sink, s, me)
    const f = s.fall
    if (!me.kind || me.kind === 'gull' && !f) return
    const t = s.tick - me.since
    if (me.kind === 'kite') return kite(sink, s, me, f)
    if (!f || (f.still <= s.tick && me.kind !== 'arrow')) return
    if (me.kind === 'gull') gull(sink, s, me, f, t)
    else if (me.kind === 'flock') flock(sink, s, me, f)
    else if (me.kind === 'balloon') balloon(sink, s, me, f)
    else if (me.kind === 'pane') pane(sink, s, me, f, shot)
    else arrow(sink, s, me, f, shot, t)
  },
}
/** Ticks he sits on the balloon. */
export const SITS = 26
/** 0 to 1 between two ticks. */
export const ramp = (t: number, a: number, b: number): number => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u) }
export { SEEN }
