import { turned } from '../../../deadwatch/ending/mesh'
import { clamp, wrap } from '../../../roll/math'
import { clear, jury, type Jury, type Juror } from '../../games/flipLot/jury'
import { find } from '../../isle/finds'
import { crate } from '../../isle/home/fourth'
import { say } from '../../ride/moments'
import type { Actor, Body, Site, State, V3 } from '../../types'
import { edge, F, GATE } from './plan'
import { beatOf, passes } from './quake'
import { HOP, SPOT, height, type SkyCarState } from './sky-car'

// Years later the three of the jury still sit on their lift. Nobody has told them that the game is deleted. They mark the car that
// never came down, every time: 10, 8, 0. And when somebody is there they mark him.

/** A paddle that comes up at `at` and goes down at `till`. */
interface Card { mark: number; at: number; till: number }
export interface IslandJury extends Jury {
  cards: (Card | null)[]
  /** He is in the air since that tick, from this high, and how high he has been. */
  air: { since: number; from: number; top: number } | null
  /** The tick at which he last did something worth looking at. */
  seen: number
  bumped: number
  /** Which way the eye looks, about. */
  view: number
  /** He was away: the third holds his 0 up already. */
  away: boolean
  /** The ten: 0 in his wing, then the tick at which he looks at it, and flies when he has looked. */
  ten: number
  times: number
  /** How often they have marked him. */
  marked?: number
}

/** Between the cannon and the pins, from where they see the car that they mark, and stand before nothing that anybody wants to be in: beside the canvas they had stood right before the cannon (2026-12-31). */
const HOME: V3 = [229, F + 5, -165]
/** Where the eye is, about (ride/eye.ts): so far behind him and round to his right, and it comes round after him so soon; and so much
 * room they leave it on both sides, near him and for each metre behind him. */
const EYE = { back: 15, round: 0.35, soon: 0.05, room: 6, more: 0.25 }
/** The second one is never sure: so much more or less than it was worth, one after the other. */
const MOODS = [0, 2, -1, 4, 1, -2, 3] as const
/** Ticks a paddle is up, and from one duck to the next. */
const UP = 96, NEXT = 9
/** What each of them does while nobody comes, one thing after each landing of the car: a number for a cloud, for the sunset, for one another. */
const IDLE: readonly { who: number; mark: number; face: V3 }[] = [
  { who: 0, mark: 10, face: [150, F + 46, -90] }, { who: 2, mark: 0, face: [300, F + 14, -170] }, { who: 1, mark: 7, face: [SPOT[0], F, SPOT[1]] },
  { who: 2, mark: 0, face: [160, F + 9, -150] }, { who: 0, mark: 10, face: [240, F + 2, -150] },
]

const show = (me: IslandJury, tick: number, marks: readonly (number | null)[], late = 24): void =>
  marks.forEach((mark, i) => { if (mark !== null) me.cards[i] = { mark, at: tick + late + i * NEXT, till: tick + late + i * NEXT + UP } })

export const islandJury: Actor<IslandJury> = {
  ...jury, id: 'flips.lift', wakes: 150, seen: 330,
  begin: (dice) => ({ ...jury.begin(dice), at: HOME, to: HOME, face: [SPOT[0], F, SPOT[1]], cards: [null, null, null], air: null, seen: -999, bumped: -999, view: 0, away: true, ten: 0, times: 0 }),
  body: (me): readonly Body[] => [
    { shape: 'box', f: turned([me.at[0], me.at[1], me.at[2]], me.yaw + Math.PI / 2, 0, -me.sway), half: [4.1, 0.3, 1.6], floor: 'wood', v: me.v },
    { shape: 'box', f: turned([me.at[0], F + 0.6, me.at[2]], me.yaw + Math.PI / 2), half: [1.75, 0.6, 1.4], floor: 'metal', v: me.v },
    // The three themselves: the eye cannot look through them either.
    { shape: 'box', f: turned([me.at[0], me.at[1] + 1.4, me.at[2]], me.yaw + Math.PI / 2, 0, -me.sway), half: [3.4, 1.1, 0.9], floor: 'cloth', v: me.v }],
  hit(me, _i, hard, s) {
    // It stands on castors: whoever pushes gets by.
    const [x, z] = [me.at[0] - s.ride.at[0], me.at[2] - s.ride.at[2]]
    const l = Math.hypot(x, z) || 1
    me.v = [me.v[0] + (x / l) * (1.5 + hard * 0.8), me.v[1], me.v[2] + (z / l) * (1.5 + hard * 0.8)]
    if (hard < 1.5 || s.tick - me.bumped < 100) return
    me.bumped = s.tick
    for (const d of me.ducks) d.hopV = 3 + hard * 0.3
    say(s, 'clack', 2, me.at, 0.5, 'flips.lift')
    // 10. A 6, and when he has lifted his glasses a 7. And 0, right before his face.
    show(me, s.tick, [10, 6, 0], 10)
  },
  heard(me, s) { show(me, s.tick, [10, 5, 0], 6); me.cards[2]!.at = s.tick },
  step(me, s, w) {
    lead(me, s)
    if (passes(beatOf(s), me.at[0], me.at[2])) {
      for (const [i, d] of me.ducks.entries()) d.hopV = 4.4 + i * 0.5
      me.swayV += 0.01
    }
    jury.step(me, s, w)
  },
  draw: (me, sink, s, shot, w) => jury.draw(me, sink, s, shot, w),
}

function lead(me: IslandJury, s: State): void {
  const r = s.ride
  const him: V3 = s.fall?.him.at ?? r.at
  const near = edge(him[0], him[2]) < 6
  const car = s.cast['flips.car'] as SkyCarState | undefined
  watch(me, s, him, near)
  // Coming in at the gate one sees the 0 already.
  const gate = Math.hypot(him[0] - GATE.x, him[2] - GATE.z)
  if (!near && gate > 40) me.away = true
  else if (me.away && gate < 26) {
    me.away = false
    // They stay where they are: he shall see the lot and not three ducks.
    me.cards = [{ mark: 10, at: s.tick + 30, till: s.tick + 200 }, null, { mark: 0, at: s.tick, till: s.tick + 190 }]
  }
  const looks = s.tick - me.seen < 260
  const sky = car && height(car)
  if (looks) {
    // In the air beside him, as high as he is, to look him in the face. On the ground before him and well to the side of where he goes, all three in the picture.
    const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
    const beside = (far: number, aside: number): V3 => [him[0] + c * far + n * aside, clamp(him[1] + 1.5, F + 3.2, F + 34), him[2] - n * far + c * aside]
    // With the rim or something else right before him they would stand in his way: then on that side of him where there is room.
    const room = (p: V3): number => {
      const [x, z] = clear(p[0], p[2])
      return Math.hypot(x - him[0], z - him[2])
    }
    const [first, ...others] = me.air ? [beside(12, 8)] : [beside(16, 11), beside(9, 13), beside(9, -13)]
    me.to = !others.length || room(first) > 14 ? first : others.sort((a, b) => room(b) - room(a))[0]
    me.face = him
  } else {
    me.to = HOME
    if (car && sky !== undefined) {
      const idle = IDLE[me.times % IDLE.length]
      // Up go three heads and down again. In between each has something of his own to mark.
      const own = car.t > 150 && car.t < 235
      me.face = own ? idle.face : [SPOT[0], F + 1 + sky, SPOT[1]]
      if (car.t === 1) (show(me, s.tick, [10, 8, 0], HOP.sinks), me.times++)
      if (car.t === 160) me.cards[idle.who] = { mark: idle.mark, at: s.tick, till: s.tick + 60 }
    }
  }
  me.view = wrap(me.view + wrap((s.fall?.from.yaw ?? r.yaw) + EYE.round - me.view) * EYE.soon)
  me.to = aside(me, him, s.tick - me.bumped < 120)
  me.ducks.forEach((d, i) => paddle(d, me.cards[i], s.tick))
  if (s.tick - me.bumped === 80) me.cards[1] = { mark: 7, at: s.tick, till: s.tick + UP }
}

/**
 * Where they would like to go, but never into the picture between him and the eye behind him: there they duck, down to where
 * one looks over their heads, and make way. To its other side they go round in front of him. Whoever has bumped into them gets by.
 */
function aside(me: IslandJury, him: V3, bumped: boolean): V3 {
  const [c, n] = [-Math.cos(me.view), Math.sin(me.view)]
  // From him towards the eye, and across it.
  const seen = ([x, , z]: V3) => ({ back: (x - him[0]) * c + (z - him[2]) * n, off: (z - him[2]) * c - (x - him[0]) * n })
  const at = (back: number, off: number, y = me.to[1]): V3 => [him[0] + c * back - n * off, y, him[2] + n * back + c * off]
  const room = (back: number): number => EYE.room + EYE.more * clamp(back, 0, EYE.back)
  const between = ({ back, off }: { back: number; off: number }): boolean => back > (bumped ? -12 : -4) && back < EYE.back + 5 && Math.abs(off) < room(back)
  const [is, to] = [seen(me.at), seen(me.to)]
  // Never down onto him.
  const low = is.back > 5 ? Math.max(F + 1.7, him[1] - 7) : me.to[1]
  if (between(is)) {
    // On the side they are on, unless there is something in their way there.
    const side = Math.sign(is.off) || 1
    const p = at(is.back, side * (room(is.back) + 2), low)
    const [x, z] = clear(p[0], p[2])
    return Math.abs(seen([x, 0, z]).off) > 5 || Math.abs(is.off) > 5 ? p : at(is.back, -side * (room(is.back) + 2), low)
  }
  if (is.back > -4 && is.back < EYE.back + 12 && is.off * to.off < 0) {
    // With the rim before him there is no way round: they wait on their side.
    const p = at(-13, Math.sign(is.off) * 5), [x, z] = clear(p[0], p[2])
    return seen([x, 0, z]).back < -6 ? p : me.at
  }
  return between(to) ? at(to.back, (Math.sign(is.off) || 1) * (room(to.back) + 2)) : me.to
}

function paddle(d: Juror, card: Card | null, tick: number): void {
  const up = !!card && tick >= card.at && tick < card.till
  if (up) d.mark = card.mark
  d.toUp = up ? 1 : 0
}

/** What he does in the air, and how he comes down. */
function watch(me: IslandJury, s: State, him: V3, near: boolean): void {
  const r = s.ride
  // The canvas throws him on at once, but he has come down on it.
  const down = s.moments.some((m) => m.tick === s.tick && m.kind === 'trampoline' && m.what === 'flips.canvas')
  const flies = near && !down && (r.air > 6 || !!s.held || !!s.fall)
  if (flies) {
    me.air ??= { since: s.tick, from: him[1], top: him[1] }
    me.air.top = Math.max(me.air.top, him[1])
    if (me.air.top - F > 4 && s.tick - me.air.since > 14) me.seen = s.tick
    return
  }
  if (!me.air) return
  const deep = me.air.top - him[1]
  const fell = s.moments.some((m) => m.kind === 'fall' && m.tick >= me.air!.since)
  me.air = null
  if (!near || deep < 3) return
  me.seen = s.tick
  const upright = !fell && r.kind === 'wheel' && Math.abs(r.lean) < 0.35
  if (upright && deep >= 24 && !me.ten && !s.found.includes('ten')) {
    me.ten = s.tick
    show(me, s.tick, [10, 10, 10])
    say(s, 'tens', 5, me.at, 1, 'flips.lift')
  } else if (s.moments.some((m) => m.kind === 'roof' && s.tick - m.tick < 4)) show(me, s.tick, [10, 9, 1])
  else show(me, s.tick, [10, clamp(Math.round(deep / (fell ? 5 : 2.4)) + MOODS[(me.marked = ((me.marked ?? 0) + 1) % MOODS.length)]!, 1, 9), 0])
}

// ---- the ten

/** The third duck's 10 on a stick: once he has given it he looks at it, and throws it. It lands on top of the hats. */
interface TenState { at: V3; from: V3; since: number }
export const ten: Actor<TenState> = {
  id: 'flips.ten', at: [194, F, -152], wakes: 400,
  begin: () => ({ at: [0, -400, 0], from: [0, 0, 0], since: 0 }),
  body: (me): readonly Body[] => [{ shape: 'ball', f: turned(me.at, 0), half: [0.05, 0.05, 0.05], floor: 'card' }],
  step(me, s) {
    const j = s.cast['flips.lift'] as IslandJury | undefined
    if (!j?.ten || s.found.includes('ten')) return void (me.at = [0, -400, 0])
    const t = s.tick - j.ten - 150
    if (t < 0) return
    if (t === 0) {
      me.from = [j.at[0] + Math.sin(j.yaw) * 2.6, j.at[1] + 3, j.at[2] + Math.cos(j.yaw) * 2.6]
      say(s, 'throw', 2, me.from, 0.5, 'flips.lift')
    }
    const u = Math.min(1, t / 55)
    const head: V3 = [s.ride.at[0], s.ride.at[1] + 3.2, s.ride.at[2]]
    me.at = [0, 1, 2].map((k) => me.from[k] + (head[k] - me.from[k]) * u + (k === 1 ? 4 * u * (1 - u) * 5 : 0)) as unknown as V3
  },
  draw() {},
}

export function setJury(site: Site): void {
  crate(site)
  site.actor(islandJury)
  site.actor(ten)
  find(site, 'ten', 0, 0, { on: ten.id, at: [0, 0, 0] })
}
