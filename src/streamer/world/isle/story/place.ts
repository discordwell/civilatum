import { add, clamp, cross, dot, smooth, sub, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { viewOf, type View } from '../../draw/eye'
import { crownOf, topOf } from '../tower'
import { wrap } from '../../ride/tuning'
import type { Eye, State } from '../../types'

// Where in the picture the window stands: over the mountain, as wide as that is, all of it in the picture, and at its right enough room for the arrow that hangs there. It is
// measured by what one sees of it, in angles from the eye. How far away it is therefore nobody can tell, except by what stands before it: so it is right behind him, and nothing
// ever does. The few things that are nearer than he is are cut out where it hangs (`Look.over`, draw/surface.ts).

/** How much wider than high; half as wide as it likes to be, as the tangent of an angle; and how high over the horizon its lower edge begins. */
const SHAPE = 2.5, WIDE = 0.44, LOW = 0.005
/** So much of the picture is its own, from the middle to each side and up. */
const PAGE = { side: 0.97, top: 0.95 }
/** A picture that is less wide than this has more room over his hats than beside them; and there it is at least so much of what it likes to be. */
const NARROW = 1.15, LEAST = 0.55
/** The arrow hangs over its right edge by so many times its height, on the cross and turned round too. */
export const ARROW = 0.31
/** Metres from him to the sheet. */
const BEHIND = 2.8
/** The mountain's own half width. */
const FOOT = 88
/** How far his hats reach to either side, and the arms of whoever sits on them. */
const BRIM = 1.5

/** How far to the left of where the eye looks that is. */
const leftOf = ({ at, aim }: Eye, yaw: number): number => wrap(yaw - Math.atan2(at[2] - aim[2], aim[0] - at[0]))
/** How far to the left the mountain is. */
export const offOf = (eye: Eye): number => leftOf(eye, Math.atan2(eye.at[2], -eye.at[0]))
/** Over how much of the mountain it may slide, in radians, and still stand over it. */
const slides = ({ at }: Eye, k: number): number => Math.asin(Math.min(1, FOOT / (Math.hypot(at[0], at[2]) || 1))) * k

/** Where a direction, or a point seen from the eye, is in the picture, from -1 to 1. */
const seen = (v: View, d: V3): [x: number, y: number] => {
  const far = Math.max(0.05, dot(d, v.ahead))
  return [dot(d, v.right) / (far * v.wide), dot(d, v.up) / (far * v.high)]
}

/** The part of the picture in which it may be, and which side of his hats that is: 0 while they, and whoever sits on them, do not reach up to it. */
interface Room { left: number; right: number; blocked: number; /** How high over the horizon its lower edge begins, as LOW. */ low: number }
function roomOf(s: State, eye: Eye, v: View, side: 1 | -1): Room {
  const crown = crownOf(s), hats = topOf(s), foot = sub(crown.o, eye.at), high = (2 * WIDE) / SHAPE
  const crest = sub(add(hats.o, hats.y, s.fall ? 0 : s.load?.tall ?? 0), eye.at), [at] = seen(v, foot), [over, top] = seen(v, crest)
  if (v.wide < v.high * NARROW) return { left: -PAGE.side, right: PAGE.side, blocked: 0, low: Math.max(LOW, crest[1] / Math.max(1, Math.hypot(crest[0], crest[2])) + 0.1 * high) }
  // Where its lower edge is when it is as large as it likes: over the horizon, or lower where the picture ends too soon for that. The arrow hangs a little lower still.
  const level = Math.hypot(v.ahead[0], v.ahead[2]) || 1, low = Math.min(seen(v, [v.ahead[0] / level, LOW, v.ahead[2] / level])[1], PAGE.top - (1.08 * high) / v.high)
  const blocked = smooth((top - low + (0.04 * high) / v.high) / ((0.14 * high) / v.high)), brim = BRIM / (Math.max(1, dot(foot, v.ahead)) * v.wide)
  // A tall tower leans, and the window makes room for that too.
  const leans = clamp(side * (over - at), 0, 0.4)
  const edge = clamp(at + side * (brim + leans), -0.7, 0.7), mix = (a: number, b: number): number => a + (b - a) * blocked
  return side > 0 ? { left: mix(-PAGE.side, edge), right: PAGE.side, blocked, low: LOW } : { left: -PAGE.side, right: mix(PAGE.side, edge), blocked, low: LOW }
}

/** How high it is a metre away, how high its middle hangs there, and how much lower that is than it would like; and between which two directions, to the left of where the eye
 * looks, that middle may be with all of it in that part of the picture. */
interface Fits { high: number; mid: number; down: number; least: number; most: number }
function fits(v: View, room: Room): Fits {
  const level = Math.atan2(-v.ahead[2], v.ahead[0]), end = Math.atan(v.wide)
  let high = (2 * WIDE) / SHAPE, down = 0
  const small = high * LEAST, mid = (): number => room.low + high / 2 - down
  /** Its left edge there, its right one with the arrow, and how high it reaches. */
  const edges = (off: number): readonly [number, number, number] => {
    const { o, x, y } = frame(level + off, mid()), at = (a: number, b: number) => seen(v, add(add(o, x, a * high), y, b * high))
    const [[l0, t0], [l1], [r0], [r1], [, t1]] = [at(-SHAPE / 2, 0.5), at(-SHAPE / 2, -0.5), at(SHAPE / 2 + ARROW, 0.5), at(SHAPE / 2 + ARROW, -0.5), at(SHAPE / 2, 0.5)] as const
    return [Math.min(l0, l1), Math.max(r0, r1), Math.max(t0, t1)]
  }
  /** Where one of its two edges is just there. */
  const where = (edge: 0 | 1, to: number): number => {
    let off = 0
    for (let i = 0; i < 5; i++) {
      const x = edges(off)[edge]
      off = clamp(off + ((x - to) * v.wide) / (1 + (x * v.wide) ** 2), -end, end)
    }
    return off
  }
  let [least, most] = [0, 0]
  for (let i = 0; i < 5; i++) {
    ;[least, most] = [where(1, room.right), where(0, room.left)]
    const [left] = edges(least), [, right, top] = edges((least + most) / 2)
    down = clamp(down + (Math.max(top, edges(least)[2]) - PAGE.top) * v.high, 0, high * 0.9)
    // Over his hats it gets smaller first, and only then lower.
    if (room.low > LOW) [high, down] = [Math.max(small, high - down), Math.max(0, down - Math.max(0, high - small))]
    if (left >= room.left - 0.004 && right <= room.right + 0.004) continue
    high *= clamp((room.right - room.left) / (room.right - left), 0.4, 1)
  }
  return { high, mid: mid(), down, least, most: Math.max(least, most) }
}
/** A sheet a metre away in that direction, so high over the eye: it leans a little to whoever looks up at it. */
function frame(yaw: number, mid: number): Frame {
  const to: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], z = unit([-to[0], -mid * 0.45, -to[2]]), x = unit(cross([0, 1, 0], z))
  return { o: [to[0], mid, to[2]], x, y: cross(z, x), z }
}

/** The side of his hats on which it stands: to their right, but not with the mountain far to the left. `was`: where it stands already, and it changes only when he has really turned round. */
export function sideOf(own: Eye, was?: 1 | -1): 1 | -1 {
  const off = offOf(own)
  if (was && Math.abs(off) > 2) return was
  return off > (was === 1 ? 0.75 : was ? -0.1 : 0.3) ? -1 : 1
}

export interface Stands { f: Frame; wide: number; high: number; /** Metres to it. */ far: number }
/** `side`: 1 to the right of his hats, -1 to their left, and on the way from one to the other it passes behind them. */
export function standsAt(s: State, eye: Eye, shape: number, side: number): Stands {
  const v = viewOf(eye, shape), off = offOf(eye)
  const there = (to: 1 | -1): readonly [off: number, mid: number, high: number] => { const f = fits(v, roomOf(s, eye, v, to)); return [clamp(off, f.least, f.most), f.mid, f.high] }
  const [a, b] = [side > -1 ? there(1) : there(-1), side < 1 ? there(-1) : there(1)], mix = (i: 0 | 1 | 2): number => b[i] + ((a[i] - b[i]) * (side + 1)) / 2
  const high = mix(2), { o, ...axes } = frame(Math.atan2(-v.ahead[2], v.ahead[0]) + mix(0), mix(1))
  const him = [s.ride.at, ...(s.fall ? [s.fall.him.at] : [])].map((p) => Math.hypot(p[0] - eye.at[0], p[2] - eye.at[2]))
  const far = Math.max(...him) + BEHIND
  return { f: { ...axes, o: add(eye.at, o, far) }, wide: SHAPE * high * far, high: high * far, far }
}

/** How far round him the eye has to go for it, to his right, how far up it has to look, and how far to the left past him: so that he makes room for it, where it stands to the left of his hats. */
export interface Turn { round: number; up: number; past: number }
/** Not over his left shoulder and not over his right one: he has to see where he goes. */
const MOST = 1.12, PAST = 0.34
export function turned(s: State, own: Eye, shape: number, side: 1 | -1): Turn {
  const first = viewOf(own, shape), past = side < 0 ? PAST * roomOf(s, own, first, side).blocked : 0
  const eye = looksPast(own, past), v = past ? viewOf(eye, shape) : first, room = roomOf(s, eye, v, side), off = offOf(eye), by = slides(own, 0.12)
  const { least, most, down } = fits(v, room), wants = off - clamp(off, least - by, most + by), now = -leftOf(own, s.ride.yaw)
  return { round: Math.abs(wants) < 0.01 ? 0 : clamp(now + wants, Math.min(now, -MOST), Math.max(now, MOST)) - now, up: clamp(down, 0, 0.13), past }
}
/** The eye turns its head by so much to the left. */
export function looksPast(e: Eye, by: number): Eye {
  if (Math.abs(by) < 1e-4) return e
  const [x, z, c, n] = [e.aim[0] - e.at[0], e.aim[2] - e.at[2], Math.cos(by), Math.sin(by)]
  return { ...e, aim: [e.at[0] + x * c + z * n, e.aim[1], e.at[2] + z * c - x * n] }
}
