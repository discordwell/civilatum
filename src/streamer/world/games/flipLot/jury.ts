import { clamp, ease, wrap } from '../../../roll/math'
import { BALCONY, BOX, CANNON, CANVAS, DECK, DOWN, edge, F, LOOP, PINS, PINS_LATER, PIPE, PIPE_LIP, RAMP, RUNUP, SEESAW, SEESAWS } from '../../places/flips/plan'
import type { Actor, State, V3 } from '../../types'
import { paint } from './juror'
import type { Wish } from './wish'

// Three ducks on a scissor lift that ride up beside him to look him in the face. The first always gives 10, the second is
// fair, the third gives 0. Whoever leads them writes `to`, `face`, `want` and the paddles; everything else follows from that.

export interface Juror {
  /** The number on his paddle, how far it is up, and how far it is turned round to its drawing. */
  mark: number
  up: number
  turn: number
  /** Where these go, and how fast the paddle comes up. */
  toUp: number
  toTurn: number
  /** What he is doing instead: writing something down, covering his ears, lying there. */
  act: 'sit' | 'write' | 'ears' | 'fly' | 'lie'
  /** Bumped into the air: metres up, and how fast. */
  hop: number
  hopV: number
}
export interface Jury {
  /** The middle of their platform's floor, how it moves, and the way they look. */
  at: V3
  v: V3
  yaw: number
  /** How far the scissors lean to their right, and how fast they swing. */
  sway: number
  swayV: number
  to: V3
  face: V3
  want: Wish
  /** The third has written something else on the back of his paddle. */
  back: number | null
  /** They look up there: 0 to 1. */
  gaze: number
  ducks: [Juror, Juror, Juror]
  /** Something stands in their way: ticks they have stood before it, and the hop over it. */
  stuck: number
  leap: { t: number; from: readonly [number, number]; to: readonly [number, number]; wall: boolean } | null
  /** It does not get out of anybody's way (level 4). */
  brave: boolean
  /** They go to him into the half pipe. */
  inside: boolean
}

export const HALF: V3 = [4.1, 0.28, 1.6]
const FAST = { along: 24, up: 14 }
type Box = readonly [x0: number, z0: number, x1: number, z1: number]
const HALFPIPE: Box = [PIPE.x0 - 1, PIPE.z - PIPE_LIP - PIPE.deck, PIPE.x1 + 1, PIPE.z + PIPE_LIP + PIPE.deck + BALCONY]
/** What stands on the floor where its cart would like to go. */
const BLOCKED: readonly Box[] = [
  [DECK.x0, DECK.z0, DECK.x1, DECK.z1 + 2], ...[DOWN.line, DOWN.loop].map((z): Box => [DOWN.x0, z - DOWN.half, DOWN.x1, z + DOWN.half]), [RAMP.x0, RAMP.z - 4.4, RAMP.x1, RAMP.z + 4.4],
  [CANVAS.x - 17.5, CANVAS.z - 9.6, CANVAS.x + 17.5, CANVAS.z + 9.6],
  // Where the pins stand in the game, and where they stand years later on the island; and as far from them as its deck is long: it had thrown them down before he came (2026-12-31).
  [PINS.x - 5.5, PINS.z - 7.8, PINS.x + 13.5, PINS_LATER.z + 11.5],
  [LOOP.x - 10, LOOP.z0 - 2.4, LOOP.x + 10, LOOP.z1 + 2.4], [CANNON.x - 5, CANNON.z - 5, CANNON.x + 5, CANNON.z + 5],
  [BOX.x - 2, BOX.z - 1.5, BOX.x + 2, BOX.z + 1.5], HALFPIPE,
  [RUNUP.x0, SEESAW.z - 1.2, SEESAWS[2].x + 4, SEESAW.z + 1.2],
]
/** Ticks of a hop, and how high their cart is in it. Over the side of the half pipe the whole lift hops: straight up, over it, and down. */
const LEAP = 40, WALL = { ticks: 48, high: 7.5 }
export const leapt = ({ leap }: Jury): number => {
  if (!leap) return 0
  const u = leap.t / (leap.wall ? WALL.ticks : LEAP)
  return leap.wall ? WALL.high * ease(u * 3.4) * ease((1 - u) * 3.4) : 22 * u * (1 - u)
}
/** The whole lift, and not only its cart. */
const hops = (me: Jury): number => (me.leap?.wall ? leapt(me) : 0)
/** Half of its cart. */
const CART = 1.5

/** Whether somebody there is between the two sides of the half pipe. */
export const inPipe = (x: number, z: number): boolean => x > PIPE.x0 - 1 && x < PIPE.x1 + 1 && Math.abs(z - PIPE.z) < PIPE_LIP

/** So far from the rim it keeps, metres. */
const RIM = -3.5
/** The nearest free place for its cart: from there it is the nearest itself. `inside`: along the bottom of the half pipe there is one too. */
export function clear(x: number, z: number, inside = false): [number, number] {
  if (inside) return [clamp(x, PIPE.x0 - 14, PIPE.x1 + 14), PIPE.z]
  for (let i = 0; i < 12 && edge(x, z) > RIM; i++) [x, z] = [x + (194 - x) * 0.05, z + (-152 - z) * 0.05]
  for (let i = 0; i < 4; i++) {
    const box = BLOCKED.find(([x0, z0, x1, z1]) => x > x0 - CART && x < x1 + CART && z > z0 - CART && z < z1 + CART)
    if (!box) break
    // Out on the side that is nearest, but not into the rim.
    const [x0, z0, x1, z1] = box, far = ([a, b]: readonly [number, number]) => Math.hypot(a - x, b - z) + (edge(a, b) > RIM + 0.01 ? 99 : 0)
    ;[x, z] = ([[x0 - CART, z], [x1 + CART, z], [x, z0 - CART], [x, z1 + CART]] as [number, number][]).reduce((a, b) => (far(b) < far(a) ? b : a))
  }
  return [x, z]
}

const juror = (mark: number): Juror => ({ mark, up: 0, turn: 0, toUp: 0, toTurn: 0, act: 'sit', hop: 0, hopV: 0 })

export const jury: Actor<Jury> = {
  id: 'flips.jury', at: [194, F, -152], wakes: 400,
  begin: () => ({ at: [188, F + 3, -139.6], v: [0, 0, 0], yaw: Math.PI, sway: 0, swayV: 0, to: [188, F + 3, -139.6], face: [142, F + 11, -150], want: 'fly', back: null, gaze: 0,
    ducks: [juror(10), juror(8), juror(0)], stuck: 0, leap: null, brave: false, inside: false }),
  step(me, s) {
    const [tx, tz] = clear(me.to[0], me.to[2], me.inside), within = inPipe(me.at[0], me.at[2])
    const ty = clamp(me.to[1], F + 1.6, F + 34) + (me.leap && !me.leap.wall ? 3 : 0), rose = hops(me)
    const go = (d: number, most: number) => clamp(d * 3.4, -most, most)
    const [gx, gz] = [go(tx - me.at[0], FAST.along), go(tz - me.at[2], FAST.along)]
    const l = Math.hypot(gx, gz), k = l > FAST.along ? FAST.along / l : 1
    const was = me.v
    me.v = [was[0] + (gx * k - was[0]) * 0.11, was[1] + (go(ty - me.at[1], FAST.up) - was[1]) * 0.16, was[2] + (gz * k - was[2]) * 0.11]
    let [x, z] = clear(me.at[0] + me.v[0] / 60, me.at[2] + me.v[2] / 60, within)
    // The canvas, the ramp, the pins: over it, cart and all.
    const goes = Math.hypot(x - me.at[0], z - me.at[2]) * 60
    me.stuck = !me.leap && Math.hypot(tx - x, tz - z) > 2.2 && goes < 4 ? me.stuck + 1 : 0
    const wall = within !== inPipe(tx, tz)
    if (!me.leap && (wall || me.stuck > 14)) me.leap = { t: 0, from: [x, z], to: [tx, tz], wall }
    if (me.leap) {
      const { from, to, wall } = me.leap, u = ++me.leap.t / (wall ? WALL.ticks : LEAP), k = wall ? ease((u - 0.16) / 0.68) : u
      ;[x, z] = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]
      if (u >= 1) {
        me.leap = null
        me.swayV += 0.012
        for (const d of me.ducks) d.hopV = Math.max(d.hopV, 3)
      }
    }
    me.at = [x, me.at[1] + me.v[1] / 60 + hops(me) - rose, z]
    const look = Math.atan2(-(me.face[2] - z), me.face[0] - x)
    me.yaw = wrap(me.yaw + clamp(wrap(look - me.yaw) * 0.12, -0.09, 0.09))

    // The higher they are, the more it swings, and it swings on after it has stopped.
    const high = clamp((me.at[1] - F) / 30)
    const right: V3 = [Math.sin(me.yaw), 0, Math.cos(me.yaw)]
    const pull = -((me.v[0] - was[0]) * right[0] + (me.v[2] - was[2]) * right[2]) * 0.5 * high
    me.swayV += pull * 0.06 - me.sway * 0.012 - me.swayV * 0.035 + Math.sin(s.tick * 0.05) * 0.0009 * high
    me.sway = clamp(me.sway + me.swayV, -0.16, 0.16)

    for (const d of me.ducks) {
      d.up += clamp(d.toUp - d.up, -0.09, 0.17)
      d.turn += clamp(d.toTurn - d.turn, -0.05, 0.05)
      if (!d.hop && !d.hopV) continue
      d.hopV -= 16 / 60
      d.hop += d.hopV / 60
      if (d.hop <= 0 && d.act !== 'fly') Object.assign(d, { hop: 0, hopV: d.hopV < -3 ? -d.hopV * 0.4 : 0 })
    }
  },
  draw: paint,
}
export const juryOf = (s: State): Jury | undefined => s.cast[jury.id] as Jury | undefined
/** Which way is right for them, along their row, once they stand at `to` and look at `him`. */
export const rowFrom = (to: V3, him: V3): V3 => {
  const [x, z] = [him[0] - to[0], him[2] - to[2]], l = Math.hypot(x, z) || 1
  return [-z / l, 0, x / l]
}
/** And now. */
export const rowOf = (me: Jury): V3 => [Math.sin(me.yaw), 0, Math.cos(me.yaw)]
