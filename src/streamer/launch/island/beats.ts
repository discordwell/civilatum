import type { V3 } from '../../deadwatch/ending/mesh'
import { TOP } from '../../world/places/heap/gate'
import { launch } from '../timing'

// Seconds and places of the first two seconds, on the button.

export { TOP }
export const TAU = Math.PI * 2
export const clamp = (x: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, x))
/** From 0 to 1 while `span` seconds go by after `from`. */
export const over = (t: number, from: number, span: number): number => clamp((t - from) / span)
export const out = (u: number): number => 1 - (1 - u) ** 3
/** Something that was hit goes on shaking for a while: 1 at first, then to and fro about 0. */
export const shaken = (since: number, stiff = 20, soft = 6): number => (since < 0 ? 0 : Math.exp(-since * soft) * Math.cos(since * stiff))

/** Where the eye stands round the top, in degrees from the east towards the south. */
export const round = (t: number): number => ((252 - 21 * out(over(t, 0.3, launch.upload + 1.4))) * Math.PI) / 180
/** To the right in a picture taken from there, and towards the eye. */
export const right = (a: number): V3 => [Math.sin(a), 0, -Math.cos(a)]
export const near = (a: number): V3 => [Math.cos(a), 0, Math.sin(a)]
/** The heading that looks so many degrees to the right of the eye, as he sees it who looks out of the picture. */
export const facing = (a: number, deg: number): number => -(a - (deg * Math.PI) / 180)
/** He looks a little past the eye, and one sees the round face of the cheese and his own. */
export const FACES = facing(round(1.2), 40)
