import { add, cross, dot, len, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { towerHigh } from '../ride/hats'
import { clamp, wrap } from '../ride/tuning'
import type { Eye, Look, State, V3 } from '../types'

/** How far to the right of the streamer's face his middle stays, in shares of half the picture. */
const ROOM = 0.3
/** From the foot of the cheese to his crown, and the air over him, in metres; how much wider the eye opens at most to have all of
 * them in it; and how much of the way it goes there in a picture. */
const HIGH = 3.5, AIR = 0.7, WIDER = 2.3, SOON = 0.07

/**
 * The games keep him in the left half, because the streamer's face has the lower right corner. With two things on the stream it
 * has the lower left corner of the first one, and all of him was behind it: there the eye turns until he is beside it. And where
 * others share the picture (Look.spot) it turns and opens until he and all of his hats are where there is room for them.
 */
export function besides(): (eye: Eye, s: State, look: Look, w: number, h: number) => Eye {
  let up: { turn: number; nod: number; wide: number } | null = null
  return (eye, s, { face, spot }, w, h) => {
    if (!spot) {
      up = null
      return beside(eye, s, face, w, h)
    }
    const he = sub(s.fall?.him.at ?? s.ride.at, eye.at), to = sub(eye.aim, eye.at)
    const half = Math.tan(eye.wide / 2)
    /** The way it looks with an eye so much wider open, if he is to stand on his spot. */
    const looks = (wide: number): Way => towards(he, ((2 * spot.x) / w - 1) * half * wide * (w / h), (1 - (2 * spot.foot) / h) * half * wide)
    const crown = add(he, [0, 1, 0], HIGH + AIR + towerHigh(s)), sky = (1 - (2 * spot.top) / h) * half
    const fits = (wide: number): boolean => heightIn(looks(wide), crown) <= sky * wide
    let [wide, most] = [1, WIDER]
    if (!fits(1)) for (let i = 0; i < 12; i++) {
      const mid = (wide + most) / 2
      if (fits(mid)) most = mid
      else wide = mid
    }
    // It goes there and stays with him, but it does not hop when he does; and it never lets him down behind what he stands on.
    const u = up ? SOON : 1
    wide = up ? up.wide + (wide - up.wide) * u : wide
    const is = wayOf(to), want = looks(wide)
    const [turn, nod] = [wrap(want.yaw - is.yaw), want.nod - is.nod]
    up = { turn: up ? up.turn + wrap(turn - up.turn) * u : turn, nod: up ? Math.min(nod, up.nod + (nod - up.nod) * u) : nod, wide }
    const [yaw, high] = [is.yaw + up.turn, is.nod + up.nod]
    const ahead: V3 = [Math.cos(yaw) * Math.cos(high), Math.sin(high), Math.sin(yaw) * Math.cos(high)]
    return { ...eye, aim: add(eye.at, ahead, len(to)), wide: 2 * Math.atan(half * wide) }
  }
}

/** Which way an eye looks: from the east towards the south, and up. */
interface Way { yaw: number; nod: number }
const wayOf = (to: V3): Way => ({ yaw: Math.atan2(to[2], to[0]), nod: Math.atan2(to[1], Math.hypot(to[0], to[2])) })
/** The way in which one sees what lies at `o` so far to the right of the middle and over it, for a metre ahead. The wider the eye and the
 * farther out he stands, the less the two can be had one after the other. */
function towards(o: V3, x: number, y: number): Way {
  const nod = Math.asin(clamp((o[1] / (len(o) || 1)) * Math.sqrt((1 + x * x + y * y) / (1 + y * y)), -1)) - Math.atan(y)
  return { nod, yaw: Math.atan2(o[2], o[0]) - Math.atan2(x, Math.cos(nod) - y * Math.sin(nod)) }
}
/** How far over the middle one sees what lies at `o`, for a metre ahead. */
function heightIn({ yaw, nod }: Way, o: V3): number {
  const level = o[0] * Math.cos(yaw) + o[2] * Math.sin(yaw)
  const ahead = level * Math.cos(nod) + o[1] * Math.sin(nod)
  return ahead > 0 ? (o[1] * Math.cos(nod) - level * Math.sin(nod)) / ahead : Infinity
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
