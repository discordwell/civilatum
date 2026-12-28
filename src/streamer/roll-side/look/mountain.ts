// What the shelves lie on: the turns between them, the rubbish to both sides, and the rest of the Heap going on up behind.
import { WORLD, along, dice, hex, shade, tube, within, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { BEND, DEEP, LONG, TURN, groundAt, startOf } from '../course'
import { FRONT } from '../state'
import * as J from './junk'
import { block, drum, face, put } from './kit'
import { STUFF } from './shaders'

export const GRASS = hex(0x86c24a)
export const SOIL = hex(0xa9693c)
export const ROAD = hex(0x58616f)
export const PLY = hex(0xe3b67c)
export const WHITE = hex(0xf8f6f0)
export const FLOOR = -0.55

export const zOf = (shelf: number): number => -shelf * DEEP

/** Half a disc at the end of a shelf, up to the next one. */
export function turnDeck(s: Sink, k: number): void {
  const right = k % 2 === 0
  const [cx, cz] = [right ? LONG : 0, zOf(k) - TURN]
  const [top, side, stuff, trim] = (
    [
      [GRASS, SOIL, STUFF.earth, shade(GRASS, 0.8)],
      [ROAD, hex(0x7b8390), STUFF.earth, WHITE],
      [PLY, shade(PLY, 0.8), STUFF.wood, J.RED],
    ] as const
  )[k]!
  const n = 22
  const [near, wide] = [0.02, TURN + FRONT]
  const out = (i: number): V3 => [(right ? 1 : -1) * Math.sin((Math.PI * i) / n), 0, Math.cos((Math.PI * i) / n)]
  const P = (i: number, r: number, up = 0): V3 => {
    const a = (Math.PI * i) / n
    return [
      cx + (right ? 1 : -1) * Math.sin(a) * r,
      groundAt(startOf(k) + LONG + BEND * Math.min(0.999, Math.max(0.001, i / n))) + up,
      cz + Math.cos(a) * r,
    ]
  }
  for (let i = 0; i < n; i++) {
    s.quad(P(i, near), P(i + 1, near), P(i + 1, wide), P(i, wide), [0, 1, 0], top, stuff)
    const [a, b] = [P(i, wide), P(i + 1, wide)]
    s.room(6)
    for (const [p, y, j] of [
      [a, FLOOR, i],
      [b, FLOOR, i + 1],
      [b, b[1], i + 1],
      [a, FLOOR, i],
      [b, b[1], i + 1],
      [a, a[1], i],
    ] as const)
      s.corner(p[0], y, p[2], ...out(j), side, stuff)
    const c = k === 1 && i % 2 ? J.RED : trim
    tube(
      s,
      along([P(i, wide - 0.1, 0.09), P(i + 1, wide - 0.1, 0.09)], () => 0.13, [0, 1, 0]),
      { c, stuff: k === 0 ? STUFF.earth : STUFF.plastic, segs: 8 },
    )
  }
}

/** Something from the bin, by dice. */
function rubbish(s: Sink, x: number, y: number, z: number, r: number, n: number, far = false): void {
  const pick = Math.floor(dice(n * 3.7) * 10)
  const f = put(x, y, z, (dice(n + 0.5) - 0.5) * 1.7, (dice(n + 1.5) - 0.5) * 0.4, (dice(n + 2.5) - 0.5) * 0.55)
  const c = [J.RED, J.BLUE, J.YELLOW, J.TEAL, J.PLUM, J.ORANGE, J.GREEN][Math.floor(dice(n + 4) * 7)]!
  if (pick < 2) J.carton(s, f, [r, r * (0.6 + 0.4 * dice(n + 8)), r * 0.9])
  else if (pick < 4)
    far
      ? block(s, within(f, put(0, r * 0.85, 0)), [r * 0.85, r * 0.85, r * 0.85], J.WOOD, STUFF.wood, 0.03)
      : J.crate(s, f, r * 0.85)
  else if (pick === 4) J.tyre(s, put(x, y + r * 0.8, z, dice(n) - 0.5, dice(n + 9) * 0.8), r * 0.95)
  else if (pick === 5) J.screen(s, f, r)
  else if (pick === 6) J.folder(s, f, r)
  else if (pick === 7) J.paperBall(s, f, r * 0.8, n)
  else J.brick(s, f, r * 1.1, r * 0.42, r * 0.7, c)
}

/** Left and right of the shelves, so that the turns lie on something. */
export function flanks(s: Sink): void {
  let n = 0
  for (const right of [true, false])
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 26; i++) {
        n++
        const out = dice(n * 1.3) * 7
        const z = zOf(k) + 1 - 4 * dice(n * 2.1)
        const [hi, r] = [Math.max(0, 1.1 + k * 2.5 - out * (0.5 + 0.2 * k)), 0.6 + 0.6 * dice(n * 5)]
        const x = right ? LONG + 3.5 + out : -3.5 - out
        rubbish(s, x, FLOOR + hi * dice(n * 0.7) - 0.15, z, r, n)
      }
}

/** Behind it all the rest goes on, up and out of focus: the part that is not built yet. */
export function mountain(s: Sink): void {
  const height = (x: number, back: number): number =>
    7.6 + back * 1.02 - ((x - 11) / (11 + back * 0.2)) ** 2 * (4 + back * 0.12)
  for (let back = 0; back < 26; back += 1.7)
    for (let x = -14; x < 40; x += 1.75) {
      const n = back * 53.1 + x * 7.7
      const y = height(x + dice(n), back) + 0.7 * (dice(n + 1) - 0.5)
      if (y < FLOOR - 1) continue
      rubbish(
        s,
        x + 1.4 * dice(n),
        y - 1,
        -13.6 - back - 0.8 * dice(n + 2),
        1 + 0.5 * dice(n + 3),
        Math.abs(Math.floor(n * 10)),
        back > 9,
      )
    }
  const W = 18
  for (let i = 0; i < W; i++) {
    const [x0, x1] = [-16 + (58 * i) / W, -16 + (58 * (i + 1)) / W]
    face(
      s,
      [x0, height(x0, 0) - 9, -13.4],
      [x1, height(x1, 0) - 9, -13.4],
      [x1, height(x1, 26) - 1.4, -40],
      [x0, height(x0, 26) - 1.4, -40],
      hex(0x8f7d78),
      STUFF.earth,
    )
    face(
      s,
      [x0, FLOOR, -13.4],
      [x1, FLOOR, -13.4],
      [x1, height(x1, 0) - 9, -13.4],
      [x0, height(x0, 0) - 9, -13.4],
      hex(0x8f7d78),
      STUFF.earth,
    )
  }
  // Far up: the family's car on the ridge, and over everything the green thing.
  J.stationWagon(s, {
    ...put(18.5, height(18.5, 12) + 0.5, -26, -0.5, 0, 0.1),
    ...WORLD,
    o: [18.5, height(18.5, 12) + 0.6, -26],
  })
  J.grandma(s, put(18.9, height(18.9, 12) + 3.1, -26), 0.6)
  const top = height(11, 26)
  drum(s, [11, top - 1, -40], [11, top + 9, -40], 0.35, WHITE, STUFF.enamel, 10)
  face(
    s,
    [11.2, top + 9, -40],
    [18.5, top + 7.6, -40],
    [18, top + 4, -40],
    [11.2, top + 4.6, -40],
    J.GREEN,
    STUFF.cloth,
  )
}
