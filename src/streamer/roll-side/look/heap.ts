// The lower half of the Heap: four shelves, each a piece of a game that was thrown away, and the mountain they lie on.
// Built once from the same course the wheel rolls on, so what is drawn is what is there.
import { Sink, along, ball, dice, hex, shade, tube, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { DEEP, FLAG, LIP, LONG, PIECES, RIVER, SHELVES, groundAt, startOf } from '../course'
import { FRONT } from '../state'
import * as J from './junk'
import { block, drum, face, put, slab, studs } from './kit'
import { FLOOR, GRASS, PLY, ROAD, SOIL, WHITE, flanks, mountain, turnDeck, zOf } from './mountain'
import { STUFF } from './shaders'

const PLATE = hex(0x9aa5b0)
const SAND = hex(0xe9d3a8)

const xOf = (shelf: number, d: number): number => (shelf % 2 === 0 ? d : LONG - d)
const topAt = (shelf: number, x: number): number => groundAt(startOf(shelf) + (shelf % 2 === 0 ? x : LONG - x))
/** Left to right, whichever way the shelf is rolled. */
const lineOf = (shelf: number, at: readonly (readonly [number, number])[]): [number, number][] => {
  const inside = at[0]![0] < 0 ? at.slice(1) : at
  const pts = inside.map(([d, y]): [number, number] => [xOf(shelf, d), y])
  if (at[0]![0] < 0 && at[1]![0] > 0) pts.unshift([xOf(shelf, 0), topAt(shelf, xOf(shelf, 0))])
  return shelf % 2 === 0 ? pts : pts.reverse()
}

export function buildHeap(): Sink {
  const s = new Sink()
  floor(s)
  plates(s)
  prairie(s)
  street(s)
  stunt(s)
  for (let k = 0; k < SHELVES - 1; k++) turnDeck(s, k)
  flanks(s)
  mountain(s)
  return s
}

function floor(s: Sink): void {
  s.quad([-70, FLOOR, 30], [95, FLOOR, 30], [95, FLOOR, -70], [-70, FLOOR, -70], [0, 1, 0], SAND, STUFF.earth)
  for (let i = 0; i < 16; i++) {
    const [x, z] = [-3 + 31 * dice(i + 0.3), 2.2 + 3.4 * dice(i + 7.1)]
    if (i % 3 === 0) J.paperBall(s, put(x, FLOOR, z, dice(i) * 6), 0.3 + 0.16 * dice(i + 3), i)
    else if (i % 3 === 1)
      J.brick(s, put(x, FLOOR, z, dice(i) * 3), 0.5, 0.17, 0.25, [J.RED, J.BLUE, J.YELLOW, J.GREEN][i % 4]!)
  }
}

/** The first thing ever built: grey plates, knobs and all. */
function plates(s: Sink): void {
  for (const p of PIECES.filter((q) => q.shelf === 0)) {
    if (p.kind === 'brick') {
      const [a, b] = [p.at[0]!, p.at[p.at.length - 1]!]
      const [w, h] = [(b[0] - a[0]) / 2, (a[1] - 1) / 2]
      for (const [z, c] of [
        [-1.05, J.RED],
        [-0.35, J.YELLOW],
        [0.35, J.RED],
        [1.0, J.YELLOW],
      ] as const)
        J.brick(s, put(a[0] + w, 1, z), w, h, 0.335, c)
      continue
    }
    const line = lineOf(0, p.at)
    slab(s, line, FRONT, FRONT - DEEP, (x) => (x > 17 ? 0.98 : FLOOR), PLATE, shade(PLATE, 0.86), STUFF.plastic)
    // A plate at a time, with the seams showing, and its knobs too low to trip over.
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!]
      const n = Math.max(1, Math.round((b[0] - a[0]) / 3.4))
      for (let k = 0; k < n; k++) {
        const [x0, x1] = [a[0] + ((b[0] - a[0]) * k) / n, a[0] + ((b[0] - a[0]) * (k + 1)) / n]
        const y = (x: number): number => a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
        const tilt = Math.atan2(b[1] - a[1], b[0] - a[0])
        const mid = (x0 + x1) / 2
        const c = (k + i) % 2 ? PLATE : shade(PLATE, 0.93)
        const f = put(mid, y(mid) - 0.055, -0.06, 0, 0, tilt)
        const w = (x1 - x0) / 2 / Math.cos(tilt)
        block(s, f, [w - 0.015, 0.06, 1.38], c, STUFF.plastic, 0.03)
        if (!(p.at[0]![0] === 0 && mid > 12 && mid < 14))
          studs(s, put(mid, y(mid) + 0.004, -0.06, 0, 0, tilt), w - 0.1, 1.3, 0.55, c, STUFF.plastic, 0.15, 0.055)
      }
    }
  }
  // Courses of bricks under the plates, as somebody's first tower.
  const tones = [J.BLUE, J.GREY, J.RED, J.GREY, J.YELLOW, J.GREEN, J.GREY]
  for (let row = 0; row < 4; row++) {
    let x = row % 2 ? 0 : -0.6
    for (let i = 0; x < LONG + 0.4; i++) {
      const w = 0.7 + 0.5 * Math.floor(dice(row * 31 + i) * 3)
      const [x1, y] = [Math.min(LONG, x + 2 * w), FLOOR + row * 0.46]
      if (y + 0.5 < Math.min(topAt(0, Math.max(0.01, x)), topAt(0, x1 - 0.01)) - 0.1)
        block(
          s,
          put((x + x1) / 2, y + 0.23, FRONT - 0.02),
          [(x1 - x) / 2 - 0.012, 0.222, 0.1],
          tones[Math.floor(dice(row * 17 + i * 3) * tones.length)]!,
          STUFF.plastic,
          0.03,
        )
      x = x1 + 0.001
      if (x1 === LONG) break
    }
  }
}

/** Trail West, cut open like a cake: grass, earth, and what is buried there. */
function prairie(s: Sink): void {
  const z = zOf(1)
  for (const p of PIECES.filter((q) => q.shelf === 1 && q.kind === 'dirt')) {
    const line = lineOf(1, p.at)
    slab(s, line, z + FRONT - 0.05, z + FRONT - DEEP, () => FLOOR, GRASS, SOIL, STUFF.earth)
    // The turf's edge hangs over the earth.
    for (let x = line[0]![0]; x < line[line.length - 1]![0]; x += 0.42) {
      const y = topAt(1, Math.min(LONG, x + 0.2))
      ball(
        s,
        put(x + 0.2, y - 0.13, z + FRONT - 0.08),
        [0.27, 0.17 + 0.1 * dice(x), 0.13],
        shade(GRASS, 0.93 + 0.14 * dice(x * 3)),
        STUFF.earth,
        12,
      )
    }
    for (const [under, tone, thick] of [
      [0.95, 0x8a4f2d, 0.2],
      [1.7, 0xc68a52, 0.13],
      [2.5, 0x7d4a30, 0.24],
    ] as const)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1]!, line[i]!]
        const w = 0.12 * Math.sin(a[0] * 2)
        face(
          s,
          [a[0], a[1] - under - thick + w, z + FRONT - 0.03],
          [b[0], b[1] - under - thick, z + FRONT - 0.03],
          [b[0], b[1] - under, z + FRONT - 0.03],
          [a[0], a[1] - under + w, z + FRONT - 0.03],
          hex(tone),
          STUFF.earth,
        )
      }
  }
  // Buried: a wheel, bones, somebody's save game.
  J.wagonWheel(s, put(19.3, 1.9, z + FRONT, 0, 0.12, 0.4), 0.5)
  for (const [x, y, a] of [
    [5.6, 2.9, 0.5],
    [6.3, 2.5, -0.5],
  ] as const) {
    drum(
      s,
      [x - 0.4 * Math.cos(a), y - 0.4 * Math.sin(a), z + FRONT],
      [x + 0.4 * Math.cos(a), y + 0.4 * Math.sin(a), z + FRONT],
      0.06,
      WHITE,
      STUFF.plastic,
      8,
    )
    for (const e of [-1, 1])
      for (const q of [-1, 1])
        ball(
          s,
          put(
            x + e * 0.42 * Math.cos(a) - q * 0.07 * Math.sin(a),
            y + e * 0.42 * Math.sin(a) + q * 0.07 * Math.cos(a),
            z + FRONT,
          ),
          [0.095, 0.095, 0.095],
          WHITE,
          STUFF.plastic,
          8,
        )
  }
  block(s, put(3.2, 3.6, z + FRONT, 0, 0, 0.3), [0.34, 0.34, 0.03], hex(0x35363d), STUFF.plastic, 0.02)
  block(s, put(3.2, 3.6, z + FRONT + 0.02, 0, 0, 0.3), [0.2, 0.14, 0.03], WHITE, STUFF.plastic, 0.01)
  J.cactus(s, put(20.6, topAt(1, 20.6), z - 1.35), 0.85)
  J.cactus(s, put(6.4, topAt(1, 6.4), z - 1.35, 0.4), 0.7)
  // The river: over the edge towards you.
  const [x0, x1] = [xOf(1, RIVER.to), xOf(1, RIVER.from)]
  const edge = z + FRONT
  const y = RIVER.level
  s.quad(
    [x0, y, edge - 0.25],
    [x1, y, edge - 0.25],
    [x1, y, edge - DEEP],
    [x0, y, edge - DEEP],
    [0, 1, 0],
    hex(0x35a7dc),
    STUFF.water,
  )
  const low = 0.96
  const curve: V3[] = [
    [0, y, edge - 0.25],
    [0, y - 0.05, edge],
    [0, y - 0.35, edge + 0.16],
    [0, y - 1, edge + 0.22],
    [0, low, edge + 0.25],
  ]
  for (let i = 1; i < curve.length; i++) {
    const [a, b] = [curve[i - 1]!, curve[i]!]
    face(
      s,
      [x0 + 0.12, b[1], b[2]],
      [x1 - 0.12, b[1], b[2]],
      [x1 - 0.12, a[1], a[2]],
      [x0 + 0.12, a[1], a[2]],
      hex(0x3fb0e2),
      STUFF.fall,
    )
  }
  for (let i = 0; i < 34; i++)
    ball(
      s,
      put(x0 + 0.2 + (x1 - x0 - 0.4) * dice(i + 0.5), low + 0.03, edge + 0.27 + 0.16 * dice(i + 9)),
      [0.2 + 0.14 * dice(i), 0.12 + 0.12 * dice(i + 4), 0.16],
      WHITE,
      STUFF.cloth,
      8,
    )
  for (const x of [x0 - 0.05, x1 + 0.05])
    for (let i = 0; i < 5; i++)
      J.paperBall(
        s,
        put(x + 0.2 * (dice(i + x) - 0.5), y - 0.2, edge - 0.3 - i * 0.6, i),
        0.26 + 0.1 * dice(i),
        i + 40,
        hex(0xa7a19a),
      )
}

/** CAR GAME (1) and Cone Rally: a street on a wall of old tyres. */
function street(s: Sink): void {
  const z = zOf(2)
  const line = lineOf(2, PIECES.find((q) => q.kind === 'road')!.at)
  // The road itself, without the car that is parked on it.
  const road = (x: number): number => {
    const i = Math.max(
      1,
      line.findIndex((q) => q[0] >= x),
    )
    const [a, b] = [line[i - 1]!, line[i]!]
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
  }
  slab(s, line, z + FRONT, z + FRONT - DEEP, (x) => road(x) - 0.34, ROAD, shade(ROAD, 0.8), STUFF.earth)
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!]
    s.quad(
      [a[0], FLOOR, z + FRONT - 0.5],
      [b[0], FLOOR, z + FRONT - 0.5],
      [b[0], b[1] - 0.1, z + FRONT - 0.5],
      [a[0], a[1] - 0.1, z + FRONT - 0.5],
      [0, 0, 1],
      hex(0x5b4a4e),
      STUFF.earth,
    )
  }
  const lay = (x0: number, x1: number, z0: number, z1: number, c: RGB, up: number): void => {
    const [a, b] = [road(x0) + up, road(x1) + up]
    face(s, [x0, a, z0], [x1, b, z0], [x1, b, z1], [x0, a, z1], c, STUFF.plastic)
  }
  for (let x = 0.4; x < LONG - 1; x += 1.7) lay(x, x + 0.9, z + 0.07, z - 0.07, WHITE, 0.012)
  // Kerbs: red and white, along both sides.
  for (let i = 0; i < 25; i++)
    for (const e of [z + FRONT - 0.09, z - FRONT]) {
      const [a, b] = [road(i), road(i + 1)]
      block(
        s,
        put(i + 0.5, (a + b) / 2 + 0.01, e, 0, 0, Math.atan2(b - a, 1)),
        [0.5 / Math.cos(Math.atan2(b - a, 1)), 0.07, 0.1],
        i % 2 ? J.RED : WHITE,
        STUFF.plastic,
        0.03,
      )
    }
  const r = 0.44
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < 30; i++) {
      const x = 0.42 + i * 0.86 + (row % 2) * 0.43
      if (x > LONG - 0.3) continue
      const y = road(x) - 0.34 - r - row * 0.8
      if (y < Math.max(RIVER.level, topAt(1, x)) - 0.5) continue
      const paint = dice(row * 7 + i * 3)
      J.tyre(
        s,
        put(x, y, z + FRONT - 0.22, 0, 0, dice(i) * 3),
        r,
        paint > 0.93 ? hex(0xe9e6de) : paint < 0.06 ? hex(0xb8332f) : J.RUBBER,
      )
    }
}

/** The stunt ramps: plywood, paint and optimism. */
function stunt(s: Sink): void {
  const z = zOf(3)
  const flat = (x0: number, x1: number, c: RGB, a = 0.85, b = -0.85): void =>
    face(
      s,
      [x0, topAt(3, x0) + 0.012, z + a],
      [x1, topAt(3, x1) + 0.012, z + a],
      [x1, topAt(3, x1) + 0.012, z + b],
      [x0, topAt(3, x0) + 0.012, z + b],
      c,
      STUFF.plastic,
    )
  for (const p of PIECES.filter((q) => q.shelf === 3)) {
    const line = lineOf(3, p.at)
    slab(
      s,
      line,
      z + FRONT,
      z + FRONT - DEEP,
      0.22,
      p.kind === 'ledge' ? hex(0x3f8fe0) : PLY,
      shade(PLY, 0.85),
      STUFF.wood,
    )
    const [x0, x1] = [line[0]![0], line[line.length - 1]![0]]
    for (let x = x0 + 0.2; x < x1; x += 2.05)
      for (const zz of [z + FRONT - 0.14]) {
        const [a, b] = [Math.min(LONG, x), Math.min(LONG, Math.min(x1 - 0.12, x + 2.05))]
        const [ya, yb] = [topAt(3, a) - 0.22, topAt(3, b) - 0.22]
        const low = (q: number): number => topAt(2, Math.max(0.01, Math.min(LONG - 0.01, q))) - 0.2
        block(s, put(a, (ya + low(a)) / 2, zz), [0.11, (ya - low(a)) / 2, 0.11], J.WOOD, STUFF.wood, 0.02)
        if (b - a < 0.9) continue
        tube(
          s,
          along(
            [
              [a, low(a) + 0.3, zz],
              [b, yb - 0.1, zz],
            ],
            () => 0.07,
            [0, 0, 1],
          ),
          { c: J.PALE, stuff: STUFF.wood, segs: 6 },
        )
        tube(
          s,
          along(
            [
              [a, ya - 0.1, zz],
              [b, low(b) + 0.3, zz],
            ],
            () => 0.07,
            [0, 0, 1],
          ),
          { c: J.PALE, stuff: STUFF.wood, segs: 6 },
        )
      }
    s.quad(
      [x0, FLOOR, z + FRONT - 0.7],
      [x1, FLOOR, z + FRONT - 0.7],
      [x1, Math.min(topAt(3, x1 - 0.01), topAt(3, x0 + 0.01)) - 0.2, z + FRONT - 0.7],
      [x0, Math.min(topAt(3, x1 - 0.01), topAt(3, x0 + 0.01)) - 0.2, z + FRONT - 0.7],
      [0, 0, 1],
      hex(0x4d5f86),
      STUFF.earth,
    )
  }
  // Arrows on the run-up, stripes on the lip.
  for (let i = 0; i < 3; i++)
    for (const q of [0.95, -0.95]) {
      const x = xOf(3, 10.1 + i * 1.1)
      const at = (d: number, w: number): V3 => [x + d, topAt(3, x + d) + 0.014, z + w]
      face(s, at(0, 0), at(0.42, 0), at(0.95, q), at(0.53, q), J.RED, STUFF.plastic)
    }
  const lip = xOf(3, LIP.at)
  for (let i = 0; i < 6; i++)
    flat(lip + 0.03 + i * 0.16, lip + 0.19 + i * 0.16, i % 2 ? WHITE : hex(0x2b2d36), 1.28, -1.7)
  // The ledge: a landing painted so that it can be seen from anywhere.
  const land = xOf(3, LIP.land)
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 4; k++)
      if ((i + k) % 2) {
        const [a, b] = [i * 0.75 + 0.1, k * 0.7]
        face(
          s,
          [land - a - 0.75, FLAG.height + 0.012, z + 1.25 - b - 0.7],
          [land - a, FLAG.height + 0.012, z + 1.25 - b - 0.7],
          [land - a, FLAG.height + 0.012, z + 1.25 - b],
          [land - a - 0.75, FLAG.height + 0.012, z + 1.25 - b],
          WHITE,
          STUFF.plastic,
        )
      }
  const pole = xOf(3, FLAG.at)
  drum(s, [pole, FLAG.height, z - 1.1], [pole, FLAG.height + 3.6, z - 1.1], 0.07, WHITE, STUFF.enamel, 10, 0.02)
  ball(s, put(pole, FLAG.height + 3.68, z - 1.1), [0.14, 0.14, 0.14], J.YELLOW, STUFF.enamel, 12)
  J.bunting(s, [land + 0.2, FLAG.height + 1.2, z - 1.7], [lip - 0.2, FLAG.height + 1.6, z - 1.7], 0.5, 9)
  for (const x of [land + 0.2, lip - 0.2])
    drum(s, [x, FLAG.height - 1.4, z - 1.7], [x, FLAG.height + 1.75, z - 1.7], 0.06, J.WOOD, STUFF.wood, 8)
}
