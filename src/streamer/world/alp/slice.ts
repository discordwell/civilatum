import { add, atIn, cross, sub, tube, unit, type Frame, type RGB, type Ring, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { ALP } from './stuff'

// Whoever wants a lift has a slice of a branch hanging round his neck, and burnt into it what he wants: a lettuce, a pond, a hollow. Bark round it, rings in it, brown lines as a hot nail leaves them. It is a thing and no sign: it swings on its string, it lies in the light of the place, and when he is home it hangs there from
// a twig for good.
//
//   slice(sink, frame, 'lettuce', 0.4)     its middle in the origin of the frame, z to whoever looks, y up, so many metres from the middle to the bark

/** What one may want. Each a list of strokes in a circle of radius 1: points, and how thick. */
export const WANTS = ['lettuce', 'pond', 'hollow', 'hedge', 'rocks', 'nest'] as const
export type Want = (typeof WANTS)[number]
type Stroke = readonly [wide: number, ...points: readonly (readonly [number, number])[]]
const bow = (cx: number, cy: number, r: number, from: number, to: number, n = 9, flat = 1): readonly (readonly [number, number])[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * flat] as const })
const P = Math.PI
const DRAWN: Readonly<Record<Want, readonly Stroke[]>> = {
  // A head of lettuce: leaf round leaf, with a crinkled edge.
  lettuce: [
    [0.085, ...bow(0, -0.08, 0.6, -P * 0.92, P * 0.0, 12).map(([x, y], i) => [x * (1 + (i % 2) * 0.09), y * (1 + (i % 2) * 0.07)] as const)], [0.085, [-0.6, -0.1], [-0.66, 0.12], [-0.5, 0.2], [-0.5, 0.4], [-0.3, 0.38], [-0.2, 0.58], [0, 0.48], [0.2, 0.58], [0.3, 0.38], [0.5, 0.4], [0.5, 0.2], [0.66, 0.12], [0.6, -0.08]],
    [0.065, [0, -0.62], [-0.04, -0.2], [0, 0.3]], [0.05, [-0.02, -0.36], [-0.26, -0.12]], [0.05, [-0.02, -0.3], [0.24, -0.08]], [0.05, [-0.03, -0.08], [-0.2, 0.14]], [0.05, [0, -0.04], [0.2, 0.16]], [0.06, ...bow(-0.26, -0.1, 0.32, P * 0.62, P * 1.35, 6)], [0.06, ...bow(0.26, -0.1, 0.32, P * 0.38, -P * 0.35, 6)],
  ],
  // Water in rings, two reeds, a lily.
  pond: [
    [0.075, ...bow(0, -0.3, 0.66, 0, 2 * P, 22, 0.42)], [0.055, ...bow(-0.08, -0.3, 0.4, 0.2, P * 1.7, 14, 0.4)], [0.05, ...bow(-0.1, -0.3, 0.17, 0, 2 * P, 10, 0.42)], [0.065, [0.34, -0.2], [0.36, 0.22], [0.3, 0.62]], [0.14, [0.31, 0.42], [0.29, 0.66]], [0.06, [0.5, -0.16], [0.5, 0.12], [0.58, 0.44]], [0.12, [0.56, 0.3], [0.59, 0.48]], [0.055, [0.36, 0.06], [0.16, 0.34]],
  ],
  // A trunk, a hole in it, and a crescent where somebody sleeps.
  hollow: [
    [0.085, [-0.42, -0.74], [-0.34, -0.3], [-0.36, 0.2], [-0.62, 0.6]], [0.085, [0.42, -0.74], [0.33, -0.3], [0.36, 0.18], [0.66, 0.5]], [0.07, [-0.2, 0.7], [-0.06, 0.42], [0.16, 0.7]], [0.09, ...bow(0, -0.12, 0.23, 0, 2 * P, 16, 1.3)], [0.06, ...bow(0.02, -0.2, 0.13, P * 0.95, P * 2.1, 7)], [0.05, [-0.2, -0.74], [-0.17, -0.55]], [0.05, [0.16, -0.76], [0.19, -0.56]],
  ],
  // His mother: a ball of quills with a nose.
  hedge: [
    ...Array.from({ length: 9 }, (_, i): Stroke => { const a = P * (0.06 + i * 0.112), [c, n] = [Math.cos(a), Math.sin(a)]; return [0.055, [c * 0.4 - 0.06, n * 0.36 - 0.22], [c * 0.72 - 0.1, n * 0.66 - 0.2]] }), [0.08, ...bow(-0.06, -0.24, 0.42, P * 0.02, P * 1.0, 10, 0.86)], [0.075, [-0.48, -0.26], [-0.4, -0.44], [0.3, -0.46], [0.62, -0.36], [0.4, -0.16]], [0.14, [0.6, -0.34], [0.63, -0.35]], [0.1, [0.34, -0.24], [0.36, -0.25]],
  ],
  // Three peaks, and somebody small who stands up straight before them.
  rocks: [
    [0.08, [-0.78, -0.4], [-0.44, 0.2], [-0.3, 0.02], [0.04, 0.6], [0.36, 0.04], [0.5, 0.22], [0.8, -0.38]], [0.05, [-0.1, 0.36], [0.0, 0.26], [0.08, 0.36], [0.18, 0.24]], [0.06, [-0.72, -0.44], [0.74, -0.44]], [0.17, [-0.02, -0.38], [-0.02, -0.14]], [0.14, [0, 0.0], [0.02, 0.0]],
  ],
  // A bowl of straw, and three eggs in it.
  nest: [
    [0.09, ...bow(0, 0, 0.66, P * 1.02, P * 1.98, 12, 0.9)], [0.06, ...bow(0.02, -0.04, 0.56, P * 1.06, P * 1.94, 10, 0.74)], [0.06, [-0.74, -0.02], [-0.3, -0.12], [0.3, -0.06], [0.76, -0.06]], [0.045, [-0.8, 0.12], [-0.5, -0.06]], [0.045, [0.82, 0.12], [0.5, -0.08]], ...[-0.33, 0, 0.33].map((x): Stroke => [0.065, ...bow(x, 0.04 + (x ? 0 : 0.06), 0.17, -0.1, P * 1.1, 9, 1.35)]),
  ],
}

const WOOD: RGB = [0.8, 0.67, 0.47], RIM: RGB = [0.7, 0.54, 0.34], BARK: RGB = [0.26, 0.19, 0.14], BURNT: RGB = [0.115, 0.06, 0.035]
/** `both`: it turns in the wind, and has the same on its back. */
export function slice(sink: Sink, f: Frame, want: Want, r: number, both = false): void {
  const thick = 0.16, n = 48, edge = (a: number): number => 1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7), ring = (z: number, k: number, c?: RGB): Ring => ({ o: atIn(f, [0, 0, z * r]), x: f.x, z: f.y, rx: k * r, rz: k * r, c })
  tube(sink, [ring(-thick, 0.94), ring(-thick * 0.6, 1), ring(thick * 0.6, 1), ring(thick, 0.94)], { c: BARK, stuff: ALP.bark, segs: n, wave: edge0(edge), caps: false })
  // The cut: a little darker towards the bark.
  for (const k of [1, -1]) for (let i = 0; i < n; i++) {
    const p = (u: number, q: number): V3 => { const a = (u / n) * P * 2; return atIn(f, [Math.cos(a) * q * r * edge(a), Math.sin(a) * q * r * edge(a), k * thick * r]) }, z: V3 = [f.z[0] * k, f.z[1] * k, f.z[2] * k], o = atIn(f, [0, 0, k * thick * r])
    if (k > 0 || both) { sink.quad(o, p(i, 0.7), p(i + 1, 0.7), o, z, WOOD, ALP.cut); sink.quad(p(i, 0.7), p(i, 0.95), p(i + 1, 0.95), p(i + 1, 0.7), z, RIM, ALP.cut) }
    else sink.quad(p(i, 0.95), o, o, p(i + 1, 0.95), z, RIM, ALP.cut)
  }
  const back: Frame = { o: f.o, x: [-f.x[0], -f.x[1], -f.x[2]], y: f.y, z: [-f.z[0], -f.z[1], -f.z[2]] }
  for (const side of both ? [f, back] : [f]) for (const [wide, ...points] of DRAWN[want]) stroke(sink, side, points, wide, r, thick * r + 0.006 * r)
}
const edge0 = (edge: (a: number) => number) => (a: number): number => edge(a) - 1
/** A line on it, burnt in: flat, round at its ends. */
function stroke(sink: Sink, f: Frame, points: readonly (readonly [number, number])[], wide: number, r: number, z: number): void {
  const at = (x: number, y: number): V3 => atIn(f, [x * r * 0.88, y * r * 0.88, z]), all = points.map(([x, y]) => at(x, y))
  for (let i = 0; i < all.length - 1; i++) {
    const a = all[i]!, b = all[i + 1]!, d = unit(sub(b, a)), side = cross(f.z, d), h = (wide * r) / 2, [a2, b2] = [add(a, d, -h * 0.5), add(b, d, h * 0.5)]
    sink.quad(add(a2, side, -h), add(b2, side, -h), add(b2, side, h), add(a2, side, h), f.z, BURNT, ALP.cut)
  }
}

/** The string from which it hangs: from two points of somebody's neck down to its upper edge. */
export function string(sink: Sink, a: V3, b: V3, f: Frame, r: number, wide = 0.028): void {
  const top = atIn(f, [0, r * 0.93, 0])
  for (const p of [a, b]) {
    const x = unit(cross(sub(top, p), f.z)), mid = add([(p[0] + top[0]) / 2, (p[1] + top[1]) / 2, (p[2] + top[2]) / 2], f.y, -0.06 * r)
    tube(sink, [p, mid, top].map((o): Ring => ({ o, x, z: f.z, rx: wide, rz: wide })), { c: [0.5, 0.4, 0.27], stuff: ALP.rope, segs: 6 })
  }
}
