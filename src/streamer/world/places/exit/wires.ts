import { add, atIn, box, hex, mix3, sub, WORLD, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, ink, line, oak, sides, wheat, white } from '../../../roll/props/kit'

// Telephone poles and what hangs between them. A pole's crossbar is a board one can stand on, 2.4 x 1.2 m; the wire comes to the
// middle of its edge and goes on at the other one.

const grey = hex(0x8a5a4a), glow = hex(0xffffff)
export const BAR = { along: 0.6, wide: 1.2, thick: 0.14 }

/** `high`: the top of its crossbar. It carries wires along x. `struck` 1: lightning runs down it. */
export function pole(s: Sink, f = WORLD, high = 9, struck = 0) {
  const c = struck ? mix3(oak, glow, struck) : oak
  const kind = struck > 0.3 ? 3 : 0
  line(s, f, [0, -1, 0], [0, high - 0.05, 0], 0.2, c, 8)
  block(s, at(f, [0, high - BAR.thick / 2, 0]), [BAR.along, BAR.thick / 2, BAR.wide], struck ? c : grey, 0.03, kind)
  for (const z of sides) {
    line(s, f, [0, high - 1.3, 0], [0, high - 0.12, 0.95 * z], 0.06, struck ? c : ink, 5)
    // The white knobs hang below: on top is room for a wheel.
    line(s, f, [0, high - 0.12, 0.85 * z], [0, high - 0.42, 0.85 * z], 0.09, struck ? glow : white, 6)
  }
  for (let i = 0; i < 7; i++) line(s, f, [0, 1.4 + i * 0.85, 0.18 * sides[i % 2]!], [0, 1.4 + i * 0.85, 0.52 * sides[i % 2]!], 0.035, ink, 4)
  block(s, at(f, [0.19, 2.6, 0], 0, 0, 0.04), [0.02, 0.26, 0.2], wheat, 0.01)
}
export function poleSolid(s: Sink, f = WORLD, high = 9) {
  box(s, at(f, [0, high / 2 - 0.2, 0]), [0.18, high / 2 - 0.2, 0.18], oak)
  box(s, at(f, [0, high - BAR.thick / 2, 0]), [BAR.along, BAR.thick / 2, BAR.wide], oak)
}

/** The line a wire hangs in: `n` pieces, `sag` metres lower in the middle. */
export function hang(a: V3, b: V3, sag: number, n = 12): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    const p = mix3(a, b, u)
    return [p[0], p[1] - 4 * sag * u * (1 - u), p[2]]
  })
}
export function wire(s: Sink, points: readonly V3[], r = 0.05, c = ink) {
  for (let i = 1; i < points.length; i++) line(s, WORLD, points[i - 1]!, points[i]!, r, c, 5)
}

/** A thin one that hangs from a pole's knobs to the next one's; `side` 1 is to its right. */
export function sideWire(s: Sink, a: V3, b: V3, side: number, sag = 1) {
  const d = sub(b, a)
  const l = Math.hypot(d[0], d[2]) || 1
  const off: V3 = [(-d[2] / l) * 0.85 * side, -0.42, (d[0] / l) * 0.85 * side]
  wire(s, hang(add(a, off), add(b, off), sag, 8), 0.03)
}

/** The far end of a wire: a socket in a wall, or a loop that was torn out. */
export function torn(s: Sink, f = WORLD) {
  const p = (x: number, y: number, z = 0): V3 => atIn(f, [x, y, z])
  const curl = [p(0, 0), p(0.3, -0.5), p(0.2, -1.2), p(-0.2, -1.5), p(-0.35, -1.1), p(-0.05, -0.9)]
  for (let i = 1; i < curl.length; i++) line(s, WORLD, curl[i - 1]!, curl[i]!, 0.05, ink, 5)
}
