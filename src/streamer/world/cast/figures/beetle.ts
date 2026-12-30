import { clamp, cross, mul, sub, unit, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { type Live, blink } from '../craft/alive'
import { figure, show, type Skin } from '../craft/figure'
import { at } from '../paint'

// The beetle: glazed clay, dipped in blue and fired, his feet and the rims of his wings left bare. Both wings broke once, and somebody has mended them with gold. His legs are
// two pieces each, held together with brass wire. He looks along +x, 2.6 m long, his feet on y 0.

const HEAD: V3 = [1.24, 1.12, 0], HINGE: V3 = [0.55, 1.5, 0.3]
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, z]
const joints = ['thighA', 'thighB', 'thighC', 'shinA', 'shinB', 'shinC'] as const
type Leg = `${typeof joints[number]}${'R' | 'L'}`
type Bone = 'body' | 'head' | 'wingR' | 'wingL' | 'feelerR' | 'feelerL' | 'lip' | Leg
type Paint = 'shell' | 'wing' | 'belly' | 'leg' | 'lip' | 'white' | 'brass' | 'fan'
/** One wing case: half an egg, hollow below, so that one sees how thick the clay is when he lifts it. */
const wing = (e: 'R' | 'L', k: 1 | -1): Skin<Bone, Paint> => ({
  stuff: 'glaze', paint: 'wing', bone: `wing${e}`, table: `wing${e}`, soft: 0.03, cell: 0.85, seam: () => 0.78, up: [1, 0, 0], round: [-0.35, 0.95, 0],
  worn: (p) => 1.05 * clamp((1.02 - p[1]) / 0.1) + 0.55 * clamp((0.03 - p[2] * k) / 0.03),
  lumps: [
    { at: [-0.35, 1.04, 0.09 * k], r: [1.22, 0.86, 0.82], turn: [0.05 * k] },
    { at: [-0.35, 0.86, 0.05 * k], r: [1.06, 0.8, 0.66], cut: true },
    { at: [-0.35, 0.42, 0], r: [3, 0.44, 3], box: 0.02, cut: true, soft: 0.05 },
    { at: [-0.35, 1, -1.985 * k], r: [3, 3, 2], box: 0.02, cut: true, soft: 0.05 },
  ],
})
const leg = (n: 'A' | 'B' | 'C'): Skin<Bone, Paint>[] => [
  { stuff: 'glaze', paint: 'leg', bone: `thigh${n}R`, pair: true, table: 'leg', soft: 0.06, cell: 0.75, worn: (p) => 0.9 * clamp((p[0] - 0.93) / 0.06), lumps: [{ at: [0, 0, 0], to: [0.96, 0, 0], r: 0.115, thin: 0.085 }, { at: [0.3, 0.01, 0], r: [0.32, 0.135, 0.13] }] },
  { stuff: 'wire', paint: 'brass', bone: `shin${n}R`, pair: true, table: 'leg', near: 1, line: { path: (t) => { const a = t * Math.PI * 2; return [0.03 * Math.cos(a), 0.12 * Math.sin(a), 0.03 * Math.sin(a * 2)] }, r: 0.022, steps: 14, closed: true, sides: 5 } },
  { stuff: 'glaze', paint: 'leg', bone: `shin${n}R`, pair: true, table: 'leg', soft: 0.05, cell: 0.75, worn: (p) => 1.1 * clamp((p[0] - 0.86) / 0.05), lumps: [{ at: [0.04, 0, 0], to: [0.95, 0, 0], r: 0.09, thin: 0.062 }, { at: [0.97, 0, 0], r: [0.1, 0.115, 0.13] }] },
]
const BEETLE = figure({
  id: 'beetle', cell: 0.075, reach: 2.2,
  bones: {
    body: [0, 0, 0], head: HEAD, wingR: HINGE, wingL: [HINGE[0], HINGE[1], -HINGE[2]], feelerR: h(0.5, 0.05, 0.42), feelerL: h(0.5, 0.05, -0.42), lip: h(0.5, -0.2, 0),
    ...(Object.fromEntries(joints.flatMap((j) => [[`${j}R`, [0, 0, 0]], [`${j}L`, [0, 0, 0]]])) as unknown as Record<Leg, V3>),
  },
  paints: { shell: 0x243a8c, wing: 0x263f9a, belly: 0x9a5a3c, leg: 0x2e2650, lip: 0x7389d6, white: 0xfff5d7, brass: 0xd9a23a, fan: 0xe58437 },
  skins: [
    // Below he is bare clay, as whatever stands on its foot in the kiln.
    { stuff: 'glaze', paint: 'belly', bone: 'body', soft: 0.12, worn: 0.9, lumps: [{ at: [-0.3, 0.98, 0], r: [1.12, 0.5, 0.74] }] },
    { stuff: 'glaze', paint: 'shell', bone: 'body', soft: 0.08, worn: (p) => clamp((0.6 - p[1]) / 0.12), lumps: [{ at: [0.78, 1.06, 0], r: [0.56, 0.62, 0.78] }, { at: [0.42, 1.16, 0], r: [0.3, 0.6, 0.72] }] },
    wing('R', 1), wing('L', -1),
    { stuff: 'glaze', paint: 'shell', bone: 'head', soft: 0.09, cell: 0.8, worn: (p) => 0.62 * clamp((p[1] - HEAD[1] - 0.4) / 0.06), lumps: [{ at: h(0.18, 0, 0), r: [0.48, 0.44, 0.52] }, { at: h(0.36, 0.26, 0.24), r: 0.2 }, { at: h(0.36, 0.26, -0.24), r: 0.2 }] },
    { stuff: 'glaze', paint: 'lip', bone: 'lip', soft: 0.06, cell: 0.7, lumps: [{ at: h(0.5, -0.2, 0), r: [0.3, 0.145, 0.44] }] },
    { stuff: 'eye', paint: 'shell', bone: 'head', pair: true, bead: { at: h(0.45, 0.28, 0.24), r: [0.2, 0.25, 0.19], out: [0.97, 0.04, 0.22] } },
    { stuff: 'wire', paint: 'brass', bone: 'feelerR', pair: true, aside: true, line: { path: (t) => h(0.5 + 0.35 * t, 0.05 + 0.3 * Math.sin(t * 1.5), 0.42 + 0.26 * t), r: 0.03, steps: 9, sides: 7 } },
    // A little fan at its end.
    ...[-1, 0, 1].map((k): Skin<Bone, Paint> => ({ stuff: 'glaze', paint: 'fan', bone: 'feelerR', pair: true, near: k ? 1 : undefined, aside: true, cell: 0.55, soft: 0.04, lumps: [{ at: h(0.87 + 0.05 * Math.abs(k), 0.36 + 0.055 * k, 0.69 + 0.03 * k), r: [0.125, 0.03, 0.085], turn: [-0.3, 0, 0.35 + 0.4 * k] }] })),
    ...leg('A'), ...leg('B'), ...leg('C'),
  ],
})

export interface Beetling {
  /** From the body to the knee to the foot, in his own space: three on his left, from the front, then three on his right. */
  legs: readonly (readonly [root: V3, knee: V3, foot: V3])[]
  /** Which way his head goes, and his eyes without it; how far his feelers are up. */
  look: number; nod: number; gaze?: readonly [number, number]; feelers: number
  /** How far his wings are open, 0 to 1; how glad he is; his lids. */
  wings?: number; glad?: number; shut?: number; wide?: number
  live?: Live
}
/** From one point to another, as long as the way is. */
const between = (f: Frame, a: V3, b: V3): Frame => {
  const p = (v: V3): V3 => [0, 1, 2].map((i) => f.o[i]! + f.x[i]! * v[0] + f.y[i]! * v[1] + f.z[i]! * v[2]) as unknown as V3
  const [u, v] = [p(a), p(b)], x = sub(v, u), way = unit(x), z = unit(cross(way, f.y)), y = cross(z, way)
  return { o: u, x, y, z }
}
/** Returns his head, y on its top: whatever he wears sits there. */
export function beetling(s: Sink, f: Frame, { legs, look, nod, gaze, feelers, wings = 0, glad = 0, shut = 0, wide = 0, live }: Beetling): Frame {
  const head = at(f, HEAD, look, 0, nod), lift = 0.55 * wings
  const feeler = (k: number) => at(head, [0.5, 0.05, 0.42 * k], k * 0.25 * feelers, 0, 0.75 * feelers - 0.15 + (live ? 0.06 * Math.sin(live.now * 3.1 + k) : 0))
  const bones: Partial<Record<Bone, Frame>> = {
    body: f, head, lip: ((g) => ({ ...g, z: mul(g.z, 1 + 0.16 * glad) }))(at(head, [0.5, -0.2 - 0.02 * glad, 0])), feelerR: feeler(1), feelerL: feeler(-1),
    // They open as a bonnet does, and to the side.
    wingR: at(f, HINGE, -lift * 0.7, lift * 0.5, -lift * 0.5), wingL: at(f, [HINGE[0], HINGE[1], -HINGE[2]], lift * 0.7, -lift * 0.5, -lift * 0.5),
  }
  legs.forEach(([root, knee, foot], i) => {
    const n = 'ABC'[i % 3] as 'A' | 'B' | 'C', e = i < 3 ? 'L' : 'R'
    bones[`thigh${n}${e}`] = between(f, root, knee)
    bones[`shin${n}${e}`] = between(f, knee, foot)
  })
  show(s, BEETLE, bones, { shut: Math.max(shut, live ? blink(live.now * 0.9, live.seed) : 0), wide, gaze, seed: 3 })
  return head
}
