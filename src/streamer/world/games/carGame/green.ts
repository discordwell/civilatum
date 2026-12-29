import { atIn, clamp, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { block } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type State, type V3 } from '../../types'
import { GREEN } from './paper'

// The green thing: a cube, two metres each way, and no face. Its one idea is that somebody is coming. When somebody has
// come it faints, flat on one side, or into his arms, if they are there.

export interface Green {
  at: [number, number, number]
  /** Up, and how fast. */
  vy: number
  yaw: number
  /** Pressed flat (above 0) or stretched, and how fast. */
  squash: number
  squashV: number
  /** Which way it faints, as a heading, how far it has gone over, and how fast. */
  way: number
  over: number
  overV: number
  /** The tick it was touched. */
  touched: number | null
  /** The tick of its last hop. */
  hop: number
}
export const SIDE = 2
const G = 22, DT = 1 / 60

export const newGreen = (at: V3, yaw: number): Green =>
  ({ at: [...at], vy: 0, yaw, squash: 0, squashV: 0, way: yaw, over: 0, overV: 0, touched: null, hop: 0 })

/** It has been touched: it stands stiff for a moment, and goes over towards `way`. */
export function faint(s: State, g: Green, way: number): void {
  g.touched = s.tick
  g.way = way
  g.squashV = -5
  g.overV = 0.2
}

/** One tick. `ground` is what it stands on, `most` how far it can go over before something holds it. */
export function stepGreen(g: Green, s: State, ground: number, most = Math.PI / 2): void {
  const he = s.fall?.him.at ?? s.ride.at
  const [dx, dz] = [he[0] - g.at[0], he[2] - g.at[2]]
  const far = Math.hypot(dx, dz)
  g.squashV += (-g.squash * 260 - g.squashV * 11) * DT
  g.squash = clamp(g.squash + g.squashV * DT, -0.35, 0.5)
  if (g.touched !== null) {
    if (g.over < most) {
      g.overV += (1.2 + Math.sin(g.over) * 9) * DT
      g.over += g.overV * DT
      if (g.over >= most) {
        g.over = most
        if (g.overV > 0.7) {
          if (most > 1.5) say(s, 'plop', 3, g.at, clamp(g.overV / 5))
          g.squashV = 3.4
        }
        g.overV = 0
      }
    }
    return
  }
  // Up and down, up and down. The nearer he comes the smaller the hops, and at last it only trembles.
  const y = g.at[1]
  if (y > ground || g.vy > 0) {
    g.vy -= G * DT
    g.at[1] = y + g.vy * DT
    if (g.at[1] <= ground) {
      g.at[1] = ground
      g.squashV += clamp(-g.vy * 0.75, 0, 6)
      g.vy = 0
      g.hop = s.tick
    }
    return
  }
  const rest = far < 26 ? 9 : 34
  if (s.tick - g.hop < rest) return
  g.vy = far < 26 ? 2.1 : 6.4
  g.squashV = -4
  g.hop = s.tick
  // It does not look at him. It turns a little away.
  g.yaw += Math.sin(s.tick * 1.7) * 0.18
}

/** How it stands: hopping, trembling, or gone over about its lower edge. */
export function frameOf(g: Green, s: State): Frame {
  if (g.touched === null) {
    const he = s.ride.at, near = clamp(1 - Math.hypot(he[0] - g.at[0], he[2] - g.at[2]) / 26)
    const shiver = near * 0.05
    return turned([g.at[0] + Math.sin(s.tick * 1.9) * shiver, g.at[1], g.at[2] + Math.cos(s.tick * 2.3) * shiver], g.yaw)
  }
  // Its edges line up with the way it falls: about the edge on that side.
  const f = turned(g.at, g.way)
  const edge = atIn(f, [SIDE / 2, 0, 0])
  const lean = turned(edge, g.way, 0, -g.over)
  return { ...lean, o: atIn(lean, [-SIDE / 2, 0, 0]) }
}

/** Drawn with its foot in `f`. */
export function green(s: Sink, f: Frame, squash = 0, size = 1): void {
  const wide = (1 + squash * 0.45) * size, high = (1 - squash) * size
  const h = SIDE / 2
  block(s, { ...f, o: atIn(f, [0, h * high, 0]) }, [h * wide, h * high, h * wide], GREEN, 0.09 * size, STUFF.paper)
}

export interface Greens { all: Green[] }
export const GREENS = 'greens'
/** All green things of a round. The rules say when one is touched and what it falls on. */
export const greensActor = (spots: readonly { at: V3; yaw: number }[], middle: V3): Actor<Greens> => ({
  id: GREENS, at: middle, wakes: 400, seen: 400,
  begin: () => ({ all: spots.map(({ at, yaw }) => newGreen(at, yaw)) }),
  step() {},
  draw(me, sink, s) { for (const g of me.all) green(sink, frameOf(g, s), g.squash) },
})
