import { add, mul, unit } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride'
import { take } from '../../ride/hats'
import { clamp } from '../../ride/tuning'
import type { Actor, Site, State, V3, World } from '../../types'
import { BALL, flat, meets, onTrack, ROUND, trackOf, type Pressed, type Track } from './ball'
import { BOWS, KICK, paint } from './beetleview'
import { goesDown, refereeOf, spared } from './way/acts'
import { bed } from './way/bed'
import { FLIES, HOLES, hops, kicked, overTrack } from './way/over'
import { locate } from './way/route'

// He believes that it belongs up there. Every time he has got his ball to the top, a new one comes out of the sky, misses the
// basket and knocks his down the road. He looks at you, holds his hat, and runs after it.
//
// Up he keeps to the outer side of the road, and the middle is free. Whoever comes up behind him pushes too: then he gets on top of it, and stays there as long as that one is close behind;
// and whoever goes with him far enough gets his hat. Where the road is gone he lets everybody else go first; then he kicks it over the hole, and goes after it once nobody is on there.

export const BEETLE = 'heap.beetle'
type Does = 'stands' | 'runs' | 'pushes' | 'waits' | 'kicks' | 'follows' | 'sets' | 'thanks'
export interface Beetle {
  does: Does
  since: number
  /** Metres up the wide way: he, and his ball; how fast it rolls, and how far it has rolled in all. */
  at: number
  ball: number
  v: number
  rolled: number
  /** To the right of the road's middle: his ball, and he behind it. */
  aside: number
  mine: number
  /** Metres that somebody has gone with him behind this ball; the last tick at which that one pushed it, and at which he was close behind it. */
  helped: number
  help: number
  with?: number
  legs: number
  feelers: number
  pressed: (Pressed & { rolled: number; /** He was on his way down. */ down?: boolean }) | null
  now: number
  /** It is in the air over one of the two holes since then. */
  kick?: { hole: number; tick: number } | null
  /** On its way down it leaps over whoever is only just up again: where on the way he was. */
  leaps?: number | null
  /** 0 behind it, 1 on top of it. */
  up?: number
  /** He is running just now, after a ball that he has kicked. */
  trots?: boolean
}
export const beetleOf = (s: State): Beetle | undefined => s.cast[BEETLE] as Beetle | undefined

const V = { down: 12, runs: 11, alone: 4.2, along: 5, helped: 6.5, hops: 5 }
/** Where his ball comes to rest, down at the foot, and up at the end of the road. */
const FOOT = 26
/** So far to the right of the middle it rolls down, and up; and there it lies when he stops with it, and where he has kicked it to. */
const LANE = { down: 1.7, up: 2.6, rests: 3.3 }
/** How high his ball flies on its way down where the road is gone; and how high he does over the planks and the canvases, and on his way up. */
const HOPS = { ball: 5.2, his: [2.6, 2.6], up: [0, 2.6] } as const
/** From so far before whoever lies there, or is only just up again, to as far behind him, and so high over him: "is a thing on my line really what greets me after a fall?" (a stranger, 2026-12-31). */
const LEAP = { from: 9, high: 7 }
/** Up there it lies beside the way to the gate, on the mountain's side: on the way itself it stood before whoever came up. */
const ASIDE = -9.4
const DT = 1 / 60
/** Whoever has gone with him for so many metres gets his hat, there and then. */
const EARNED = 20
/** Whoever has pushed his ball goes with him until he is farther behind its middle than this, or out of its lane, in metres, for `helps` ticks: each push knocks him off it a little. */
const WITH = { far: 9, near: 1, aside: 3 }
/** He is behind it by so much. Ticks: he looks whether anybody is on there. It rolls on a little where it comes down. */
const T = { behind: 3.1, looks: 24, rolls: 3.4, stops: 1.6, helps: 40 }

const road = (w: World): Track => trackOf(w.ways['heap.wide']!)
/** Where his ball lies when it has got there, for whoever throws at it. */
export const summit = (w: World): V3 => {
  const t = road(w)
  return add(onTrack(t, t.long - 2.5, ASIDE).at, [0, BALL, 0])
}
/** It is up there and he has looked at it long enough: now. */
export const ready = (s: State): boolean => {
  const me = beetleOf(s)
  return me?.does === 'sets' && s.tick - me.since > 330
}
/** Another ball has hit his. */
export function knocked(s: State): void {
  const me = beetleOf(s)
  if (!me) return
  Object.assign(me, { does: 'stands', since: s.tick, v: 3, helped: 0 })
  say(s, 'crump', 3, s.ride.at)
}

const begin = (): Beetle => ({ does: 'sets', since: -400, at: 1e3, ball: 1e3, v: 0, rolled: 0, aside: ASIDE, mine: 0, helped: 0, help: -1e4, with: -1e4, legs: 0, feelers: 0,
  pressed: null, now: 0, kick: null, up: 0 })

/** Nobody is on the way between these two: he rolls there, or lies there, or something throws him about. */
function clear(s: State, from: number, to: number): boolean {
  const here = locate(s.fall ? s.fall.him.at : s.ride.at, 45)
  return !here || here.d < from || here.d > to
}
/** The same, and nobody is being thrown back or about to go over an edge: he would get up right where the ball comes down. */
const free = (s: State, from: number, to: number): boolean => !refereeOf(s)?.off && !(s.ride.kind === 'wheel' && s.ride.trouble) && clear(s, from, to)

/** Somebody goes with him: he has pushed the ball, and has been close behind it since. */
const goes = (me: Beetle, s: State): boolean => s.tick - (me.with ?? -1e4) < T.helps
function behind(me: Beetle, s: State): boolean {
  if (s.ride.kind !== 'wheel' || s.held || s.fall || s.rail) return false
  const here = locate(s.ride.at, 8)
  return !!here && here.d > me.ball - WITH.far && here.d < me.ball - WITH.near && Math.abs(here.aside - me.aside) < WITH.aside
}

/** Where the middle of his ball is, and which way it goes. */
export function ballAt(me: Beetle, t: Track, now: number): { at: V3; go: V3 } {
  if (me.kick) return kicked(t, me.kick.hole, me.aside, (now - me.kick.tick) * DT)
  const p = me.does === 'stands' || me.does === 'runs' ? overTrack(t, me.ball, me.aside, HOPS.ball) : onTrack(t, me.ball, me.aside)
  const k = me.leaps == null ? 0 : clamp((me.leaps + LEAP.from - me.ball) / (2 * LEAP.from))
  return { at: add(p.at, [0, BALL + 4 * LEAP.high * k * (1 - k), 0]), go: p.go }
}
/** Where he stands, his feet. */
export function heAt(me: Beetle, t: Track): { at: V3; go: V3 } {
  const d = Math.max(0.5, me.at)
  if (me.does === 'stands' || me.does === 'runs') {
    const p = overTrack(t, d, me.mine, 0)
    return { at: add(p.at, [0, hops(d, HOPS.his), 0]), go: p.go }
  }
  const p = onTrack(t, d, me.mine)
  return { at: add(p.at, [0, hops(d, HOPS.up), 0]), go: p.go }
}
/** His head while he is on top of his ball: nothing that is written over the picture lies on it. */
export function headAt(s: State, w: World): { at: V3; r: number } | null {
  const me = beetleOf(s)
  return me && (me.up ?? 0) > 0.2 ? { at: add(ballAt(me, road(w), s.tick).at, [0, 1, 0], BALL + 1.3), r: 2 } : null
}
/** What a tyre bounces off: his ball, and he behind it. */
export function inTheWay(s: State, w: World): readonly { d: number; aside: number; r: number; at: V3 }[] {
  const me = beetleOf(s)
  if (!me) return []
  const t = road(w)
  return [{ d: me.ball, aside: me.aside, r: BALL, at: ballAt(me, t, s.tick).at }, ...((me.up ?? 0) > 0.3 ? [] : [{ d: me.at, aside: me.mine, r: 1.1, at: add(heAt(me, t).at, [0, 1.1, 0]) }])]
}

/** On his way up. */
function climbs(me: Beetle, s: State, t: Track, top: number, to: (does: Does) => void): void {
  const age = s.tick - me.since
  const next = HOLES.findIndex((h) => me.ball < h.to)
  const hole = HOLES[next]
  if (me.does === 'pushes') {
    const helps = s.tick - me.help < T.helps
    if (goes(me, s)) {
      if (behind(me, s)) me.with = s.tick
      me.helped += me.v * DT
      if (me.helped > EARNED) take(s, 'top', add(ballAt(me, t, s.tick).at, [0, 1, 0], BALL + 1.9))
    }
    // Somebody lies before it: it waits until he is up.
    const lies = s.fall && !clear(s, me.ball - 1, me.ball + 6)
    const want = lies ? 0 : helps ? V.helped : goes(me, s) ? V.along : V.alone
    me.v += (want - me.v) * (lies ? 6 : 1.5) * DT
    // It is round, and does not want to go where one pushes it.
    const wander = Math.sin(me.ball * 0.11) * 0.9 + Math.sin(me.ball * 0.23 + 2) * 0.6
    const before = hole ? clamp((me.ball - hole.from + 12) / 8) : 0
    me.aside += ((helps ? 0.4 + wander : LANE.up) * (1 - before) + LANE.rests * before - me.aside) * (1.1 + 2 * before) * DT
    me.mine += (me.aside - me.mine) * 3 * DT
    me.at = me.ball - T.behind
    if (hole && me.ball >= hole.from) {
      const over = (me.ball - hole.from) / (hole.to - hole.from)
      me.v = 0
      if (over < 0.03) return to('waits')
      // One that was saved half way over goes on from there.
      Object.assign(me, { kick: { hole: next, tick: s.tick - Math.round(over * FLIES * 60) }, at: hole.from - T.behind })
      return to('follows')
    }
    if (me.ball >= top) {
      me.v = 0
      to(me.helped > EARNED ? 'thanks' : 'sets')
      say(s, 'up there', 2, onTrack(t, me.ball).at)
    }
    return
  }
  if (me.does === 'follows') return follows(me, s, t, to)
  me.v = 0
  me.aside += (LANE.rests - me.aside) * 3 * DT
  me.mine += (me.aside - me.mine) * 3 * DT
  me.at += (me.ball - T.behind - me.at) * 6 * DT
  if (!hole) return to('pushes')
  const may = free(s, hole.from + 1.5, hole.to + 9)
  if (me.does === 'waits') return void (age > T.looks && may && to('kicks'))
  if (age < KICK.bends || !may) return
  me.kick = { hole: next, tick: s.tick }
  say(s, 'kicked', 3, onTrack(t, me.ball).at, 0.9)
  if (!clear(s, me.ball - 30, me.ball + 10)) say(s, 'act', 2, onTrack(t, me.ball).at, 1, 'kick')
  to('follows')
}
/** It flies; and once nobody else is on there he goes after it. */
function follows(me: Beetle, s: State, t: Track, to: (does: Does) => void): void {
  const hole = me.kick ? HOLES[me.kick.hole] : [...HOLES].reverse().find((h) => me.ball >= h.to)
  if (me.kick && hole) {
    const u = (s.tick - me.kick.tick) * DT / FLIES
    me.ball = hole.from + (hole.to - hole.from) * Math.min(1, u)
    if (u >= 1) {
      Object.assign(me, { kick: null, v: T.rolls * T.stops })
      say(s, 'crump', 2, onTrack(t, me.ball).at, 0.5)
    }
  } else me.v *= 1 - T.stops * DT
  const gap = me.ball - T.behind - me.at
  me.mine += ((hole && me.at > hole.from && me.at < hole.to - 6 ? 0 : me.aside) - me.mine) * 4 * DT
  if (s.tick - me.since < KICK.watches || (hole && me.at < hole.from + 1 && !clear(s, hole.from + 1.5, hole.to - 2))) return
  me.at += Math.min(V.runs, Math.max(2, gap * 4)) * DT
  if (me.kick || gap > 0.1) return
  me.at = me.ball - T.behind
  to('pushes')
}

const actor: Actor<Beetle> = {
  id: BEETLE, at: [0, 30, 0], wakes: 1e9, seen: 260, begin,
  step(me, s, w) {
    me.now = s.tick
    const t = road(w)
    const top = t.long - 2.5
    if (me.ball > top) me.ball = top
    if (me.at > top) me.at = top - 4.4
    const age = s.tick - me.since
    const to = (does: Does): void => void Object.assign(me, { does, since: s.tick })
    const [was, ran] = [me.ball, me.at]

    if (me.does === 'stands' || me.does === 'runs') {
      me.kick = null
      // Down it goes. For a second he only watches.
      const goal = me.ball > FOOT + 12 ? -V.down : -Math.max(0.6, (me.ball - FOOT) * 0.9)
      me.v = me.ball > FOOT ? me.v + (goal - me.v) * 1.6 * DT : 0
      me.aside += (LANE.down - me.aside) * 0.8 * DT
      if (me.does === 'stands' && age > 75) to('runs')
      if (me.does === 'runs') {
        const gap = me.at - me.ball
        me.at -= Math.min(V.runs, Math.max(2.5, gap * 1.4)) * DT
        me.mine += (me.aside + (gap < 9 ? -2.6 : 0) - me.mine) * 1.8 * DT
        // Round it, and there he is below it.
        if (!me.v && me.at < me.ball - 3.4) to('pushes')
        else if (gap < 3 && !me.v) me.at -= 3 * DT
      }
    } else if (me.does === 'sets' || me.does === 'thanks') {
      me.v = 0
      me.aside += (ASIDE - me.aside) * 2 * DT
      me.mine += (ASIDE + 0.4 - me.mine) * 2 * DT
      me.at += (top - 4.4 - me.at) * 2 * DT
      if (me.does === 'thanks' && age > 260) to('sets')
    } else climbs(me, s, t, top, to)
    if (!me.kick) me.ball += me.v * DT
    me.rolled += me.ball - was
    const up = me.up ?? 0
    me.up = clamp(up + ((me.does === 'pushes' && goes(me, s)) || (me.does === 'thanks' && age < BOWS) ? V.hops : -V.hops) * DT)
    if (up < 1 && me.up === 1) say(s, 'act', 2, s.ride.at, 1, 'onTop')
    me.trots = me.does === 'follows' && me.at > ran
    me.legs += me.does === 'runs' || me.trots ? 0.36 : me.does === 'pushes' ? (0.045 + 0.05 * me.up) * Math.abs(me.v) : 0
    me.feelers = Math.max(0, me.feelers - 1)
    touches(me, s, w, t)
  },
  where: (me, w) => onTrack(road(w), me.at).at,
  heard(me) {
    me.feelers = 70
  },
  draw(me, sink, s, _shot, w) {
    const t = road(w)
    paint(sink, me, ballAt(me, t, s.tick), heAt(me, t), s)
  },
}
/** He and the ball: it rolls over him, or he leans on it and pushes, or he is in its way. */
function touches(me: Beetle, s: State, w: World, t: Track): void {
  if (me.leaps != null && (me.ball < me.leaps - LEAP.from || me.v >= 0)) me.leaps = null
  if (me.v < -4 && me.leaps == null && !me.pressed && spared(s)) {
    const here = locate(s.fall ? s.fall.him.at : s.ride.at, 6), before = here ? me.ball - here.d : -1
    if (here && before > 0 && before < LEAP.from && Math.abs(here.aside - me.aside) < BALL + 1.4) me.leaps = here.d
  }
  const { at: o, go } = ballAt(me, t, s.tick)
  const down = me.v < 0 ? mul(go, -1) : go
  if (me.pressed) {
    // He gets up with his face up the road, or down it if he was on his way down.
    me.pressed.yaw = Math.atan2(-go[2], go[0]) + (me.pressed.down ? Math.PI : 0)
    if (flat(me.pressed, s, w, o, down, Math.abs(me.rolled - me.pressed.rolled))) me.pressed = null
    return
  }
  const hit = me.v < -4 && !spared(s) && me.leaps == null ? meets(s, o, down, -me.v, BEETLE) : null
  if (hit) {
    me.pressed = { ...hit, down: goesDown(s), rolled: me.rolled, bed: bed(w, hit.from, down, ROUND) }
    return
  }
  // Where the road is gone there is no room for two: nothing of his pushes anybody there.
  const gone = (d: number): boolean => HOLES.some((h) => d > h.from + 2 && d < h.to - 2)
  if (me.does !== 'runs' && !gone(me.at) && (me.up ?? 0) < 0.3) {
    const he = heAt(me, t)
    if (blocks(me, s, add(he.at, [0, 1, 0]), he.go, 1.6, me.mine)) me.help = me.with = s.tick
  }
  if (!me.kick && me.leaps == null && !gone(me.ball) && blocks(me, s, o, go, BALL, me.aside)) me.help = me.with = s.tick
}

/** So fast something of his moves whoever is in it out of it, in metres a tick. */
const OUT = 0.25
/** Something round of his at `o`, so far to the right of the road's middle, and he runs into it: he stays behind it, or slips past it on the side on which there is road. True: he
 * comes from below, and with a will. */
function blocks(me: Beetle, s: State, o: V3, go: V3, round: number, aside: number): boolean {
  const r = s.ride
  if (r.kind !== 'wheel' || s.held || s.fall || s.rail) return false
  const [dx, dz] = [r.at[0] - o[0], r.at[2] - o[2]]
  const far = Math.hypot(dx, dz) || 1
  const near = round + 0.75 - far
  if (near <= 0 || Math.abs(r.at[1] + 1 - o[1]) > 2.6) return false
  const f = unit([go[0], 0, go[2]])
  const [along, over] = [(dx * f[0] + dz * f[2]) / far, (dz * f[0] - dx * f[2]) / far]
  // Outside it, at the edge of the road, there is none: there he is before it or behind it, and comes past it on the other side.
  const side = Math.abs(aside) > 1 ? -Math.sign(aside) : Math.sign(over) || 1
  const [below, pushes] = [along < -0.5, me.does === 'pushes']
  const slips = side * (below && pushes ? Math.abs(over) * (Math.abs(over) > 0.62 ? 0.8 : 0.12) : 0.8)
  const n: V3 = below || over * side < 0.3 ? unit([Math.sign(along) * f[0] - f[2] * slips, 0, Math.sign(along) * f[2] + f[0] * slips]) : [dx / far, 0, dz / far]
  const by = Math.min(OUT, near)
  r.at = [r.at[0] + n[0] * by, r.at[1], r.at[2] + n[2] * by]
  const ahead: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)]
  const into = -(n[0] * (ahead[0] * r.v - go[0] * me.v) + n[2] * (ahead[2] * r.v - go[2] * me.v))
  if (into > 0) {
    if (into > 2.5) say(s, 'crump', 2, r.at, Math.min(1, into / 8))
    r.v += into * (n[0] * ahead[0] + n[2] * ahead[2])
  }
  if (s.input.drive <= 0) return false
  if (below && pushes) return true
  // Where it lies in his way he slips past it.
  r.side = Math.sign((n[2] * ahead[0] - n[0] * ahead[2]) || 1) * 2.6
  return false
}

export function beetle(site: Site): void {
  site.actor(actor)
}
