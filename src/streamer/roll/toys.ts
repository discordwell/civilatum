import { atIn, ball, box, hex, rod, tube, turned, within, type Frame, type Sink,
  type V3 } from '../deadwatch/ending/mesh'

const soot = hex(0x252944)
const butter = hex(0xffb83b)
const red = hex(0xf33940)
const milk = hex(0xfff1c9)
const orange = hex(0xff5c16)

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

/** `up` 1 has the pole shot up and the flag grown with it. */
export function pennant(m: Sink, f: Frame, green: boolean, time = 0, up = 0) {
  const h = green ? 2.02 + 3.1 * up : 2.65
  const size = green ? 0.96 + 0.75 * up : 0.947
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
