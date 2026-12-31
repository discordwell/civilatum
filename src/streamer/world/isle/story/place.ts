import { add, clamp, cross, dot, smooth, sub, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { viewOf, type View } from '../../draw/eye'
import { crownOf, topOf } from '../tower'
import { wrap } from '../../ride/tuning'
import type { Eye, State } from '../../types'

// Where in the picture the window stands: over the mountain, about as wide as that is, all of it in the picture, beside his hats, and at its right enough room for the arrow that hangs
// there. It is measured by what one sees of it, and in parts of the picture: whether the lens is wide or narrow, one reads it as well. How far away it is nobody can tell: it lies over
// the finished picture (draw/over.ts), and only he is before it.
//
// While it is there it keeps its side of him, and its size changes slowly: he may swing about as he likes, one can go on reading. What it needs beside him the eye makes (view.ts).

/** How much wider than high; and how high over the horizon its lower edge begins, as the tangent of an angle. */
const SHAPE = 2.5, LOW = 0.005
/** How high it likes to be, of half the picture's height; and at most of half its width, beside him and over him. */
const LIKES = { high: 0.72, beside: 0.42, over: 0.66 }
/** So much of the picture is its own, from the middle to each side and up; and upright less of it, for there the pause and the clapper stand in the corner, and had lain over half of what is written (a stranger, 2026-12-31). */
const PAGE = { side: 0.97, top: 0.95, upright: 0.69 }
/** A picture that is less wide than this has more room over his hats than beside them. */
const NARROW = 1.15
/** It is never less than so much of what it likes to be, beside him and over him: below that one could not read it. */
const LEAST = { beside: 0.78, over: 0.55 }
/** The arrow hangs over its right edge by so many times its height, on the cross and turned round too; and under its lower edge. */
const ARROW = { over: 0.31, under: 0.3 }
/** Over his hats it comes so much nearer to them, before it gets smaller. */
const NEAR = 0.2
/** Up to here, of its width, stands the sign, and nothing one has to read nor the arrow. */
const SIGN = 0.17
/** Metres from him to the sheet. */
const BEHIND = 2.8
/** The mountain's own half width. */
const FOOT = 88
/** How far his hats reach to either side, and the arms of whoever sits on them. */
const BRIM = { hats: 0.85, load: 1.5 }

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

/** Where his hats are in the picture, with whoever sits on them: from the leftmost to the rightmost of them, how high they reach, and how high that is over the horizon, as LOW. */
interface Hats { left: number; right: number; top: number; crest: number }
function hatsOf(s: State, eye: Eye, v: View): Hats {
  const crown = crownOf(s), last = topOf(s), load = s.fall ? 0 : s.load?.tall ?? 0
  const foot = sub(crown.o, eye.at), high = sub(add(last.o, last.y, load), eye.at), [at] = seen(v, foot), [over, top] = seen(v, high)
  const brim = (load ? BRIM.load : BRIM.hats) / (Math.max(1, dot(foot, v.ahead)) * v.wide)
  return { left: Math.min(at, Math.max(over, at - 0.4)) - brim, right: Math.max(at, Math.min(over, at + 0.4)) + brim, top, crest: high[1] / Math.max(1, Math.hypot(high[0], high[2])) }
}

/** The part of the picture in which it may be, and how high over the horizon its lower edge begins, as LOW. */
export interface Room { left: number; right: number; low: number }
const narrow = (v: View): boolean => v.wide < v.high * NARROW
const topOfPage = (v: View): number => (narrow(v) ? PAGE.upright : PAGE.top)
/** How high it likes to be, a metre away. */
const likes = (v: View): number => Math.min(LIKES.high * v.high, (narrow(v) ? LIKES.over : LIKES.beside) * v.wide)
/** `side`: 1 to the right of his hats, -1 to their left. As long as they do not reach up to it, it may hang over them; and the arrow too has to be clear of them. */
function roomOf(v: View, hats: Hats, side: 1 | -1, high: number): Room {
  if (narrow(v)) return { left: -PAGE.side, right: PAGE.side, low: Math.max(LOW, hats.crest + ARROW.under * high) }
  // Where its lower edge is: over the horizon, or lower where the picture ends too soon for that.
  const level = Math.hypot(v.ahead[0], v.ahead[2]) || 1, low = Math.min(seen(v, [v.ahead[0] / level, LOW, v.ahead[2] / level])[1], topOfPage(v) - (1.08 * high) / v.high)
  const reach = (under: number): number => smooth(((hats.top - low) * v.high + (under + 0.04) * high) / (0.14 * high))
  const mix = (a: number, b: number, u: number): number => a + (b - a) * u, arrow = reach(ARROW.under)
  // Only its sign may hang over them while they are under it: what the arrow reads is to the right of that.
  if (side > 0) return { left: mix(-PAGE.side, hats.right - (1 - reach(0)) * SIGN * ((SHAPE * high) / v.wide), arrow), right: PAGE.side, low: LOW }
  return { left: -PAGE.side, right: mix(PAGE.side, hats.left, arrow), low: LOW }
}

/** Where its middle hangs, a metre away: how far to the left of where the eye looks, and how high over the horizon; how high it is there; and how much lower it hangs than it would
 * like. `least` and `most`: between which directions that middle may be, and where there is too little room `least` is more than `most`. */
interface Fits { off: number; mid: number; high: number; down: number; least: number; most: number }
/** `wants`: the direction in which it would like to hang. Where there is too little room it is in the picture first, and his hats are before it. */
function fits(v: View, room: Room, size: number, side: 1 | -1, wants: number): Fits {
  const level = Math.atan2(-v.ahead[2], v.ahead[0]), end = Math.atan(v.wide), flat = Math.hypot(v.ahead[0], v.ahead[2])
  let [down, high] = [0, size], [off, least, most] = [0, 0, 0]
  const mid = (): number => room.low + high / 2 - down
  /** Its left edge there, its right one with the arrow, and how high it reaches. */
  const edges = (off: number): readonly [number, number, number] => {
    const { o, x, y } = frame(level + off, mid(), v), at = (a: number, b: number) => seen(v, add(add(o, x, a * high), y, b * high))
    const [[l0, t0], [l1], [r0], [r1], [, t1]] = [at(-SHAPE / 2, 0.5), at(-SHAPE / 2, -0.5), at(SHAPE / 2 + ARROW.over, 0.5), at(SHAPE / 2 + ARROW.over, -0.5), at(SHAPE / 2, 0.5)] as const
    return [Math.min(l0, l1), Math.max(r0, r1), Math.max(t0, t1)]
  }
  /** Where one of its two edges is just there, sought from `off` on in so many steps. */
  const where = (edge: 0 | 1, to: number, off: number, steps: number): number => {
    for (let i = 0; i < steps; i++) {
      const x = edges(off)[edge]
      off = clamp(off + ((x - to) * v.wide) / (1 + (x * v.wide) ** 2), -end, end)
    }
    return off
  }
  for (let i = 0; i < 3; i++) {
    // As large in the picture as ever, also for an eye that looks down on him while he falls.
    high = size * clamp(flat + v.ahead[1] * mid(), 0.4, 2.5)
    ;[least, most] = [where(1, room.right, least, i ? 1 : 4), where(0, room.left, most, i ? 1 : 4)]
    off = side > 0 ? Math.max(least, Math.min(most, wants)) : Math.min(most, Math.max(least, wants))
    down = clamp(down + (edges(off)[2] - topOfPage(v)) * v.high, 0, 3)
  }
  return { off, mid: mid(), high, down, least, most }
}
/** A sheet a metre away in that direction, so high over the eye: it leans a little to whoever looks up at it, and all the way to whoever looks down from far above. */
function frame(yaw: number, mid: number, { ahead }: View): Frame {
  const leans = 0.45 + 0.55 * smooth((Math.abs(ahead[1]) - 0.25) / 0.4), to: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], z = unit([-to[0], -mid * leans, -to[2]]), x = unit(cross([0, 1, 0], z))
  return { o: [to[0], mid, to[2]], x, y: cross(z, x), z }
}

/** The side of his hats on which it opens: to their right, but not with the mountain far to the left. */
export const sideOf = (own: Eye): 1 | -1 => (offOf(own) > 0.3 ? -1 : 1)
/** How much of what it likes to be there is room for, but never less than one can read. */
function sizeOf(v: View, hats: Hats, side: 1 | -1, most: number): number {
  const over = narrow(v)
  let [low, high] = [over ? LEAST.over : Math.min(LEAST.beside, most), over ? 1 : most]
  const goes = (size: number): boolean => { const wish = size * likes(v), { least, most, down } = fits(v, roomOf(v, hats, side, wish), wish, side, 0); return least <= most + 0.002 && (!over || down < NEAR * wish) }
  if (goes(high)) return high
  for (let i = 0; i < 5; i++) if (goes((low + high) / 2)) low = (low + high) / 2; else high = (low + high) / 2
  return low
}

/** Its side of him, how large it is, of what it likes to be, and the room it has. view.ts keeps that as long as it is there, and lets it change only slowly. */
export interface Held { side: 1 | -1; size: number; room: Room }
/** What that would be if it opened just now. `most`: as large as that beside him, a part of what it likes to be. */
export function heldAt(s: State, eye: Eye, shape: number, side: 1 | -1 = 1, most = 1): Held {
  const v = viewOf(eye, shape), hats = hatsOf(s, eye, v), size = sizeOf(v, hats, side, most)
  return { side, size, room: roomOf(v, hats, side, size * likes(v)) }
}

export interface Stands { f: Frame; wide: number; high: number; /** Metres to it. */ far: number }
/** Over the mountain, as near to that as there is room. */
export function standsAt(s: State, eye: Eye, shape: number, { side, size, room } = heldAt(s, eye, shape)): Stands {
  const v = viewOf(eye, shape), { off, mid, high } = fits(v, room, size * likes(v), side, offOf(eye))
  const { o, ...axes } = frame(Math.atan2(-v.ahead[2], v.ahead[0]) + off, mid, v), him = [s.ride.at, ...(s.fall ? [s.fall.him.at] : [])].map((p) => Math.hypot(p[0] - eye.at[0], p[2] - eye.at[2]))
  const far = Math.max(...him) + BEHIND
  return { f: { ...axes, o: add(eye.at, o, far) }, wide: SHAPE * high * far, high: high * far, far }
}

/** How far round him the eye has to go for it, to his right, how far up it has to look, and how far to the left past him: so that there is room for it on its side of him. */
export interface Turn { round: number; up: number; past: number }
/** Not over his left shoulder and not over his right one: he has to see where he goes. */
const MOST = 1.12, PAST = 0.5
export function turned(s: State, own: Eye, shape: number, side: 1 | -1, large = 1): Turn {
  const past = narrow(viewOf(own, shape)) ? 0 : pastFor(s, own, shape, side), eye = looksPast(own, past), v = viewOf(eye, shape), hats = hatsOf(s, eye, v), high = sizeOf(v, hats, side, large) * likes(v)
  const off = offOf(eye), { least, most, down } = fits(v, roomOf(v, hats, side, high), high, side, off), by = slides(own, 0.12), wants = off - clamp(off, Math.min(least, most) - by, Math.max(least, most) + by)
  const now = -leftOf(own, s.ride.yaw), to = clamp(now + wants, Math.min(now, -MOST), Math.max(now, MOST))
  // With the mountain behind him it does not try: from one side of him to the other it would only throw the picture about.
  return { round: (to - now) * (1 - smooth((Math.abs(now + wants - to) - 0.3) / 0.6)), up: clamp(down, 0, 0.13), past }
}
/** How far past him it has to look for that: he goes to the other side of the picture, until there is room. */
function pastFor(s: State, own: Eye, shape: number, side: 1 | -1): number {
  let past = 0
  for (let i = 0; i < 3; i++) {
    const eye = looksPast(own, past), v = viewOf(eye, shape), high = likes(v), { least, most } = fits(v, roomOf(v, hatsOf(s, eye, v), side, high), high, side, 0)
    if (least <= most) break
    past = clamp(past + side * (most - least), -PAST, PAST)
  }
  return past
}
/** The eye turns its head by so much to the left. */
export function looksPast(e: Eye, by: number): Eye {
  if (Math.abs(by) < 1e-4) return e
  const [x, z, c, n] = [e.aim[0] - e.at[0], e.aim[2] - e.at[2], Math.cos(by), Math.sin(by)]
  return { ...e, aim: [e.at[0] + x * c + z * n, e.aim[1], e.at[2] + z * c - x * n] }
}
