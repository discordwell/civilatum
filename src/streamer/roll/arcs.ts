import { blocked, close, first, onArc, topAt } from './clear'
import { CANVAS, floor, sectionAt } from './course'
import { along as line, clamp, wrap } from './math'
import { perch } from './model'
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
  floor: { time: 0.05, deep: 0, up: 0 }, void: { time: 0, deep: 0, up: 0 }, junk: { time: 0.26, deep: -0.34, up: -0.9 },
  ox: { time: 0.12, deep: 0.1, up: 0.9 }, tyres: { time: 0.12, deep: 0.75, up: 0 }, spring: { time: 0.13, deep: 0.8, up: 0.2 },
  mattress: { time: 0.13, deep: 0.6, up: 0.1 }, umbrella: { time: 0.16, deep: 0.5, up: 0.3 },
  grandma: { time: 0.17, deep: 0.1, up: 1.5 }, car: { time: 0.13, deep: 0.35, up: 0 }, canvas: { time: 0.28, deep: 0.95, up: 0.1 },
}

/** The cheese comes down this far behind him, on whatever is there. */
export const BEHIND = 2.6
/** The river stands this far under the way, and in it the ox (heap/trail.ts). */
export const water = (c: Course, x: number) => floor(c, x) - 3.19
export const OX = -3.85
/** The gap he was short of: he goes from inside it, or from its far edge. */
const short = (c: Course, f: Fall) => c.gaps.find((g) => f.from > g.from && f.from <= g.to)
/** That was the river: he goes under, and the ox that stands there has him out again on its horns. */
export const wet = (c: Course, f: Fall) => f.by === 'ox' && !!short(c, f)
/** When he goes into the river, and when he is out of it again. */
export function dips(c: Course, f: Fall) {
  const level = water(c, f.from)
  let into = f.hang
  while (into < f.hit && along(f.mouse, into).up + 0.5 > level) into += 1 / 60
  let out = f.hit
  while (out < f.leaves && along(f.mouse, out).up < level) out += 1 / 60
  return { into, out }
}

const spot = (c: Course, x: number, z: number, y: number): Spot => [c.shape.bearing(x), c.shape.rad(x) + z, y]
const lifted = (p: Spot, up: number): Spot => [p[0], p[1], p[2] + up]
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
  // Short of the far side, the wheel goes up over the edge without him.
  const gap = short(c, f)
  const hung: Spot = gap && f.by !== 'void' ? spot(c, Math.min(f.from + p.x, gap.to - 1.3), s.z + z * s.radius, s.height + p.up + 1.5)
    : lifted(top, f.by === 'void' ? 0 : 0.7)
  // Everything but the junk catches him on the outside, wherever he tipped: inside there is no room for it.
  const beside = (x: number, out: number, y: number) => spot(c, f.from + x, wide + out, s.height + y)
  const low = f.by === 'floor' ? spot(c, f.from + 1.25 * f.side, s.z * 0.6, s.height)
    : f.by === 'void' ? beside(0, 1.6, -9)
    // Inside the station wagon it is the far wall.
    : f.by === 'junk' ? spot(c, f.from - 0.5, c.things.some((t) => t.roof && f.from > t.x && f.from < t.x + t.long) ? -1.3 : -wide - 0.1, s.height + 0.9)
    : f.by === 'car' ? near(spot(c, 89.4, -0.5, floor(c, 89.4) + 1.95))
    : f.by === 'canvas' ? near(spot(c, 61.8, 0, floor(c, 61.8) + CANVAS))
    // Under the tower stands the station wagon, and an umbrella is wide.
    : beside(wet(c, f) ? 1.7 : 0.8, id === 'tower' ? 3.6 : id === 'storm' ? 2.4 : wet(c, f) ? 2.2 : 1.7, -2.9)
  f.deep = Math.max(0, s.height - low[2])
  const { lasts, hang, sits: rests, rolls } = CLOCK[f.by === 'floor' || f.by === 'void' ? f.by : f.kind]
  // Under water he is gone for a moment; then he comes up as high as an ox can throw.
  const give = wet(c, f) ? { time: 0.3, deep: 1, up: floor(c, f.from + 1.7) - 0.4 - low[2] } : GIVES[f.by]
  // Out of the world he is gone for a blink, and falls in from above, onto his wheel.
  const gone = f.by === 'void' ? 0.08 : give.time
  const [again, home] = f.by === 'void' ? [lifted(end, 14), lifted(end, perch(0).up)] : [lifted(low, give.up), sits]
  const out = f.by === 'junk' ? { over: 0.25, bow: 0 } : f.by === 'void' ? { over: 0.4, bow: 0 }
    : first((o, b) => toss(0, hung, low, o, 1, b), [blocked(c, hung, low, 0.95, 1.9)], 0, [0, 1, 2], 6)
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
  f.mouse = [stay(0, hang, top, hung, f.by === 'void' ? 0 : 0.2), off, stay(f.hit, f.leaves, low, again, -give.deep), home2,
    stay(f.seat, f.scoop, home), stay(f.scoop, f.last, home, f.by === 'void' ? home : end)]
  f.wheel = wheels(c, f, at, low, end, near, g)
}

/** The cheese: it stays on the edge a moment longer, takes the same way, and comes down where he sits. */
function wheels(c: Course, f: Fall, at: Spot, low: Spot, end: Spot, near: (p: Spot) => Spot, g: number): Arc[] {
  const lands = f.scoop - 0.03
  const him = (t: number): Spot => {
    const p = along(f.mouse, t)
    return [p.turn, p.out, p.up]
  }
  /** On the ground at x: on whatever stands there. */
  const on = (x: number, z: number) => near(spot(c, x, z, Math.max(topAt(c, x - 0.5, z), topAt(c, x + 0.5, z))))
  const behind = on(f.to - BEHIND, 0)
  const rollsIn = stay(f.scoop, f.last, behind, end, Math.max(0, (behind[2] - end[2]) * 0.3))
  if (f.by === 'void') {
    // The same way out of the world a little later, and in again before him, so that he comes down on it.
    const gap = short(c, f)
    const rolled = stay(0, 0.3, at, gap ? [c.shape.bearing(clamp(f.from, gap.from + 1.05, gap.to - 1.05)), at[1], at[2]] : [at[0] + 2.3 / at[1], at[1], at[2]])
    const fell = fit(0.3, f.hit + 0.15, rolled.to, [rolled.to[0], gap ? at[1] : low[1], low[2]], g * 0.9)
    return [rolled, fell, fit(fell.t1, f.seat - 0.16, lifted(end, 8), end, g * 0.5), stay(f.seat - 0.16, f.last, end)]
  }
  if (f.by === 'floor') {
    const slid = on(f.from - 0.9 * f.side, at[1] - c.shape.rad(f.from))
    const topples = stay(0, 0.3, at, slid)
    const hops = (o: number, b: number) => fit(0.3, lands, slid, behind, (8 * o) / (lands - 0.3) ** 2, b)
    const { over, bow } = first(hops, [close(him, 0.3, lands - 0.02)], 0.5, [0, -1.6, -2.4])
    return [topples, stay(0.3, 0.3, slid), stay(0.3, 0.3, slid), hops(over, bow), rollsIn]
  }
  // It rolls on without him, over a gap too, stops, and comes down on the same thing once he has left it.
  const late = Math.max(f.hit + (f.kind === 'slip' ? 0.3 : 0.42), f.leaves + 0.14)
  // Never quite the same place: there he was, and what holds him has hands or horns.
  const aside: Spot = f.by === 'junk' ? on(f.from + 2.1, 0.75 - sectionAt(c, f.from + 2.1).wide)
    : f.by === 'canvas' ? near(spot(c, 63.8, 0, low[2]))
    : f.by === 'car' ? near(spot(c, 88.2, -0.5, low[2]))
    : wet(c, f) ? [low[0] + 0.4 / low[1], low[1] + 0.3, floor(c, f.from) - 0.9]
    : f.by === 'ox' || f.by === 'grandma' ? [low[0] + 0.5 / low[1], low[1] + 0.4, low[2] + 0.45]
    : [low[0] + 0.4 / low[1], low[1], low[2] + 0.15]
  const stays = f.kind === 'slip' ? 0.32 : 0.45
  const gap = c.gaps.find((k) => f.from <= k.to && f.from > k.from - 3)
  const ahead = !gap ? f.from + 2.5 : f.from < gap.from ? gap.from - 0.3 : Math.min(gap.to + 0.9, f.from + 4)
  const room = sectionAt(c, ahead).wide - 0.6
  const slid = on(ahead, clamp(at[1] - c.shape.rad(f.from), -room, room))
  const topples = stay(0, stays, at, slid, gap && f.from > gap.from ? 0.9 : 0.05)
  const goes = (o: number, b: number) => fit(stays, late, slid, aside, (8 * o) / (late - stays) ** 2, b)
  const k = first(goes, [close(him, stays, late), blocked(c, slid, aside, 0.6, 1.9)], 0.3)
  const off = late + 0.07
  // Over him, and then on his helmet or behind him.
  const [to, when] = f.onHead ? [lifted(end, 1.72), f.seat + 0.1] : [behind, lands]
  const comes = (o: number, b: number) => fit(off, when, aside, to, (8 * o) / (when - off) ** 2, b)
  const n = first(comes, [close(him, off, when - (f.onHead ? 0.12 : 0.02)), blocked(c, aside, to, 0.6, 1.9)], Math.max(1.2, (to[2] - aside[2]) * 0.5))
  return [topples, goes(k.over, k.bow), stay(late, off, aside, aside, f.by === 'junk' ? 0 : -0.25), comes(n.over, n.bow),
    ...(f.onHead ? [stay(when, lands, to, behind, 0.7)] : []), rollsIn]
}

/** Where something thrown along these is after `t` seconds; `i` says on which of them, `u` how far along it. */
export function along(arcs: readonly Arc[], t: number) {
  let i = 0
  while (i < arcs.length - 1 && t >= arcs[i].t1) i++
  return { ...onArc(arcs[i], t), i }
}
