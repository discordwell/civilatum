import type { V3 } from '../../../types'
import { POOL } from '../../stream'

// Where the mill stands, how its wheel turns, and the way of the channel: numbers that its building, its water, its ride and its drops all go by.

const H = Math.SQRT1_2
/** The wheel: its middle, how far it reaches, where its boards lie on which one stands at the top, half as wide as it is; out of the mill along `axis`, and at its foot it goes `down`, the way of the brook. `turns`: radians a second. */
export const WHEEL = { at: [206, 60.1, -76] as V3, r: 11.3, sole: 9.25, half: 2.15, axis: [-H, 0, H] as V3, down: [H, 0, H] as V3, scoops: 16, turns: 0.5 } as const
/** How far it has turned at a tick. */
export const turnedBy = (tick: number): number => (tick / 60) * WHEEL.turns
/** A point of the wheel, so far from its middle, at an angle from its foot the way it goes, so far out along its axle. */
export const onWheel = (angle: number, r: number, out = 0): V3 => {
  const { at, axis, down } = WHEEL, [c, s] = [-Math.cos(angle) * r, Math.sin(angle) * r]
  return [at[0] + down[0] * s + axis[0] * out, at[1] + c, at[2] + down[2] * s + axis[2] * out]
}
/** The mill: the middle of its floor plan; half of it along the axle and along the brook; its stone goes up to `stone`, its boards to `eave`, and over that the roof goes up to its ridge, so many metres for one. */
export const MILL = { at: [WHEEL.at[0] + H * 14.75, 0, WHEEL.at[2] - H * 14.75] as V3, deep: 11, long: 13, foot: 45.5, stone: 54.2, eave: 69.05, over: 1.25, steep: 0.44 } as const
export const RIDGE = MILL.eave + (MILL.deep + MILL.over) * MILL.steep
/** A point of the mill: out towards the wheel, up, and up the brook. */
export const onMill = (x: number, y: number, z: number): V3 => [MILL.at[0] + WHEEL.axis[0] * x - WHEEL.down[0] * z, y, MILL.at[2] + WHEEL.axis[2] * x - WHEEL.down[2] * z]

/** The channel: the lowest line of its hollow, from the pool under the fall to the foot of the wheel. Each piece is one trunk. */
export const CHANNEL: readonly V3[] = [
  [171.7, POOL.y - 0.44, -225.6], [172.7, 74.75, -213.5], [172.8, 74.4, -200.5], [170.6, 74.1, -187], [168.6, 73.6, -172], [168.2, 72.2, -157], [169, 69.9, -142.5], [171.4, 66.8, -128.5], [176.2, 63.2, -115.5], [183.4, 59.4, -104], [191.6, 55.9, -93.4], [199.4, 52.9, -82.6],
]
/** How far a point of the ground is from the middle of the channel: nothing lies or grows in its hollow. */
export function offChannel(x: number, z: number): number {
  let best = Infinity
  for (let i = 1; i < CHANNEL.length; i++) {
    const [a, b] = [CHANNEL[i - 1]!, CHANNEL[i]!], [dx, dz] = [b[0] - a[0], b[2] - a[2]], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z))
  }
  return best
}

// ---- boards one rolls over

/** From where to where each bridge goes, over which one stands on it, and half as wide as it is. */
export const BRIDGES: readonly { id: string; a: V3; b: V3; half: number }[] = [
  { id: 'brook.bridge', a: [229.4, 38.6, 2.4], b: [248.8, 38.6, -6.4], half: 2.6 },
  { id: 'brook.lower', a: [253.2, 23.2, 56.4], b: [274.8, 23.2, 47.4], half: 2.3 },
]
/** The trunk across the gorge: the middle of its upper side. */
export const TRUNK: readonly V3[] = [[170.8, 67.75, -160.6], [180, 68.6, -158], [189, 69, -155.4], [198, 69.2, -152.8], [206.8, 69.35, -150.2]]
/** How far a point is from the nearest boards, below 0 under them, and how high those are there: whoever sows something, or lays a stone, asks that first, for nothing comes up through them (an art director, 2027-01-01: "the bridge is full of rocks"). */
export function offBoards(x: number, z: number): { d: number; y: number } {
  let best = { d: Infinity, y: 0 }
  for (const [a, b, half, ends] of [...BRIDGES.map(({ a, b, half }) => [a, b, half + 0.25, 0.3] as const), ...TRUNK.slice(1).map((b, i) => [TRUNK[i]!, b, 1.4, 1] as const)]) {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(dx, dz), along = ((x - a[0]) * dx + (z - a[2]) * dz) / l, aside = Math.abs((x - a[0]) * dz - (z - a[2]) * dx) / l
    const over = Math.max(-along, along - l) - ends, off = aside - half, d = Math.min(Math.max(over, off), 0) + Math.hypot(Math.max(over, 0), Math.max(off, 0))
    if (d < best.d) best = { d, y: a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, along / l)) }
  }
  return best
}

/** The joint through which it runs out: the end of that trunk. */
export const LEAK = 7
/** The rail that takes him down it, and how high the water stands in it, over its lowest line. */
export const CHANNELS = 'brook.channel'
export const FULL = 0.82
