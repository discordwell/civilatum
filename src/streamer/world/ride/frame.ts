import type { Eye, State, V3, Wheel } from '../types'
import { towerHigh } from './hats'
import { DT, clamp, follows, wrap } from './tuning'

// The frame somebody holds round him. He with his wheel, and with all that sits on his head, takes 35 to 57 percent of its height, which is what the pictures have that one likes best; the foot of the
// wheel stands in it and not on its edge, and so do the tips of his ears. An eye that has come too near opens the lens, one from which he is small closes it, and either looks up or down just so far.
// ride/eye.check.ts framed measures it.

/** Parts of the picture's height. */
export const FRAME = { least: 0.36, most: 0.55, /** Under his foot, and over his ears. */ foot: 0.06, ears: 0.045, /** Small he is only for a moment. */ small: 0.3 }
/** From the ground to the tips of his ears, and to the crown of his helmet, on which all the rest sits; and so much nearer to the eye than its middle the rim of the wheel is. */
const EARS = 3.95, CROWN = 3.55, RIM = 0.3
/** How fast it makes room for whoever gets on: most of it within half a second, beginning and ending softly. It had opened by ten degrees in a fifth of one, and two who watched it were queasy (2026-12-31). */
const SOON = 6.5
/** No lens opens farther than this, or he is drawn out at the side of the picture; and none is narrower. */
export const LENS = { most: 1.42, least: 0.42 }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mix = (a: number, b: number, u: number): number => a + (b - a) * u

/** The foot of his wheel, and `high` metres over it along him: his cheese tips about its middle, and he bends the other way (hero/wheel.ts, hero/balance.ts). */
export function along(s: State, high: number): V3 {
  const { at, yaw } = s.ride
  if (s.ride.kind !== 'wheel') return [at[0], at[1] + high, at[2]]
  const r: Wheel = s.ride, a = r.air ? 0 : r.lean, b = r.trouble ? a * 0.25 : a * 0.6, low = Math.min(2, high) - 1, own = Math.max(0, high - 2)
  const side = low * Math.sin(a) + own * Math.sin(b), up = Math.cos(a) + 0.45 * Math.abs(Math.sin(a)) + low * Math.cos(a) + own * Math.cos(b)
  return [at[0] + Math.sin(yaw) * side, at[1] + up, at[2] + Math.cos(yaw) * side]
}
/** How high it is on his head, as the frame has it: somebody who has just got on is there from one tick to the next, and the lens would jump open. */
const talls = new WeakMap<State, { tick: number; tall: number; v: number }>(), jumps = new WeakMap<State, { tall: number; on: number }>()
/** Somebody so tall is in the air and comes down on whatever sits up there now: it makes room for him at once (guest.ts). */
export const expects = (s: State, tall: number): void => void jumps.set(s, { tall, on: s.load?.tall ?? 0 })
function tower(s: State): number {
  const soon = jumps.get(s), tall = towerHigh(s) + (soon && soon.on === (s.load?.tall ?? 0) ? soon.tall : 0), was = talls.get(s), gone = was ? s.tick - was.tick : 0
  if (!was || gone < 0 || gone > 90) return talls.set(s, { tick: s.tick, tall, v: 0 }), tall
  ;[was.tall, was.v] = follows(was.tall, was.v, tall, SOON, gone * DT)
  was.tick = s.tick
  return was.tall
}
/** The tips of his ears or whatever is higher than they are. */
export const topOfAll = (s: State): V3 => along(s, Math.max(EARS, CROWN + tower(s)))

/** Up and down as this picture has it: the angles at which an eye there sees the foot of his wheel and the top of him, and the one at which it looks. */
function angles(e: Eye, foot: V3, top: V3): { low: number; high: number; looks: number; flat: number } | null {
  const [x, y, z] = [e.aim[0] - e.at[0], e.aim[1] - e.at[1], e.aim[2] - e.at[2]], flat = Math.hypot(x, z)
  if (flat < 0.1) return null
  const to = (p: V3, nearer: number): number => {
    const far = ((p[0] - e.at[0]) * x + (p[2] - e.at[2]) * z) / flat - nearer
    return far > 0.6 ? Math.atan((p[1] - e.at[1]) / far) : NaN
  }
  const [low, high] = [to(foot, RIM), to(top, 0)]
  return low === low && high === high ? { low, high, looks: Math.atan2(y, flat), flat } : null
}
/** So wide a lens has to be there for all of him to be in it while it looks down by just so much, in radians. */
export function needs(e: Eye, s: State, down: number): number {
  const a = angles(e, along(s, 0), topOfAll(s))
  return a ? 2 * Math.atan(Math.max(Math.tan(clamp(-down - a.low, 0, 1.2)) / (1 - 2 * FRAME.foot), Math.tan(clamp(a.high + down, 0, 1.2)) / (1 - 2 * FRAME.ears))) : e.wide
}
/** What part of the picture's height he takes. */
export function shareOf(e: Eye, s: State): number | null {
  const a = angles(e, along(s, 0), topOfAll(s))
  return a && (Math.tan(a.high - a.looks) - Math.tan(a.low - a.looks)) / 2 / Math.tan(e.wide / 2)
}
/** So wide a lens has to be there for him to take no less and no more than that. */
export function widthFor(e: Eye, s: State, least: number, most: number): number {
  const share = shareOf(e, s)
  if (!share || share < 0) return e.wide
  const t = Math.tan(e.wide / 2) * (share / clamp(share, least, most))
  // One that is open farther than that already is so because its window is narrow.
  return clamp(2 * Math.atan(t), Math.min(LENS.least, e.wide), Math.max(LENS.most, e.wide))
}
/** All of him: an eye that comes near him, or one that a place makes out of his own and lifts, looks down or up just far enough for that. */
export function whole(e: Eye, s: State): Eye {
  const a = angles(e, along(s, 0), topOfAll(s))
  if (!a) return e
  const t = Math.tan(e.wide / 2), up = a.low + Math.atan(t * (1 - 2 * FRAME.foot)), down = a.high - Math.atan(t * (1 - 2 * FRAME.ears))
  // Where there is not room for both, the foot counts less than his face.
  const looks = Math.max(Math.min(a.looks, up), down)
  return looks === a.looks ? e : { ...e, aim: [e.aim[0], e.at[1] + Math.tan(looks) * a.flat, e.aim[2]] }
}
/** In an upright window he may be smaller, or one saw nothing of the way; in the small one on the desk he is larger. */
export const leastOf = (shape: number): number => FRAME.least * mix(0.86, 1, clamp((shape - 0.8) / 0.5)) * (shape > 1.3 && shape < 1.6 ? 1.18 : 1)
/** The lens closes until he takes so much of it, `u` of the way, and turns with him: he stays where he was in the picture. */
export function closes(e: Eye, s: State, least: number, u: number): Eye {
  const wide = mix(e.wide, widthFor(e, s, least, 9), u)
  if (wide >= e.wide - 1e-4) return e
  const [ax, ay, az] = sub(e.aim, e.at), [hx, hy, hz] = sub(along(s, 2.2), e.at), flat = Math.hypot(ax, az), far = Math.hypot(hx, hz)
  if (flat < 0.1 || far < 0.1) return e
  // How far beside the middle he is, and above it: by the same part of the picture from now on.
  const k = Math.tan(wide / 2) / Math.tan(e.wide / 2), his = Math.atan2(hz, hx), aside = Math.atan(Math.tan(clamp(wrap(his - Math.atan2(az, ax)), -1.2, 1.2)) * k), up = Math.atan2(hy, far) - Math.atan(Math.tan(clamp(Math.atan2(hy, far) - Math.atan2(ay, flat), -1.2, 1.2)) * k)
  return { ...e, wide, aim: [e.at[0] + Math.cos(his - aside) * flat, e.at[1] + Math.tan(up) * flat, e.at[2] + Math.sin(his - aside) * flat] }
}
/** It turns just so far that a point is no farther from the middle of the picture than that part of the way to its edge, to the side and up and down. */
export function holds(e: Eye, p: V3, shape: number, inside: number): Eye {
  const [ax, ay, az] = sub(e.aim, e.at), [x, y, z] = sub(p, e.at), flat = Math.hypot(ax, az), far = Math.hypot(x, z), t = Math.tan(e.wide / 2) * inside
  if (flat < 0.1 || far < 0.1) return e
  const [yaw, pitch] = [Math.atan2(az, ax), Math.atan2(ay, flat)], aside = wrap(Math.atan2(z, x) - yaw), over = Math.atan2(y, far) - pitch
  const turn = aside - clamp(aside, -Math.atan(t * shape), Math.atan(t * shape)), tilt = over - clamp(over, -Math.atan(t), Math.atan(t))
  return turn || tilt ? { ...e, aim: [e.at[0] + Math.cos(yaw + turn) * flat, e.at[1] + Math.tan(clamp(pitch + tilt, -1.5, 1.5)) * flat, e.at[2] + Math.sin(yaw + turn) * flat] } : e
}
