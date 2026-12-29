import { blocked, close, first, near as apart, onArc, roofAt, topAt } from './clear'
import { CANVAS, floor, HEM, sectionAt } from './course'
import { along as line, clamp, mix, TAU, wrap } from './math'
import { perch } from './model'
import { T } from './tuning'
import type { V3 } from '../deadwatch/ending/mesh'
import type { Arc, Catcher, Course, Fall, Spot, State } from './types'

// The ways through the air of a fall. He goes over the edge onto what catches him, sinks into it and is thrown back; the
// cheese goes after him, off the same thing, over his head, and comes in behind him. Each arc is lifted or bowed out until
// nothing is in its way: not the ways of the Heap, not what stands on them, not the junk, not the other one.

/**
 * Seconds that a fall lasts, and in them that he hangs there first, sits, and takes to get on again. The rest he flies, and
 * gravity is made to fit. The well lasts longer the deeper it goes.
 */
const CLOCK = {
  floor: { lasts: 1.2, hang: 0.14, sits: 0.12, rolls: 0.2 },
  void: { lasts: 1.9, hang: 0.14, sits: 0.24, rolls: 0.2 },
  slip: { lasts: 1.7, hang: 0.14, sits: 0.24, rolls: 0.2 },
  drop: { lasts: 2.5, hang: 0.24, sits: 0.34, rolls: 0.26 },
  well: { lasts: [[6, 2.6], [13, 3.4], [21, 4.8]], hang: 0.24, sits: 0.34, rolls: 0.26 },
} as const

/** How long each has him, how deep he sinks into it, and how much higher he is when it lets go. */
const GIVES: Record<Catcher, { time: number; deep: number; up: number }> = {
  floor: { time: 0.05, deep: 0, up: 0 }, void: { time: 0, deep: 0, up: 0 }, junk: { time: 0.26, deep: -0.34, up: -0.6 },
  ox: { time: 0.12, deep: 0.1, up: 0.9 }, tyres: { time: 0.12, deep: 0.75, up: 0 }, spring: { time: 0.13, deep: 0.8, up: 0.2 },
  mattress: { time: 0.13, deep: 0.6, up: 0.1 }, umbrella: { time: 0.16, deep: 0.5, up: 0.3 },
  grandma: { time: 0.17, deep: 0.1, up: 1.5 }, car: { time: 0.13, deep: 0.08, up: 0 }, canvas: { time: 0.28, deep: 0.95, up: 0.1 },
}

/** The cheese comes down this far behind him, on whatever is there. */
export const BEHIND = 2.6
/** The river stands this far under the way, and in it the ox (heap/trail.ts); it lies beside the way from here to there. */
export const water = (c: Course, x: number) => floor(c, x) - 3.19
export const OX = -3.85
const RIVER = { from: 53.3, to: 71.5 }
/** How far down they reach from where he lies on them, so that they stand free of the turn below. */
const REACH: Partial<Record<Catcher, number>> = { ox: 2.7, tyres: 2.3, spring: 3.5, mattress: 1.4, umbrella: 3.9, grandma: 0.9 }
/** The gap he was short of: he goes from inside it, or from its far edge. */
const short = (c: Course, f: Fall) => c.gaps.find((g) => f.from > g.from && f.from <= g.to)
/** That was the river: he goes under, and the ox that stands there has him out again on its horns. */
export const wet = (f: Fall) => f.by === 'ox' && f.from > RIVER.from
/** When he goes into the river, and when he is out of it again. */
export function dips(c: Course, f: Fall) {
  const level = water(c, f.from)
  let into = f.hang
  while (into < f.hit && along(f.mouse, into).up + 0.5 > level) into += 1 / 60
  let out = f.hit
  while (out < f.leaves && along(f.mouse, out).up < level) out += 1 / 60
  return { into, out }
}
/** He goes all the way down and Grandma is a moment too late. */
export const missed = (f: Fall) => f.kind === 'well' && f.from > T.long
/** When he goes by her. */
export function passes(f: Fall) {
  const top = f.mouse[0].from[2] - 1.9
  let t = f.hang
  while (t < f.hit && along(f.mouse, t).up > top - 2.9) t += 1 / 60
  return t
}

const spot = (c: Course, x: number, z: number, y: number): Spot => [c.shape.bearing(x), c.shape.rad(x) + z, y]
const lifted = (p: Spot, up: number): Spot => [p[0], p[1], p[2] + up]
/** Half the width of the way at its widest near x: who falls beside a beam does not fall through what comes after it. */
const widest = (c: Course, x: number) => Math.max(sectionAt(c, x - 1.5).wide, sectionAt(c, x + 3.5).wide)
/** The top of the turn below at a place beside the way, as wide as what stands there. */
function under(c: Course, turn: number, out: number) {
  const x = c.shape.xAt(turn - TAU)
  const z = out - c.shape.rad(x)
  return x > 0 && Math.abs(z) < sectionAt(c, x).wide + 1 ? topAt(c, x, z, 0.8) : -Infinity
}
/** What a wheel at x, z stands on: whatever is under any part of its rim. */
const RIM = Array.from({ length: 13 }, (_, i) => (i - 6) * 0.15).map((d) => [d, Math.sqrt(1 - d * d) - 1] as const)
const stands = (c: Course, x: number, z: number, below = false) =>
  Math.max(...RIM.map(([d, up]) => topAt(c, x + d, z, 0, below) + up))
const stay = (t0: number, t1: number, at: Spot, to = at, rise = 0): Arc => ({ t0, t1, from: at, to, rise })
/** A throw that has to be there at t1. */
const fit = (t0: number, t1: number, from: Spot, to: Spot, g: number, bow = 0): Arc =>
  ({ t0, t1, from, to, rise: (g * (t1 - t0) ** 2) / 8, bow })
/** A throw under gravity `g` that goes `over` metres above the higher of its two ends. */
function toss(t0: number, from: Spot, to: Spot, over: number, g: number, bow = 0): Arc {
  const top = Math.max(from[2], to[2]) + over
  const time = Math.sqrt((2 * (top - from[2])) / g) + Math.sqrt((2 * (top - to[2])) / g)
  return fit(t0, t0 + time, from, to, g, bow)
}

/** A wheel from one place on the way to another: it hops over what lies between them, but for what nobody sees; the seats of
 * the wagon give. */
function rolls(c: Course, t0: number, t1: number, [x0, z0, up0]: V3, [x1, z1, up1]: V3, least: number, below = false): Arc {
  const gives = c.things.some((t) => t.roof && x0 > t.x - 3 && x0 < t.x + t.long) ? 0.5 : 0.06
  let rise = least
  for (let u = 0.1; u < 0.95; u += 0.1)
    rise = Math.max(rise, (stands(c, mix(x0, x1, u), mix(z0, z1, u), below) - mix(up0, up1, u) - gives) / (4 * u * (1 - u)))
  return stay(t0, t1, spot(c, x0, z0, up0), spot(c, x1, z1, up1), rise)
}

/** All arcs of a fall. His end where he sits, the wheel's where it has him on it. */
export function plan(c: Course, s: State, f: Fall) {
  const at = spot(c, f.from, s.z, s.height)
  const down = floor(c, f.to)
  const { wide, id } = sectionAt(c, f.from)
  // The Heap's turns lie over each other: the same bearing, some whole turns on.
  const near = (p: Spot): Spot => [at[0] + wrap(p[0] - at[0]), p[1], p[2]]
  const end = near(spot(c, f.to, 0, down))
  // Close behind him stands a car: then he sits a little further from it.
  const sits = topAt(c, f.to - 0.9, 0) > floor(c, f.to - 0.9) + 0.5 ? near(spot(c, f.to + 0.45, 0, floor(c, f.to + 0.45))) : end
  f.drop = Math.max(0, s.height - down)
  if (f.kind === 'up') {
    // One throw, the mouse on his wheel.
    const { over, bow } = first((o, b) => toss(0, at, end, o, 15.8, b), [blocked(c, at, end, 1, 3.6)], 3)
    const up = toss(0, at, end, over, 15.8, bow)
    f.seat = f.scoop = up.t1
    f.last = f.seat + 0.05
    f.mouse = f.wheel = [up, stay(f.seat, f.last, end)]
    return
  }
  // From on top of his wheel, which a bug may have shrunk.
  const { x, z, up } = perch(s.lean)
  const p = { x: x * s.radius, up: up * s.radius }
  const top = spot(c, f.from + p.x, s.z + z * s.radius, s.height + p.up)
  // How high the turn above is, which he comes under on the inner side; and what is over his head as he goes.
  const above = floor(c, c.shape.xAt(c.shape.bearing(f.from) + TAU))
  const room = Math.min(roofAt(c, f.from, s.z, 1.6), f.by === 'junk' ? above - 0.6 : Infinity)
  // Short of the far side, the wheel goes up over the edge without him.
  const gap = short(c, f)
  const hung: Spot = gap && f.by !== 'void' ? spot(c, Math.min(f.from + p.x, gap.to - 1.3), s.z + z * s.radius, s.height + p.up + 1.5)
    : lifted(top, f.by === 'void' ? 0.4 : clamp(room - 2.8 - top[2], 0, 0.85))
  // Everything but the junk catches him on the outside, wherever he tipped: inside there is no room for it.
  const edge = Math.max(wide, sectionAt(c, f.from - 1.2).wide)
  const beside = (x: number, out: number, y: number) => spot(c, f.from + x, edge + out, s.height + y)
  const caught = () => {
    // Under the tower stands the station wagon, and an umbrella is wide.
    const p = beside(-0.2, id === 'tower' ? 3.6 : id === 'storm' ? 2.4 : 1.7, -2.9)
    const reach = REACH[f.by]!
    // The ox stands as deep as the one in the river, and so over the basket's rim. All others keep clear of the turn below;
    // in the river they swim.
    const swims = f.from > RIVER.from && f.from < RIVER.to ? water(c, f.from) - 0.9 : -Infinity
    const foot = f.by === 'ox' ? floor(c, f.from) + OX : Math.max(p[2] - reach, under(c, p[0], p[1]) + 0.2, swims)
    return [p[0], p[1], foot + reach] as const
  }
  // Out of the world he goes on the side he tipped to: over the inner edge behind the way, and one sees him again under it.
  const side = f.by === 'void' && !gap ? f.side : 1
  // The ox has him in front of the wagon, whether he tipped off the boards or was short of it; further on there is room beside it.
  const cart = c.things.find((t) => t.kind === 'canvas')
  const before = cart ? cart.x + HEM - 1.3 : 0
  const pool = f.from < before + 1.2 ? Math.min(f.from + 1.7, before) : f.from + 1.7
  const low = f.by === 'floor' ? spot(c, f.from + 1.25 * f.side, s.z * 0.6, s.height)
    : f.by === 'void' ? spot(c, f.from, side * (widest(c, f.from) + 1.6), s.height - 9)
    // Inside the station wagon it is the far wall.
    : f.by === 'junk' ? spot(c, f.from - 0.5, c.things.some((t) => t.roof && f.from > t.x && f.from < t.x + t.long) ? -1.3 : -wide - 0.1,
      // Not so high that the turn above is in his way.
      Math.min(s.height + 0.9, above - 3.9))
    : f.by === 'car' ? near(spot(c, 89.4, -0.5, floor(c, 89.4) + 1.95))
    : f.by === 'canvas' ? near(spot(c, 61.8, 0, floor(c, 61.8) + CANVAS))
    : wet(f) ? spot(c, pool, wide + 2.2, floor(c, f.from) - 4.6)
    : caught()
  f.deep = Math.max(0, s.height - low[2])
  const { lasts, hang, sits: rests, rolls } = CLOCK[f.by === 'floor' || f.by === 'void' ? f.by : f.kind]
  // Under water he is gone for a moment; then he comes up as high as an ox can throw.
  const give = wet(f) ? { time: 0.3, deep: 1.7, up: floor(c, pool) - 0.4 - low[2] } : GIVES[f.by]
  // Out of the world he is gone for a blink, and falls in from above, onto his wheel.
  const gone = f.by === 'void' ? 0.08 : give.time
  const [again, home] = f.by === 'void' ? [lifted(end, 14), lifted(end, perch(0).up)] : [lifted(low, give.up), sits]
  const out = f.by === 'junk' ? { over: 0.25, bow: 0 }
    : first((o, b) => toss(0, hung, low, o, 1, b), [blocked(c, hung, low, 0.95, 1.9)], 0, [0, side, 2 * side], 6)
  const back = f.by === 'void' ? { over: 0, bow: 0 }
    // From the canvas he goes up by his belly, and his tail hangs down.
    : first((o, b) => toss(0, again, home, o, 1, b), [blocked(c, again, home, 0.95, 1.9, f.by === 'canvas' ? 1.2 : 0.3)], f.by === 'floor' ? 0.7 : 1.5)
  const flies = (typeof lasts === 'number' ? lasts : line(lasts, f.deep)) - hang - gone - rests - rolls
  const g = ((toss(0, hung, low, out.over, 1).t1 + toss(0, again, home, back.over, 1).t1) / flies) ** 2
  const off = toss(hang, hung, low, out.over, g, out.bow)
  f.hang = hang
  f.hit = off.t1
  f.leaves = f.hit + gone
  const home2 = toss(f.leaves, again, home, back.over, g, back.bow)
  f.seat = home2.t1
  f.scoop = f.seat + rests
  f.last = f.scoop + rolls
  f.mouse = [stay(0, hang, top, hung, Math.min(0.35, (hung[2] - top[2]) * 0.6)), off,
    stay(f.hit, f.leaves, f.by === 'void' ? again : low, again, -give.deep), home2,
    stay(f.seat, f.scoop, home), stay(f.scoop, f.last, home, f.by === 'void' ? home : end)]
  f.wheel = wheels(c, f, at, low, end, near, g)
}

/** The cheese: it rolls on up the way without him, takes the same way down, and comes in behind where he sits. */
function wheels(c: Course, f: Fall, at: Spot, low: Spot, end: Spot, near: (p: Spot) => Spot, g: number): Arc[] {
  const lands = f.scoop - 0.03
  const z = at[1] - c.shape.rad(f.from)
  const him = (t: number): Spot => {
    const p = along(f.mouse, t)
    return [p.turn, p.out, p.up]
  }
  const gap = c.gaps.find((k) => f.from <= k.to && f.from > k.from - 3)
  if (f.by === 'void') {
    // The same way out of the world a little later, and in again before him, so that he comes down on it.
    const inside = gap && f.from > gap.from
    const x = inside ? clamp(f.from, gap.from + 1.05, gap.to - 1.05) : f.from + 2.6
    const side = Math.sign(low[1] - c.shape.rad(f.from))
    const rolled = stay(0, 0.24, at, inside ? spot(c, x, z, at[2]) : spot(c, x, side * (widest(c, x) + 0.15), stands(c, x, 0)))
    const under = inside ? spot(c, x, z, low[2]) : spot(c, x, side * (widest(c, x) + 1.6), low[2])
    const falls = (o: number, b: number) => fit(0.24, f.hit + 0.15, rolled.to, under, (8 * o) / (f.hit - 0.09) ** 2, b)
    const { over, bow } = first(falls, [blocked(c, rolled.to, under, 0.5, 1.9)], 1.2, [0, side, 2 * side])
    const fell = falls(over, bow)
    return [rolled, fell, fit(fell.t1, f.seat - 0.16, lifted(end, 8), end, g * 0.5), stay(f.seat - 0.16, f.last, end)]
  }
  // Rolling along below the rail, or on it.
  const below = topAt(c, f.from, z) > at[2] + 0.4
  /** On the way at x: on whatever stands there. */
  const on = (x: number, z: number) => near(spot(c, x, z, stands(c, x, z, below)))
  const back = f.to - BEHIND
  const behind = on(back, 0)
  // Down from the parked car it jumps: rolling off its boot it would seem to be stuck in it, from where we look.
  const jumps = behind[2] > floor(c, back) + 0.5 ? 1.1 : 0
  const rollsIn = { ...rolls(c, f.scoop, f.last, [back, 0, behind[2]], [f.to, 0, end[2]], jumps), from: behind, to: end }
  if (f.by === 'floor') {
    const slid = on(f.from - 0.9 * f.side, z)
    const topples = stay(0, 0.3, at, slid)
    const hops = (o: number, b: number) => fit(0.3, lands, slid, behind, (8 * o) / (lands - 0.3) ** 2, b)
    const { over, bow } = first(hops, [close(him, 0.3, lands - 0.02)], 0.5, [0, -1.6, -2.4])
    return [topples, stay(0.3, 0.3, slid), stay(0.3, 0.3, slid), hops(over, bow), rollsIn]
  }
  // It rolls on without him, over a gap too, stops, and comes down on the same thing once he has left it.
  const late = Math.max(f.hit + (f.kind === 'slip' ? 0.3 : 0.42), f.leaves + 0.14)
  // Never quite the same place: there he was, and what holds him has hands or horns.
  // Just past a gap he sits down further on than he fell: then it goes back there at once and lets him fly over it.
  const forth = f.to > f.from
  const aside: Spot = forth ? behind
    : f.by === 'junk' ? on(f.from + 2.1, 0.75 - sectionAt(c, f.from + 2.1).wide)
    : f.by === 'canvas' ? near(spot(c, 63.8, 0, low[2]))
    : f.by === 'car' ? near(spot(c, 88.2, -0.5, low[2] + 0.2))
    : wet(f) ? [low[0] + 0.4 / low[1], low[1] + 0.3, floor(c, f.from) - 0.4]
    : f.by === 'ox' || f.by === 'grandma' ? [low[0] + 0.5 / low[1], low[1] + 0.4, low[2] + 0.75]
    : [low[0] + 0.4 / low[1], low[1], low[2] + 0.15]
  const stays = f.kind === 'slip' ? 0.3 : 0.42
  // Over a gap it is against the far edge, or in the river against the wagon, and gets off that at once.
  const over = !!gap && f.from > gap.from
  /** Up the way, and to its outer edge if it can and he did not go over the inner one. */
  const roll = (ahead: number, edge = f.by !== 'junk') => {
    const room = sectionAt(c, ahead).wide - 0.6
    const beside = edge ? room + 0.25 : forth ? 0 : clamp(z, -room, room)
    const to = on(ahead, beside)
    return { ...rolls(c, over ? 0 : 0.04, stays, [f.from, z, at[2]], [ahead, beside, to[2]], 0.05, below), from: at, to }
  }
  /** Before the gap it can go no further than the lip, but for the wagon in it. */
  const goesOn = (x: number) => !gap || x < gap.from || topAt(c, x, 0) > floor(c, x)
  // Past the gap it has to go up over the edge; a car or a kicker stops it.
  const topples = forth ? roll(back, false)
    : over ? { ...roll(Math.min(gap.to + 1.2, f.from + 4)), rise: 0.9 }
    : [3.2, 2.4, 1.6, 0.8, 0].map((x) => f.from + x).filter(goesOn)
      .flatMap((x) => x < f.from + 2 ? [roll(x, false)] : [roll(x), roll(x, false)])
      .find((a) => a.rise < 0.55 && a.to[2] < at[2] + 1.6) ?? roll(f.from - 0.5)
  const slid = topples.to
  const goes = (o: number, b: number) => fit(stays, late, slid, aside, (8 * o) / (late - stays) ** 2, b)
  const inTheWay = [close(him, stays, late), blocked(c, slid, aside, 0.6, 1.9)]
  if (missed(f)) {
    const p = along(f.mouse, passes(f))
    inTheWay.push(apart([p.turn, p.out - 1.7, p.up], 2.2))
  }
  const k = first(goes, inTheWay, Math.max(missed(f) ? 1.5 : 0.3, (aside[2] - slid[2]) * 0.5))
  const off = forth ? f.seat - 0.2 : late + 0.07
  // Over him, and then on his helmet or behind him.
  const [to, when] = f.onHead ? [lifted(end, 1.72), f.seat + 0.1] : [behind, lands]
  const comes = (o: number, b: number) => fit(off, when, aside, to, (8 * o) / (when - off) ** 2, b)
  const n = first(comes, [close(him, off, when - (f.onHead ? 0.12 : 0.02)), blocked(c, aside, to, 0.6, 1.9)], Math.max(1.2, (to[2] - aside[2]) * 0.5))
  return [topples, goes(k.over, k.bow), stay(late, off, aside, aside, f.by === 'junk' || forth ? 0 : -0.25), comes(n.over, n.bow),
    ...(f.onHead ? [stay(when, lands, to, behind, 0.7)] : []), rollsIn]
}

/** Where something thrown along these is after `t` seconds; `i` says on which of them, `u` how far along it. */
export function along(arcs: readonly Arc[], t: number) {
  let i = 0
  while (i < arcs.length - 1 && t >= arcs[i].t1) i++
  return { ...onArc(arcs[i], t), i }
}
