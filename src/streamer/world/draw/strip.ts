import { cross, dot, sub, unit, type V3 } from '../../deadwatch/ending/mesh'
import type { Eye } from '../types'
import { NEAR, type View } from './eye'

// On the alp nobody sees him through a thing: it is the thing that goes (the lead, 2027-01-01). Whatever is built and nearer than he is not there in the strip of the picture in which he is, half as wide again as he with his wheel and up
// over whoever sits on him; and in all of the picture what is right before the lens, and would only be a blur, is not there. Nothing is thrown away point by point for it, which is dear (alp/families.ts): each such part of the picture is drawn by
// itself and begins farther off (paint.ts, `scene`). So a post is gone as a whole, a beam ends to both sides of him, and its edge is sharp; a round hole with a soft edge had looked like a soap bubble in the wood.
// What is no higher than his foot is under him in the picture, and stays. The ground is no thing and stays too.

/** A part of the picture, from -1 to 1 across it and up it, in which what is built begins so many metres before the lens. */
export interface Strip { left: number; right: number; low: number; top: number; near: number }
/** Metres to each side of his middle; so much higher than the middle of him and whoever sits on him, in parts of half their height; what is nearer to him than that stands beside him; and from so far over his foot on. */
const HIS = { half: 1.36, over: 1.8, room: 1.35, foot: 0.1 } as const
/** Right before the lens, as a part of the way to him; and under a roof, where the walls round the lens have to stay, nearer than so much only in the middle of the picture, so far to both sides of him. */
const LENS = { near: 0.24, roofed: 0.28, half: 5 } as const

/** The parts of this picture, the later ones over the earlier. `foot`: his; `shape`: how much wider than high it is. Null: nobody has to be seen in it. */
export function strips(e: Eye, foot: V3, shape: number): Strip[] | null {
  if (!e.on) return null
  const ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)), up = cross(right, ahead), high = Math.tan(e.wide / 2), wide = high * shape, d = sub(e.on, e.at), far = dot(d, ahead)
  if (far < 1.5) return null
  const open = e.still ? 1 : e.open ?? 0, x = dot(d, right) / far, y = dot(d, up) / far, his = Math.max(e.on[1] - foot[1], 0.5), low = y - (e.on[1] - foot[1] - HIS.foot) * up[1] / far
  // Of the floor under the lens nothing is missing at the foot of the picture.
  const falls = -ahead[1] + high * up[1], floor = falls > 0.05 ? (0.8 * (e.at[1] - foot[1])) / falls : Infinity
  const part = (half: number, top: number, near: number): Strip => ({ left: Math.max(-1, (x - half / far) / wide), right: Math.min(1, (x + half / far) / wide), low: Math.max(-1, low / high), top: Math.min(1, (y + top / far) / high), near })
  return [
    { left: -1, right: 1, low: -1, top: 1, near: Math.max(NEAR, Math.min(NEAR + (LENS.near * far - NEAR) * Math.min(1, open), floor)) },
    ...(open < 0.5 ? [part(LENS.half, his * HIS.over * 3, LENS.roofed * far)] : []),
    part(HIS.half, his * HIS.over, Math.max(NEAR, far - HIS.room)),
  ].filter((s, i) => !i || (s.right > s.left && s.top > s.low))
}

/** The same for the checks: whether a point of what is built is left out. */
export function madeWay(e: Eye, foot: V3, shape: number): (p: V3) => boolean {
  const all = strips(e, foot, shape), ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)), up = cross(right, ahead), high = Math.tan(e.wide / 2)
  return (p) => {
    const d = sub(p, e.at), far = dot(d, ahead), x = dot(d, right) / far / high / shape, y = dot(d, up) / far / high
    for (let i = all ? all.length - 1 : -1; i >= 0; i--) { const s = all![i]!; if (x >= s.left && x <= s.right && y >= s.low && y <= s.top) return far < s.near }
    return false
  }
}

/** The same picture, in which things begin `near` metres before the lens; drawn with depths from `from` to 1 each is as far away as ever (eye.ts, NEAR). */
export function begins({ vp }: View, near: number): { vp: Float32Array; from: number } {
  const out = new Float32Array(vp)
  out[14] = vp[15]! - 2 * near
  return { vp: out, from: 1 - NEAR / near }
}
