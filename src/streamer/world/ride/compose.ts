import type { Eye, State, V3 } from '../types'
import { highest, LENS } from './frame'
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
export interface Him { sole: V3; eyes: V3; crown: V3; top: V3 }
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
  return { sole: on(0), eyes: on(EYES), crown: on(CROWN), top: on(Math.max(CROWN, highest(s))) }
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
