import { add, cross, dot, len, mul, sub, unit } from '../../deadwatch/ending/mesh'
import type { Eye, Look, State } from '../types'

/** How far to the right of the streamer's face his middle stays, in shares of half the picture. */
const ROOM = 0.3

/**
 * The games keep him in the left half, because the streamer's face has the lower right corner. With two things on the stream it
 * has the lower left corner of the first one, and all of him was behind it: there the eye turns until he is beside it.
 */
export function beside(eye: Eye, s: State, face: Look['face'], w: number, h: number): Eye {
  if (!face || face.x > 8) return eye
  const him = eye.on ?? s.fall?.him.at ?? s.ride.at
  const to = sub(eye.aim, eye.at)
  const ahead = unit(to), right = unit(cross(ahead, eye.up)), he = sub(him, eye.at)
  const far = dot(he, ahead)
  if (far <= 0) return eye
  const half = (Math.tan(eye.wide / 2) * w) / h
  const [is, least] = [dot(he, right) / far, ((2 * (face.x + face.w)) / w - 1 + ROOM) * half]
  if (is >= least) return eye
  const turn = Math.atan(least) - Math.atan(is)
  return { ...eye, aim: add(eye.at, add(mul(ahead, Math.cos(turn)), right, -Math.sin(turn)), len(to)) }
}
