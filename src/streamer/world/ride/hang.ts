import type { Fall, Frame, Hang, Input, Quat, State, V3, Wheel, World } from '../types'
import { delight } from './body'
import { bodiesNear, type Near } from './bodies'
import { LATER } from './fall'
import { flow } from './flow'
import { groundAt } from './ground'
import { say } from './moments'
import { roomy } from './room'
import { filled, past, sightOf, type Sight } from './sight'
import { newWheel } from './state'
import { DT, WHEEL, clamp, wrap } from './tuning'
import { about, add, along, between, dot, leaning, toQuat, times } from './turns'
import { waterAt } from './water'

// The save by the paws. He has gone over an edge, and it is too late: the cheese falls flat and stays lying across the edge, and he hangs from it by
// his hands, over nothing. He looks down. He looks at you. Whatever key the frightened hand presses first pulls him up, and he has lost nothing. If
// none comes one hand slips, then finger after finger, and he falls after all.
//
// It takes the place of a fall and never of a safe landing: nobody hangs there who would only have rolled on. No dice are thrown for it (State.dice
// stays as it is), so that a run in which nobody goes over an edge is the same with it and without.

/** In ticks. */
export const HANG = {
  /** He flies over it; one sees him hang at least so long, and longer if he had the right key down already; then a hand slips, then so many fingers of the other, one every so often. */
  over: 15,
  shows: 27,
  held: 46,
  holds: 90,
  fingers: 4,
  finger: 11,
  /** Up again: first onto the cheese, then it comes up under him. */
  pulls: 42,
  /** One in so many, but the first is sure; and never again so soon. */
  one: 3,
  rests: 30 * 60,
} as const
const T = {
  /** Metres of nothing there have to be under the edge: where he has tipped over, and where he rolled off it, which up to there would have been a landing like any other. */
  tips: 3.1,
  rolls: 8.8,
  /** How far away the edge may be, and how far above him, when he falls past it. */
  reach: 1.7,
  above: [0.18, 1.25],
  /** Faster than this, m/s, he is gone: he trots at 8.4. */
  fast: 8.7,
  /** Steeper towards the edge than this, metres for a metre, it would roll off there again by itself. */
  level: 0.07,
  /** So far beyond the edge the middle of the cheese lies, how far it dips under him, in radians, and where on its face his paws hold on. */
  lies: -0.08,
  dips: 0.24,
  rim: 1.03,
  /** One paw to either side of the point furthest out, the second on the side from which one looks. */
  apart: [-0.2, 0.72],
  /** Rolling on: as fast as he was, but within these. */
  on: [3.2, 6.5],
} as const

const DOWN = -1e9
const deepAt = (w: World, near: readonly Near[], x: number, y: number, z: number): number =>
  y - Math.max(groundAt(w, near, x, y + 0.7, z)?.y ?? DOWN, waterAt(w, x, z) ?? DOWN)

interface Ledge { edge: V3; out: readonly [number, number]; deep: number; on?: Hang['on'] }
/** The nearest edge round a point on the ground, and which way it goes down there; `deep` metres at least, for as far as he needs. */
export function ledge(w: World, near: readonly Near[], at: V3, deep: number, ways: (x: number, z: number) => boolean = () => true): Ledge | null {
  let best: Ledge | null = null
  let far: number = T.reach
  for (let i = 0; i < 24; i++) {
    const [x, z] = [Math.cos((i / 24) * 2 * Math.PI), Math.sin((i / 24) * 2 * Math.PI)]
    if (!ways(x, z)) continue
    const down = (d: number): boolean => deepAt(w, near, at[0] + x * d, at[1], at[2] + z * d) > deep
    let d = 0.15
    while (d < far && !down(d)) d += 0.15
    if (d >= far || !down(d + 0.5) || !down(d + 1.1) || !down(d + 1.7)) continue
    let [a, b] = [d - 0.15, d]
    for (let k = 0; k < 4; k++) down((a + b) / 2) ? (b = (a + b) / 2) : (a = (a + b) / 2)
    const g = groundAt(w, near, at[0] + x * a, at[1] + 0.5, at[2] + z * a)
    // What drives past is no edge to hang from.
    if (!g || Math.abs(g.y - at[1]) > 0.45 || (g.who?.body.v && Math.hypot(...g.who.body.v) > 0.3)) continue
    const edge: V3 = [at[0] + x * a, g.y, at[2] + z * a]
    // And none behind a wall: he had gone through it, and there was no way out (the hut of the alp, 2027-01-01).
    if (w.solid.ray([at[0], g.y + 0.8, at[2]], [edge[0] + x * 0.9, g.y + 0.8, edge[2] + z * 0.9])) continue
    far = a
    best = { edge, out: [x, z], deep: deepAt(w, near, at[0] + x * (d + 1.1), g.y, at[2] + z * (d + 1.1)), ...(g.who && { on: { who: g.who.actor.id, i: g.who.i, at: inFrame(g.who.body.f, edge) } }) }
  }
  return best
}

const inFrame = (f: Frame, p: V3): V3 => {
  const d: V3 = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
  return [dot(d, f.x), dot(d, f.y), dot(d, f.z)]
}
/** Where the edge is now: a plank tips on under him. */
function edgeNow(w: World, s: State, h: Hang): V3 | null {
  if (!h.on) return h.edge
  const f = s.cast[h.on.who] === undefined ? null : w.actors.find((a) => a.id === h.on!.who)?.body?.(s.cast[h.on.who])[h.on.i]?.f
  return f ? add(add(add(f.o, f.x, h.on.at[0]), f.y, h.on.at[1]), f.z, h.on.at[2]) : null
}

const firm = (x: number): number => (Math.abs(x) > 0.35 ? Math.sign(x) : 0)
/** The key that leads away from the edge is down. */
function inward(yaw: number, out: Hang['out'], lean: number): boolean {
  const n = along(yaw)
  return (-out[0] * n[2] + out[1] * n[0]) * firm(lean) < -0.3
}

/** A number from 0 to 1 that belongs to this tick of this run, and is nobody's dice. */
function chance(s: State): number {
  const x = Math.sin((s.seed % 977) * 12.9898 + s.tick * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/** Something lets him sink no faster than this (Carry.falls: a balloon): no edge is any danger to him, and his cheese stays with him. */
const floating = (s: State): boolean => (s.carry?.falls ?? Infinity) <= 3
/** Whether he may hang now, at all. */
const may = (s: State, r: Wheel): boolean => !s.held && !s.rail && !s.hang && !s.inside && !(s.carry?.saves && !s.carry.saved) && !s.frozen && !s.odd?.g && !s.odd?.sure && !r.wet && !r.ring && r.radius > 0.8 && r.radius < 1.3
  && Math.abs(r.v) < T.fast && Math.abs(r.side) < 4 && s.tick - (s.hung ?? -HANG.rests) >= HANG.rests

/** He lies down on his side: with nothing under it, he hangs from it instead. True when he does. */
export function catches(w: World, s: State, r: Wheel, near: readonly Near[]): boolean {
  if (r.air || !may(s, r)) return false
  const [side, n] = [Math.sign(r.lean) || 1, along(r.yaw)]
  // To the side on which he goes over, or ahead of him; never back to where he came from.
  const found = ledge(w, near, r.at, T.tips, (x, z) => (-x * n[2] + z * n[0]) * side + Math.max(0, x * n[0] + z * n[2]) * Math.sign(r.v || 1) > 0.25)
  if (!found) return false
  r.passed = s.tick
  return begins(w, s, r, near, found)
}

/** He has rolled off it, or jumped too short, and falls past the edge: he reaches for it. */
export function reaches(w: World, s: State, r: Wheel, near: readonly Near[], sheer = false): boolean {
  if (floating(s)) return false
  // Whoever brakes or steers does not want to go over, and one would land well: there it is no holding up.
  const tries = s.input.drive < 0 || firm(s.input.lean) !== 0
  const deep = sheer || tries ? T.tips : T.rolls
  if (r.vy > (sheer ? 1 : -1.5) || r.vy < -7.5 || r.soft || (r.carried && Math.hypot(...r.carried) > 1) || !may(s, r) || s.tick - (r.passed ?? -99) < 40) return false
  // Once a flight, and only when it would have ended badly.
  if (deepAt(w, near, r.at[0], r.at[1], r.at[2]) < deep) return false
  for (const up of T.above) for (const back of [0.9, 1.7]) {
    const v = Math.hypot(r.v, r.side) || 1
    const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
    // From where he came; or, jumped too short, where he wanted to go.
    for (const way of r.leapt ? [1, -1] : [-1]) {
      const [x, z] = [r.at[0] + ((c * r.v + n * r.side) / v) * back * way, r.at[2] + ((-n * r.v + c * r.side) / v) * back * way]
      const y = groundAt(w, near, x, r.at[1] + up + 0.25, z)?.y
      if (y === undefined || y < r.at[1] + (sheer ? -0.3 : T.above[0]) || y > r.at[1] + T.above[1]) continue
      const found = ledge(w, near, [x, y, z], deep)
      if (!found || Math.hypot(found.edge[0] - r.at[0], found.edge[2] - r.at[2]) > T.reach) continue
      if (!sheer && found.deep < T.rolls && s.input.drive >= 0 && !inward(r.yaw, found.out, s.input.lean)) return false
      r.passed = s.tick
      return begins(w, s, r, near, found)
    }
  }
  return false
}

/** Somebody is about to take him because he has gone over an edge here, however well he would land: true if he has it by his paws after all, and is not to be taken. */
export const holdsOn = (w: World, s: State): boolean => s.ride.kind === 'wheel' && !s.fall && reaches(w, s, s.ride, bodiesNear(w, s), true)

/** Where the cheese can stand again with him on it, metres inside of the edge; null if nowhere. */
function inside(w: World, near: readonly Near[], { edge, out }: Ledge, radius: number): number | null {
  for (const d of [1.15, 0.85, 0.6, 0.45]) {
    const [x, z] = [edge[0] - out[0] * d, edge[2] - out[1] * d], g = groundAt(w, near, x, edge[1] + 0.5, z)
    if (g && (g.n[0] * out[0] + g.n[2] * out[1]) / Math.max(0.3, g.n[1]) < T.level && g.n[1] > 0.9 && roomy(w, near, x, edge[1], z, radius)) return d
  }
  return null
}

/** Along the edge, a little before it and at the height of his belly: the edge to one side, all that lies under him behind him. From where he came if it can be; and never through what stands there and may
 * drive off again, a wagon or a car. */
function from(w: World, see: Sight, full: ReturnType<typeof filled>, { edge, out }: Ledge, yaw: number): V3 | null {
  const way = Math.sign(-Math.cos(yaw) * out[1] - Math.sin(yaw) * out[0]) || 1
  const him: V3 = [edge[0] + out[0] * 1.2, edge[1] - 0.2, edge[2] + out[1] * 1.2]
  for (const [on, off, up] of [[3.3, 1.9, -0.35], [2.8, 2.7, -0.4], [3.4, 1.7, 0.9], [1.6, 3.6, -0.3], [3.2, 0.7, 1.7]] as const) for (const side of [way, -way]) {
    const at: V3 = [edge[0] - out[1] * on * side + out[0] * off, edge[1] + up, edge[2] + out[0] * on * side + out[1] * off]
    if (!w.solid.ray(him, at) && !w.solid.ray(at, him) && !w.solid.touch(at, 0.5).length && !full(at, 0.6) && past(see, him, at) === 1 && past(see, at, him) === 1) return at
  }
  return null
}

/** Where along that edge there is room for all of it: for him under it, for the cheese on it, and for the eye. Null if nowhere within a step. */
function settles(w: World, s: State, near: readonly Near[], l: Ledge, radius: number, yaw: number, deep: number): { l: Ledge; room: number; seen: V3 } | null {
  const see = sightOf(w, s), full = filled(w, s)
  for (const by of [0, 0.7, -0.7, 1.3, -1.3]) {
    const edge: V3 = [l.edge[0] - l.out[1] * by, l.edge[1], l.edge[2] + l.out[0] * by]
    const at = (d: number, y: number): V3 => [edge[0] + l.out[0] * d, edge[1] + y, edge[2] + l.out[1] * d]
    const [here, beyond] = [at(-0.25, 0), at(0.5, 0)]
    if (by && (Math.abs(deepAt(w, near, here[0], here[1], here[2])) > 0.2 || deepAt(w, near, beyond[0], beyond[1], beyond[2]) < deep)) continue
    // Under him it is open: no crevice, and no wall opposite.
    if ([at(1.3, -0.2), at(1.4, -1.7), at(2.6, -0.8), at(1.6, -Math.min(3.4, l.deep - 0.7))].some((p) => w.solid.touch(p, 0.55).length)) continue
    const body = l.on && near.find((k) => k.actor.id === l.on!.who && k.i === l.on!.i)?.body
    const it: Ledge = { ...l, edge, ...(body && { on: { ...l.on!, at: inFrame(body.f, edge) } }) }
    const [room, seen] = [inside(w, near, it, radius), from(w, see, full, it, yaw)]
    if (room !== null && seen) return { l: it, room, seen }
  }
  return null
}

function begins(w: World, s: State, r: Wheel, near: readonly Near[], found: Ledge): boolean {
  if (s.hung !== undefined && chance(s) * HANG.one >= 1) return false
  const it = found.deep < 1e6 ? settles(w, s, near, found, r.radius, r.yaw, T.tips) : null
  if (!it) return false
  const { l, room, seen } = it
  const f = leaning(r.yaw, r.lean)
  const q = times(toQuat(f), about([0, 0, 1], -r.turn))
  const at: V3 = add(r.at, f.y, r.radius)
  s.hang = { tick: s.tick, phase: 'over', since: s.tick, edge: l.edge, out: l.out, deep: l.deep, ...(l.on && { on: l.on }), in: room, yaw: headingOn(r.yaw, l.out), v: Math.abs(r.v), seen,
    from: { him: add(at, f.y, r.radius + 0.5), thing: at, q } }
  s.hung = s.tick
  s.held = 'hang'
  Object.assign(r, { at: l.edge, v: 0, side: 0, vy: 0, lean: 0, leanV: 0, crouch: 0, wait: null, late: null, trouble: 0, danger: 0, brink: 0, air: 0, up: [0, 1, 0], leapt: undefined,
    twirl: undefined, twirls: undefined, deep: undefined, stood: undefined, blink: null, skid: 0 })
  say(s, 'topples', 2, at, 1)
  return true
}

/** Along the edge, the way he was going; `edgeways` is the heading that has the drop to its right. */
const edgeways = (out: Hang['out']): number => Math.atan2(out[0], out[1])
const headingOn = (yaw: number, out: Hang['out']): number => wrap(edgeways(out) + (Math.cos(yaw - edgeways(out)) < 0 ? Math.PI : 0))

/** What it looks like at a tick: the cheese, the point of its rim that his paws hold, which of the two still do, how far down he has slipped, and how far on he is up again, 0 to 1. */
export interface Held { thing: { at: V3; q: Quat }; rim: V3; grips: [V3, V3]; swing: number; paws: [far: number, near: number]; low: number; up: number; on: V3 }
const smooth = (x: number): number => { const u = clamp(x); return u * u * (3 - 2 * u) }

/** The cheese as it lies across the edge, dipping so far: `lean` is a quarter turn and more. */
function lying(h: Pick<Hang, 'edge' | 'out'>, dips: number, radius: number, turn: number, on: number = T.lies): { at: V3; q: Quat; n: V3; to: V3 } {
  const [c, n, [x, z]] = [Math.cos(dips), Math.sin(dips), h.out]
  const [up, to]: [V3, V3] = [[x * n, c, z * n], [x * c, -n, z * c]]
  const at = add(add(h.edge, up, WHEEL.half * radius), to, on)
  return { at, q: times(toQuat(leaning(edgeways(h.out), Math.PI / 2 + dips)), about([0, 0, 1], -turn)), n: up, to }
}
/** The gap in the cheese lies towards the edge, a little to the side from which one looks. */
const turned = (h: Hang): number => {
  const e = along(edgeways(h.out))
  return 0.75 * (Math.sign((h.seen[0] - h.edge[0]) * e[0] + (h.seen[2] - h.edge[2]) * e[2]) || 1)
}

export function held(h: Hang, tick: number, radius = 1): Held {
  const t = (tick - h.since) * DT
  const hangs = h.phase === 'hangs' ? t : 0
  const slips = clamp((tick - h.since - HANG.holds) / HANG.finger, 0, HANG.fingers)
  const lost = h.phase === 'hangs' ? Math.floor(slips) : 0
  // It comes down hard, rocks, and then a little with every kick of his legs; and with every finger that goes.
  const jolt = h.phase === 'hangs' && tick - h.since >= HANG.holds ? 0.09 * Math.exp(-((tick - h.since - HANG.holds) % HANG.finger) / 5) : 0
  const dips = T.dips + 0.2 * Math.exp(-3.2 * hangs) * Math.cos(11 * hangs) * (h.phase === 'hangs' ? 1 : 0) + 0.03 * Math.sin(tick * 0.31) + jolt + 0.02 * lost
  const turn = turned(h)
  const it = lying(h, dips, radius, turn)
  // On the rind, close under its upper edge; and with every finger that goes the last paw slides down it.
  const slid = 0.13 * lost + 0.04 * clamp(slips - lost)
  const face = add(it.at, it.n, (WHEEL.half - 0.05) * radius)
  const rim = add(face, it.to, T.rim * radius)
  const by = along(edgeways(h.out))
  const grip = (a: number): V3 => add(add(face, it.to, Math.cos(a) * T.rim * radius), by, Math.sin(a) * T.rim * radius)
  const near = Math.sign(turn)
  const [grips, on]: [[V3, V3], V3] = [[grip(T.apart[0] * near), add(grip(T.apart[1] * near), it.n, -slid)], add(face, it.to, 0.35 * radius)]
  const swing = 0.75 * Math.exp(-2.4 * hangs) * Math.cos(7.5 * hangs) + 0.05 * Math.sin(tick * 0.23)
  if (h.phase === 'over') {
    const u = clamp((tick - h.since) / HANG.over)
    const [a, k] = [h.from.thing, u * u * (3 - 2 * u)]
    return { thing: { at: [a[0] + (it.at[0] - a[0]) * k, a[1] + (it.at[1] - a[1]) * k * k, a[2] + (it.at[2] - a[2]) * k], q: between(h.from.q, it.q, k) }, rim, grips, on, swing: 0.75, paws: [1, 1], low: 0, up: 0 }
  }
  if (h.phase === 'hangs') return { thing: it, rim, grips, on, swing, paws: [slips > 0 ? 1 - smooth(slips * 2) : 1, 1], low: slid * 0.9, up: 0 }
  // First he is on top of it, then it comes up under him, to where it stands.
  const u = clamp((tick - h.since) / HANG.pulls)
  const k = smooth((u - 0.42) / 0.58)
  const lean = (Math.PI / 2 + dips * (1 - smooth(u * 3))) * (1 - k)
  const stands: V3 = [h.edge[0] - h.out[0] * h.in, h.edge[1], h.edge[2] - h.out[1] * h.in]
  const f = leaning(edgeways(h.out), lean)
  // Its lowest edge goes from the edge to where it stands.
  const foot: V3 = [0, 1, 2].map((i) => stands[i]! + f.y[i]! * radius + (lean > 0.01 ? -f.z[i]! * WHEEL.half * radius * Math.sin(lean) : 0)) as unknown as V3
  const at: V3 = [0, 1, 2].map((i) => it.at[i]! + (foot[i]! - it.at[i]!) * k) as unknown as V3
  return { thing: { at, q: times(toQuat(f), about([0, 0, 1], -turn)) }, rim, grips, on, swing: swing * (1 - u), paws: [1, 1], low: 0, up: u }
}
/** From his paws to his middle, in metres: down, and out from the rind. */
export const BODY = { down: 1.36, off: 0.72 } as const
/** The middle of him while he hangs. */
export const middleOf = (h: Hang, tick: number): V3 => {
  const { rim, low, up } = held(h, tick)
  const hangs: V3 = [rim[0] + h.out[0] * BODY.off, rim[1] - BODY.down - low, rim[2] + h.out[1] * BODY.off]
  const top: V3 = [h.edge[0] - h.out[0] * h.in, h.edge[1] + 2.6, h.edge[2] - h.out[1] * h.in]
  const u = h.phase === 'over' ? smooth((tick - h.since) / HANG.over) : 1
  return [0, 1, 2].map((i) => { const x = h.from.him[i]! + (hangs[i]! - h.from.him[i]!) * u; return x + (top[i]! - x) * smooth(up) }) as unknown as V3
}

/** A key that was not down a tick ago. */
const pressed = (was: Required<Input>, now: Required<Input>): boolean => (now.jump && !was.jump) || (now.squeak && !was.squeak)
  || (firm(now.lean) !== 0 && firm(now.lean) !== firm(was.lean)) || (firm(now.drive) !== 0 && firm(now.drive) !== firm(was.drive))

export function stepHang(w: World, s: State, was: Required<Input>): void {
  const h = s.hang!
  const r = s.ride as Wheel
  const t = s.tick - h.since
  const go = (phase: Hang['phase']): void => void Object.assign(h, { phase, since: s.tick })
  const edge = edgeNow(w, s, h)
  r.at = h.edge = edge ?? h.edge
  if (h.phase === 'pulls') {
    if (t >= HANG.pulls) up(s, r, h)
    return
  }
  // The key that leads away from the edge counts if it was down all the time, but only when one has seen him hang there.
  const hang = h.phase === 'over' ? h.since + HANG.over : h.since
  if (pressed(was, s.input)) h.key = Math.min(h.key ?? Infinity, Math.max(s.tick, hang + HANG.shows))
  else if (inward(r.yaw, h.out, s.input.lean)) h.key ??= Math.max(s.tick, hang + HANG.held)
  if (h.phase === 'over') {
    if (t < HANG.over) return
    go('hangs')
    return say(s, 'hang', 4, held(h, s.tick).rim, 1)
  }
  // What it lay on may have been deleted under it.
  const gone = !edge || !h.on && deepAt(w, [], h.edge[0] - h.out[0] * 0.3, h.edge[1], h.edge[2] - h.out[1] * 0.3) > 1.5
  if (h.key !== undefined && s.tick >= h.key && !gone) {
    go('pulls')
    return say(s, 'haul', 2, held(h, s.tick).rim, 1)
  }
  const slips = t - HANG.holds
  if (slips >= 0 && slips % HANG.finger === 0) say(s, 'slip', 2, held(h, s.tick).rim, slips / HANG.finger / HANG.fingers)
  if (slips >= HANG.finger * HANG.fingers || gone) falls(s, r, h)
}

/** On top, helmet straight, and on we go: nothing is lost. */
function up(s: State, r: Wheel, h: Hang): void {
  const at: V3 = [h.edge[0] - h.out[0] * h.in, h.edge[1], h.edge[2] - h.out[1] * h.in]
  const flips = Math.cos(h.yaw - edgeways(h.out)) < 0
  s.hang = s.held = null
  // Away from the edge a little, where there is room.
  Object.assign(r, newWheel({ at, yaw: h.yaw }), { radius: r.radius, whole: r.whole, turn: turned(h) * (flips ? -1 : 1), help: 80, nudge: h.in > 0.8 ? (flips ? 0.9 : -0.9) : 0,
    v: s.input.drive > 0 ? clamp(h.v, T.on[0], T.on[1]) * s.input.drive : 0, flow: r.flow, body: r.body })
  s.saves = (s.saves ?? 0) + 1
  flow(s, r)
  delight(r, 1)
  say(s, 'save', 3, at, 1, 'hang')
}

/** It has him by the cheese, and he has the cheese: off it slides with him, and down they float. */
function floats(s: State, r: Wheel, h: Hang): void {
  const at: V3 = [h.edge[0] + h.out[0] * 1.35, h.edge[1] - 0.4, h.edge[2] + h.out[1] * 1.35]
  s.hang = s.held = null
  Object.assign(r, newWheel({ at, yaw: Math.atan2(-h.out[1], h.out[0]) }), { radius: r.radius, whole: r.whole, turn: turned(h), v: 2.5, vy: 3.4, air: 14, flow: r.flow, body: r.body })
  delight(r, 1)
  say(s, 'hop', 2, at, 1)
}

/** And he falls after all, with the look still on his face; the cheese rocks back, thinks about it, and comes after him. */
function falls(s: State, r: Wheel, h: Hang): void {
  if (floating(s)) return floats(s, r, h)
  const [him, { thing }] = [middleOf(h, s.tick), held(h, s.tick)]
  const yaw = edgeways(h.out)
  s.hang = s.held = null
  s.fall = {
    kind: 'drop', tick: s.tick, him: { at: him, q: toQuat(leaning(facing(h), 0)), v: [h.out[0] * 0.5, -0.4, h.out[1] * 0.5], w: [0, 0, 0] },
    thing: { at: thing.at, q: thing.q, v: [0, 0, 0], w: [0, 0, 0] }, still: LATER, up: LATER, heave: LATER, on: LATER,
    alone: { yaw, lean: Math.PI / 2 + T.dips, turn: turned(h), v: 0, coin: LATER }, from: { at: h.edge, yaw: h.yaw }, wet: false,
    slipped: { goes: s.tick + Math.round(8 + Math.min(12, h.deep)), by: beyond(h.deep), out: h.out },
  }
  Object.assign(r, { fell: s.tick, flow: undefined })
  say(s, 'fall', 3, him, 0.6, 'slip')
}

/** How fast it slides off, so that it comes down two metres beside him and not on his head. */
const beyond = (deep: number): number => clamp(2.7 / Math.max(0.4, Math.sqrt((2 * Math.min(deep, 40)) / 27)) + 0.5, 1, 5)

/** What the cheese does when he is gone: it rocks back, lies there, and then it dips again and slides off after him. True as long as it is on the edge. */
export function stays(s: State, f: Fall, radius: number): boolean {
  const { goes, by } = f.slipped!
  const t = s.tick - goes
  if (t >= SLIDES) return false
  const [x, z] = f.slipped!.out
  const [age, u] = [s.tick - f.tick, clamp(t / SLIDES)]
  const dips = 0.3 * Math.exp(-age / 5) * Math.cos(age * 0.55) + 1.15 * u * u
  const it = lying({ edge: f.from.at, out: [x, z] }, dips, radius, f.alone.turn, T.lies + 1.05 * u * u)
  f.alone.lean = Math.PI / 2 + dips
  f.thing = { at: it.at, q: it.q, v: [x * by, -5 * u, z * by], w: [0, 0, 0] }
  return true
}
const SLIDES = 15

/** His face, as he hangs there. */
export const faceAt = ({ edge, out }: Hang): V3 => [edge[0] + out[0] * 1.2, edge[1] - 0.3, edge[2] + out[1] * 1.2]
/** Which way his belly is turned: to the cheese, and half to whoever looks. */
export function facing(h: Hang): number {
  const [x, z] = [h.seen[0] - h.edge[0] - h.out[0] * 1.2, h.seen[2] - h.edge[2] - h.out[1] * 1.2]
  const l = Math.hypot(x, z) || 1
  return Math.atan2(-(z / l) * 1.1 + h.out[1] * 0.55, (x / l) * 1.1 - h.out[0] * 0.55)
}
