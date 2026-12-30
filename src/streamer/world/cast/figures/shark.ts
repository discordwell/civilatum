import { mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { traced } from '../../signs/hand'
import { figure, show, type Skin } from '../craft/figure'
import { at } from '../paint'

// The shark: plywood, sawn out with a jigsaw, twice, one for each side, with a tail between them and a jaw on a brass bolt. Somebody has painted it by hand: a white belly, an
// eye, a brow, teeth, and what it is. One counts the layers round its edge. It swims along x, its sheets stand in the plane of x and y, its middle in the origin, and it sits
// on a broomstick, on purpose.

type P2 = readonly [number, number]
export const HINGE: V3 = [0.98, 0, 0]
/** A saw does not turn on the spot: every corner is rounded a little, but those that say so. */
function sawn(points: readonly (readonly [x: number, y: number, sharp?: 1])[]): P2[] {
  let all = points
  for (let k = 0; k < 2; k++) {
    all = all.flatMap((p, i) => {
      if (p[2]) return [p]
      const [a, b] = [all[(i + all.length - 1) % all.length]!, all[(i + 1) % all.length]!], near = (q: readonly [number, number, 1?]) => [p[0] + (q[0] - p[0]) * 0.27, p[1] + (q[1] - p[1]) * 0.27] as const
      return [near(a), near(b)]
    })
  }
  return all.map(([x, y]) => [x, y] as const)
}
const about = (o: P2, all: readonly P2[]): P2[] => all.map(([x, y]) => [x - o[0], y - o[1]] as const)
const BODY = sawn([[-1.62, 0.02], [-0.5, -0.4], [0.5, -0.44], [0.98, -0.12], [1.3, 0.3], [2.62, 0.52], [2.5, 1.02], [1.35, 1.34], [0.6, 1.42], [0.1, 2.55, 1], [-0.72, 1.28], [-1.62, 0.98]])
const TAIL = sawn([[-1.4, 1.0], [-1.62, 1.02], [-2.9, 2.05, 1], [-2.25, 0.5], [-2.85, -0.5, 1], [-1.62, 0.0], [-1.4, 0.0]])
/** Round its hinge. */
const JAW = sawn([[-0.42, -0.4], [0.35, -0.5], [1.28, -0.2], [1.36, 0.06], [0.25, 0.14], [-0.2, 0.16]])
const round = (r: number, n = 18): P2[] => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 6.2832), r * Math.sin((i / n) * 6.2832)] as const)

type Bone = 'mid' | 'nose' | 'tail' | 'jaw' | 'eyeR' | 'eyeL'
type Paint = 'wood' | 'belly' | 'ink' | 'white' | 'brass' | 'stick'
/** It folds in its middle, round whoever has run into it: along a line, as a board does, and what is painted on it with it. */
const folds = ([x]: V3): readonly [Bone, Bone, number] => ['mid', x > 0 ? 'nose' : 'tail', Math.min(1, Math.abs(x) / 0.06)]
/** A stroke of a brush on it, `wide` metres. */
const stroke = (points: readonly P2[], wide: number, z = 0.187): Skin<Bone, Paint> => ({
  stuff: 'ply', paint: 'ink', pair: true, near: 1, hold: folds,
  line: { path: (t) => { const u = Math.min(points.length - 1.0001, t * (points.length - 1)), i = Math.floor(u), [a, b] = [points[i]!, points[i + 1]!]; return [a[0] + (b[0] - a[0]) * (u - i), a[1] + (b[1] - a[1]) * (u - i), z] },
    flat: (t) => { const i = Math.min(points.length - 2, Math.floor(t * (points.length - 1))), [a, b] = [points[i]!, points[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * wide, ((b[0] - a[0]) / l) * wide, 0] },
    r: 0.007, steps: Math.max(4, points.length * 2), sides: 14 },
})
/** The word, as a hand writes it: once for each side, for it is read from both. */
const word = (side: 1 | -1): Skin<Bone, Paint>[] => {
  const { paths, pen } = traced('SHARK', { high: 54, seed: 3 + side, fat: 0.62, wide: 240, crowd: true })
  return paths.flatMap((p) => p.split('M').slice(1)).map((run) => {
    const points = run.split('L').map((q) => q.trim().split(' ').map(Number)).map(([x, y]) => [-0.37 + (x! / 100) * side, 0.44 - y! / 100] as const)
    return { ...stroke(points, pen / 235, 0.187 * side), pair: false }
  })
}
const SHARK = figure({
  id: 'shark', cell: 0.1, reach: 4.3, bones: { mid: [0, 0, 0], nose: [0, 0, 0], tail: [0, 0, 0], jaw: HINGE, eyeR: [1.55, 0.92, 0.2], eyeL: [1.55, 0.92, -0.2] },
  paints: { wood: 0xf2b364, belly: 0xfff3da, ink: 0x2b2030, white: 0xfffaf0, brass: 0xffc53a, stick: 0xe3b27a },
  skins: [
    {
      stuff: 'ply', paint: ['wood', 'belly'], pair: true, hold: folds, patch: (p) => p[1] - 0.16 - 0.1 * Math.sin(p[0] * 1.3 + 0.6) - 0.09 * p[0], worn: (p) => 0.34 * Math.max(0, 1 - Math.abs(p[0] - 2.4) / 0.7) + 0.2,
      sheet: { at: [0, 0.55, 0.13], out: [0, 0, 1], outline: about([0, 0.55], BODY), thick: 0.1 },
    },
    { stuff: 'ply', paint: 'wood', bone: 'tail', hold: folds, sheet: { at: [-1.85, 0.5, 0], out: [0, 0, 1], outline: about([-1.85, 0.5], TAIL), thick: 0.12 } },
    { stuff: 'ply', paint: ['wood', 'belly'], bone: 'jaw', pair: true, patch: () => -1, worn: 0.25, sheet: { at: [HINGE[0] + 0.4, -0.16, 0.055], out: [0, 0, 1], outline: about([0.4, -0.16], JAW), thick: 0.09 } },
    // Brass bolts: where the jaw turns, and two that hold the tail.
    ...([[HINGE[0], HINGE[1], 0.11, 'nose'], [-1.5, 0.86, 0.045, 'tail'], [-1.5, 0.12, 0.045, 'tail']] as const).map(([x, y, r, bone]): Skin<Bone, Paint> => (
      { stuff: 'wire', paint: 'brass', bone, pair: true, lathe: { at: [x, y, 0.18], axis: [0, 0, 1], rows: [[0, r], [0.02, r], [0.045, r * 0.72], [0.052, 0.001]], sides: 16 } })),
    { stuff: 'ply', paint: ['ink', 'white'], bone: 'nose', pair: true, patch: () => -1, sheet: { at: [1.55, 0.92, 0.186], out: [0, 0, 1], outline: round(0.21), thick: 0.016 } },
    // The black of its eye is a disc on a pin: it goes where somebody is.
    { stuff: 'hard', paint: 'ink', bone: 'eyeR', pair: true, sheet: { at: [1.55, 0.92, 0.205], out: [0, 0, 1], outline: round(0.1, 14), thick: 0.026 } },
    stroke([[1.21, 1.2], [1.52, 1.08], [1.85, 0.955]], 0.062, 0.19),
    // Gills.
    ...[0, 1, 2].map((i) => stroke([[0.86 + i * 0.13, 0.99 - i * 0.05], [0.79 + i * 0.13, 0.76], [0.87 + i * 0.13, 0.53 + i * 0.03]], 0.018)),
    ...word(1), ...word(-1),
    ...[0, 1, 2, 3].flatMap((i): Skin<Bone, Paint>[] => {
      const [x, y] = [1.38 + i * 0.3, 0.32 + i * 0.05], tooth = { stuff: 'ply', paint: ['wood', 'white'], pair: true, patch: () => -1, worn: 0.1 } as const
      return [
        { ...tooth, bone: 'nose', sheet: { at: [x + 0.135, y + 0.01, 0.1], out: [0, 0, 1], outline: [[-0.135, 0.09], [0, -0.25], [0.135, 0.1]], thick: 0.05 } },
        { ...tooth, bone: 'jaw', sheet: { at: [HINGE[0] + 0.375 + i * 0.27, 0.13, 0.11], out: [0, 0, 1], outline: [[-0.125, -0.07], [0.125, -0.09], [0, 0.21]], thick: 0.045 } },
      ]
    }),
    { stuff: 'hard', paint: 'stick', bone: 'mid', worn: -0.8, line: { path: (t) => [-0.2, 0.5 - 4.7 * t, 0], r: 0.07, steps: 2, sides: 10 } },
  ],
})
const FIN = figure({
  id: 'fin', cell: 0.1, reach: 1.6, bones: { fin: [0, 0, 0] }, paints: { wood: 0xf2b364, stick: 0xe3b27a },
  skins: [
    { stuff: 'ply', paint: 'wood', sheet: { at: [0, 0.4, 0], out: [0, 0, 1], outline: about([0, 0.4], sawn([[-0.62, 0], [0.62, 0], [0.1, 1.2]])), thick: 0.1 } },
    { stuff: 'hard', paint: 'stick', worn: -0.8, line: { path: (t) => [0, 0.4 - 1.8 * t, 0], r: 0.045, steps: 2, sides: 8 } },
  ],
})
/** Its middle in `f`, swimming along x; `mouth` 1 is wide open, `bend` how far its two ends are pushed together. `him`: whom it looks at. */
export function shark(s: Sink, f: Frame, mouth = 0, bend = 0, him?: V3): void {
  const short = 1 - Math.abs(bend) * 0.2, a = Math.atan(0.8 * bend / short), half = (k: number): Frame => { const g = at(f, [0, 0, 0], k * a); return { ...g, x: mul(g.x, short / Math.cos(a)) } }
  const nose = half(-1), eye = (k: number): Frame => {
    const o = at(nose, [1.55, 0.92, 0.2 * k]), d = him ? [0, 1, 2].map((i) => him[i]! - o.o[i]!) : [0, 0, 0], dot = (v: V3) => v[0] * d[0]! + v[1] * d[1]! + v[2] * d[2]!, [x, y] = him ? [dot(o.x), dot(o.y)] : [0.6, -0.3]
    const l = Math.hypot(x, y, 0.5 + 0.35 * Math.abs(dot(o.z))) || 1
    return at(o, [(x / l) * 0.09, (y / l) * 0.09, 0])
  }
  show(s, SHARK, { mid: f, nose, tail: half(1), jaw: at(nose, HINGE, 0, 0, -mouth * 0.95), eyeR: eye(1), eyeL: eye(-1) })
}
/** A fin on a stick, that swims behind it: from the second time on it has one. */
export const spareFin = (s: Sink, f: Frame): void => show(s, FIN, { fin: f })
