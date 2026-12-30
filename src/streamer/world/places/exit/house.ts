import { atIn, box, hex, mix3, WORLD, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, face, gold, ink, lathe, line, oak, orange, pink, puff, red, sides, violet, wheat, white } from '../../../roll/props/kit'
import { STUFF } from '../../types'
import { streak } from './forms'
import { LAMP } from './luggage'
import { gable } from './roadside'

// The house in Maple Drive, 14 m along z, 12 deep, 9 high, its door at +x. The street has ten of them in other colours.

export interface Paintwork { wall: RGB; roof: RGB; door: RGB }
export const PAINTWORK: readonly Paintwork[] = [
  { wall: hex(0xfff0cf), roof: hex(0xd9503f), door: hex(0x8247b5) },
  { wall: hex(0xffd2c2), roof: hex(0x5b3a86), door: hex(0xef273a) },
  { wall: hex(0xcfe3f7), roof: hex(0x7a3d2c), door: hex(0xff8a4c) },
  { wall: hex(0xe9f3c4), roof: hex(0x8b4a72), door: hex(0x2374de) },
  { wall: hex(0xffe08f), roof: hex(0x4c4a7f), door: hex(0x1f8a63) },
]
const pane = hex(0x5d6ca8)

/** Its middle at the origin. `lit`: somebody is at home. `half`: only what lies at x > 0.2 (the storm had the rest). */
export function house(s: Sink, f = WORLD, paint: Paintwork = PAINTWORK[0]!, lit = 1, half = false) {
  const { wall, roof, door } = paint
  const glass: RGB = lit ? LAMP : pane
  const shine = lit ? STUFF.glow : 1
  const window = (x: number, y: number, z: number, side: 0 | 1 | -1, wide = 0.95) => {
    const g = side ? at(f, [x, y, z], side * -Math.PI / 2) : at(f, [x, y, z])
    box(s, g, [0.06, 0.92, wide + 0.14], white)
    box(s, at(g, [0.05, 0, 0]), [0.03, 0.78, wide], glass, shine)
    box(s, at(g, [0.09, 0, 0]), [0.02, 0.78, 0.045], white)
    box(s, at(g, [0.09, 0.1, 0]), [0.02, 0.045, wide], white)
    block(s, at(g, [0.12, -0.95, 0]), [0.2, 0.07, wide + 0.25], white, 0.03)
    return g
  }
  if (half) {
    block(s, at(f, [2.7, 2.75, 0]), [2.5, 2.75, 6.2], wall, 0.05)
    block(s, at(f, [2.7, 0.3, 0]), [2.58, 0.3, 6.28], violet, 0.05)
  } else {
    block(s, at(f, [0, 2.75, 0]), [5.2, 2.75, 6.2], wall, 0.05)
    block(s, at(f, [0, 0.3, 0]), [5.28, 0.3, 6.28], violet, 0.05)
  }
  boarded(s, f, wall, half)
  // The ridge runs along z; over the door is a small gable of its own.
  const front = (g: typeof WORLD) => gable(s, g, 6.95, 6, 3.4, roof, wall)
  if (half) {
    halfRoof(s, f, roof, wall)
    tiled(s, f, [6, 5.5], [0.2, 8.79], (z) => (6 - (0.2 + ((Math.floor(((z + 6.95) / 13.9) * 14) * 5) % 7) * 0.22)) / 5.8, 6.9, roof)
  }
  else front(at(f, [0, 5.5, 0], Math.PI / 2))
  gable(s, at(f, [4.1, 5.45, 0]), 2.3, 2.2, 1.7, roof, wall)
  box(s, at(f, [5.95, 6, 0]), [0.14, 0.42, 0.5], white)
  box(s, at(f, [6.02, 6, 0]), [0.1, 0.32, 0.4], glass, shine)
  // The chimney, a little crooked.
  if (!half) {
    block(s, at(f, [-1.6, 8.5, 3.6], 0, 0, 0.04), [0.55, 1.3, 0.55], hex(0xc25a43), 0.05)
    block(s, at(f, [-1.65, 9.85, 3.6]), [0.68, 0.14, 0.68], white, 0.05)
  }
  // Door, step, lamp, mat.
  box(s, at(f, [5.24, 1.75, 0]), [0.08, 1.75, 1.05], white)
  box(s, at(f, [5.32, 1.62, 0]), [0.06, 1.6, 0.86], door)
  box(s, at(f, [5.39, 2.6, 0]), [0.03, 0.36, 0.6], glass, shine)
  puff(s, at(f, [5.45, 1.55, 0.62]), [0.08, 0.08, 0.08], gold, 7, 1)
  box(s, at(f, [5.39, 1.25, 0]), [0.02, 0.05, 0.3], gold)
  for (const z of sides) {
    line(s, f, [6.15, 0.3, 1.7 * z], [6.15, 4.3, 1.7 * z], 0.12, white, 7)
    window(5.24, 2.75, 3.95 * z, 0, 1.05)
    for (let i = 0; i < 5; i++) puff(s, at(f, [5.55, 1.95 + (i % 2) * 0.1, (3.1 + i * 0.42) * z]), [0.18, 0.17, 0.18], [red, pink, gold][i % 3]!, 6)
    block(s, at(f, [5.5, 1.7, 3.95 * z]), [0.22, 0.16, 1.15], oak, 0.04)
  }
  block(s, at(f, [6, 0.15, 0]), [0.9, 0.15, 2.1], wheat, 0.05)
  gable(s, at(f, [5.95, 4.3, 0]), 0.95, 2.1, 0.85, roof, white)
  puff(s, at(f, [5.5, 3.75, 1.35]), [0.14, 0.2, 0.14], LAMP, 7, STUFF.glow)
  box(s, at(f, [6.2, 0.32, 0]), [0.45, 0.02, 0.8], orange)
  for (const z of sides) for (const x of half ? [2.9] : [-2.6, 2.4]) window(x, 2.75, 6.24 * z, z as 1 | -1)
  if (!half) for (const z of [-3.6, 0, 3.6]) {
    const g = at(f, [-5.24, 2.75, z], Math.PI)
    box(s, g, [0.06, 0.92, 1.1], white)
    box(s, at(g, [0.05, 0, 0]), [0.03, 0.78, 0.95], glass, shine)
  }
}
/** Boards all round, one over the other, white ones at the corners, a gutter with its pipe, and what the rain has drawn on it. */
function boarded(s: Sink, f: typeof WORLD, wall: RGB, half: boolean) {
  const seam = mix3(wall, [0.42, 0.3, 0.42], 0.42), [back, front] = half ? [0.25, 5.2] : [-5.2, 5.2], m = (back + front) / 2, l = (front - back) / 2
  for (let i = 0; i < 9; i++) {
    const y = 0.95 + i * 0.5
    box(s, at(f, [front + 0.006, y, 0]), [0.012, 0.018, 6.15], seam)
    for (const z of sides) box(s, at(f, [m, y, 6.206 * z]), [l, 0.018, 0.012], seam)
  }
  for (const z of sides) {
    block(s, at(f, [front + 0.02, 3, 6.12 * z]), [0.1, 2.5, 0.16], white, 0.03)
    line(s, f, [front + 0.16, 0.7, 5.85 * z], [front + 0.16, 5.25, 5.85 * z], 0.07, mix3(white, violet, 0.25), 7)
    streak(s, at(f, [front + 0.024, 5.2, 4.9 * z], Math.PI / 2), 0, 0, 0.7, 1.5, wall, hex(0x6d5a5c), 0.35)
    streak(s, at(f, [front + 0.024, 1.62, 3.95 * z], Math.PI / 2), -0.5, 0, 0.3, 0.8, wall, hex(0x8a4a30), 0.4)
  }
  line(s, f, [6.06, 5.36, -6.95], [6.06, 5.36, 6.95], 0.11, mix3(white, violet, 0.25), 7)
}
/** Tiles on the side of a roof that looks at the street: from its eaves (x, y at u 0) to its ridge, row over row, each a little different. */
function tiled(s: Sink, f: typeof WORLD, from: readonly [number, number], to: readonly [number, number], reach: (z: number) => number, wide: number, roof: RGB) {
  const rows = 9, many = 22, [dx, dy] = [to[0] - from[0], to[1] - from[1]], l = Math.hypot(dx, dy), n: V3 = [dy / l, -dx / l, 0], up = n[1] < 0 ? -1 : 1
  for (let i = 0; i < rows; i++) for (let k = 0; k < many; k++) {
    const z = -wide + ((k + (i % 2 ? 0.5 : 0)) / many) * 2 * wide, w = wide / many
    const u0 = i / rows, u1 = (i + 1.12) / rows, odd = Math.sin(i * 12.9 + k * 78.2) * 0.5 + 0.5
    if (u1 > reach(z) || z > wide - w * 0.9) continue
    const p = (u: number, v: number, lift: number): V3 => atIn(f, [from[0] + dx * u + n[0] * up * lift, from[1] + dy * u + n[1] * up * lift, z + v * w * 0.94])
    const c = mix3(roof, odd > 0.5 ? [1, 0.7, 0.5] : [0.3, 0.12, 0.25], 0.16 * Math.abs(odd - 0.5) * 2), normal: V3 = [f.x[0] * n[0] * up + f.y[0] * n[1] * up, f.x[1] * n[0] * up + f.y[1] * n[1] * up, f.x[2] * n[0] * up + f.y[2] * n[1] * up]
    s.quad(p(u0, -1, 0.09), p(u0, 1, 0.09), p(u1, 1, 0.025), p(u1, -1, 0.025), normal, c, 0)
    s.quad(p(u0, -1, 0), p(u0, 1, 0), p(u0, 1, 0.09), p(u0, -1, 0.09), f.x, mix3(c, [0.3, 0.12, 0.25], 0.35), 0)
  }
}

/** The side of the roof that looks at the street, and where it is torn off. */
function halfRoof(s: Sink, f: typeof WORLD, roof: RGB, wall: RGB) {
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  const teeth = 14
  for (let i = 0; i < teeth; i++) {
    const [z0, z1] = [-6.95 + (13.9 * i) / teeth, -6.95 + (13.9 * (i + 1)) / teeth]
    const x = 0.2 + ((i * 5) % 7) * 0.22
    const y = (d: number) => 5.5 + 3.4 * (1 - d / 6)
    face(s, p(6, 5.5, z1), p(6, 5.5, z0), p(x, y(x), z0), p(x, y(x), z1), roof)
    face(s, p(6, 5.26, z0), p(6, 5.26, z1), p(x, y(x) - 0.24, z1), p(x, y(x) - 0.24, z0), roof)
    face(s, p(x, y(x), z1), p(x, y(x), z0), p(x, y(x) - 0.24, z0), p(x, y(x) - 0.24, z1), wheat)
    face(s, p(6, 5.26, z1), p(6, 5.26, z0), p(6, 5.5, z0), p(6, 5.5, z1), roof)
  }
  for (const z of sides) {
    const n = z > 0 ? f.z : [-f.z[0], -f.z[1], -f.z[2]] as V3
    s.quad(p(0.3, 5.4, 6.2 * z), p(5.2, 5.4, 6.2 * z), p(5.2, 5.75, 6.2 * z), p(0.3, 8.5, 6.2 * z), n, wall, 0)
  }
}
export function houseSolid(s: Sink, f = WORLD) {
  box(s, at(f, [0, 2.75, 0]), [5.24, 2.75, 6.24], white)
  gable(s, at(f, [0, 5.5, 0], Math.PI / 2), 6.95, 6, 3.4, red, white)
}

/** 6 m along z, 7 deep, its door at +x up by `open`, 0 to 1. */
export function garage(s: Sink, f = WORLD, paint: Paintwork = PAINTWORK[0]!, open = 0) {
  for (const z of sides) box(s, at(f, [0, 1.7, 2.9 * z]), [3.4, 1.7, 0.1], paint.wall)
  box(s, at(f, [-3.35, 1.7, 0]), [0.08, 1.7, 2.9], paint.wall)
  box(s, at(f, [3.3, 3.2, 0]), [0.12, 0.25, 2.9], paint.wall)
  gable(s, at(f, [0, 3.45, 0]), 3.75, 3.4, 1.5, paint.roof, paint.wall)
  if (open < 1) for (let i = 0; i < 4; i++) block(s, at(f, [3.36, 0.42 + i * 0.7 + open * 2.6, 0]), [0.07, 0.33, 2.7], white, 0.05)
}

/** For somebody small. Its door at +x. */
export function kennel(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.95, 0]), [1.15, 0.95, 0.95], orange, 0.05)
  for (const y of [0.55, 1.05]) box(s, at(f, [0, y, 0]), [1.17, 0.02, 0.97], oak)
  gable(s, at(f, [0, 1.9, 0]), 1.45, 1.3, 0.85, violet, orange)
  box(s, at(f, [1.16, 0.62, 0]), [0.02, 0.6, 0.5], ink)
  lathe(s, at(f, [1.14, 1.2, 0], 0, 0, -Math.PI / 2), [[0, 0.5], [0.04, 0.5]], ink, 12, 0, 'top')
  lathe(s, at(f, [2.2, 0, 0.9]), [[0, 0.42], [0.26, 0.34], [0.26, 0.26], [0.1, 0.24]], red, 12, 1, 'none')
}
