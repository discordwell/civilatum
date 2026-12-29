import { add, cross, dot, len, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { towerHigh } from '../ride/hats'
import type { Eye, Look, State } from '../types'

/** How far to the right of the streamer's face his middle stays, in shares of half the picture. */
const ROOM = 0.3
/** From the foot of the cheese to his crown, and the air over him, in metres; how much wider the eye opens at most to have all of him
 * over what lies there; and how much of the way it goes there in a picture. */
const HIGH = 3.5, AIR = 0.7, WIDER = 2.3, SOON = 0.07

/**
 * The games keep him in the left half, because the streamer's face has the lower right corner. With two things on the stream it
 * has the lower left corner of the first one, and all of him was behind it: there the eye turns until he is beside it. And where
 * something large lies over the foot of the picture (Look.over: Publish), it opens and looks down until he stands on top of it.
 */
export function besides(): (eye: Eye, s: State, look: Look, w: number, h: number) => Eye {
  let up: { turn: number; nod: number; wide: number } | null = null
  return (eye, s, { face, over }, w, h) => {
    if (!over) {
      up = null
      return beside(eye, s, face, w, h)
    }
    const him = s.fall?.him.at ?? s.ride.at
    const to = sub(eye.aim, eye.at)
    const ahead = unit(to), right = unit(cross(ahead, eye.up)), above = cross(right, ahead), he = sub(him, eye.at)
    const far = Math.max(1, dot(he, ahead))
    const half = Math.tan(eye.wide / 2)
    // As many metres over each other as he and his hats need in what is left of the picture's height.
    const wide = Math.min(WIDER, Math.max(1, ((HIGH + AIR + towerHigh(s)) * h) / (over.y * 2 * half * far)))
    const x = ((2 * (over.x + over.w / 3)) / w - 1) * half * wide * (w / h), y = (1 - (2 * (over.y + 4)) / h) * half * wide
    const want = { turn: Math.atan(x) - Math.atan(dot(he, right) / far), nod: Math.atan(y) - Math.atan(dot(he, above) / far), wide }
    // It goes there and stays with him, but it does not hop when he does.
    const u = up ? SOON : 1, was = up ?? want
    up = { turn: was.turn + (want.turn - was.turn) * u, nod: was.nod + (want.nod - was.nod) * u, wide: was.wide + (wide - was.wide) * u }
    const aside = add(mul(ahead, Math.cos(up.turn)), right, -Math.sin(up.turn))
    return { ...eye, aim: add(eye.at, add(mul(aside, Math.cos(up.nod)), above, -Math.sin(up.nod)), len(to)), wide: 2 * Math.atan(half * up.wide) }
  }
}

function beside(eye: Eye, s: State, face: Look['face'], w: number, h: number): Eye {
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
