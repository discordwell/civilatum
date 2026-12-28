// What was thrown on the Heap, one toy at a time. Each stands with its foot at its frame's place.
import {
  add,
  along,
  atIn,
  ball,
  bend,
  cross,
  dice,
  hex,
  mix3,
  mul,
  shade,
  tube,
  unit,
  within,
  type Frame,
  type RGB,
  type Sink,
  type V3,
} from '../../deadwatch/ending/mesh'
import { block, drum, face, put, studs, turnedOnLathe } from './kit'
import { STUFF } from './shaders'

export const RED = hex(0xe0392f)
export const BLUE = hex(0x2c7fd6)
export const YELLOW = hex(0xffc928)
export const GREEN = hex(0x2fc25b)
export const ORANGE = hex(0xff7a1f)
export const TEAL = hex(0x18a7a0)
export const PLUM = hex(0x8a55c4)
export const CREAM = hex(0xf4ead6)
export const GREY = hex(0xb4bcc4)
export const SLATE = hex(0x59636f)
export const RUBBER = hex(0x33343c)
export const WOOD = hex(0xc98f55)
export const PALE = hex(0xe4b983)
export const CARD = hex(0xcd9a63)
const TIN = hex(0xcfd6db)
const PANE = hex(0x9fdcf5)

/** A brick with knobs: half sizes, foot at the frame's place. */
export function brick(s: Sink, f: Frame, w: number, h: number, d: number, c: RGB): void {
  block(s, within(f, put(0, h, 0)), [w, h, d], c, STUFF.plastic, 0.035)
  studs(s, within(f, put(0, 2 * h, 0)), w, d, 0.5, c, STUFF.plastic, 0.155, 0.1)
}

/** A tyre whose hole points along the frame's z. */
export function tyre(s: Sink, f: Frame, r: number, c: RGB = RUBBER): void {
  const ring = Array.from(
    { length: 17 },
    (_, i): V3 => atIn(f, [Math.cos((i / 16) * 6.2832) * r * 0.72, Math.sin((i / 16) * 6.2832) * r * 0.72, 0]),
  )
  const rings = ring.map((o, i) => {
    const a = (i / 16) * 6.2832
    return { o, x: add(mul(f.x, Math.cos(a)), f.y, Math.sin(a)), z: f.z, rx: r * 0.28, rz: r * 0.36 }
  })
  tube(s, rings, { c, stuff: STUFF.rubber, segs: 8, square: 2.8, caps: false })
  drum(s, atIn(f, [0, 0, -r * 0.16]), atIn(f, [0, 0, r * 0.1]), r * 0.46, hex(0x7d858d), STUFF.enamel, 14, 0.05)
}

export function crate(s: Sink, f: Frame, r: number, c: RGB = WOOD): void {
  block(s, within(f, put(0, r, 0)), [r * 0.93, r * 0.93, r * 0.93], shade(c, 0.82), STUFF.wood, 0.02)
  const t = r * 0.13
  for (const x of [-1, 1])
    for (const z of [-1, 1]) block(s, within(f, put(x * (r - t), r, z * (r - t))), [t, r, t], c, STUFF.wood, 0.02)
  for (const y of [t, 2 * r - t])
    for (const z of [-1, 1]) {
      block(s, within(f, put(0, y, z * (r - t))), [r - t, t, t * 0.95], c, STUFF.wood, 0.02)
      block(s, within(f, put(z * (r - t), y, 0)), [t * 0.95, t, r - t], c, STUFF.wood, 0.02)
    }
  block(s, within(f, put(0, r, r * 0.95, 0, 0, 0.78)), [r * 1.15, t * 0.9, t * 0.4], c, STUFF.wood, 0.02)
}

export function carton(s: Sink, f: Frame, r: V3, c: RGB = CARD): void {
  block(s, within(f, put(0, r[1], 0)), r, c, STUFF.paper, 0.02)
  block(s, within(f, put(0, r[1], 0)), [r[0] * 0.14, r[1] + 0.006, r[2] + 0.006], shade(CREAM, 0.95), STUFF.paper, 0.01)
}

/** A page somebody was not happy with. */
export function paperBall(s: Sink, f: Frame, r: number, seed: number, c: RGB = CREAM): void {
  const [n, m] = [9, 6]
  const P = (i: number, k: number): V3 => {
    const q = r * (k === 0 || k === m ? 0.85 : 0.72 + 0.42 * dice(seed * 13 + (i % n) * 7 + k * 31))
    const [a, b] = [((i + 0.5 * (k % 2)) / n) * 6.2832, (k / m) * Math.PI]
    return atIn(f, [Math.sin(b) * Math.cos(a) * q, r * 0.8 + Math.cos(b) * q, Math.sin(b) * Math.sin(a) * q])
  }
  const mid = atIn(f, [0, r * 0.8, 0])
  for (let i = 0; i < n; i++)
    for (let k = 0; k < m; k++)
      for (const [a, b, d] of [
        [P(i, k), P(i + 1, k), P(i + 1, k + 1)],
        [P(i, k), P(i + 1, k + 1), P(i, k + 1)],
      ] as const) {
        const g = unit(cross(add(b, a, -1), add(d, a, -1)))
        const away = add(a, mid, -1)
        const out = g[0] * away[0] + g[1] * away[1] + g[2] * away[2] < 0 ? mul(g, -1) : g
        s.room(3)
        for (const p of [a, b, d]) s.corner(...p, ...out, c, STUFF.paper)
      }
}

/** An old screen, still on, showing nothing. */
export function screen(s: Sink, f: Frame, r: number, c: RGB = CREAM, glow: RGB = hex(0x2b77e8)): void {
  block(s, within(f, put(0, r * 0.95, -r * 0.25)), [r, r * 0.85, r * 0.75], c, STUFF.plastic, r * 0.12)
  block(s, within(f, put(0, r, r * 0.48)), [r * 0.8, r * 0.62, r * 0.06], glow, STUFF.enamel, r * 0.05)
  block(s, within(f, put(0, r * 0.06, 0)), [r * 0.6, r * 0.06, r * 0.5], shade(c, 0.9), STUFF.plastic, r * 0.04)
}

/** A folder, the yellow kind. */
export function folder(s: Sink, f: Frame, r: number, c: RGB = YELLOW): void {
  block(s, within(f, put(0, r * 0.8, -0.06 * r)), [r, r * 0.72, 0.06 * r], shade(c, 0.86), STUFF.paper, 0.05 * r)
  block(
    s,
    within(f, put(-r * 0.5, r * 1.52, -0.06 * r)),
    [r * 0.4, r * 0.12, 0.055 * r],
    shade(c, 0.86),
    STUFF.paper,
    0.05 * r,
  )
  block(s, within(f, put(0, r * 0.7, 0.08 * r, 0, 0.12)), [r, r * 0.66, 0.05 * r], c, STUFF.paper, 0.05 * r)
}

export function cone(s: Sink, f: Frame): void {
  block(s, within(f, put(0, 0.045, 0)), [0.33, 0.045, 0.33], ORANGE, STUFF.plastic, 0.02)
  turnedOnLathe(
    s,
    f,
    [
      [0.08, 0.235, ORANGE],
      [0.32, 0.17, hex(0xffffff)],
      [0.52, 0.12, ORANGE],
      [0.76, 0.055],
      [0.8, 0.03],
    ],
    ORANGE,
    STUFF.plastic,
    16,
  )
}

export function wagonWheel(s: Sink, f: Frame, r: number, c: RGB = WOOD): void {
  const ring = Array.from({ length: 21 }, (_, i) => {
    const a = (i / 20) * 6.2832
    return {
      o: atIn(f, [Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 0]),
      x: add(mul(f.x, Math.cos(a)), f.y, Math.sin(a)),
      z: f.z,
      rx: r * 0.09,
      rz: r * 0.11,
    }
  })
  tube(s, ring, { c, stuff: STUFF.wood, segs: 8, square: 3, caps: false })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832
    tube(
      s,
      along([atIn(f, [0, 0, 0]), atIn(f, [Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, 0])], () => r * 0.05, f.z),
      { c: shade(c, 1.1), stuff: STUFF.wood, segs: 6 },
    )
  }
  drum(s, atIn(f, [0, 0, -r * 0.18]), atIn(f, [0, 0, r * 0.18]), r * 0.17, shade(c, 0.8), STUFF.wood, 10, 0.03)
}

/** The covered wagon's box and wheels; its foot is where its wheels stand. */
export function wagon(s: Sink, f: Frame): void {
  block(s, within(f, put(0, 0.85, 0)), [1.3, 0.24, 0.8], WOOD, STUFF.wood, 0.04)
  for (const y of [0.76, 0.96])
    block(s, within(f, put(0, y, 0.81)), [1.32, 0.075, 0.03], shade(WOOD, 1.16), STUFF.wood, 0.02)
  for (const x of [-0.86, 0.86]) {
    drum(s, atIn(f, [x, 0.55, -0.95]), atIn(f, [x, 0.55, 0.95]), 0.06, shade(WOOD, 0.7), STUFF.wood, 8, 0.02)
    for (const z of [-0.95, 0.95]) wagonWheel(s, within(f, put(x, 0.55, z)), 0.56, hex(0xb0703a))
  }
}
/** Its canvas: five hoops with cloth over them, its foot at the box's edge. Set down squashed when it is jumped on. */
export function canvas(s: Sink, f: Frame, wide: number, tall: number): void {
  const n = 24
  for (let i = 0; i < n; i++) {
    const [u, v] = [i / n, (i + 1) / n]
    const y = (q: number): number =>
      Math.sin(Math.PI * q) ** 0.62 * tall * (1 - 0.055 * Math.abs(Math.sin(q * Math.PI * 5)))
    const x = (q: number): number => (q - 0.5) * wide
    const m = 10
    for (let k = 0; k < m; k++) {
      const P = (q: number, j: number): V3 => {
        const a = (j / m - 0.5) * Math.PI
        const round = Math.cos(a) ** 0.5
        return atIn(f, [x(q), y(q) * (0.12 + 0.88 * round), 0.86 * Math.sin(a)])
      }
      const e = 0.01
      const N = (q: number, j: number): V3 => {
        const a = add(P(Math.min(1, q + e), j), P(Math.max(0, q - e), j), -1)
        const b = add(P(q, Math.min(m, j + e)), P(q, Math.max(0, j - e)), -1)
        const g = unit(cross(b, a))
        return g[1] < -0.2 ? mul(g, -1) : g
      }
      s.room(6)
      for (const [q, j] of [
        [u, k],
        [v, k],
        [v, k + 1],
        [u, k],
        [v, k + 1],
        [u, k + 1],
      ] as const)
        s.corner(...P(q, j), ...N(q, j), CREAM, STUFF.cloth)
    }
  }
}

/** The car of the first car game: a box, with a smaller box on it and a windscreen to roll up. Between its wheels, its nose to -x. */
export function boxCar(s: Sink, f: Frame, body: RGB = RED): void {
  block(s, within(f, put(0, 0.58, 0)), [2.3, 0.33, 0.98], body, STUFF.enamel, 0.09)
  // The cab from the side: nose, windscreen, roof, back window.
  const line: readonly (readonly [number, number])[] = [
    [-1.42, 0.9],
    [-0.22, 1.74],
    [1.1, 1.74],
    [1.62, 0.9],
  ]
  const at = (i: number, z: number, k = 1): V3 => {
    const [x, y] = line[i]!
    return atIn(f, [0.15 + (x - 0.15) * k, 1.3 + (y - 1.3) * k, z])
  }
  for (const z of [-0.86, 0.86]) {
    const n = mul(f.z, Math.sign(z))
    s.quad(at(0, z), at(3, z), at(2, z), at(1, z), n, body, STUFF.enamel)
    s.quad(
      at(0, z * 1.015, 0.74),
      at(3, z * 1.015, 0.74),
      at(2, z * 1.015, 0.74),
      at(1, z * 1.015, 0.74),
      n,
      PANE,
      STUFF.enamel,
    )
    block(s, within(f, put(0.35, 1.32, z * 1.01)), [0.06, 0.4, 0.03], body, STUFF.enamel, 0.02)
  }
  for (const [i, glass] of [
    [0, true],
    [1, false],
    [2, true],
  ] as const) {
    const [p, q] = [line[i]!, line[i + 1]!]
    const n = unit(add(mul(f.x, -(q[1] - p[1])), f.y, q[0] - p[0]))
    s.quad(at(i, -0.86), at(i + 1, -0.86), at(i + 1, 0.86), at(i, 0.86), n, body, STUFF.enamel)
    if (!glass) continue
    const P = (u: number, z: number): V3 => add(mix3(at(i, z), at(i + 1, z), u), n, 0.012)
    s.quad(P(0.14, -0.72), P(0.9, -0.72), P(0.9, 0.72), P(0.14, 0.72), n, PANE, STUFF.enamel)
  }
  for (const x of [-1.42, 1.42]) for (const z of [-0.92, 0.92]) tyre(s, within(f, put(x, 0.42, z)), 0.44)
  for (const z of [-0.62, 0.62]) {
    drum(s, atIn(f, [-2.28, 0.66, z]), atIn(f, [-2.36, 0.66, z]), 0.16, hex(0xfff3c4), STUFF.flat, 14, 0.03)
    block(s, within(f, put(2.3, 0.66, z)), [0.03, 0.09, 0.16], hex(0xff8a7a), STUFF.enamel, 0.02)
  }
  for (const x of [-2.32, 2.32]) block(s, within(f, put(x, 0.36, 0)), [0.08, 0.09, 0.95], TIN, STUFF.enamel, 0.03)
}

export function cactus(s: Sink, f: Frame, k: number): void {
  const c = hex(0x4fa35a)
  turnedOnLathe(
    s,
    f,
    [
      [0, 0.16 * k],
      [0.9 * k, 0.19 * k],
      [1.12 * k, 0.15 * k],
      [1.22 * k, 0.04 * k],
    ],
    c,
    STUFF.plastic,
    12,
  )
  for (const x of [-1, 1]) {
    const y = (x > 0 ? 0.45 : 0.62) * k
    tube(
      s,
      along(
        bend(atIn(f, [0, y, 0]), atIn(f, [x * 0.5 * k, y, 0]), atIn(f, [x * 0.48 * k, y + 0.45 * k, 0]), 8, 0.4),
        (u) => (u > 0.95 ? 0.05 : 0.11) * k,
        f.z,
      ),
      { c, segs: 10 },
    )
  }
}

/** Grandma, on the roof, where she likes it. `wave` lifts her arm. */
export function grandma(s: Sink, f: Frame, wave: number): void {
  const dress = PLUM
  turnedOnLathe(
    s,
    f,
    [
      [0, 0.5],
      [0.12, 0.52],
      [0.7, 0.3],
      [1, 0.26],
      [1.1, 0.1],
    ],
    dress,
    STUFF.cloth,
    16,
  )
  const skin = hex(0xf0bf98)
  ball(s, within(f, put(0, 1.34, 0)), [0.27, 0.29, 0.26], skin, STUFF.cheese, 14)
  ball(s, within(f, put(0, 1.44, -0.06)), [0.33, 0.27, 0.3], hex(0xdfe3e8), STUFF.fur, 14)
  ball(s, within(f, put(0, 1.76, -0.08)), [0.16, 0.14, 0.16], hex(0xdfe3e8), STUFF.fur, 10)
  ball(s, within(f, put(0, 1.3, 0.1)), [0.225, 0.22, 0.2], skin, STUFF.cheese, 12)
  for (const x of [-1, 1])
    drum(
      s,
      atIn(f, [x * 0.1, 1.33, 0.27]),
      atIn(f, [x * 0.1, 1.33, 0.31]),
      0.075,
      hex(0x4a3a55),
      STUFF.enamel,
      10,
      0.01,
    )
  const hand = atIn(f, [0.62 + 0.14 * Math.sin(wave), 1.62, 0.08])
  tube(
    s,
    along(bend(atIn(f, [0.22, 0.92, 0]), atIn(f, [0.55, 1.0, 0.05]), hand, 6, 0.6), () => 0.075, f.z),
    { c: dress, stuff: STUFF.cloth, segs: 8 },
  )
  ball(s, { ...f, o: hand }, [0.09, 0.1, 0.07], skin, STUFF.cheese, 8)
}

/** The family's car, packed by somebody in a hurry. */
export function stationWagon(s: Sink, f: Frame): void {
  boxCar(s, f, hex(0x7fae6a))
  block(s, within(f, put(0.9, 1.33, 0)), [1.3, 0.44, 0.86], hex(0x7fae6a), STUFF.enamel, 0.1)
  for (const z of [-1, 1]) block(s, within(f, put(0.3, 0.62, z * 0.985)), [1.9, 0.14, 0.012], WOOD, STUFF.wood, 0.01)
  const load: readonly (readonly [number, number, number, RGB, number])[] = [
    [-0.6, 0.3, 0.42, hex(0xa8562f), 0.1],
    [0.5, 0.36, 0.5, TEAL, -0.12],
    [1.5, 0.26, 0.45, RED, 0.2],
    [0.1, 0.24, 0.35, YELLOW, 0.35],
  ]
  let y = 1.8
  for (const [x, h, w, c, yaw] of load) {
    block(s, within(f, put(x, y + h * 0.5, 0, yaw, 0, yaw * 0.4)), [w, h * 0.5, 0.55], c, STUFF.paper, 0.06)
    y += x === 0.5 ? h * 0.9 : 0
  }
}

/** Cloth on a pole, in the wind: drawn each frame. */
export function flagCloth(s: Sink, pole: V3, w: number, h: number, t: number, c: RGB, up = 0): void {
  const n = 14
  const P = (i: number, k: number): V3 => {
    const u = i / n
    return [
      pole[0] + w * u,
      pole[1] - h * k - 0.12 * h * Math.sin(t * 3.4 - u * 3) * u + up * u,
      pole[2] + 0.2 * h * Math.sin(t * 5.2 - u * 6.5) * u,
    ]
  }
  for (let i = 0; i < n; i++) {
    const [a, b, d, e] = [P(i, 0), P(i + 1, 0), P(i + 1, 1), P(i, 1)]
    const N = (j: number): V3 => {
      const [p, q] = [P(Math.max(0, j - 1), 0), P(Math.min(n, j + 1), 0)]
      return unit([-(q[2] - p[2]), 0.15, q[0] - p[0]])
    }
    const [na, nb] = [N(i), N(i + 1)]
    s.room(6)
    for (const [p, m] of [
      [a, na],
      [b, nb],
      [d, nb],
      [a, na],
      [d, nb],
      [e, na],
    ] as const)
      s.corner(...p, ...m, c, STUFF.cloth)
  }
}

/** Little flags on a string from a to b. */
export function bunting(s: Sink, a: V3, b: V3, sag: number, n: number): void {
  const P = (u: number): V3 => {
    const p = mix3(a, b, u)
    return [p[0], p[1] - sag * 4 * u * (1 - u), p[2]]
  }
  tube(
    s,
    along(
      Array.from({ length: 17 }, (_, i) => P(i / 16)),
      () => 0.018,
      [0, 0, 1],
    ),
    { c: CREAM, stuff: STUFF.cloth, segs: 5 },
  )
  const colours = [RED, YELLOW, BLUE, GREEN, ORANGE]
  for (let i = 0; i < n; i++) {
    const [p, q] = [P((i + 0.15) / n), P((i + 0.85) / n)]
    const tip: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.62, p[2] + 0.06]
    face(s, p, q, tip, tip, colours[i % colours.length]!, STUFF.cloth)
  }
}
