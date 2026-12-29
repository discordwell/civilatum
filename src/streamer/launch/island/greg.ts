import { mix3, Sink, stamp, within, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { openRind, spin } from '../../roll/cheese'
import { ox } from '../../world/cast'
import { cloud } from '../../world/things'
import type { Shot } from '../../world/types'
import { launch } from '../timing'
import { at, clamp, facing, FACES, out, over, place, round, shaken, STILL } from './beats'
import { BOUNCE } from './mice'

// Greg, who pulled the wagon in the very first game. He comes by on a cloud that sags under him, chews, and does not join. One
// cheese is left over, everybody looks at him, and in his own time he lets himself down onto it: he is the last one.

/** Metres to the right and towards the eye, and up: his cloud, where he sits in the end, and the cheese. */
const CLOUD = { x: 4.15, z: 0.2, y: 0.15 }, SEAT = { x: 2.72, z: 0.45, y: 0.1 }, LEFT = { x: 1.66, z: 1.02 }
/** The second at which he is there, at which the cheese is down, and at which he lets himself go. */
const T = { comes: 3, cheese: 7.75, goes: launch.slam - 0.36 }

const cheese = openRind(), puff = new Sink()

const eyeRound = (t: number): number => round(Math.min(t, launch.stick))

/** Where his four feet would be. */
export function gregAt(t: number): V3 {
  const a = eyeRound(t)
  const far = 1 - out(over(t, T.comes, 2.1))
  const on = place(a, CLOUD.x + 10 * far, CLOUD.z + 3 * far, CLOUD.y + 1.02 + 0.09 * Math.sin(t * 1.9) + 2 * far - 0.25 * Math.max(0, shaken(t - BOUNCE, 14, 5)))
  const u = over(t, T.goes, launch.slam - T.goes)
  if (!u) return on
  const seat = place(STILL, SEAT.x, SEAT.z, SEAT.y)
  const o = mix3(on, seat, u)
  return [o[0], o[1] + 2.6 * u * (1 - u), o[2]]
}
/** What the lamp shines on: he, and the cheese that is left. */
export const lit = (): V3 => place(STILL, 3.05, 0.6, 1.35)
/** His back, for whoever comes down on it. */
export const backOf = (t: number): V3 => {
  const o = gregAt(t)
  return [o[0], o[1] + 1.72, o[2]]
}

/** Draws him, his cloud and the last cheese, and says where a hat would sit on him. */
export function greg(sink: Sink, t: number, shot: Shot): Frame | null {
  left(sink, t)
  if (t < T.comes) return null
  if (!puff.n) cloud.draw(puff)
  const a = eyeRound(t), o = gregAt(t)
  const sits = t >= launch.slam, since = t - launch.slam
  // Rid of him it is off like a cork; and it was squeezed flat under him.
  const free = Math.max(0, t - T.goes - 0.12)
  const c = place(a, CLOUD.x + 10 * (1 - out(over(t, T.comes, 2.1))), CLOUD.z, CLOUD.y - 0.42 + 34 * free * free)
  if (free < 1.2) stamp(sink, puff, at(c, facing(a, 20)), [0.6, 0.6 * (free ? 1.5 : 0.84), 0.6])

  const chews = Math.max(0, Math.sin(t * (t > launch.stick && t < T.goes ? 13 : 7)))
  const looks = t > launch.stick + 0.1
  const hop = sits ? 0.16 * Math.abs(Math.sin((since / 0.4) * Math.PI)) * over(since, 0.8, 0.1) : 0
  const flat = sits ? 1 - 0.34 * shaken(since, 19, 5) : t > T.goes ? 1.05 : 1 - 0.14 * shaken(t - BOUNCE, 20, 7)
  const f = at([o[0], o[1] + hop, o[2]], sits ? facing(STILL, -6) : facing(a, -24))
  const pose = { sit: 1, flat: sits ? 0.16 : 0, chew: chews, daisy: 1, ears: clamp(Math.sin(t * 1.7) * 3 - 2) }
  const { crown } = ox(sink, { ...f, y: [0, flat, 0] }, looks ? { ...pose, target: shot.at } : { ...pose, look: 0.4 })
  return crown
}

/** The cheese that nobody has: it lands beside the mouse and stands there. Then he sits on it. */
function left(sink: Sink, t: number): void {
  const since = t - T.cheese
  if (since < -0.7) return
  if (t >= launch.slam) {
    const o = place(STILL, SEAT.x - 0.25, SEAT.z + 0.35, 0.1)
    return stamp(sink, cheese, at(o, FACES, Math.PI / 2), [1.62, 1.62, 0.24])
  }
  const high = since < 0 ? -since * 40 : 0.9 * Math.exp(-since * 5) * Math.abs(Math.sin(since * 10))
  const lean = since < 0 ? 0 : 0.34 * Math.exp(-since * 4) * Math.sin(since * 17)
  stamp(sink, cheese, within(at(place(STILL, LEFT.x, LEFT.z, high), FACES - 0.25, lean), { ...spin(1.9 + (since < 0 ? since * 9 : 0)), o: [0, 1, 0] }))
}
