import { atIn, ball, dice, hex, mix3, mul, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { block, tri } from '../../../roll/props/kit'
import { kept } from '../../draw/kept'
import { smoke } from '../../isle/pocket/smoke'
import { say } from '../../ride'
import { write } from '../../signs'
import { kraft, packing } from '../../things/packing'
import { STUFF, type Actor, type Cone, type Frame, type Many, type Prop, type RGB, type Site, type State, type V3 } from '../../types'
import { glows } from './glows'
import { CASE } from './screen'
import { bear, bearing, outAt } from './shape'
import { refereeOf } from './way/acts'

// Which side is up. Where a road comes to the mountain and it does not go up there stands a carton as large as a house, NOT THIS SIDE, and over that somebody has drawn a fat arrow, the shorter way round.
// Over the foot of the way stands the one that says THIS SIDE UP. Everybody rode at the star, and six of ten did not find where it goes up (a stranger, 2026-12-31: twenty seconds round the foot).

/** The bearing at which the way up begins. */
const MOUTH = 8
interface Carton {
  id: string
  /** Its middle: bearing, and metres from the axis; and how its front is turned from straight out. */
  b: number
  out: number
  turn?: number
  half: V3
  up?: true
  /** The height it stands on, where that is not the land's. */
  y?: number
}
const LARGE: V3 = [6.2, 4.4, 4.1]
const CARTONS: readonly Carton[] = [
  { id: 'rally', b: 50, out: 89, half: LARGE },
  // Half way on from that one to the next, and beyond the bridge, where one had long seen none: they look at whoever comes along the road.
  { id: 'east', b: 87, out: 89.4, turn: 52, half: [5, 4, 3.4] },
  { id: 'west', b: 327, out: 89.6, turn: -52, half: [5, 4, 3.4] },
  { id: 'flips', b: 124, out: 89, half: LARGE },
  // Left of where he stands in the picture, for whoever comes from the beach has the screen straight before him.
  { id: 'coast', b: 157, out: 90, turn: 30, half: LARGE },
  // And from farther off he stands right before that one: so there is one on top of the screen.
  { id: 'screen', b: 171.5, out: 67.6, turn: 8.5, half: [6.6, 4.2, 2.7], y: CASE.y1 },
  { id: 'exit', b: 234, out: 89, half: LARGE },
  // Beside the bridge, and before the way to the tea.
  { id: 'trail', b: 303, out: 88.4, half: [5.4, 4.2, 4] },
  // It looks to where the way begins, and with its side along the road from the east. No farther out: there the way goes by, and behind it the receipt comes down.
  { id: 'up', b: 28.2, out: 69.8, turn: -47, half: [5.8, 9, 3.4], up: true },
]
/** The shorter way round to the mouth: 1 to the right of whoever looks at the mountain, -1 to his left. */
const wayOf = (c: Carton): 1 | -1 => ((MOUTH - c.b + 540) % 360) - 180 > 0 ? 1 : -1

/** Its axes: x to the right of whoever stands before it, z out of its front. */
const facing = (c: Carton): Frame => turned(bear(c.b, c.out, 0), ((c.b + (c.turn ?? 0)) * Math.PI) / 180)
/** As it stands there: its middle, a little in the ground at the lowest point of its front. */
function standing(site: Site, c: Carton): Frame {
  const f = facing(c), [w, h, d] = c.half
  if (c.y !== undefined) return { ...f, o: [f.o[0], c.y + h, f.o[2]] }
  const front = [-1, -0.5, 0, 0.5, 1].map((k) => { const p = atIn(f, [w * k, 0, d]); return site.land(p[0], p[2]) })
  return { ...f, o: [f.o[0], Math.min(...front) - 0.25 + h, f.o[2]] }
}
/** Something else would stand in one of them, or look out of it: strata.ts and the rubble throw their dice as always, and it is not set down. */
export const keepsOff = (site: Site): Site => ({
  ...site,
  put: (prop, x, z, how) => (CARTONS.some((c) => c.y === undefined && within(c, x, z, 1.5 * (how?.size ?? 1))) ? turned([x, 0, z], 0) : site.put(prop, x, z, how)),
})
function within(c: Carton, x: number, z: number, room: number): boolean {
  const f = facing(c), [w, , d] = c.half, [p, q] = [x - f.o[0], z - f.o[2]]
  return Math.abs(p * f.x[0] + q * f.x[2]) < w + room && Math.abs(p * f.z[0] + q * f.z[2]) < d + room
}

/** The marker's red is as bright in the shade and by night: the arrow is what one goes by. */
const ink = hex(0x302035), pen = hex(0xd01c2b), pale = hex(0xf6efdc)

/** A point on its four walls as if they were one strip: `u` metres to the right of the middle of its front and on round the corner, `v` over its middle. */
function wall([w, , d]: V3, u: number, v: number, lift = 0.03): { p: V3; n: V3 } {
  if (Math.abs(u) <= w) return { p: [u, v, d + lift], n: [0, 0, 1] }
  const k = Math.sign(u)
  return { p: [k * (w + lift), v, d - (Math.abs(u) - w)], n: [k, 0, 0] }
}
type P = readonly [u: number, v: number]
/** One stroke of the marker along these points: `half` wide, dry at its end, a little askew. It goes over the edge of the carton and on. */
function stroke(s: Sink, half: V3, points: readonly P[], wide: number, tint: RGB, seed: number, lift = 0.03, stuff: number = STUFF.flat): void {
  const path: P[] = [points[0]!]
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!], cuts = [0, 0.25, 0.5, 0.75, 1]
    for (const k of [-1, 1]) {
      const t = (k * half[0] - a[0]) / (b[0] - a[0] || 1e-9)
      if (t > 0.001 && t < 0.999) cuts.push(t)
    }
    for (const t of cuts.sort((p, q) => p - q).slice(1)) path.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  const n = path.length - 1
  const edge = (i: number, k: number): P => {
    const [a, b] = [path[Math.max(0, i - 1)]!, path[Math.min(n, i + 1)]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = wide * (0.94 + 0.12 * dice(seed * 7.7 + i * 3 + k)) * k
    return [path[i]![0] - ((b[1] - a[1]) / l) * q, path[i]![1] + ((b[0] - a[0]) / l) * q]
  }
  for (let i = 0; i < n; i++) {
    const mid = (path[i]![0] + path[i + 1]![0]) / 2, side = Math.abs(mid) > half[0]
    // Both ends of a piece lie on the wall its middle is on.
    const on = ([u, v]: P): V3 => {
      const c = side ? Math.sign(mid) * Math.max(half[0] + 1e-4, Math.abs(u)) : Math.max(-half[0], Math.min(half[0], u))
      return wall(half, c, v, lift).p
    }
    const { n: out } = wall(half, mid, 0)
    s.quad(on(edge(i, -1)), on(edge(i + 1, -1)), on(edge(i + 1, 1)), on(edge(i, 1)), out, tint, stuff)
  }
}
/** So many strokes beside each other: as one fills an arrow with a pen that is too thin for it. */
function fat(s: Sink, half: V3, points: readonly P[], strokes: number, seed: number): void {
  for (let i = 0; i < strokes; i++) {
    const off = (i - (strokes - 1) / 2) * 0.46, back = (dice(seed + i) - 0.5) * 0.7
    const [a, b] = [points[0]!, points.at(-1)!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    const moved = points.map(([u, v], k): P => [u + n[0] * off - (k ? 0 : ((b[0] - a[0]) / l) * back), v + n[1] * off])
    stroke(s, half, moved, 0.29, mix3(pen, ink, 0.16 * dice(seed * 3 + i)), seed + i * 11, 0.03 + i * 0.004)
  }
}

/** The carton itself: closed with tape, and one lid that does not want to. */
function carton(s: Sink, half: V3): void {
  const [w, h, d] = half, o = turned([0, 0, 0], 0)
  block(s, o, half, kraft, 0.16, STUFF.card)
  for (const k of [-1, 1]) block(s, turned([k * w * 0.5, h + (k > 0 ? 0.42 : 0.1), 0], 0, 0, k > 0 ? -0.13 : 0.01), [w * 0.5 - 0.04, 0.09, d + 0.06], mul(kraft, 1.05), 0.03, STUFF.card)
  s.quad([-0.7, h + 0.24, -d - 0.08], [-0.7, h + 0.24, d + 0.08], [0.7, h + 0.2, d + 0.08], [0.7, h + 0.2, -d - 0.08], [0, 1, 0], packing, STUFF.tape)
  for (const k of [-1, 1]) for (let i = 0; i < 7; i++) {
    // The tape comes down over the edge, and ends in teeth.
    const z = k * (d + 0.02), [a, b] = [-0.7 + i * 0.2, -0.5 + i * 0.2], n: V3 = [0, 0, k], low = h - 1.5
    s.quad([a, low, z], [b, low, z], [b, h + 0.2, z], [a, h + 0.2, z], n, packing, STUFF.tape)
    tri(s, [a, low, z], [b, low, z], [(a + b) / 2, low - 0.17, z], n, packing, STUFF.tape)
  }
}

/** Its bulbs, in its own frame, in the order in which they light up. Glass by day; at night they are what one sees. */
type Bulb = readonly [at: V3, n: V3]
function bulbs(s: Sink, all: readonly Bulb[]): void {
  for (const [p, n] of all) ball(s, turned([p[0] + n[0] * 0.05, p[1], p[2] + n[2] * 0.05], 0), [0.15, 0.15, 0.15], pale, STUFF.gloss, 6)
}

/** Where an arrow lies on one of its walls: from the middle of its tail to its tip, how high its head is to each side of that, and how long. */
interface Arrow { from: P; to: P; high: number; head: number }
/** As large as the wall takes it: of all that stands on it this is what one sees from the ring road (a stranger saw NOT THIS SIDE from there, and a red bar, and no arrow, 2026-12-31). */
function arrowsOf(c: Carton): readonly Arrow[] {
  const k = wayOf(c), [w, h, d] = c.half, v = -0.24 * h, high = 0.6 * h
  return [
    { from: [-k * (w - 0.9), v], to: [k * (w - 0.55), v], high, head: 0.68 * w },
    // On the side one sees as one comes along the road the right way: to the corner, and on round it.
    { from: [-k * (w + 2 * d - 0.7), v], to: [-k * (w + 0.45), v], high: high * 0.86, head: 0.62 * d },
  ]
}
/** Over whatever was printed there goes a roller with white paint, and on that the arrow. */
function drawn(s: Sink, half: V3, { from, to, high, head }: Arrow, seed: number): void {
  const k = Math.sign(to[0] - from[0]), rows = Math.round((2 * high) / 0.8)
  for (let i = 0; i <= rows; i++) {
    const v = to[1] - high + (2 * high * i) / rows, r = (n: number): number => dice(seed * 5 + i * 3 + n) * 0.7
    stroke(s, half, [[from[0] - k * (0.3 - r(0)), v], [to[0] + k * (0.45 - r(1)), v]], 0.52, mix3(pale, kraft, 0.12 * dice(seed + i)), seed + i, 0.018, STUFF.paper)
  }
  const neck = to[0] - k * head, on = (u: number, v: number, lift: number): V3 => wall(half, u, v, lift).p, { n } = wall(half, neck, 0)
  fat(s, half, [from, [neck + k * 0.5, to[1]]], Math.max(4, Math.round(high * 1.7)), seed)
  // The head: filled in all the way, its edges a little unsteady; and over that one sees how the pen went, towards the tip.
  const edge = (side: number, i: number): V3 => { const t = i / 6, r = i % 6 ? (dice(seed * 3 + i + side * 9) - 0.5) * 0.22 : 0; return on(neck + k * head * t, to[1] + side * (high * (1 - t) + r), 0.05) }
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const [p, q] = [i / 6, (i + 1) / 6].map((t) => on(neck + k * head * t, to[1], 0.05)) as [V3, V3]
    s.quad(p, q, edge(side, i + 1), edge(side, i), n, pen, STUFF.flat)
  }
  for (const t of [-0.8, -0.5, -0.2, 0.2, 0.5, 0.8]) stroke(s, half, [[neck + k * 0.15, to[1] + t * high], [to[0] - k * head * (0.12 + 0.1 * dice(seed + t * 10)), to[1] + t * high * 0.14]], 0.07, mix3(pen, ink, 0.3), seed + t * 50, 0.055)
}

/** NOT THIS SIDE, and which one. */
function wrong(s: Sink, c: Carton, far: boolean): void {
  const { half } = c, [w, h, d] = half, seed = c.b
  carton(s, half)
  const say = (f: Frame, wide: number): void => void write(s, f, 'NOT THIS SIDE', { high: 0.4 * h, wide, lines: 1, colour: ink, seed, wobble: 0.12, fat: 0.76, far: far ? 1 : 0, stuff: STUFF.matt })
  say(turned([0, h * 0.68, d + 0.02], 0), w * 2 - 1)
  for (const side of [-1, 1]) say(turned([side * (w + 0.02), h * 0.68, 0], (side * Math.PI) / 2), d * 2 - 0.9)
  for (const [i, a] of arrowsOf(c).entries()) drawn(s, half, a, seed + i * 31)
  // And for whoever comes round the wrong way: turn round.
  const back = turnsRound(c), end = back.at(-1)!
  fat(s, half, back, 3, seed + 80)
  for (const v of [-1, 1]) fat(s, half, [[end[0] + v * 1.3, end[1] + 1.4], end], 3, seed + 90 + v)
  if (!far) bulbs(s, bulbsOf(c))
}
const turnsRound = (c: Carton): readonly P[] => {
  const k = wayOf(c), [w, h, d] = c.half, mid = w + d, v = -0.3 * h, r = 1.7
  return [[k * (mid + r), -h + 0.6], [k * (mid + r), v], ...[0.25, 0.5, 0.75].map((t): P => [k * (mid + r * Math.cos(Math.PI * t)), v + r * Math.sin(Math.PI * t) * 0.8]), [k * (mid - r), v], [k * (mid - r), -h + 0.9]]
}
/** Along both arrows, from the tail of the first to the tip of the second, and round its head. */
function bulbsOf(c: Carton): Bulb[] {
  const [front, side] = arrowsOf(c) as [Arrow, Arrow], out: Bulb[] = []
  const put = (u: number, v: number): void => { const { p, n } = wall(c.half, u, v, 0.08); out.push([p, n]) }
  for (const { from, to, head } of [side, front]) for (let i = 0; i < 5; i++) put(from[0] + ((to[0] - Math.sign(to[0] - from[0]) * head - from[0]) * i) / 4, from[1])
  const k = Math.sign(front.to[0] - front.from[0])
  for (const t of [0.95, 0.62, 0.3]) for (const v of [-1, 1]) put(front.to[0] - k * front.head * t, front.to[1] + v * front.high * t * 0.84)
  put(front.to[0] - k * 0.4, front.to[1])
  return out
}

/** Its two arrows, printed: so high, five times as high as he is. */
const TALL = 10.6, FOOT_V = -6.6, ARROWS = [-2.7, 2.7]
function right(s: Sink, c: Carton, far: boolean): void {
  const { half } = c, [w, , d] = half
  carton(s, half)
  printed(s, turned([0, 0, d], 0), 1, far)
  for (const side of [-1, 1]) printed(s, turned([side * w, 0, 0], (side * Math.PI) / 2), d / w, true)
  if (!far) bulbs(s, risesOf(c))
}
/** THIS SIDE UP and its two arrows, `k` of their width, on a wall 11.6 wide and 18 high: a white sticker, printed red, for on the bare board nobody could read it in the shade. */
export function printed(s: Sink, f: Frame, k: number, far = true): void {
  const p = (x: number, y: number): V3 => atIn(f, [x * k, y, 0.05]), top = FOOT_V + TALL, neck = top - 3.8, on = (x: number, y: number): V3 => atIn(f, [x * k, y, 0.02])
  s.quad(on(-5.45, -7.7), on(5.4, -7.6), on(5.45, 7.9), on(-5.4, 7.8), f.z, pale, STUFF.paper)
  for (const x of ARROWS) {
    s.quad(p(x - 0.8, FOOT_V + 1.1), p(x + 0.8, FOOT_V + 1.1), p(x + 0.8, neck), p(x - 0.8, neck), f.z, pen, STUFF.flat)
    tri(s, p(x - 2.2, neck), p(x + 2.2, neck), p(x, top), f.z, pen, STUFF.flat)
  }
  s.quad(p(-5.1, FOOT_V), p(5.1, FOOT_V), p(5.1, FOOT_V + 0.55), p(-5.1, FOOT_V + 0.55), f.z, pen, STUFF.flat)
  write(s, { ...f, o: atIn(f, [0, 6.3, 0.04]) }, 'THIS SIDE UP', { high: 2.1, wide: 10.4 * k, lines: 1, colour: pen, seed: 3, wobble: 0.12, fat: 0.74, far: far ? 1 : 0, stuff: STUFF.flat })
}
const risesOf = (c: Carton): Bulb[] => Array.from({ length: 7 }, (_, i) => ARROWS.map((x): Bulb => [[x, FOOT_V + 1.4 + (i * (TALL - 2.2)) / 6, c.half[2] + 0.06], [0, 0, 1]])).flat()

/** Ticks from one time it says so to the next, and in which it does it. From so near on it sees him, and from so near it lets him pass. */
const AGAIN = 132, DOES = 66, FROM = 84, TO = 15
interface Me {
  /** For each of them the tick at which it last moved, and whether it does so at all now; what it looks like now. */
  last: number[]
  calls: boolean[]
  now: number
}
/** Whether it speaks to him: he is on his way to nobody else's wish, has never been up, and does not yet go where it points. With somebody on his head who wants to be elsewhere it only stands there. */
function speaks(c: Carton, s: State): boolean {
  const r = s.ride, [x, , z] = r.at, far = outAt(x, z), [bx, , bz] = bear(c.b, c.out, 0), d = Math.hypot(x - bx, z - bz)
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail || d > FROM || (!c.up && d < TO) || far < 84 || (refereeOf(s)?.best ?? 0) > 0) return false
  if (s.aim && outAt(s.aim.goal[0], s.aim.goal[2]) > 88) return false
  const b = (c.b * Math.PI) / 180, before = (x - bx) * Math.sin(b) + (z - bz) * Math.cos(b)
  if (before < -4) return false
  if (c.up) return true
  const his = (bearing(x, z) * Math.PI) / 180, along = (Math.cos(r.yaw) * Math.cos(his) + Math.sin(r.yaw) * Math.sin(his)) * wayOf(c)
  return along < 0.75 || Math.abs(r.v) < 2
}

/** Down on its corner twice, over to the side to which one has to go; the one at the foot of the way hops: `lean` in radians, `high` in metres. */
function moves(c: Carton, age: number): { lean: number; high: number } {
  if (age < 0 || age >= DOES) return { lean: 0, high: 0 }
  const hop = (from: number, long: number): number => { const u = (age - from) / long; return u > 0 && u < 1 ? 4 * u * (1 - u) : 0 }
  const much = hop(6, 26) + 0.6 * hop(34, 20)
  return c.up ? { lean: 0.02 * Math.sin(age * 0.35) * much, high: 1.5 * much } : { lean: 0.1 * much, high: 0 }
}
const LANDS = [32, 54]

export function sides(site: Site): void {
  const stands = CARTONS.map((c) => standing(site, c))
  const shape = (c: Carton, far: boolean) => (s: Sink): void => kept(s, () => (c.up ? right : wrong)(s, c, far))
  const props = CARTONS.map((c): Prop => ({ id: `heap.side.${c.id}`, seen: 420, plain: 52, draw: shape(c, false), far: shape(c, true) }))
  const lit = CARTONS.map((c) => (c.up ? risesOf(c) : bulbsOf(c)))
  const at = CARTONS.map(() => new Float32Array(12))
  /** On the lower corner of that side it stands while it leans. */
  const frameOf = (c: Carton, i: number, me: Me): Frame => {
    const f = stands[i]!, { lean, high } = moves(c, me.now - me.last[i]!), k = c.up ? 1 : wayOf(c), [w, h] = c.half
    if (!lean && !high) return f
    const [cs, sn] = [Math.cos(lean), Math.sin(lean) * -k], x: V3 = [f.x[0] * cs, sn, f.x[2] * cs], y: V3 = [-f.x[0] * sn, cs, -f.x[2] * sn]
    const foot = atIn(f, [k * w, -h, 0])
    return { o: [foot[0] - x[0] * k * w + y[0] * h, foot[1] - x[1] * k * w + y[1] * h + high, foot[2] - x[2] * k * w + y[2] * h], x, y, z: f.z }
  }
  const actor: Actor<Me> = {
    id: 'heap.sides', at: [0, 12, 0], wakes: 190, seen: 420, sudden: true,
    begin: () => ({ last: CARTONS.map(() => -1e6), calls: CARTONS.map(() => false), now: 0 }),
    step(me, s) {
      me.now = s.tick
      CARTONS.forEach((c, i) => {
        const age = s.tick - me.last[i]!
        if (LANDS.includes(age)) say(s, 'thump', 1, stands[i]!.o, age === LANDS[0] ? 1 : 0.6)
        me.calls[i] = speaks(c, s)
        if (me.calls[i] && age > AGAIN) me.last[i] = s.tick
      })
    },
    draw(me, sink, s, shot) {
      const dark = s.night ?? 0
      CARTONS.forEach((c, i) => {
        const f = frameOf(c, i, me), age = me.now - me.last[i]!, much = Math.max(dark, me.calls[i] ? 0.85 : 0)
        // They run the way one has to go; for whoever is on his way somewhere else they only shine.
        if (much > 0.05) glows(sink, shot, lit[i]!.map(([p, n]) => atIn(f, [p[0] + n[0] * 0.12, p[1], p[2] + n[2] * 0.12])), much, me.calls[i] ? s.tick : null, c.up ? 2 : 1)
        const down = LANDS.find((t) => age >= t && age < t + 26)
        if (down === undefined) return
        const u = (age - down) / 26, [w, h, d] = c.half
        for (let k = 0; k < 9; k++) {
          const x = c.up ? -w + (k / 8) * 2 * w : -wayOf(c) * (w - (k % 3)), p = atIn(stands[i]!, [x + (c.up ? 0 : -wayOf(c) * u * 1.2), -h + 0.4 + u * 0.8, d + 0.3 + u * (1 + dice(k)) - (c.up ? 0 : (k % 5) * 1.4)])
          smoke(p, (0.5 + 0.5 * dice(k * 3)) * (0.6 + u), [0.8, 0.72, 0.62], 0.34 * (1 - u), k)
        }
      })
    },
    // By night each has a lamp over it: the nearest to him, and the one that says where it goes up.
    lights: (_me, s) => ((s.night ?? 0) < 0.15 ? [] : CARTONS.map((c, i) => ({ c, f: stands[i]!, far: Math.hypot(s.ride.at[0] - stands[i]!.o[0], s.ride.at[2] - stands[i]!.o[2]) }))
      .sort((a, b) => a.far - b.far).filter(({ c, far }, i) => far < 150 && (i < 1 || c.up)).map(({ c, f }): Cone => ({ at: atIn(f, [0, -c.half[1], c.half[2] + 1.5]), r: c.half[0] * 1.5, high: c.half[1] * 2 + 5, hue: [1.5 * s.night!, 1.15 * s.night!, 0.7 * s.night!], air: 0.1 }))),
    copies: (me) => CARTONS.map((c, i): Many => {
      const f = frameOf(c, i, me)
      at[i]!.set([...f.o, ...f.x, ...f.y, ...f.z])
      return { prop: props[i]!, at: at[i]!, n: 1, same: me.now - me.last[i]! > DOES + 2 }
    }),
  }
  site.actor(actor)
  site.draw((s) => CARTONS.forEach((c, i) => block(s, stands[i]!, c.half, kraft, 0.1)), { solid: 'only', floor: 'card' })
}
/** The upper edge of the one at the foot of the way, for the chain that hangs from it: to its left and its right, as one looks at it. */
export function upperEdge(site: Site): readonly [V3, V3] {
  const c = CARTONS.find((c) => c.up)!, f = standing(site, c), [w, h, d] = c.half
  return [atIn(f, [-w, h, d]), atIn(f, [w, h, d])]
}
