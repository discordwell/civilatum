import { add, cross, dot, mul, Sink, smooth, stamp, turned, unit } from '../../deadwatch/ending/mesh'
import { lastSaid, say } from '../ride/moments'
import { clamp } from '../ride/tuning'
import { spun, toFrame } from '../ride/turns'
import { waterAt } from '../ride/water'
import type { Actor, Frame, Quat, Shot, Spot, State, V3, World } from '../types'
import { bubble, bubbleAt } from './bubble'
import { outNow } from './home/out'
import { nightLight, sleeps } from './story/asleep'
import type { Does, LiftPose } from './pose'
import { onTheWay } from './route'
import { topOf } from './tower'

// Who wants a lift. He stands by the road, dressed for where he is going, and waves. Pass him nearer than 4 m and slower than
// 10 m/s and he is on top of all the hats, and points: with his whole body along the road, turning in time before a crossing.
// The wrong way he sits backwards. There he gets off without waiting for you to stop, and stays for good.
//
//   site.actor(lift({ id: 'grandma', at: [3, 163, 0], to: 'coast.grandma', tall: 1.7, weight: 2, draw, want }))

export type { Does, LiftPose } from './pose'

export interface Lift {
  id: string
  /** Where he waits: x, z, and the way he looks. `y`: higher than the land. */
  at: readonly [x: number, z: number, yaw: number]
  y?: number
  /** Where he wants to go: the name of a spot (Site.spot), or a point. */
  to: string | V3
  /** So many metres from it he is there (default 9). */
  near?: number
  /** How much higher he makes the tower, and what he weighs (1 is a cone). */
  tall: number
  weight: number
  /** Those of one party ride together, one on the other (the ducklings). Left out, he rides alone. */
  party?: string
  /** He looks along +x, his foot in the origin of the frame. `size` makes him larger or smaller than he is drawn. */
  draw(sink: Sink, pose: LiftPose): void
  size?: number
  /** At night he does not sleep, and needs no lantern. */
  awake?: boolean
  /** The picture in his bubble, drawn flat round the origin, 1 m wide and high, looking along +z. */
  want?(sink: Sink): void
  /** How high above his foot the bubble hangs (default `tall` + 1.1). */
  bubble?: number
  /** From so many metres one sees it (default 75): nearer where it would hang before something larger. By places/flips/box.ts. */
  thinks?: number
  /** Another way of getting on. True: now. Left out: whoever passes nearer than 4 m and slower than 10 m/s has him on top. */
  boards?(me: LiftMe, s: State, w: World, far: number): boolean
  /** Something of his own, each tick, wherever he is. While he waits he may walk about: write `me.at` and `me.yaw`. */
  step?(me: LiftMe, s: State, w: World): void
  heard?(me: LiftMe, s: State, w: World): void
  /** Where he stands or sits for good, if not at the edge of `near`; and the way he looks there. */
  stays?: readonly [x: number, z: number, yaw: number]
  /** Who has no goal gets off wherever he likes: where he stands in the next playtest. */
  again?(w: World): Spot | undefined
  /** What he does from then on, each tick, once he is there (isle/home). True: he goes where he likes, by himself. */
  lives?(me: LiftMe, s: State, w: World): boolean | void
}

/** What a passenger remembers: plain JSON. */
export interface LiftMe {
  does: Does
  since: number
  at: V3
  yaw: number
  v: V3
  w: V3
  q: Quat
  /** Where a hop began. */
  from: V3
  nth: number
  /** 0 the way he wants to go, 1 the other way about, and for how many ticks it has been wrong. */
  wrong: number
  lost: number
  squash: number
  /** The ticks at which he fell lately, and how often in all. */
  falls: number[]
  down: number
  /** The tick at which he was there and got off. */
  got?: number
  /** It was the autopilot that brought him. */
  auto?: boolean
  /** He needs no lantern of his own: he lies with others. */
  dark?: boolean
  /** Whatever his own `step` wants to keep. */
  own?: unknown
}

export interface LiftActor extends Actor<LiftMe> { lift: Lift }

const part = new Sink()
/** Set down, and pressed together a little as he lands. */
function stampIn(s: Sink, one: Sink, f: Frame, size: number, squash: number): void {
  const k = Math.sin(squash * Math.PI) * 0.22
  stamp(s, one, f, [size * (1 + k * 0.6), size * (1 - k), size * (1 + k * 0.6)])
}

const T = {
  near: 3.8, slow: 10, sees: 30,
  hop: 0.46, leave: 0.62,
  /** He sits so long where he fell; and climbs back up so long after the mouse and his hats. */
  sits: 0.75, back: 0.5,
  /** Three falls in a minute are enough. */
  enough: 3, minute: 3600,
  walks: 3.2, runs: 7.5, gone: 70,
}
const DT = 1 / 60
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** Everybody on this map who wants a lift, by his name. */
const lists = new WeakMap<World, LiftActor[]>()
export const liftsOf = (w: World): readonly LiftActor[] => {
  let all = lists.get(w)
  if (!all) lists.set(w, all = w.actors.filter((a): a is LiftActor => 'lift' in a))
  return all
}
const meOf = (s: State, id: string): LiftMe | undefined => s.cast[id] as LiftMe | undefined
const onTop = (me?: LiftMe): boolean => !!me && ['hops', 'rides', 'flies', 'sits', 'runs'].includes(me.does)
/** Has he been brought where he wanted to be? Ask before you draw him there. */
export const brought = (s: State, id: string): boolean => meOf(s, id)?.does === 'there'
/** And only just now? Whoever is there from an earlier playtest was not: whoever makes a feast of it asks this, however late he wakes up. */
export const lately = (s: State, id: string, ticks = 900): boolean => { const got = meOf(s, id)?.got; return got !== undefined && s.tick - got < ticks }

/** Those who were brought there in an earlier playtest are there from the beginning. */
export function bringAll(w: World, s: State, ids: readonly string[]): void {
  for (const a of liftsOf(w)) {
    const { id, lift: l } = a
    const own = l.again?.(w), goal = own?.at ?? goalOf(w, l)
    if (!goal || !ids.includes(id)) continue
    const me = (s.cast[id] ??= a.begin(() => 0.5)) as LiftMe
    const [x, z] = l.stays ?? [goal[0], goal[2]]
    Object.assign(me, { does: 'there', at: [x, floorAt(w, [x, goal[1] + 1.5, z]), z], yaw: l.stays?.[2] ?? own?.yaw ?? me.yaw } satisfies Partial<LiftMe>)
  }
}

/** Who has been brought where he wanted to be within the last so many ticks: since when, and where he sits down. */
export function justThere(w: World, s: State, ticks: number): { since: number; at: V3 } | null {
  for (const { id, lift: l } of liftsOf(w)) {
    const me = meOf(s, id)
    if (me?.got === undefined || s.tick - me.got >= ticks || me.at[1] < -100) continue
    return { since: me.got, at: l.stays ? [l.stays[0], me.at[1], l.stays[1]] : goalOf(w, l) ?? me.at }
  }
  return null
}

const partyOf = (l: Lift): string => l.party ?? l.id
const goalOf = (w: World, l: Lift): V3 | null => (typeof l.to === 'string' ? w.spots[l.to]?.at ?? null : l.to)
const mates = (w: World, s: State, l: Lift): { a: LiftActor; me: LiftMe }[] => liftsOf(w)
  .filter((a) => partyOf(a.lift) === partyOf(l) && onTop(meOf(s, a.id))).map((a) => ({ a, me: meOf(s, a.id)! })).sort((a, b) => a.me.nth - b.me.nth)

/** How high he sits above the hats: on those of his party who got on before him. */
function seat(w: World, s: State, l: Lift, me: LiftMe): V3 {
  const f = topOf(s)
  let up = 0
  for (const m of mates(w, s, l)) if (m.me.nth < me.nth) up += m.a.lift.tall
  return add(f.o, f.y, up)
}

/** What sits on top of the hats now, for whoever weighs it. */
function weigh(w: World, s: State): void {
  let [tall, weight] = [0, 0]
  for (const a of liftsOf(w)) if (meOf(s, a.id)?.does === 'rides') {
    tall += a.lift.tall
    weight += a.lift.weight
  }
  s.load = weight ? { tall, weight } : null
}

export function lift(l: Lift): LiftActor {
  const home = (w: World): V3 => [l.at[0], (w.solid.under(l.at[0], 1e3, l.at[1])?.y ?? 0) + (l.y ?? 0), l.at[1]]
  const go = (me: LiftMe, s: State, does: Does): void => {
    me.does = does
    me.since = s.tick
  }
  const hop = (me: LiftMe, s: State, does: Does): void => {
    me.from = me.at
    go(me, s, does)
  }
  const free = (s: State): boolean => s.rider === null || s.rider === partyOf(l)
  const step = (me: LiftMe, s: State, w: World): void => {
    if (me.at[1] < -900) me.at = home(w)
    const t = (s.tick - me.since) * DT
    const r = s.ride
    const wheel = r.kind === 'wheel'
    me.squash = Math.max(0, me.squash - DT * 3.5)
    l.step?.(me, s, w)
    switch (me.does) {
      case 'waits': {
        const far = flat(r.at, me.at)
        if (far < T.sees) me.yaw += turn(Math.atan2(me.at[2] - r.at[2], r.at[0] - me.at[0]) - me.yaw) * 0.12
        else me.yaw += turn(l.at[2] - me.yaw) * 0.04
        if (far < T.sees !== me.lost > 0) {
          me.lost = far < T.sees ? 1 : 0
          if (me.lost) say(s, 'lift-calls', 1, me.at, 1, l.id)
        }
        if (!wheel || s.fall || s.held || !free(s) || (!l.boards && Math.abs(r.at[1] - me.at[1]) > 5)) return
        if (l.boards ? !l.boards(me, s, w, far) : far > T.near || Math.abs(r.v) > T.slow) return
        me.nth = mates(w, s, l).length
        me.falls = []
        me.lost = 0
        me.wrong = 0
        s.rider = partyOf(l)
        return hop(me, s, 'hops')
      }
      case 'hops': {
        // The top moves on while he is in the air: he comes down where it is by then.
        const u = Math.min(1, t / T.hop)
        const to = seat(w, s, l, me)
        const high = 1.1 + Math.max(0, to[1] - me.from[1]) * 0.12
        me.at = [me.from[0] + (to[0] - me.from[0]) * u, me.from[1] + (to[1] - me.from[1]) * u + high * 4 * u * (1 - u), me.from[2] + (to[2] - me.from[2]) * u]
        if (u < 1) return
        if (s.fall) return thrown(me, s)
        me.squash = 1
        if (r.kind === 'wheel') r.leanV += (me.from[0] - to[0]) * Math.sin(r.yaw) * -0.03 * l.weight
        go(me, s, 'rides')
        return say(s, me.falls.length ? 'lift-back' : 'lift-on', me.falls.length ? 1 : 3, to, l.weight, l.id)
      }
      case 'rides': {
        if (s.fall) return thrown(me, s)
        me.at = seat(w, s, l, me)
        const goal = goalOf(w, l)
        if (!goal) return
        const left = flat(r.at, goal)
        if (left < (l.near ?? 9) && !s.held && !s.rail) {
          say(s, 'lift-there', 4, me.at, 1, l.id)
          me.got = s.tick
          return hop(me, s, 'leaves')
        }
        if (s.tick % 6 === 0 || me.since === s.tick) aim(me, s, w, goal)
        return
      }
      case 'flies': {
        fly(me, w)
        if (Math.hypot(...me.v) > 2.2 && t < 5) return
        me.at = [me.at[0], floorAt(w, me.at), me.at[2]]
        me.squash = 1
        return go(me, s, 'sits')
      }
      case 'sits': {
        if (t < T.sits) return
        if (me.falls.length >= T.enough) {
          say(s, 'lift-cross', 3, me.at, 1, l.id)
          leftBehind(me, s, w)
          return go(me, s, 'cross')
        }
        return go(me, s, 'runs')
      }
      case 'runs': {
        const to = r.at
        walk(me, w, to, flat(me.at, to) > 2.6 ? T.runs : 0)
        // Last of all: when the mouse is up again and has his hats back.
        const up = lastSaid(s, 'up')?.tick ?? 0
        if (s.fall || s.tick - up < T.back / DT || s.held) return
        for (const m of mates(w, s, l)) if (m.me.nth < me.nth && m.me.does !== 'rides') return
        if (flat(me.at, to) > 28 || Math.abs(me.at[1] - to[1]) > 12) me.at = [to[0], to[1] + 16, to[2]]
        return hop(me, s, 'hops')
      }
      case 'leaves': {
        const goal = goalOf(w, l) ?? me.at
        const u = Math.min(1, t / T.leave)
        const to: V3 = l.stays ? [l.stays[0], 0, l.stays[1]] : me.nth ? add(goal, [Math.cos(me.nth * 2.4), 0, Math.sin(me.nth * 2.4)], 1.4) : goal
        // Only as far as somebody can jump; the rest he walks.
        const d = flat(me.from, to)
        const k = Math.min(1, 9 / (d || 1))
        const [x, z] = [me.from[0] + (to[0] - me.from[0]) * k, me.from[2] + (to[2] - me.from[2]) * k]
        const y = floorAt(w, [x, me.from[1] + 1, z])
        me.at = [me.from[0] + (x - me.from[0]) * u, me.from[1] + (y - me.from[1]) * u + 1.4 * 4 * u * (1 - u), me.from[2] + (z - me.from[2]) * u]
        me.yaw += turn(Math.atan2(me.from[2] - to[2], to[0] - me.from[0]) - me.yaw) * 0.2
        if (u < 1) return
        me.squash = 1
        me.wrong = 0
        me.auto = !!s.auto
        go(me, s, 'there')
        leftBehind(me, s, w)
        return
      }
      case 'there': {
        // Whom the autopilot has brought wants to go again one day: it rolls for hours.
        if (me.auto && s.auto && t > 200 && flat(me.at, r.at) > 160 && flat(home(w), r.at) > 90) {
          Object.assign(me, { at: home(w), falls: [], auto: false })
          return go(me, s, 'waits')
        }
        if (l.lives?.(me, s, w)) return
        const goal = goalOf(w, l)
        const [x, z, yaw] = l.stays ?? [goal?.[0] ?? me.at[0], goal?.[2] ?? me.at[2], me.yaw]
        const rest: V3 = l.stays || !me.nth ? [x, me.at[1], z] : add([x, me.at[1], z], [Math.cos(me.nth * 2.4), 0, Math.sin(me.nth * 2.4)], 1.4)
        if (flat(me.at, rest) > 0.4) return walk(me, w, rest, T.walks)
        me.v = [0, 0, 0]
        if (l.stays) me.yaw += turn(yaw - me.yaw) * 0.08
        return
      }
      case 'cross': {
        me.yaw += turn(Math.atan2(me.at[2] - r.at[2], r.at[0] - me.at[0]) - me.yaw) * 0.2
        if (t > 1.5) go(me, s, 'walks')
        return
      }
      case 'walks': {
        const to = home(w)
        const there = flat(me.at, to) < 1
        if (there || (flat(me.at, r.at) > T.gone && t > 4)) {
          me.at = to
          me.falls = []
          return go(me, s, 'waits')
        }
        walk(me, w, onTheWay(w, me.at, to, 6), T.walks)
      }
    }
  }

  function thrown(me: LiftMe, s: State): void {
    const from = s.fall?.him.v ?? [0, 0, 0]
    const side = Math.sin(me.nth * 2.1 + s.tick)
    me.v = [from[0] * 0.8 + side * 1.4, 6 + me.nth * 0.5, from[2] * 0.8 + Math.cos(me.nth * 2.1 + s.tick) * 1.4]
    me.w = [side * 5, 2, 5]
    me.q = [0, 0, 0, 1]
    me.falls = [...me.falls.filter((f) => s.tick - f < T.minute), s.tick]
    me.down++
    say(s, 'lift-falls', 1, me.at, 1, l.id)
    go(me, s, 'flies')
  }
  /** He is not on top any more: the seat is free if nobody of his party is left up there. */
  function leftBehind(me: LiftMe, s: State, w: World): void {
    if (!mates(w, s, l).some((m) => m.me !== me)) s.rider = null
  }
  /** Turns to where it goes on, and knows when it is the wrong way. */
  function aim(me: LiftMe, s: State, w: World, goal: V3): void {
    const r = s.ride
    const p = onTheWay(w, r.at, goal)
    const want = Math.atan2(r.at[2] - p[2], p[0] - r.at[0])
    const against = Math.abs(r.v) > 2 && Math.cos(want - (r.v < 0 ? r.yaw + Math.PI : r.yaw)) < -0.25
    const was = me.wrong > 0
    me.lost = against ? Math.min(130, me.lost + 6) : Math.max(0, me.lost - 12)
    const wrong = me.lost > 100 || (was && me.lost > 0)
    if (wrong !== was) say(s, wrong ? 'lift-wrong' : 'lift-right', 2, me.at, 1, l.id)
    me.wrong = wrong ? Math.min(1, me.wrong + 0.34) : 0
    // The wrong way he sits backwards and watches the road go; else he turns to it a little ahead of time.
    const to = wrong ? r.yaw + Math.PI : want
    me.yaw = turn(me.yaw + Math.max(-0.42, Math.min(0.42, turn(to - me.yaw) * 0.5)))
  }

  return {
    id: l.id, lift: l, at: [l.at[0], 0, l.at[1]],
    // He has to be awake wherever he is taken. Asleep on his feet he costs nothing.
    wakes: 1e4, seen: 1e4,
    begin: () => ({ does: 'waits', since: 0, at: [l.at[0], -1e3, l.at[1]], yaw: l.at[2], v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1], from: [0, 0, 0],
      nth: 0, wrong: 0, lost: 0, squash: 0, falls: [], down: 0 }),
    step(me, s, w) {
      step(me, s, w)
      if (liftsOf(w).at(-1)?.id === l.id) weigh(w, s)
    },
    where: (me) => me.at,
    lure: (me, s) => (me.does === 'waits' && free(s) && me.at[1] > -900 ? me.at : null),
    // Whoever falls on her while she stands or sits there is caught, if she is big enough for that.
    lap: (me) => (l.tall < 1.2 ? null : me.does === 'waits' || me.does === 'there' ? [me.at[0], me.at[1] + (me.does === 'there' ? 1.25 : l.tall * 0.62), me.at[2]] : null),
    heard(me, s, w) {
      if (me.does === 'waits') say(s, 'lift-calls', 2, me.at, 1, l.id)
      l.heard?.(me, s, w)
    },
    draw(me, sink, s, shot) { if (me.does !== 'rides' && !(me.does === 'there' && outNow(s, l.id))) show(l, me, me.at, sink, s, shot) },
  }

  function fly(me: LiftMe, w: World): void {
    me.v = [me.v[0], me.v[1] - 22 * DT, me.v[2]]
    me.at = add(me.at, me.v, DT)
    me.q = spun(me.q, me.w, DT)
    const y = floorAt(w, [me.at[0], me.at[1] + 0.6, me.at[2]])
    if (me.at[1] > y) return
    me.at = [me.at[0], y, me.at[2]]
    me.v = me.v[1] < -3.5 ? [me.v[0] * 0.55, me.v[1] * -0.42, me.v[2] * 0.55] : [0, 0, 0]
    me.w = mul(me.w, 0.6)
  }
}

const floorAt = (w: World, p: V3): number => {
  const y = w.solid.under(p[0], p[1] + 0.3, p[2])?.y ?? p[1]
  const water = waterAt(w, p[0], p[2])
  return water === null ? y : Math.max(y, water - 0.5)
}

function walk(me: LiftMe, w: World, to: V3, speed: number): void {
  const [dx, dz] = [to[0] - me.at[0], to[2] - me.at[2]]
  const d = Math.hypot(dx, dz)
  if (d < 0.05) return
  me.yaw += turn(Math.atan2(-dz, dx) - me.yaw) * 0.2
  const k = (Math.min(speed, d / DT) * DT) / d
  const [x, z] = [me.at[0] + dx * k, me.at[2] + dz * k]
  const y = floorAt(w, [x, me.at[1] + 1.2, z])
  me.at = [x, me.at[1] + Math.max(-0.2, Math.min(0.2, y - me.at[1])), z]
  me.v = [dx * k / DT, 0, dz * k / DT]
}

/** Those who sit on top of his hats, drawn with him: `top` is the point where the last hat ends in the picture. */
export function riders(sink: Sink, w: World, s: State, shot: Shot, top: V3): void {
  if (!s.rider || s.fall) return
  const rules = topOf(s).o
  const by: V3 = [top[0] - rules[0], top[1] - rules[1], top[2] - rules[2]]
  for (const { lift: l, id } of liftsOf(w)) {
    const me = meOf(s, id)
    if (me?.does === 'rides') show(l, me, add(me.at, by), sink, s, shot)
  }
}

/** Once more, when he has got on, he shows what he wants: so far it has popped up, 0 to 1. */
const shows = (me: LiftMe, s: State): number => {
  const t = (s.tick - me.since) * DT
  return me.does === 'rides' ? clamp(Math.min(t * 5, (2.2 - t) * 4)) : 0
}
const overHim = (l: Lift, at: V3): V3 => add(at, [0, 1, 0], l.bubble ?? l.tall + 0.5)
/** Where the one on top of his hats has his bubble now: nothing that is written over the picture lies on it. */
export function wishAt(w: World, s: State, shot: Shot): { at: V3; r: number } | null {
  if (!s.rider || s.fall) return null
  for (const { lift: l, id } of liftsOf(w)) {
    const me = meOf(s, id)
    if (l.want && me && shows(me, s) > 0) return bubbleAt(overHim(l, me.at), shot)
  }
  return null
}

/** A point as somebody sees it who stands in that frame and is drawn `size` times as large. */
const inFrame = ({ o, x, y, z }: Frame, p: V3, size: number): V3 => {
  const d = add(p, o, -1), along = (v: V3): number => (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / size
  return [along(x), along(y), along(z)]
}
function show(l: Lift, me: LiftMe, at: V3, sink: Sink, s: State, shot: Shot): void {
  const far = Math.hypot(at[0] - shot.at[0], at[1] - shot.at[1], at[2] - shot.at[2])
  if (far > 260 || at[1] < -900) return
  const r = s.ride
  const top = me.does === 'rides' ? topOf(s) : null
  const near = flat(r.at, at)
  const t = (s.tick - me.since) * DT
  const spin = me.does === 'flies'
  const base = turned([0, 0, 0], me.yaw)
  // On top he goes with the tower: its way up is his.
  let f: Frame = { ...base, o: at }
  if (top) {
    const y = top.y
    const d = base.x[0] * y[0] + base.x[1] * y[1] + base.x[2] * y[2]
    const x = add(base.x, y, -d)
    const n = Math.hypot(...x) || 1
    const ahead = mul(x, 1 / n)
    f = { o: at, x: ahead, y, z: [ahead[1] * y[2] - ahead[2] * y[1], ahead[2] * y[0] - ahead[0] * y[2], ahead[0] * y[1] - ahead[1] * y[0]] }
  } else if (spin) {
    const q = toFrame(me.q, at)
    const c = (v: V3): V3 => add(add(mul(q.x, v[0]), q.y, v[1]), q.z, v[2])
    // Round his middle, not round his feet.
    const y = c(base.y)
    f = { o: add(add(at, [0, 1, 0], l.tall * 0.5), y, -l.tall * 0.5), x: c(base.x), y, z: c(base.z) }
  }
  // How he came down is still in him for a moment: he rolls up out of that and does not jump out of it.
  const rolls = me.does === 'sits' ? 1 - smooth(t / 0.26) : 0
  if (rolls) {
    const q = toFrame(me.q, at), was = (v: V3): V3 => add(add(mul(q.x, v[0]), q.y, v[1]), q.z, v[2]), y = unit(add(mul(f.y, 1 - rolls), was(base.y), rolls + 1e-3)), ahead = add(mul(f.x, 1 - rolls), was(base.x), rolls)
    const x = unit(add(ahead, y, -dot(ahead, y))), z = cross(x, y)
    f = { o: add(add(at, [0, 1, 0], l.tall * 0.5 * rolls), y, -l.tall * 0.5 * rolls), x, y, z }
  }
  const asleep = me.does === 'waits' || me.does === 'there' ? sleeps(s, near) : 0
  const pose: LiftPose = {
    does: me.does, t, now: s.tick * DT, wave: me.does === 'waits' && near < T.sees && !asleep ? 1 : 0, asleep,
    point: me.does === 'rides' && me.wrong < 0.5 ? 0 : null, wrong: me.wrong, danger: r.kind === 'wheel' ? r.danger : 0,
    v: me.does === 'rides' ? r.v : Math.hypot(me.v[0], me.v[2]), lean: top ? Math.asin(Math.max(-1, Math.min(1, -top.y[0] * f.z[0] - top.y[2] * f.z[2]))) : 0,
    high: me.does === 'rides' && r.air > 3 ? Math.min(1, r.air / 16) : 0, squash: me.squash, nth: me.nth, far, falls: me.down, own: me.own, me,
    him: me.does === 'rides' || spin ? null : inFrame(f, add(s.fall?.him.at ?? r.at, [0, 2.6, 0]), l.size ?? 1),
  }
  part.clear()
  l.draw(part, pose)
  stampIn(sink, part, f, l.size ?? 1, asleep ? asleep * (0.12 + 0.12 * Math.sin(s.tick * 0.035 + me.at[0])) : me.squash)
  if ((me.does === 'waits' || me.does === 'there') && !l.awake && !me.dark) {
    const lit = Math.min(1, Math.max(0, ((s.night ?? 0) - 0.5) * 3))
    if (lit) nightLight(sink, s, shot, at, me.yaw, l.tall, lit, asleep, me.nth + at[0])
  }
  if (!l.want || far > (l.thinks ?? 75) || asleep > 0.5) return
  // What he wants shows while he waits, and once more when he has got on.
  const popped = me.does === 'waits' ? clamp((75 - far) / 12) : shows(me, s)
  if (popped > 0.02) bubble(sink, overHim(l, at), shot, l.want, popped, s.tick * DT, undefined, me.does === 'waits' ? add(r.at, [0, 1.8, 0]) : undefined)
}
