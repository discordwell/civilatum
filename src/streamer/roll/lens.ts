import { add, dot, len, mul, sub, type V3 } from '../deadwatch/ending/mesh'
import { viewOf } from '../world/draw/eye'
import { camera } from './camera'
import { through } from './glitcheye'
import { fitPicture } from './heap/picture'
import { mix } from './math'
import type { Look, Shot, State } from './types'

// The eye is a lens. Where everything stands in the picture is planned flat (camera.ts, heap/picture.ts, glitcheye.ts), metre for metre at his distance;
// here a lens goes where it shows him in the very same place and size. What is nearer is larger, what is farther smaller, and far away there is a horizon.

/** The angle of the picture from top to bottom, and how far off it stays: to show more it opens instead, for from far away nothing is deep. */
const WIDE = 0.6, FAR = 34

/** The way back from a row of a flat matrix: which way it points, and how much of the picture a metre is. */
const row = (vp: Float32Array, i: number): V3 => [vp[i], vp[i + 4], vp[i + 8]]

export function deepened(shot: Shot, aspect: number): Shot {
  const { vp, aim, eye } = shot
  const [x, y] = [row(vp, 0), row(vp, 1)]
  const [kx, ky] = [len(x), len(y)]
  const [right, up] = [mul(x, 1 / kx), mul(y, 1 / ky)]
  const high = 2 / ky
  // The middle of the picture, as far away as he is.
  const mid = add(add(aim, right, -(dot(x, aim) + vp[12]) / kx), up, -(dot(y, aim) + vp[13]) / ky)
  const flat = high / 2 / Math.tan(WIDE / 2)
  const far = flat < FAR ? flat : mix(FAR, flat, 0.35)
  const wide = 2 * Math.atan(high / 2 / far)
  const lens = { at: add(mid, eye, far), aim: mid, up, wide }
  return { ...shot, lens, vp: viewOf(lens, aspect).vp }
}

/** The eye of one picture after the other. */
export function lens() {
  const eye = camera()
  return (s: State, width: number, height: number, look: Look = {}): Shot => {
    const aspect = width / height
    const shot = eye(s, width, height, look)
    fitPicture(shot, s, aspect, look)
    return deepened(through(s, shot, aspect, look), aspect)
  }
}
