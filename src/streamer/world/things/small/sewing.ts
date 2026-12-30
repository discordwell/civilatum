import { hex, lerp, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { drawnAlong, net, paint, ring, rounded, smoothLine, TAU, tone, turnedOn, turnedOut, worn } from './form'
import { small } from './made'

// From the box with the needles: two buttons, and a band that was round something.

const HOLES = [[-0.034, -0.034], [0.034, -0.034], [0.034, 0.034], [-0.034, 0.034]] as const
/** How high its face is, away from its middle: a dish with a soft rim round it, and round again outside. */
const face = (r: number): number => 0.05 - 0.013 * Math.max(0, 1 - (r / 0.1) ** 4) - 0.012 * Math.max(0, (r - 0.125) / 0.025) ** 2
const COTTON = worn(hex(0xc9b996), { dirt: hex(0x6d5a43), blots: 0.2, size: 0.03 })
/** What is left of its thread: over the button, down over its edge and along the ground. */
const TORN: readonly V3[] = [[0.034, 0.056, -0.034], [-0.034, 0.052, 0.034], [-0.05, 0.062, 0.05], [-0.1, 0.066, 0.075], [-0.15, 0.045, 0.1], [-0.185, 0.008, 0.13], [-0.235, 0.007, 0.12], [-0.27, 0.007, 0.15]]
function button(s: Sink, far: boolean, c: RGB, thread: boolean): void {
  const skin = worn(c, { under: tone(c, 1.5), rubbed: 0.55, dirt: tone(c, 0.3), dirty: 0.9, blots: 0.12, size: 0.1, dust: 0.07 }), look = { stuff: STUFF.gloss, soft: 42 }
  const n = far ? 12 : 28, edge = 0.128
  // Round its edge, from the face's rim down to where it lies.
  paint(s, turnedOn((far ? [[0, 0.13], [0.03, 0.15], [face(edge), edge], [0.05, 0]] : [[0, 0.03], [0, 0.128], [0.004, 0.139], [0.013, 0.147], [0.026, 0.15], [0.037, 0.147], [0.046, 0.14], [face(edge), edge]]) as [number, number][], n), skin, look)
  if (far) {
    for (const [x, z] of HOLES) paint(s, net(5, 1, (u, v) => [x * 1.15 + Math.sin(u * TAU) * 0.019 * (1 - v), 0.053, z * 1.15 + Math.cos(u * TAU) * 0.019 * (1 - v)], { round: true }), tone(c, 0.25))
    if (thread) paint(s, drawnAlong(TORN, ring(0.011, 3)), COTTON)
    return
  }
  // Its face in four quarters, each round a hole.
  for (const [k, [hx, hz]] of HOLES.entries()) {
    const from = k * TAU / 4 + Math.PI, turn = (x: number, z: number) => [x * Math.cos(from) - z * Math.sin(from), x * Math.sin(from) + z * Math.cos(from)] as const
    const line = [...[0, 0.34, 0.67].map((t) => [t * edge, 0] as const), ...Array.from({ length: 8 }, (_, i) => [Math.cos(i / 28 * TAU) * edge, Math.sin(i / 28 * TAU) * edge] as const), ...[1, 0.67, 0.34].map((t) => [0, t * edge] as const)].map(([x, z]) => turn(x, z))
    const m = line.length, first = Math.atan2(line[0]![1] - hz, line[0]![0] - hx), at = (i: number, t: number): readonly [number, number] => {
      const [x, z] = line[i % m]!, a = first + (i / m) * TAU
      return [lerp(hx + Math.cos(a) * 0.0185, x, t), lerp(hz + Math.sin(a) * 0.0185, z, t)]
    }
    paint(s, turnedOut(net(m, 5, (u, v) => {
      const row = Math.round(v * 5), [x, z] = at(Math.round(u * m), [0, 0, 0.1, 0.4, 0.7, 1][row]!), y = face(Math.hypot(x, z))
      return [x, row ? y - (row === 1 ? 0.004 : 0) : 0.002, -z]
    }, { round: true })), skin, look)
  }
  if (!thread) return
  // What held it. It came up through one hole and went down through the next, and there it tore.
  const line: V3[] = [[-0.034, 0.012, 0.034], [-0.034, 0.045, 0.034], [-0.018, 0.057, 0.02], [0.012, 0.058, -0.012], [0.034, 0.048, -0.034], [0.036, 0.01, -0.036]]
  for (const side of [-0.006, 0.006]) paint(s, drawnAlong(smoothLine(line.map(([x, y, z]) => [x + side, y, z + side] as const), 9), ring(0.0065, 4)), COTTON, { stuff: STUFF.cloth, soft: 80 })
  paint(s, drawnAlong(smoothLine([[-0.034, 0.04, 0.034], ...TORN.slice(2)], 14), ring(0.0075, 4)), COTTON, { stuff: STUFF.cloth, soft: 80 })
  for (const [x, z] of [[-0.03, 0.024], [-0.036, 0.002], [-0.026, -0.016]] as const) paint(s, drawnAlong([[-0.262, 0.007, 0.145], [-0.268 + x * 0.6, 0.012, 0.15 + z * 0.7], [-0.268 + x * 1.3, 0.004, 0.15 + z * 1.4]], ring(0.003, 3)), COTTON, { stuff: STUFF.cloth })
}
export const buttonRed = small('buttonRed', [0.46, 0.07, 0.32], (s, far) => button(s, far, hex(0x9d2f36), true), { floor: 'wood' })
export const buttonBlue = small('buttonBlue', [0.3, 0.052, 0.3], (s, far) => button(s, far, hex(0x2f5f88), false), { floor: 'wood' })

/** An elastic band the way it falls: an eight that is not quite one, lying flat here and on its edge there. */
function band(s: Sink, far: boolean): void {
  const n = far ? 22 : 76, twist = (u: number) => 0.9 * Math.sin(u * TAU + 0.6) + 0.5 * Math.sin(u * 2 * TAU)
  const line = Array.from({ length: n }, (_, i): V3 => {
    const u = i / n, a = u * TAU, t = twist(u), over = Math.exp(-(((u - 0.5) / 0.09) ** 2))
    return [0.44 * Math.sin(a) + 0.05 * Math.cos(2 * a), 0.028 * Math.abs(Math.cos(t)) + 0.01 * Math.abs(Math.sin(t)) + over * 0.052, 0.27 * Math.sin(2 * a + 0.35) + 0.07 * Math.cos(a)]
  })
  paint(s, drawnAlong(line, rounded(0.0095, 0.027, 0.006, far ? 0 : 1), { loop: true, twist }), worn(hex(0xa3522f), { under: hex(0xc98a5e), rubbed: 0.8, dirt: hex(0x54281a), blots: 0.16, size: 0.12, dust: 0.1 }), { soft: 60 })
}
export const elasticBand = small('elasticBand', [0.98, 0.1, 0.72], band, { floor: 'rubber' })
