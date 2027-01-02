import { cross, dot, sub, unit } from '../../deadwatch/ending/mesh'
import type { Eye, Fall, State, V3 } from '../types'
import { highest, LENS } from './frame'
import { towerHigh } from './hats'
import { capHigh } from './splat'
import { clamp, wrap } from './tuning'

// Where he stands in the picture, on a map whose lens stands level (MapDef.level: the alp). "Frame from the mouse's eyes and the lowest point of the cheese" (an art director, 2027-01-01): of forty-four pictures of a ride his wheel reached the lowest tenth in thirteen, for
// uphill the lens had looked for the sky over the hill and not at him. So how wide the lens is and which way it looks are no numbers of their own. They are what comes out when he shall be so large and stand just there, seen from where the eye is:
// uphill, downhill, near or far, with somebody on his head or not. Where the eye is says ride/eye.ts; how large he shall be for each way he can be, LEVEL (level.ts).
// games/alp/frame.check.ts measures it.

/** Parts of the picture, from its top and from its left (his middle; going the other way from its right). `high`: from his helmet to the ground, and `react` while he is about to fall. `under`: so much is free under his wheel. `down`, `leans`: degrees. */
export interface Composed { eyes: readonly [number, number]; sole: readonly [number, number]; mid: readonly [number, number]; high: readonly [number, number]; react: number; under: number; down: number; leans: number }
/** For a moment he may be out of that by so much. */
export const GIVE = 0.05
const WIDE: Composed = { eyes: [0.38, 0.43], sole: [0.73, 0.81], mid: [0.4, 0.44], high: [0.43, 0.5], react: 0.55, under: 0.12, down: 13, leans: 3 }
/** Held upright he stands in the middle and is smaller, or one saw nothing of the way; and he is over the stick of whoever steers with a thumb, which takes the lowest 28 parts of a hundred on a short telephone (`free` in cheese/hands.ts). */
const UPRIGHT: Composed = { eyes: [0.37, 0.45], sole: [0.62, 0.71], mid: [0.42, 0.5], high: [0.28, 0.36], react: 0.42, under: 0.16, down: 15, leans: 3 }
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
/** 1 in a wide window, 0 in one that is held upright. */
const broad = (shape: number): number => clamp((shape - 0.8) / 0.6)
/** Where his eyes belong, from the top of a picture of that shape. */
export const eyesAt = (shape: number): number => half(composedFor(shape).eyes)
export function composedFor(shape: number): Composed {
  const u = broad(shape), two = (k: 'eyes' | 'sole' | 'mid' | 'high'): [number, number] => [mix(UPRIGHT[k][0], WIDE[k][0], u), mix(UPRIGHT[k][1], WIDE[k][1], u)], one = (k: 'react' | 'under' | 'down' | 'leans'): number => mix(UPRIGHT[k], WIDE[k], u)
  return { eyes: two('eyes'), sole: two('sole'), mid: two('mid'), high: two('high'), react: one('react'), under: one('under'), down: one('down'), leans: one('leans') }
}
const half = ([a, b]: readonly [number, number]): number => (a + b) / 2

/** His eyes and the crown of his helmet are so high over the ground he rolls on, in metres along him; and over whoever sits highest on him so much of the picture is free. */
const EYES = 2.9, CROWN = 3.65, OVER = 0.05
/** The points of him a picture is made from. `lag`: so far over or under him is what the eye follows: he moves in the picture by that, and not the world. `up_`: which way he stands, if not as he does just now. */
export interface Him { sole: V3; eyes: V3; crown: V3; top: V3; /** What is drawn is so much higher than `top`, in metres (`tips`). */ more: number }
/** Hats say how high they are without their feather, and sway. Whoever rides along says it for the scales, and the first one says nought: a frog looks over that by half a metre, and two of them, one on the other, by twice as much; and bent to one side they swing higher up at the other. (Measured on all of a ride.) */
const tips = ({ load }: State): number => (load ? 0.85 + 0.35 * Math.max(0, (load.bulk ?? 1) - 1.6) : 0.45)
/** As `along` (frame.ts) has him, and as he is drawn: on a slope across his way all of him leans with the ground, and a cheese that has rolled itself a coat of snow is larger (hero/wheel.ts). */
export function himOf(s: State, lag = 0, up_?: V3): Him {
  const { at, yaw } = s.ride, r = s.ride.kind === 'wheel' ? s.ride : null, [vx, vy, vz]: V3 = up_ ?? (r ? r.up : [0, 1, 0]), long = Math.hypot(vx, vy, vz) || 1, [ux, uy, uz] = [vx / long, vy / long, vz / long] as const, c = Math.cos(yaw), n = -Math.sin(yaw), f = c * ux + n * uz
  // To his right along the ground.
  const fx = c - f * ux, fy = -f * uy, fz = n - f * uz, l = Math.hypot(fx, fy, fz) || 1, right: V3 = [(fy * uz - fz * uy) / l, (fz * ux - fx * uz) / l, (fx * uy - fy * ux) / l]
  const a = !r || r.air ? 0 : r.lean, b = r?.trouble ? a * 0.25 : a * 0.6, R = r?.radius ?? 1
  const on = (high: number): V3 => {
    const low = R * (Math.min(2, high) - 1), own = Math.max(0, high - 2), side = low * Math.sin(a) + own * Math.sin(b), up = high ? R * (Math.cos(a) + 0.45 * Math.abs(Math.sin(a))) + low * Math.cos(a) + own * Math.cos(b) : 0
    return [at[0] + ux * up + right[0] * side, at[1] + uy * up + right[1] * side + lag, at[2] + uz * up + right[2] * side]
  }
  return { sole: on(0), eyes: on(EYES), crown: on(CROWN), top: on(Math.max(CROWN, highest(s))), more: tips(s) }
}
/** So steep up one looks at a point from there, in radians: less than nothing is down. */
const steep = (at: V3, p: V3): number => Math.atan2(p[1] - at[1], Math.max(0.5, Math.hypot(p[0] - at[0], p[2] - at[2])))
/** Where a point lies that one sees so steep, in a picture that looks up by `tilt`, from its top. `t`: half of how high the picture is, a metre off. */
const lies = (up: number, tilt: number, t: number): number => 0.5 - Math.tan(clamp(up - tilt, -1.5, 1.5)) / 2 / t
/** The tilt at which the middle between his eyes and the ground under him is where it should be. */
function tiltFor(at: V3, him: Him, t: number, where: number): number {
  const [a, b] = [steep(at, him.eyes), steep(at, him.sole)]
  let tilt = (a + b) / 2
  for (let i = 0; i < 4; i++) tilt += Math.atan(((where - (lies(a, tilt, t) + lies(b, tilt, t)) / 2) * 2) * t)
  return tilt
}
/** So much of what he is less high when he is bent over he is smaller in the picture for. */
const BENT = 0.75
/** So wide a lens he takes `high` of a wide picture in, and less of a narrow one; and whoever sits on him finds room over that, or both are smaller. */
export function widthFor(at: V3, him: Him, high: number, shape: number): number {
  const C = composedFor(shape), where = (half(C.eyes) + half(C.sole)) / 2, [low, crown, top] = [steep(at, him.sole), steep(at, him.crown), steep(at, him.top)]
  // Bent over he is not as high, and it does not close for all of that: as he tipped to and fro it had gone from 57 degrees to 37 and back.
  const bent = (him.crown[1] - him.sole[1]) / (Math.hypot(him.crown[0] - him.sole[0], him.crown[1] - him.sole[1], him.crown[2] - him.sole[2]) || 1)
  high *= (half(C.high) / half(WIDE.high)) * mix(1, clamp(bent), BENT)
  // First as if one looked right at the middle of him; the tilt changes that by a little, and then once more.
  let t = Math.tan((crown - low) / 2) / high
  for (let i = 0; i < 3; i++) {
    const tilt = tiltFor(at, him, t, where), is = lies(low, tilt, t) - lies(crown, tilt, t), all = lies(low, tilt, t) - lies(top, tilt, t), room = lies(low, tilt, t) - OVER
    t *= Math.max(is / high, all / room)
  }
  return clamp(2 * Math.atan(t), LENS.least, LENS.most)
}
/** He belongs so far to the left of the middle, as a part of the way from there to the edge. */
export const LEFT = 1 - 2 * half(WIDE.mid)
/** The eye at that point, with that lens, turned so that he stands where he should, `left` of the middle; less than nothing is right of it. */
export function composes(at: V3, him: Him, wide: number, shape: number, left: number): { yaw: number; tilt: number } {
  const C = composedFor(shape), t = Math.tan(wide / 2), tilt = tiltFor(at, him, t, (half(C.eyes) + half(C.sole)) / 2), m: V3 = [0, 1, 2].map((k) => (him.eyes[k]! + him.sole[k]!) / 2) as unknown as V3
  // So far beside the middle he is seen, for each metre along the way one looks; that is a little less than along the level.
  const flat = Math.hypot(m[0] - at[0], m[2] - at[2]) || 1, far = Math.cos(steep(at, m) - tilt) / Math.cos(steep(at, m)), aside = left * t * shape * far
  return { yaw: Math.atan2(m[2] - at[2], m[0] - at[0]) + Math.asin(clamp(aside, -0.9, 0.9)) * (flat > 0.5 ? 1 : 0), tilt }
}

/** So much of the picture's height is free over the feelers of whoever sits highest, and under his cheese where its shadow lies: 54 and 72 points of 900 (two art directors, 2027-01-02: "the frog's face is cut off by the edge"). */
export const ROOM = { over: 0.06, under: 0.08 } as const
/** All of him, whoever sets up a picture: as wide as that, or as much wider as it takes until there is room over who sits on him and under his cheese; and which way it looks then. `low`: his middle lies so far from the top, if not where he always is. */
export function holdsAll(at: V3, him: Him, wide: number, shape: number, left: number, low?: number): { yaw: number; tilt: number; wide: number } {
  const C = composedFor(shape), where = low ?? (half(C.eyes) + half(C.sole)) / 2, foot = steep(at, him.sole), top = steep(at, [him.top[0], him.top[1] + him.more, him.top[2]])
  let t = Math.tan(wide / 2)
  for (let i = 0; i < 5; i++) {
    const tilt = tiltFor(at, him, t, where), k = Math.max((where - lies(top, tilt, t)) / (where - ROOM.over), (lies(foot, tilt, t) - where) / (1 - ROOM.under - where))
    if (k <= 1.001) break
    t *= k
  }
  const open = Math.min(LENS.most, Math.max(wide, 2 * Math.atan(t)))
  return { wide: open, yaw: composes(at, him, open, shape, left).yaw, tilt: tiltFor(at, him, Math.tan(open / 2), where) }
}
/** His face, both hands, what he stands on and all of whoever sits on him, and no more: the rest of his cheese is out of it. `foot`: so high over the ground that begins. */
export function portrait(at: V3, him: Him, shape: number, left: number, foot: number): { yaw: number; tilt: number; wide: number } {
  const on: V3 = [0, 1, 2].map((k) => him.sole[k]! + (him.eyes[k]! - him.sole[k]!) * (foot / EYES)) as unknown as V3, low = steep(at, on), top = steep(at, [him.top[0], him.top[1] + him.more + (him.top[1] - him.crown[1] > 0.1 ? SWAYS : 0), him.top[2]]), flat = Math.hypot(him.eyes[0] - at[0], him.eyes[2] - at[2]) || 1
  // His foot is at the edge of it and the tips of the feelers are `over` under the other: of a picture that looks up by `tilt`, half as high as `t`.
  let tilt = (low + top) / 2, t = 1
  for (let i = 0; i < 6; i++) {
    t = Math.max((Math.tan(top - tilt) - Math.tan(low - tilt)) / (2 * (1 - ROOM.over)), (HANDS / flat) / (shape * (1 - Math.abs(left))))
    tilt += Math.atan((lies(low, tilt, t) - 1) * -2 * t) * 0.9
  }
  const wide = clamp(2 * Math.atan(t), LENS.least, LENS.most), side = Math.atan(left * Math.tan(wide / 2) * shape)
  return { wide, tilt, yaw: Math.atan2(him.eyes[2] - at[2], him.eyes[0] - at[0]) + side }
}
/** So near to them whoever sits on top of hats or of somebody sways out of the picture with that much less over him, in metres: in every second portrait the snail had lost a feeler, or the hedgehog his head (2027-01-02). */
const SWAYS = 0.45
/** As far as his hands reach to each side of his nose, and a little, in metres. */
const HANDS = 1.75
/** From a point that a place has chosen he is as large as always and stands where he always does, and looks into the wide side: for an eye that goes along with him and is his own in all but where it is. */
export function asAlways(own: Eye, s: State, at: V3, shape: number): Eye {
  const him = himOf(s), wide = widthFor(at, him, half(WIDE.high), shape), { yaw } = s.ride, x = him.eyes[0] - at[0], z = him.eyes[2] - at[2], l = Math.hypot(x, z) || 1, side = (Math.cos(yaw) * -z - Math.sin(yaw) * x) / l, a = composes(at, him, wide, shape, LEFT * clamp(side * 2.5, -1, 1) * broad(shape))
  return { ...own, at, up: [0, 1, 0], wide, aim: [at[0] + Math.cos(a.yaw) * 10, at[1] + Math.tan(a.tilt) * 10, at[2] + Math.sin(a.yaw) * 10] }
}
/** What has to be in a picture from its lowest point to its highest: he on his cheese and whoever sits on him; or he alone, lying or sitting there after a fall, his middle so high over what he sits on and the tips of his ears so high over that. */
export interface Span { low: V3; top: V3; /** By so much the lowest of him is nearer to the lens than that, in metres: the near edge of his cheese. */ near: number }
const NEARER = 0.85
export const FALLEN = { low: 0.72, top: 1.25 } as const
/** Half of his helmet, and a little. */
const LID = 0.65
/** So high over his middle is the highest of him: the tips of his ears, or his helmet up there with all his hats on it. It is the joke of the fall, and it had been out of the picture for nine tenths of a second (two art directors, 2027-01-02). */
const overHim = (s: State, f: Fall, soon: readonly number[] = NOW): number => { const cap = f.wet ? 0 : Math.max(...soon.map((t) => capHigh(f, s.tick + t))); return cap ? Math.max(FALLEN.top, cap + LID + towerHigh(s)) : FALLEN.top }
/** Ticks: the picture is open before it is up there, or it would have to nod after it at a hundred degrees a second. */
const NOW = [0] as const, SOON = [0, 8, 16] as const
/** A fall, all of it: he and his helmet, a little of the height free over that (`over`), and his cheese as long as it is not far off: who has fallen off what. He takes no more of the height than `fills`, and his eyes are so far from the top as `eyes` says, if all the rest leaves room for that. `most`: no wider than that for his cheese; then it is he who counts. */
const SPILL = { over: 0.07, under: 0.07, side: 0.04, tall: 1.6, broad: 1, high: 0.32, cheese: 1.08, far: [5.6, 7.4] } as const
export function spills(at: V3, s: State, f: Fall, it: V3, shape: number, fills: number, eyes: number, most: number): { aim: V3; wide: number } {
  const him = f.him.at, off = (p: V3): number => Math.hypot(p[0] - at[0], p[2] - at[2]) || 1, l = off(him), yaw = Math.atan2(him[2] - at[2], him[0] - at[0]), k = clamp((SPILL.far[1] - Math.hypot(it[0] - him[0], it[2] - him[2])) / (SPILL.far[1] - SPILL.far[0])), free = 1 - SPILL.over - SPILL.under
  const top = steep(at, [him[0], him[1] + overHim(s, f, SOON), him[2]]), feet = steep(at, [him[0], him[1] - FALLEN.low, him[2]]), face = steep(at, [him[0], him[1] + SPILL.high, him[2]])
  // His cheese, as far to the side of him as one sees it, and the near edge of it; what is behind the lens is not in the picture.
  const d = off(it), side = wrap(Math.atan2(it[2] - at[2], it[0] - at[0]) - yaw), is = d > 2.2 && Math.abs(side) < 1.1 && Math.abs(it[1] - him[1]) < 4 ? k : 0, round = Math.atan(SPILL.cheese / d), own = Math.atan(SPILL.broad / l)
  const within = (u: number): { t: number; aside: number; low: number } => {
    const low = mix(feet, Math.min(feet, Math.atan2(it[1] - SPILL.cheese - at[1], Math.max(1, d - 0.6))), u), left = Math.min(-own, mix(-own, side - round, u)), right = Math.max(own, mix(own, side + round, u))
    return { low, aside: (left + right) / 2, t: Math.max(SPILL.tall / fills / 2 / Math.hypot(l, him[1] - at[1]), Math.tan((top - low) / 2) / free, Math.tan((right - left) / 2) / shape / (1 - 2 * SPILL.side)) }
  }
  // So much of it as there is room for.
  const widest = Math.tan(most / 2)
  let u = is
  for (let i = 0; i < 6 && u > 0.02 && within(u).t > widest; i++) u *= 0.72
  const { t: asks, aside, low } = within(u > 0.02 ? u : 0), t = Math.min(asks, widest)
  let tilt = face + Math.atan((2 * eyes - 1) * t)
  for (let i = 0; i < 3; i++) { const over = lies(top, tilt, t) - SPILL.over, under = 1 - SPILL.under - lies(low, tilt, t); tilt -= Math.atan((over < 0 ? over : under < 0 ? -under : 0) * 2 * t) }
  return { wide: 2 * Math.atan(t), aim: [at[0] + Math.cos(yaw + aside) * l, at[1] + Math.tan(clamp(tilt, -1.4, 1.4)) * l, at[2] + Math.sin(yaw + aside) * l] }
}
export function spanOf(s: State): Span {
  if (s.fall) { const [x, y, z] = s.fall.him.at; return { low: [x, y - FALLEN.low, z], top: [x, y + overHim(s, s.fall), z], near: 0.3 } }
  const { sole, top, more } = himOf(s)
  return { low: sole, top: [top[0], top[1] + more, top[2]], near: NEARER * (s.ride.kind === 'wheel' ? s.ride.radius : 1) }
}
/** Whoever lends the eye, and wherever it is just going: nothing of him is cut off at the top or the foot of the picture. First the lens opens, if he is too large for it, and then it looks up or down just so far. */
export function keepsAll(e: Eye, { low, top, near }: Span): Eye {
  const [ax, ay, az] = [e.aim[0] - e.at[0], e.aim[1] - e.at[1], e.aim[2] - e.at[2]], flat = Math.hypot(ax, az), far = (p: V3): number => Math.hypot(p[0] - e.at[0], p[2] - e.at[2])
  if (flat < 0.1 || Math.min(far(low), far(top)) < 1) return e
  const [a, b] = [steep(e.at, top), Math.atan2(low[1] - e.at[1], Math.max(0.5, far(low) - near))], free = 1 - ROOM.over - ROOM.under
  let tilt = Math.atan2(ay, flat), t = Math.tan(e.wide / 2)
  for (let i = 0; i < 4; i++) {
    const over = lies(a, tilt, t), under = lies(b, tilt, t), by = over < ROOM.over ? over - ROOM.over : under > 1 - ROOM.under ? under - (1 - ROOM.under) : 0
    if (!by) break
    t = Math.min(Math.tan(LENS.most / 2), t * Math.max(1, (under - over) / free))
    // (Is there not room for both, as much is missing over him as under him.)
    const [over_, under_] = [lies(a, tilt, t), lies(b, tilt, t)], all = under_ - over_ > free
    tilt -= Math.atan((all ? (over_ + under_ - 1 - ROOM.over + ROOM.under) / 2 : over_ < ROOM.over ? over_ - ROOM.over : Math.max(0, under_ - 1 + ROOM.under)) * 2 * t)
  }
  const wide = Math.max(e.wide, 2 * Math.atan(t))
  return wide === e.wide && Math.abs(tilt - Math.atan2(ay, flat)) < 1e-5 ? e : { ...e, wide, aim: [e.aim[0], e.at[1] + Math.tan(clamp(tilt, -1.4, 1.4)) * flat, e.aim[2]] }
}

/** Whatever eye it is, and wherever it is just going: he does not leave the place a picture has for him by more than that. First the lens opens, until he is no larger than he may be; then it turns. */
export function keepsIn(e: Eye, s: State, shape: number, more = 0): Eye {
  const [ax, ay, az] = [e.aim[0] - e.at[0], e.aim[1] - e.at[1], e.aim[2] - e.at[2]], flat = Math.hypot(ax, az), him = himOf(s)
  if (flat < 0.1 || Math.hypot(him.eyes[0] - e.at[0], him.eyes[2] - e.at[2]) < 1) return e
  const C = composedFor(shape), give = GIVE + more, tilt = Math.atan2(ay, flat), yaw = Math.atan2(az, ax), [low, crown, eyes, top] = [steep(e.at, him.sole), steep(e.at, him.crown), steep(e.at, him.eyes), steep(e.at, him.top)]
  let t = Math.tan(e.wide / 2)
  const is = lies(low, tilt, t) - lies(crown, tilt, t), most = C.react + give
  if (is > most) t = Math.min(Math.tan(LENS.most / 2), (t * is) / most)
  // Where there is no room to go back from him, in the cellar, as much is missing under him as over him. Else the ground under him counts for more than what is over him; and seen from high up, where he is short, his eyes are not at the foot of it.
  const foot = lies(low, tilt, t), eye = lies(eyes, tilt, t), [least, deepest] = [C.sole[0] - give, Math.max(C.sole[1] + give, Math.min(0.97, (1 + lies(low, tilt, t) - lies(top, tilt, t)) / 2))]
  const by = foot > deepest ? Math.max(foot - deepest, Math.min(eye - C.eyes[1] - give, foot - least)) : eye > C.eyes[1] + give ? Math.max(0, Math.min(eye - C.eyes[1] - give, foot - least)) : Math.min(0, Math.max(eye - C.eyes[0] + give, foot - deepest))
  const m = him.eyes, off = wrap(Math.atan2(m[2] - e.at[2], m[0] - e.at[0]) - yaw), aside = 0.5 - C.mid[0] + give + 0.02, edge = Math.atan(2 * aside * t * shape), turn = off - clamp(off, -edge, edge)
  const tilts = by ? tilt - Math.atan(by * 2 * t) : tilt
  if (!by && !turn && t === Math.tan(e.wide / 2)) return e
  return { ...e, wide: 2 * Math.atan(t), aim: [e.at[0] + Math.cos(yaw + turn) * flat, e.at[1] + Math.tan(clamp(tilts, -1.4, 1.4)) * flat, e.at[2] + Math.sin(yaw + turn) * flat] }
}

/** An eye at a point with several things in its picture, each with its middle and how large it is round that. Without an `on` the painter leaves out nothing of what is large and near: the bell is that, and it is what one looks at. */
export function both(own: Eye, o: V3, all: readonly (readonly [V3, number])[], shape: number, k = 1): Eye {
  let [left, right, low, top] = [Infinity, -Infinity, Infinity, -Infinity]
  const c = all.reduce<V3>((m, [p]) => [m[0] + p[0] / all.length, m[1] + p[1] / all.length, m[2] + p[2] / all.length], [0, 0, 0]), f = unit(sub(c, o)), x = unit(cross(f, [0, 1, 0])), y = cross(x, f)
  for (const [p, r] of all) {
    const d = sub(p, o), far = Math.max(1, dot(d, f)), a = dot(d, x) / far, b = dot(d, y) / far, e = r / far
    ;[left, right, low, top] = [Math.min(left, a - e), Math.max(right, a + e), Math.min(low, b - e), Math.max(top, b + e)]
  }
  const m = [(left + right) / 2, (low + top) / 2 + (top - low) * 0.04] as const, go = unit([f[0] + x[0] * m[0] + y[0] * m[1], f[1] + x[1] * m[0] + y[1] * m[1], f[2] + x[2] * m[0] + y[2] * m[1]]), l = Math.hypot(...sub(c, o))
  const half = Math.max((top - low) / 2 / 0.8, (right - left) / 2 / 0.84 / shape) * k
  return { ...own, at: o, aim: [o[0] + go[0] * l, o[1] + go[1] * l, o[2] + go[2] * l], up: [0, 1, 0], wide: Math.max(0.42, Math.min(1.35, 2 * Math.atan(half))), both: true, soft: 1.2, on: undefined }
}
