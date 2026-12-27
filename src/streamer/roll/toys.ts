import { along, atIn, ball, box, hex, rod, tube, turned, within, type Frame, type Sink,
  type V3 } from '../deadwatch/ending/mesh'
import { TAU } from './course'

const soot = hex(0x252944)
const wood = hex(0xa64d34)
const butter = hex(0xffb83b)
const red = hex(0xf33940)
const milk = hex(0xfff1c9)
const orange = hex(0xff5c16)
const teal = hex(0x0e909a)

export const at = (f: Frame, o: V3, yaw = 0, pitch = 0, roll = 0) => within(f, turned(o, yaw, pitch, roll))
export const peg = (m: Sink, f: Frame, r: number, h: number, c: number, n = 12) =>
  rod(m, f.o, atIn(f, [0, h, 0]), r, hex(c), 0, n)

export function cone(m: Sink, f: Frame, k = 1) {
  box(m, at(f, [0, k * 0.063, 0]), [k * 0.445, k * 0.061, k * 0.445], soot)
  box(m, at(f, [0, k * 0.12, 0]), [k * 0.406, k * 0.033, k * 0.406], orange)
  const paint = [orange, milk, orange, milk, orange]
  const rings = [0.145, 0.46, 0.627, 0.792, 0.974, 1.147].map((y, i) => {
    const r = (0.397 - y * 0.263) * k
    return { o: atIn(f, [0, y * k, 0]), x: f.x, z: f.z, rx: r, rz: r, c: paint[i] }
  })
  tube(m, rings, { c: orange, segs: 12, stuff: 1 })
  peg(m, at(f, [0, k * 1.147, 0]), k * 0.073, k * 0.006, 0x592437, 8)
}

// The box with four wheels from the second build. The entire roof can carry the player.
export function car(m: Sink, f: Frame, color = 0xe83542) {
  const body = hex(color)
  box(m, at(f, [0, 0.88, 0]), [2.67, 0.576, 1.38], body, 1)
  box(m, at(f, [-0.23, 1.945, 0]), [1.6, 0.59, 1.26], hex(0x214769), 1)
  box(m, at(f, [-0.23, 2.565, 0]), [1.7, 0.085, 1.35], body, 1)
  for (const side of [-1, 1]) {
    box(m, at(f, [2.68, 1.027, 0.91 * side]), [0.05, 0.24, 0.28], milk, 3)
    box(m, at(f, [-2.648, 1.127, 0.99 * side]), [0.05, 0.176, 0.25], butter)
    box(m, at(f, [2.64 * side, 0.562, 0]), [0.189, 0.155, 1.42], milk)
    for (const x of [-1.78, -0.32, 1.33])
      box(m, at(f, [x, 1.97, 1.255 * side]), [0.079, 0.545, 0.037], body)
    box(m, at(f, [0, 1.25, 1.386 * side]), [2.65, 0.081, 0.012], milk)
    box(m, at(f, [0.46, 1.976, 1.267 * side], 0, 0, -0.52), [0.164, 0.578, 0.01], hex(0x5486a1))
    for (const x of [-1.69, 1.66]) {
      const wheel = at(f, [x, 0.588, 1.25 * side], 0, side * Math.PI / 2)
      peg(m, wheel, 0.672, 0.321, 0x20243a, 16)
      peg(m, at(wheel, [0, 0.32, 0]), 0.404, 0.04, 0xefe1c9)
      peg(m, at(wheel, [0, 0.36, 0]), 0.233, 0.048, 0x435776)
    }
  }
  box(m, at(f, [2.68, 1, 0]), [0.052, 0.181, 0.49], soot)
}

function spoke(m: Sink, f: Frame, side: number) {
  const ring: V3[] = []
  for (let i = 0; i <= 20; i++) {
    const p = atIn(f, [Math.sin(i * TAU / 20) * 1.12, Math.cos(i * TAU / 20) * 1.12, 0])
    ring.push(p)
    if (i % 2 === 0 && i < 20) rod(m, f.o, p, 0.073, butter, 0, 6)
  }
  tube(m, along(ring, () => 0.149, f.z), { c: wood, segs: 8 })
  rod(m, f.o, atIn(f, [0, 0, 0.31 * side]), 0.266, red)
  rod(m, atIn(f, [0, 0, 0.31 * side]), atIn(f, [0, 0, 0.359 * side]), 0.149, butter)
}

export function wagon(m: Sink, f: Frame) {
  box(m, at(f, [0, 1.68, 0]), [2.93, 0.64, 1.735], wood)
  for (let i = 0; i < 4; i++) {
    box(m, at(f, [0, 1.472 + 0.3 * i, 0]), [2.99, 0.134, 1.753], hex(i % 2 ? 0xe58743 : 0xf9a748))
  }
  for (const side of [-1, 1]) {
    for (const x of [-2.59, 0, 2.59])
      box(m, at(f, [x, 1.82, 1.77 * side]), [0.12, 0.813, 0.11], wood)
    spoke(m, at(f, [-1.977, 1.245, side * 1.974]), side)
    spoke(m, at(f, [1.977, 1.245, side * 1.974]), side)
  }
  const hoops = []
  for (let i = 0; i <= 20; i++) {
    const dent = i % 5 === 0
    const r = dent ? 1.817 : 1.915
    hoops.push({ o: atIn(f, [-2.95 + i * 0.295, 2.94, 0]), x: f.y, z: f.z, rx: r, rz: r,
      c: dent ? hex(0xe7b584) : milk })
  }
  tube(m, hoops, { c: milk, segs: 20 })
  for (const sign of [-1, 1])
    rod(m, atIn(f, [2.947 * sign, 2.976, 0]), atIn(f, [2.98 * sign, 2.976, 0]), 1.24, wood, 0, 16)
}

export function pennant(m: Sink, f: Frame, green: boolean, time = 0) {
  const h = green ? 4.32 : 2.65
  const size = green ? 1.83 : 0.947
  peg(m, f, 0.065, h, 0x4a3140)
  ball(m, at(f, [0, h, 0]), [0.142, 0.142, 0.142], butter, 1, 10)
  peg(m, f, 0.284, 0.21, 0xd73e36)
  const p = (u: number, v: number) => atIn(f, [size * u, h - 0.17 - v * size * 0.66 + Math.sin(u * 6 + time) * 0.11,
    Math.sin(u * 7 - time) * 0.18])
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
    const u = i / 8, v = j / 4
    const c = green ? hex(j === 3 ? 0x09bd72 : 0x38f45a) : (i >> 1) % 2 === j % 2 ? milk : soot
    m.quad(p(u, v), p(u + 0.125, v), p(u + 0.125, v + 0.25), p(u, v + 0.25), f.z, c, 0)
  }
}

export function crate(m: Sink, f: Frame, paint = 0xc46839) {
  box(m, f, [1.2, 1.2, 1.2], hex(paint))
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    box(m, at(f, [x, 0, y * 1.21]), [0.14, 1.2, 0.081], butter)
    box(m, at(f, [0, x, y * 1.21]), [0.87, 0.14, 0.081], butter)
  }
  box(m, at(f, [0, 0, 1.21], 0, 0, Math.PI / 4), [1.26, 0.119, 0.064], butter)
}

export function cactus(m: Sink, f: Frame) {
  for (const [x, y, h, r] of [[0, 0, 2.93, 0.376], [-0.612, 1, 1.875, 0.247], [0.58, 1.575, 2.395, 0.23]]) {
    if (x) rod(m, atIn(f, [0, y, 0]), atIn(f, [x, y, 0]), r, teal)
    rod(m, atIn(f, [x, y, 0]), atIn(f, [x, h, 0]), r, teal)
    ball(m, at(f, [x, h, 0]), [r, r, r], teal, 0, 8)
  }
  ball(m, at(f, [0.166, 3.28, 0]), [0.183, 0.167, 0.18], red, 0, 8)
}
