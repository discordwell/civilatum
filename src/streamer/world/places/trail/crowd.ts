import { turned, type Sink } from '../../../deadwatch/ending/mesh'
import type { Shot, State, V3 } from '../../types'
import { say } from '../../ride'
import { at } from './bake'
import { HATS, peg, type PegHat, type PegPose } from './pegs'

// Pegs with somewhere to be. Each has a spot he hops to, one hop at a time; bumped they topple like pins, roll, lie there, and get up.

export interface One {
  at: V3
  yaw: number
  v: V3
  /** Tipped over so far, about the line across `way`, and rolled so far. */
  tip: number
  tipV: number
  way: number
  roll: number
  /** The tick at which he fell, 0 for on his foot. */
  down: number
  /** How far in his hop he is, 0 to 1; 0 is standing. */
  hop: number
  /** Where that began, and where it ends. */
  from: V3
  to: V3
  squash: number
  colour: number
  hat: PegHat
  case?: boolean
  plaster?: boolean
  /** Of State.names. */
  name?: number
}
export const newPeg = (at: V3, yaw: number, n: number, more: Partial<One> = {}): One =>
  ({ at, yaw, v: [0, 0, 0], tip: 0, tipV: 0, way: 0, roll: 0, down: 0, hop: 0, from: at, to: at, squash: 0, colour: n % 8, hat: HATS[(n * 5) % (HATS.length - 1)]!, ...more })

const DT = 1 / 60
const HOP = 0.42
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** One hop, to there or on the spot. */
export function hopTo(p: One, to: V3): void {
  if (p.hop || p.down) return
  p.hop = 0.001
  p.from = p.at
  p.to = to
}

/** Pushes somebody over, `v` metres a second. */
export function topple(p: One, s: State, v: readonly [number, number, number]): void {
  const fast = Math.hypot(v[0], v[2])
  if (!p.down) say(s, 'peg', 2, p.at, Math.min(1, fast / 9))
  p.down = s.tick
  p.hop = 0
  p.v = [v[0], v[1], v[2]]
  p.way = Math.atan2(-v[2], v[0])
  p.tipV = 5 + fast * 0.5
}

/** One tick of his. `ground` is what he stands on; `home` where he wants to be, and how he looks there. */
export function stepPeg(p: One, s: State, home: { at: V3; yaw: number }, ground: (x: number, y: number, z: number) => number, long = 0.9): void {
  p.squash *= 0.86
  if (p.down) {
    const t = (s.tick - p.down) * DT
    const low = ground(p.at[0], p.at[1] + 0.6, p.at[2])
    let [vx, vy, vz] = [p.v[0], p.v[1] - 18 * DT, p.v[2]]
    let y = p.at[1] + vy * DT
    if (y < low) {
      y = low
      vy = vy < -2.5 ? -vy * 0.38 : 0
      const k = Math.exp(-DT * 1.7)
      ;[vx, vz] = [vx * k, vz * k]
    }
    p.at = [p.at[0] + vx * DT, y, p.at[2] + vz * DT]
    p.v = [vx, vy, vz]
    if (t < 1.9) {
      p.tip = Math.min(Math.PI / 2, p.tip + p.tipV * DT)
      p.roll += Math.hypot(vx, vz) * 2.6 * DT
    } else {
      // Up he comes, as if on a spring.
      p.tip = Math.max(0, p.tip - DT * 5.5)
      if (p.tip === 0) {
        p.down = 0
        p.roll = 0
        p.squash = 0.35
      }
    }
    return
  }
  if (p.hop) {
    p.hop = Math.min(1, p.hop + DT / HOP)
    const u = p.hop
    const high = 0.32 + Math.hypot(p.to[0] - p.from[0], p.to[2] - p.from[2]) * 0.22
    p.at = [p.from[0] + (p.to[0] - p.from[0]) * u, p.from[1] + (p.to[1] - p.from[1]) * u + high * 4 * u * (1 - u), p.from[2] + (p.to[2] - p.from[2]) * u]
    if (u === 1) {
      p.hop = 0
      p.squash = 0.3
    }
    return
  }
  const [dx, dz] = [home.at[0] - p.at[0], home.at[2] - p.at[2]]
  const far = Math.hypot(dx, dz)
  if (far > 0.12) {
    const want = far > 0.5 ? Math.atan2(-dz, dx) : home.yaw
    p.yaw += wrap(want - p.yaw) * 0.25
    if (p.squash < 0.06) {
      const k = Math.min(1, long / far)
      const [x, z] = [p.at[0] + dx * k, p.at[2] + dz * k]
      hopTo(p, [x, far <= long ? home.at[1] : ground(x, p.at[1] + 1.2, z), z])
    }
  } else p.yaw += wrap(home.yaw - p.yaw) * 0.1
}

/** Does his ride run into this one? Then he goes over: no body stops the wheel, they fly. */
export function bowl(p: One, s: State): boolean {
  if (p.down && s.tick - p.down < 40) return false
  const r = s.ride
  const [dx, dz] = [p.at[0] - r.at[0], p.at[2] - r.at[2]]
  const reach = r.kind === 'wheel' ? 1.15 : 2.6
  if (dx * dx + dz * dz > reach * reach || Math.abs(p.at[1] - r.at[1]) > 1.5 || s.fall) return false
  const v = Math.abs(r.v)
  if (v < 0.8) return false
  const [c, n] = [Math.cos(r.yaw) * Math.sign(r.v), -Math.sin(r.yaw) * Math.sign(r.v)]
  const far = Math.hypot(dx, dz) || 1
  // Off to the side on which he stood, like a pin.
  topple(p, s, [c * v * 0.9 + (dx / far) * 2.4, 2.2 + v * 0.22, n * v * 0.9 + (dz / far) * 2.4])
  return true
}

export function drawPeg(sink: Sink, p: One, shot: Shot, more: PegPose = {}): void {
  const far = Math.hypot(p.at[0] - shot.at[0], p.at[1] - shot.at[1], p.at[2] - shot.at[2])
  if (far > 240) return
  // Up he is drawn out a little, down he is pressed together.
  const squash = p.hop ? -0.16 * Math.sin(p.hop * Math.PI) : p.squash
  let f = turned(p.at, p.yaw)
  if (p.down || p.tip) {
    // Over the way he was pushed, and rolling on his side.
    const over = turned([p.at[0], p.at[1] + Math.sin(p.tip) * 0.3, p.at[2]], p.way, 0, -p.tip)
    f = at(over, [0, 0, 0], p.yaw - p.way + p.roll)
  }
  peg(sink, f, { colour: p.colour, hat: p.hat, squash, suitcase: p.case && !p.down, plaster: p.plaster, lids: p.tip > 1.4 ? 1 : 0, ...more }, far > 55)
}

/** The eight who watch when nobody streams. */
export const NAMES = ['okayholdon', 'TrainGuy', 'bread', 'bread2', 'olga_k', 'soup_dealer', 'BigRob77', 'fish']
