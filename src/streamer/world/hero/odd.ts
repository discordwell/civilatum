import { FLOATS, stamp, turned } from '../../deadwatch/ending/mesh'
import { missing, still } from '../../roll/glitches'
import { local } from '../../roll/head'
import { ease, mix } from '../../roll/math'
import type { Frame, Sink, State, V3, Wheel, World } from '../types'

// What the bugs of Big Cheese make of him and his cheese in the open: a cube, a giant, a sign, a mouse on foot. What they do to
// the rules is in games/bigCheese/odd.ts; the drawings are those of the climb (roll/glitches.ts).

export const GIANT = 2.6
/** Half a side of the cube. */
const HALF = 0.84

/** A cube does not turn evenly: it lies on its side, heaves itself over the corner and slams down on the next. */
export function tumbled(r: Wheel): number {
  const q = Math.PI / 2
  const k = Math.floor(r.turn / q)
  const u = r.turn / q - k
  const fallen = u < 0.42 ? 0 : ((u - 0.42) / 0.58) ** 1.7
  return (k + mix(Math.round(fallen), fallen, ease(Math.abs(r.v) / 0.9))) * q
}
/** How high its middle is then. */
export const cubeHigh = (r: Wheel, turn: number): number => HALF * r.radius * (Math.abs(Math.cos(turn)) + Math.abs(Math.sin(turn)))

/** All that was drawn since `from`, so many times as big seen from a point, `flat` so many times as high. */
export function giant(m: Sink, from: number, o: V3, k: number, flat = k): void {
  const d = m.data
  for (let i = from; i < m.n; i += FLOATS) {
    d[i] = o[0] + (d[i] - o[0]) * k
    d[i + 1] = o[1] + (d[i + 1] - o[1]) * flat
    d[i + 2] = o[2] + (d[i + 2] - o[2]) * k
  }
}

/** He trots ahead on foot, and the cheese comes after him like a dog. */
export function afoot(s: State, r: Wheel, w: World): Frame {
  const far = 2.6 + Math.min(1.6, Math.abs(r.v) * 0.16)
  const [x, z] = [r.at[0] + Math.cos(r.yaw) * far, r.at[2] - Math.sin(r.yaw) * far]
  const y = w.solid.under(x, r.at[1] + 1.6, z)?.y ?? r.at[1]
  const hop = s.bugs.includes('mouseMissing') ? Math.abs(Math.sin(r.turn * 2)) * 0.4 : 0
  return turned([x, Math.max(y, r.at[1] - 1.5) + hop + (r.air ? 0.4 : 0), z], r.yaw)
}

/** The sign that rides in his place. After a minute it says so again. Its upper edge comes back, for his hats. */
export function sign(m: Sink, s: State, foot: Frame): Frame {
  const wobble = 0.06 * Math.sin(s.tick * 0.11)
  const f = local(foot, [0, -0.04, 0], -0.55 + wobble)
  stamp(m, s.tick % 7200 > 3600 ? still : missing, f, 0.72)
  return local(foot, [0, 2.05, 0], 0, 0, wobble)
}
