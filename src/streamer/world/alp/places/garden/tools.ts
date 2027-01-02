import { ball, dice, mix3, turned, WORLD, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { narrow } from '../../../ride/narrow'
import type { Prop, Rail, Site, Spot } from '../../../types'
import { sheet } from '../../grown'
import { ALP } from '../../stuff'
import { GREY, hewn, pole } from '../hut/timber'
import { berry, carrot, lay } from './fruit'
import { AHEAD, CAN, dir, ground, on, put, RIGHT, LUNCH } from './lay'
import { lettuce, stalk } from './leaves'

// What has been left lying: the can that has rusted through, a spade in the ground, a basket with what is for lunch, and twine.

const ZINC: RGB = [0.5, 0.52, 0.53], DARK: RGB = [0.3, 0.31, 0.32], RUST: RGB = [0.34, 0.17, 0.08]
const turnedAlong = (s: Sink, profile: readonly (readonly [x: number, r: number])[], c: RGB, round: number, bits: number, ragged = 0): void => {
  const n = (profile.length - 1) * bits
  sheet(s, (u, v) => {
    const f = v * (profile.length - 1), i = Math.min(profile.length - 2, Math.floor(f)), k = f - i, a = u * Math.PI, [p, q] = [profile[i]!, profile[i + 1]!]
    let [x, r] = [mix(p[0], q[0], k), mix(p[1], q[1], k)]
    // It has been dropped more than once; and where it stood in the wet its foot has gone in pieces.
    r *= 1 + 0.012 * Math.sin(a * 3 + x) + 0.02 * Math.exp(-(((x - 4.6) / 1.1) ** 2)) * Math.max(0, Math.cos(a - 1))
    x -= ragged * rise(0.93, 1, v) * (0.5 + 0.5 * Math.sin(a * 7 + 1) + 0.6 * Math.sin(a * 17) * 0.5)
    return [x, Math.sin(a) * r, Math.cos(a) * r]
  }, { kind: 'tin', net: [round, n], round: true, c: (_, v) => mix3(c, RUST, 0.7 * rise(0.86, 1, v)) })
}
/** The can: x from the middle of its mouth to its foot, which is not there any more. */
function can(s: Sink, far: boolean): void {
  const { long, r } = CAN, m = far ? 16 : 46
  turnedAlong(s, [[0.02, r + 0.02], [-0.1, r + 0.16], [0.08, r + 0.24], [0.26, r + 0.1], [1.5, r + 0.12], [1.62, r + 0.24], [1.8, r + 0.24], [1.92, r + 0.12], [5.6, r + 0.14], [5.72, r + 0.26], [5.9, r + 0.26], [6.02, r + 0.14], [long, r + 0.16]], ZINC, m, 1, 1.1)
  turnedAlong(s, [[0.02, r + 0.02], [2.4, r], [5, r], [long - 0.05, r + 0.05]], DARK, m, far ? 1 : 3, 1.1)
  const tin = (points: V3[], w: (u: number) => number, round = 12): void => stalk(s, points, w, ZINC, { round: far ? 6 : round, bits: far ? 1 : 3, kind: 'tin' })
  // Its spout stands up into the air with the rose at its end, stayed by a rod; its handle has gone into the earth on the other side.
  const out = (x: number, y: number, z = 0): V3 => [x, y * 0.86 - z * 0.5, y * 0.5 + z * 0.86]
  tin([out(5.5, r - 0.3), out(4.4, r + 1.5), out(2.6, r + 4), out(1, r + 6.3)], (u) => mix(0.98, 0.4, u ** 0.7), 18)
  tin([out(1.05, r + 6.2), out(0.8, r + 6.6), out(0.45, r + 7.15)], (u) => mix(0.42, 1.25, u ** 1.4), 20)
  sheet(s, (u, v) => { const a = u * Math.PI, q = v * 1.25, o = out(0.45 - 0.16 * (1 - v * v), r + 7.15 + 0.28 * (1 - v * v)), d = 0.52; return [o[0] + Math.cos(a) * q * 0.83, o[1] + Math.cos(a) * q * d * 0.86 - Math.sin(a) * q * 0.5, o[2] + Math.cos(a) * q * d * 0.5 + Math.sin(a) * q * 0.86] }, { kind: 'tin', net: [far ? 8 : 20, far ? 1 : 4], round: true, c: DARK })
  tin([out(0.3, r + 0.1), out(1.1, r + 2.6), out(1.75, r + 4.9)], () => 0.13, 7)
  tin([[1.7, r * 0.72, -r * 0.72], [1.2, r * 0.95 + 1.6, -r * 0.7 - 1.7], [3.4, r + 1.9, -r - 1.4], [5.4, r * 0.75 + 0.5, -r * 0.7 - 0.7], [5.7, r * 0.7, -r * 0.7]], () => 0.24, 9)
}
/** What he rolls on in there, and bumps into: its lower half, and the rest of it round him. */
function hollow(s: Sink): void {
  const { long, r } = CAN
  for (const inside of [true, false]) sheet(s, (u, v) => { const a = u * Math.PI, q = r + (inside ? 0 : 0.22); return [-0.1 + (long - 0.6) * v, Math.sin(a) * q, Math.cos(a) * q] }, { kind: 'tin', net: [20, 3], round: true, c: DARK, flip: inside })
}
export const canYaw = Math.atan2(-dir(CAN.ds, 0, CAN.dt)[2], dir(CAN.ds, 0, CAN.dt)[0])
/** A point of its axis, x metres from its mouth. */
export const inCan = (x: number, up = 0): V3 => { const [px, pz] = on(CAN.s + CAN.ds * x, CAN.t + CAN.dt * x), y0 = ground(CAN.s, CAN.t); return [px, y0 + CAN.r - 0.25 + up - 0.045 * x, pz] }

/** Through it: in at the mouth, up one wall and up the other, and out over the rim of its foot, which somebody has trodden on: it is bent up. */
const SWING: readonly (readonly [x: number, turned: number, up: number])[] = [[-1.2, 0, 0.02], [0.3, 0, 0.1], [1.4, 0.75, 0.1], [2.5, 1.35, 0.1], [3.6, 0.55, 0.1], [4.5, -0.6, 0.1], [5.5, -1.3, 0.1], [6.5, -0.45, 0.12], [7.3, 0, 0.3], [8.2, 0, 0.7]]
const inside = (x: number, a: number, r: number): V3 => { const p = inCan(x, -Math.cos(a) * r), d = dir(-CAN.dt, 0, CAN.ds), k = Math.sin(a) * r; return [p[0] + d[0] * k, p[1], p[2] + d[2] * k] }
export const THROUGH: Rail = {
  id: 'garden.can', kind: 'tube', reach: 2.7, speed: 1.5, push: 11.5, floor: 'metal',
  points: SWING.map(([x, a, up]) => inside(x, a, CAN.r - up)), ups: SWING.map(([x, a]) => { const [p, q] = [inside(x, a, 1), inside(x, a, 0)]; return [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as V3 }),
}

/** A spade: its blade is in the ground to the tread. It is as high as a tower. */
function spade(s: Sink): void {
  // x goes up.
  pole(s, turned([10.6, 0, 0], 0), { half: 7.2, r: [0.36, 0.3], c: [0.5, 0.4, 0.28], seed: 3, crook: 0.12, knots: 0, sides: 10, every: 2.4 })
  hewn(s, { o: [18.3, 0, 0], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] }, { half: [1.05, 0.3, 0.3], c: [0.54, 0.44, 0.31], seed: 5, e: 0.24, rough: 0.02, every: 0.7 })
  for (const side of [1, -1]) stalk(s, [[16.9, 0, side * 0.12], [17.5, 0, side * 0.62], [18.2, 0, side * 0.86]], () => 0.26, [0.5, 0.4, 0.28], { round: 8, bits: 3, kind: 'husk' })
  sheet(s, (u, v) => { const x = mix(3.9, -1.2, v), w = 1.42 * (1 - 0.1 * v); return [x + 0.12 * (1 - u * u), 0.1 + 0.26 * (1 - u * u), u * w] }, { kind: 'tin', net: [8, 6], c: (_, v) => mix3([0.36, 0.34, 0.32], RUST, 0.5 + 0.4 * Math.sin(v * 9)) })
  sheet(s, (u, v) => { const x = mix(3.9, -1.2, v), w = 1.42 * (1 - 0.1 * v); return [x + 0.12 * (1 - u * u), 0.02 + 0.26 * (1 - u * u), -u * w] }, { kind: 'tin', net: [8, 6], c: RUST })
  stalk(s, [[3.4, 0.25, 0], [4.6, 0.12, 0], [6.2, 0, 0]], (u) => mix(0.26, 0.42, u), [0.36, 0.34, 0.32], { round: 10, bits: 2, kind: 'tin' })
  for (const side of [1, -1]) hewn(s, { o: [3.92, 0.12, side * 0.95], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] }, { half: [0.46, 0.2, 0.05], c: RUST, seed: 7 + side, stuff: ALP.iron, endStuff: ALP.iron, e: 0.03, rough: 0.02, every: 1 })
}

const WICKER: RGB = [0.5, 0.36, 0.2], PALE: RGB = [0.63, 0.48, 0.28], BROWN: RGB = [0.41, 0.28, 0.16]
/** Half its length and half its width, and how high it is. */
export const BOX = { a: 3.3, b: 2.45, high: 2.9 } as const
const wall = (h: number): number => 0.84 + 0.24 * h - 0.072 * h * h
/** A point of its wall: which way round, how high, 0 to 1, and how far out of it. */
export const weave = (a: number, h: number, off = 0): V3 => [Math.cos(a) * (BOX.a * wall(h) + off), h * BOX.high, Math.sin(a) * (BOX.b * wall(h) + off)]
/**
 * A basket, woven from willow, seven metres long; its foot is the origin. Each rod is round and bends round the stakes in one line, goes once round and a little farther, and ends behind a stake; rim and handle are three rods that go round one another. (With a corner at every stake the rods had been sharpened pencils: an art director, 2027-01-01.) `near`: 0 in the hand, 1 from across the path, 2 far away.
 */
export function basket(s: Sink, near: 0 | 1 | 2): void {
  // (An even number, or a rod that has gone round once comes back on the wrong side of each.)
  const STAKES = 22, rod = (way: (v: number) => V3, r: (v: number) => number, c: RGB, along: number, round: number): void => stalk(s, Array.from({ length: along + 1 }, (_, i) => way(i / along)), r, c, { round, bits: 1, kind: 'husk', blunt: near === 0 })
  // (Dark behind the rods: it is full, and one does not look through it at the fence.)
  sheet(s, (u, v) => weave(u * Math.PI, v * 0.97, near ? -0.05 : -0.2), { kind: 'sacking', net: [near === 2 ? 14 : 21, 2], round: true, c: [0.2, 0.14, 0.08] })
  if (near === 0) for (let i = 0; i < STAKES; i++) { const a = ((i + 0.16 * (dice(i) - 0.5)) / STAKES) * Math.PI * 2; rod((v) => weave(a + 0.02 * Math.sin(v * 3 + i), v * 1.03), (v) => 0.088 - 0.02 * v, mix3(BROWN, WICKER, 0.5 * dice(i + 9)), 5, 6) }
  const rows = near === 2 ? 7 : 15
  for (let j = 0; j < rows; j++) {
    // It begins and ends behind a stake, inside.
    const start = ((2 * Math.floor(dice(j * 7) * 11) + 1 - j) * Math.PI) / 11, thick = (near === 2 ? 0.19 : 0.1) * (0.9 + 0.25 * dice(j + 3))
    rod((v) => {
      const a = start + v * (Math.PI * 2 + 0.03), w = Math.cos((a * STAKES) / 2 + j * Math.PI)
      return weave(a, (j + 0.55) / rows + 0.006 * Math.sin(a * 3 + j) + 0.012 * v, near === 2 ? 0 : 0.125 * Math.sign(w) * Math.abs(w) ** 0.75)
    }, (v) => thick * (1 - 0.25 * v), mix3(mix3(WICKER, PALE, dice(j * 3)), BROWN, 0.5 * dice(j * 5) ** 2), [110, 54, 20][near]!, [6, 4, 3][near]!)
  }
  const plait = (h: number, r: number, turns: number, reach: number): void => { for (const k of [0, 1, 2]) rod((v) => { const a = v * Math.PI * 2, t = a * turns + (k / 3) * Math.PI * 2, p = weave(a, h, reach * Math.cos(t)); return [p[0], p[1] + reach * 0.8 * Math.sin(t), p[2]] }, () => r, mix3(WICKER, PALE, 0.35 * k), [150, 52, 20][near]!, [8, 5, 3][near]!) }
  plait(1.03, 0.115, 13, 0.12)
  if (near < 2) plait(0.02, 0.1, 11, 0.09)
  for (const k of near === 2 ? [0] : [0, 1, 2]) rod((v) => {
    const a = v * Math.PI, t = v * 21 + (k / 3) * Math.PI * 2, off = (near === 2 ? 0 : 0.12) * Math.min(1, 9 * Math.min(v, 1 - v) + 0.3)
    return [Math.cos(a) * (BOX.a * 1.01 + off * Math.cos(t)), BOX.high - 0.5 + (3.75 + off * Math.cos(t)) * Math.sin(a) ** 0.86, off * Math.sin(t)]
  }, (v) => (near === 2 ? 0.22 : 0.125) * (1 - 0.1 * Math.sin(v * 3.14)), mix3(WICKER, PALE, 0.35 * k), [64, 26, 10][near]!, [7, 5, 4][near]!)
}
/** What lies in it: strawberries, carrots, a head of salad. All of it lies over its rim or within, and nothing goes through the wicker: a leaf had been a strip of green card across it (two art directors, 2027-01-01). */
export function lunch(s: Sink, near: 0 | 1 | 2): void {
  const some = (draw: (t: Sink) => void, at: V3, yaw: number, nod: number, roll: number, size = 1): void => { const t = new (s.constructor as new () => Sink)(); draw(t); lay(s, t, at, yaw, nod, roll, size) }
  some((t) => lettuce(t, near, { seed: 7 }), [-1.15, 3.04, 0], 0.4, 0, 0.03, 0.74)
  for (let i = 0; i < (near === 2 ? 9 : 19); i++) { const a = i * 2.4, q = 0.3 * Math.sqrt(i + 0.4), r = 0.42 + 0.1 * dice(i); some((t) => berry(t, near === 0 && i < 6 ? 0 : near === 0 ? 1 : 2, r, i + 60, dice(i * 3) < 0.15 ? 0.8 : 1), [1.2 + Math.cos(a) * q, 3.05 - q * q * 0.12 + 0.1 * dice(i), Math.sin(a) * q * 1.1], i * 2.1, 1.1 + 1.4 * dice(i + 9), 1.2 * (dice(i + 4) - 0.5)) }
  for (let i = 0; i < 3; i++) some((t) => carrot(t, near, i + 21), [0.05 + i * 0.12, 3.5 + 0.2 * i, 0.75 - i * 0.5], Math.PI / 2 + 0.16 * (i - 1), -0.8, 0.1 * i, 0.74)
}
const BASKET_YAW = AHEAD + Math.PI / 2 - 0.1
/** Here the snail sits down when she is home (alp/folk/settle.ts): on the lip of the basket that is towards whoever stops for her, before the salad, and looks out over it. */
export const SNAIL_SITS: Spot = (() => {
  const [x, y, z] = put(LUNCH.s, LUNCH.t), [a, , b] = weave(Math.atan2(-1.38 / BOX.b, -2.72 / BOX.a), 1, -0.36), c = Math.cos(BASKET_YAW), n = Math.sin(BASKET_YAW), [dx, dz] = [a * c + b * n, b * c - a * n]
  return { at: [x + dx, y + BOX.high * 1.03 + 0.02, z + dz], yaw: Math.atan2(-dz, dx) }
})()
const BASKET: Prop = { id: 'garden.basket', floor: 'wood', plain: 13, between: { upto: 55, draw: (s) => { basket(s, 1); lunch(s, 1) } }, seen: 320, draw: (s) => { basket(s, 0); lunch(s, 0) }, far: (s) => { basket(s, 2); lunch(s, 2) }, solid: (s) => sheet(s, (u, v) => { const a = u * Math.PI; return [Math.cos(a) * 3.2, v * 3, Math.sin(a) * 2.4] }, { kind: 'tin', net: [12, 1], round: true, c: WICKER }) }

/** A ball of twine, with its end lying about. */
function twine(s: Sink): void {
  const c: RGB = [0.58, 0.48, 0.32]
  ball(s, { ...WORLD, o: [0, 1.02, 0] }, [0.98, 0.98, 0.98], [0.4, 0.32, 0.2], ALP.rope, 14)
  for (let j = 0; j < 9; j++) { const [p, q] = [j * 0.62, 0.6 + 0.5 * Math.sin(j * 2.1)]; for (let k = -2; k <= 2; k++) stalk(s, Array.from({ length: 14 }, (_, i): V3 => { const a = (i / 13) * Math.PI * 2, h = k * 0.13, r = Math.sqrt(1.07 - h * h), [x, y, z] = [Math.cos(a) * r, h, Math.sin(a) * r], [y1, z1] = [y * Math.cos(q) - z * Math.sin(q), y * Math.sin(q) + z * Math.cos(q)]; return [x * Math.cos(p) - z1 * Math.sin(p), 1.03 + y1, x * Math.sin(p) + z1 * Math.cos(p)] }), () => 0.065, mix3(c, [0.7, 0.6, 0.42], dice(j * 5 + k)), { round: 3, bits: 1, kind: 'husk' }) }
  stalk(s, [[0.7, 0.3, 0.5], [1.3, 0.08, 0.6], [2.2, 0.07, -0.2], [3.1, 0.07, 0.4], [4.2, 0.07, 1.4], [4.9, 0.07, 0.7]], () => 0.065, c, { round: 5, bits: 4, kind: 'husk' })
}

export function* tools(site: Site): Generator<void, void, void> {
  const mouth = inCan(0)
  site.put({ id: 'garden.can', floor: 'metal', plain: 60, seen: 400, draw: (s) => can(s, false), far: (s) => can(s, true), solid: hollow }, mouth[0], mouth[2], { y: mouth[1], abs: true, yaw: canYaw, tilt: [0, -0.045] })
  site.rail(THROUGH)
  const mid = inCan(CAN.long / 2)
  narrow({ x: mid[0], z: mid[2], yaw: canYaw, wide: CAN.r * 1.7, long: CAN.long, low: 3.6 })
  yield
  { const p = put(-6.5, 16.6); site.put({ id: 'garden.spade', floor: 'wood', seen: 420, draw: spade, solid: (s) => { hewn(s, turned([8, 0, 0], 0), { half: [10, 0.4, 0.4], c: GREY, seed: 1, every: 20 }); hewn(s, turned([1.6, 0.1, 0], 0), { half: [2.3, 0.2, 1.4], c: GREY, seed: 1, every: 5 }) } }, p[0], p[2], { y: p[1] - 0.6, abs: true, yaw: RIGHT + 0.5, tilt: [0.05, Math.PI / 2 - 0.13] }) }
  // (Its short side to the gate: lengthwise the post of that had stood in the middle of it.)
  { const p = put(LUNCH.s, LUNCH.t); site.put(BASKET, p[0], p[2], { y: p[1] - 0.1, abs: true, yaw: BASKET_YAW, tilt: [0.03, 0.02] }) }
  yield
  { const p = put(-28.6, 7.4); site.put({ id: 'garden.twine', seen: 140, plain: 26, floor: 'cloth', draw: twine, far: (s) => ball(s, { ...WORLD, o: [0, 1.02, 0] }, [1.06, 1.06, 1.06], [0.52, 0.43, 0.29], ALP.rope, 10), solid: (s) => ball(s, { ...WORLD, o: [0, 1, 0] }, [1, 1, 1], GREY, ALP.rope, 8) }, p[0], p[2], { y: p[1], abs: true, yaw: 1 }) }
}
