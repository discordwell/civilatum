// Where the endings happen: the depot yard at night with the number 07 waiting in it, and the depot floor.
import { letter, widthOf, word } from './letters'
import type { Slab } from './letters'
import { STUFF, Sink, WORLD, add, along, ball, box, hex, mul, rod, shade, tube, turned } from './mesh'
import type { Frame, RGB, V3 } from './mesh'

const { cloth, gloss, glow, brass, brick, bulb, leather } = STUFF
const at = (x: number, y: number, z: number): Frame => ({ ...WORLD, o: [x, y, z] })

const ENAMEL = hex(0xb5302c)
const CREAM = hex(0xf2e4bd)
const IRON = hex(0x20262d)
const LAMP = hex(0xffd27a)

/** How far behind her the tram stands, how high its roof is, and the top of its blind when that says where it stands. */
export const TRAM = { z: -11, top: 3.05, blind: 3.26, long: 5.6 }

const BLIND: Slab = { front: LAMP, side: LAMP, depth: 0.05, stuff: glow }

/** `stop`: where it waits for her, when that is not the depot. */
export function yard(stop: string | null = null): Sink {
  const s = new Sink()
  const z = TRAM.z
  const l = TRAM.long
  // Rails, set in the ground, one pair under the tram and one across the yard behind her.
  for (const r of [-1.1, -2.2, z + 0.75, z - 0.75]) box(s, at(0, 0.012, r), [40, 0.014, 0.035], hex(0x9aa7b4), brass)

  // The tram, side on: red below, cream above, a row of lit windows, doors, a number.
  box(s, at(0, 0.42, z), [l * 0.92, 0.16, 0.95], IRON, leather)
  const body = (y0: number, y1: number, c: RGB, out = 0): void => box(s, at(0, (y0 + y1) / 2, z),
    [l + out, (y1 - y0) / 2, 1.15 + out], c, gloss)
  body(0.5, 1.28, ENAMEL)
  body(1.28, 1.36, hex(0xf0b43c), 0.015)
  body(1.36, 2.62, CREAM)
  body(2.62, 2.7, ENAMEL, 0.02)
  body(2.7, 2.92, hex(0x3b4650), -0.12)
  body(2.92, TRAM.top, hex(0x2d363f), -0.45)
  for (const x of [-1, 1]) {
    tube(s, [0.5, 1.36, 2.62].map((y) => ({ o: [x * l, y, z] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: 0.5,
      rz: 1.15 })), { c: ENAMEL, stuff: gloss, segs: 20, square: 3 })
    box(s, at(x * (l + 0.35), 2.0, z), [0.17, 0.4, 0.9], hex(0xffcf73), glow)
    ball(s, at(x * (l + 0.48), 0.88, z + 0.55), [0.08, 0.13, 0.13], hex(0xfff2c0), glow, 12)
    for (const w of [0.62, 0.36]) for (const side of [-1, 1]) tube(s,
      along([[x * l * w, 0.27, z + side * 0.8], [x * l * w, 0.27, z + side * 0.9]], () => 0.27, [1, 0, 0]),
      { c: hex(0x596570), stuff: brass, segs: 20 })
  }
  const front = z + 1.155
  const n = 9
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 1.16
    const door = i === 1 || i === 7
    box(s, at(x, door ? 1.62 : 1.98, front), [0.46, door ? 0.92 : 0.44, 0.02], shade(ENAMEL, 0.55), gloss)
    for (const half of door ? [-1, 1] : [0]) {
      box(s, at(x + half * 0.21, 1.98, front + 0.012), [door ? 0.17 : 0.41, 0.39, 0.016], hex(0xffc765), glow)
      box(s, at(x + half * 0.21, 1.98 + 0.17, front + 0.016), [door ? 0.17 : 0.41, 0.012, 0.016], CREAM, cloth)
    }
    // Straps hanging inside, and the backs of seats.
    if (!door) {
      box(s, at(x, 1.67, front + 0.02), [0.32, 0.09, 0.012], hex(0x9a4a2a), cloth)
      for (const k of [-0.2, 0.05, 0.28]) box(s, at(x + k, 2.2, front + 0.02), [0.012, 0.06, 0.012], hex(0x6a4020),
        cloth)
    }
  }
  // The number, on a plate below the windows, both ends.
  for (const x of [-2.32, 2.32]) {
    box(s, at(x, 0.9, front + 0.012), [0.5, 0.34, 0.02], CREAM, gloss)
    letter(s, '0', at(x - 0.21, 0.9, front + 0.05), 0.48, { front: ENAMEL, side: shade(ENAMEL, 0.6), depth: 0.1,
      stuff: gloss })
    letter(s, '7', at(x + 0.21, 0.9, front + 0.05), 0.48, { front: ENAMEL, side: shade(ENAMEL, 0.6), depth: 0.1,
      stuff: gloss })
  }
  // Its number, and on another day where it stands.
  const blind = stop ? `07 ${stop}` : '07'
  const tall = stop ? 0.42 : 0.22
  box(s, at(0, stop ? 2.94 : 2.83, z + 1.06), [stop ? (tall * widthOf(blind)) / 2 + 0.2 : 1.35, stop ? 0.3 : 0.15, 0.04], hex(0x15100a), gloss)
  word(s, blind, at(0, stop ? 2.94 : 2.83, z + 1.12), tall, BLIND)
  // Its arm up to the wire.
  rod(s, [0.6, 3.05, z], [1.7, 3.5, z], 0.03, IRON)
  rod(s, [1.7, 3.5, z], [0.8, 4.05, z], 0.03, IRON)
  rod(s, [0.8, 4.06, z - 0.6], [0.8, 4.06, z + 0.6], 0.03, IRON)
  rod(s, [-40, 4.1, z], [40, 4.1, z], 0.012, IRON)

  // Lamp posts with a string of bulbs between them, sagging.
  const posts: V3[] = [[-6.6, 4.5, -3.9], [6.6, 4.5, -3.9]]
  for (const p of posts) {
    rod(s, [p[0], 0, p[2]], p, 0.055, IRON, leather, 10)
    rod(s, p, add(p, [Math.sign(p[0]) * -0.5, 0.12, 0]), 0.035, IRON)
    ball(s, at(p[0] - Math.sign(p[0]) * 0.55, p[1] + 0.02, p[2]), [0.16, 0.1, 0.16], LAMP, glow, 12)
    ball(s, at(p[0], 0.1, p[2]), [0.16, 0.16, 0.16], IRON, leather, 10)
  }
  // Roofs behind, saw-toothed, with a few windows somebody left on.
  for (let i = -9; i <= 9; i++) {
    const x = i * 3.6
    const h = 2.4 + ((i * i * 7) % 5) * 0.3
    const c = hex(0x101a28)
    box(s, at(x, h / 2, -19), [1.82, h / 2, 1], c, cloth)
    s.quad([x - 1.8, h, -18], [x + 1.8, h, -18], [x + 1.8, h + 1.1, -18], [x - 1.8, h, -18], [0, 0, 1], c, cloth)
    if ((i * 5 + 20) % 3 === 0) for (const k of [-0.9, 0, 0.9]) box(s, at(x + k, h * 0.62, -17.98), [0.24, 0.3, 0.02],
      hex(0xe89a3c), glow)
  }
  rod(s, [-9.5, 0, -20], [-9.5, 7.4, -20], 0.42, hex(0x0f1825), cloth, 12)
  return s
}

/** The sign at the stop: a pole, a red plate with the number, and under it the name of the place. */
export function stopSign(s: Sink, stop: string, x: number, z: number): void {
  const k = 0.135
  const half = (k * widthOf(stop)) / 2 + 0.08
  rod(s, [x, 0, z], [x, 2, z], 0.026, hex(0x59636c), brass, 10)
  ball(s, at(x, 0.03, z), [0.16, 0.06, 0.16], IRON, leather, 12)
  box(s, at(x, 1.84, z + 0.03), [0.2, 0.17, 0.018], ENAMEL, gloss)
  word(s, '07', at(x, 1.84, z + 0.06), 0.2, { front: CREAM, side: shade(CREAM, 0.6), depth: 0.05, stuff: gloss })
  box(s, at(x, 1.51, z + 0.03), [half + 0.018, 0.13, 0.014], IRON, gloss)
  box(s, at(x, 1.51, z + 0.036), [half, 0.112, 0.016], CREAM, gloss)
  word(s, stop, at(x, 1.51, z + 0.06), k, { front: hex(0x1f3a55), side: hex(0x10202f), depth: 0.05, stuff: gloss })
}

/** The bulbs strung over the yard: they swing a little, so they are made anew each frame. */
export function festoon(s: Sink, t: number): void {
  const [a, b]: [V3, V3] = [[-6.6, 4.5, -3.9], [6.6, 4.5, -3.9]]
  const n = 22
  const p = (u: number): V3 => [a[0] + (b[0] - a[0]) * u,
    4.5 - 5.2 * u * (1 - u) * 0.62 + 0.03 * Math.sin(t * 1.7 + u * 9),
    a[2] + 0.12 * Math.sin(t * 1.1 + u * 5) * u * (1 - u) * 4]
  tube(s, along(Array.from({ length: n * 2 + 1 }, (_, i) => p(i / (n * 2))), () => 0.012, [0, 0, 1]),
    { c: IRON, segs: 5, caps: false })
  const tints = [hex(0xffd27a), hex(0xff6a4d), hex(0x7fe3ff), hex(0xffe9a8)]
  for (let i = 1; i < n; i++) ball(s, { ...WORLD, o: add(p(i / n), [0, -0.075, 0]) }, [0.052, 0.068, 0.052],
    tints[i % 4]!, bulb, 8)
}

/** The depot from the floor: glazed brick, a dead lamp, a live one, and not much else worth looking at. */
export function floor(): Sink {
  const s = new Sink()
  const z = -4.2
  box(s, at(0, 4, z - 0.2), [16, 4.4, 0.2], hex(0x451010), brick)
  box(s, at(0, 1.55, z + 0.02), [16, 0.09, 0.03], hex(0x8a5a22), gloss)
  box(s, at(0, 0.12, z + 0.03), [16, 0.12, 0.05], hex(0x2a1214), gloss)
  for (const x of [-7, -3.4, 3.4, 7]) {
    box(s, at(x, 3, z + 0.35), [0.2, 3.2, 0.2], hex(0x1c0b0d), leather)
    for (let i = 0; i < 9; i++) ball(s, at(x + (i % 2 ? 0.12 : -0.12), 0.4 + i * 0.6, z + 0.56), [0.025, 0.025, 0.02],
      hex(0x6a3a34), brass, 6)
  }
  for (let i = -4; i <= 4; i++) box(s, at(i * 1.9, 5.7, -1.2), [0.09, 0.16, 4], hex(0x12070a), leather)
  for (const x of [-2.1, 2.1]) {
    rod(s, [x, 5.7, -1.6], [x, 4.2, -1.6], 0.018, IRON)
    tube(s, [[4.2, 0.06], [4.12, 0.1], [3.98, 0.34]].map(([y, r]) => ({ o: [x, y!, -1.6] as V3, x: [1, 0, 0] as V3,
      z: [0, 0, 1] as V3, rx: r!, rz: r! })), { c: hex(0x3a1a1c), stuff: gloss, segs: 18, caps: false })
    ball(s, at(x, 4.0, -1.6), [0.13, 0.1, 0.13], hex(0xff6b45), glow, 12)
  }
  return s
}

/** A cord with a handle, and the brass bell it rings, up in the light. */
export function cord(s: Sink, x: number, y: number, z: number, pull: number, swing: number): void {
  const top: V3 = [x * 1.02, y + 0.62, z - 0.1]
  const end: V3 = [x, y, z]
  tube(s, along([add(top, [0, 1.6, 0]), top, end], () => 0.011, [1, 0, 0]),
    { c: hex(0x8a5a2e), stuff: leather, segs: 7 })
  tube(s, along([add(end, [0, 0.045, 0]), add(end, [0, -0.05, 0]), add(end, [0, -0.085, 0])], (u) => 0.02 + 0.012 * u,
    [1, 0, 0]), { c: hex(0xb5302c), stuff: gloss, segs: 10 })
  const b = turned(add(top, [Math.sign(x) * 0.02, -0.02 * pull, 0.03]), 0, 0, swing)
  const ring = (d: number, r: number): { o: V3; x: V3; z: V3; rx: number; rz: number } => ({ o: add(b.o, b.y, -d),
    x: b.x, z: mul(b.z, -1), rx: r, rz: r })
  tube(s, [ring(-0.02, 0.02), ring(0, 0.05), ring(0.04, 0.085), ring(0.11, 0.1), ring(0.155, 0.135),
    ring(0.17, 0.14)], { c: hex(0xf2b632), stuff: brass, segs: 20, caps: false })
  ball(s, { ...b, o: add(add(b.o, b.y, -0.17), b.x, swing * 0.12) }, [0.03, 0.034, 0.03], hex(0xc98a1c), brass, 10)
}
