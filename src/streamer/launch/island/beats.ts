import { add, turned, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { TOP } from '../../world/places/heap/gate'
import { launch } from '../timing'

// Seconds and places that all the parts of the show on the island share.

export { TOP }
export const TAU = Math.PI * 2
export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x))
/** From 0 to 1 while `span` seconds go by after `from`. */
export const over = (t: number, from: number, span: number): number => clamp((t - from) / span)
export const out = (u: number): number => 1 - (1 - u) ** 3
/** Comes in a little too far, and back. */
export const pop = (u: number): number => 1 + (u - 1) ** 2 * (2.6 * u - 1)
/** Something that was hit goes on shaking for a while: 1 at first, then to and fro about 0. */
export const shaken = (since: number, stiff = 20, soft = 6): number => (since < 0 ? 0 : Math.exp(-since * soft) * Math.cos(since * stiff))

/** Where the eye stands round the top, in degrees from the east towards the south: at the first second, when all look at Greg, and when the
 * little one is there, with Greg behind. */
const ROUND = { from: 252, to: 205, last: 226 }
export function round(t: number): number {
  const u = clamp((t - 0.4) / (launch.stick - 0.4))
  const back = over(t, launch.toss - 0.35, 1.2)
  const deg = ROUND.from + (ROUND.to - ROUND.from) * u * (2 - u) + (ROUND.last - ROUND.to) * back * back * (3 - 2 * back)
  return (deg * Math.PI) / 180
}
/** Where all is laid out for: the picture in which everybody looks at Greg. */
export const STILL = round(launch.stick)
/** To the right in a picture taken from there, and towards the eye. */
export const right = (a: number): V3 => [Math.sin(a), 0, -Math.cos(a)]
export const near = (a: number): V3 => [Math.cos(a), 0, Math.sin(a)]
/** A place by its metres to the right of the top, towards the eye, and up. */
export const place = (a: number, x: number, z: number, y: number): V3 => {
  const o = add(add(TOP, right(a), x), near(a), z)
  return [o[0], o[1] + y, o[2]]
}
/** The heading that looks so many degrees to the right of the eye, as he sees it who looks out of the picture. */
export const facing = (a: number, deg: number): number => -(a - (deg * Math.PI) / 180)
/** He looks past the eye, towards Greg, and one sees the round face of the cheese and his own. */
export const FACES = facing(STILL, 56)

/** Of a frame, `k` times as large, and `tall` as high as that. */
export const sized = (f: Frame, k: number, tall = 1): Frame => ({
  o: f.o, x: [f.x[0] * k, f.x[1] * k, f.x[2] * k], y: [f.y[0] * k * tall, f.y[1] * k * tall, f.y[2] * k * tall], z: [f.z[0] * k, f.z[1] * k, f.z[2] * k],
})
export const at = (o: V3, yaw: number, pitch = 0, roll = 0): Frame => turned(o, yaw, pitch, roll)
