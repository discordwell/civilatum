import { add, clamp, mul, unit, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard, type Live } from '../craft/alive'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { rattles } from '../habits'
import { at, sized } from '../paint'

// The dog is a pincushion: velvet stuffed so hard with sawdust that the thread round him cuts in, and pins with heads of glass wherever there was room. Two of them are his eyes.
// He sits and looks along +x; the middle of his head is where whoever draws him wants it (cast/dog.ts).

const none: V3 = [0, 0, 0], BELLY: V3 = [0, 0.56, 0], R: V3 = [0.5, 0.63, 0.485], HEAD: V3 = [0.1, 1.6, 0]
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z]
type Bone = 'body' | 'pins' | 'head' | 'needles' | 'jaw' | 'tail' | 'earR' | 'earL' | 'eyeR' | 'eyeL' | 'foreR' | 'foreL' | 'pawR' | 'pawL' | 'hindR' | 'hindL' | 'footR' | 'footL'
type Paint = 'fur' | 'ear' | 'white' | 'red' | 'ink' | 'tongue' | 'brass' | 'blue' | 'thread' | 'steel'
type Part = Skin<Bone, Paint>

/** Metres to the nearest of the six threads that go round him from below to above; the first runs down his chest. */
const threads = ([x, , z]: V3): number => (Math.sin(Math.atan2(z, x) * 3) * Math.hypot(x, z)) / 3
const DEEP = 0.055
const dent = (d: number, wide: number, deep: number): number => deep * Math.exp(-((d / wide) ** 2))
/** Out of an egg, `yaw` round it and `up` from its middle: the place on its skin and the way out of it. */
const out = (o: V3, r: V3, yaw: number, up: number): [V3, V3] => {
  const n: V3 = [Math.cos(up) * Math.cos(yaw), Math.sin(up), Math.cos(up) * Math.sin(yaw)]
  return [[o[0] + n[0] * r[0], o[1] + n[1] * r[1], o[2] + n[2] * r[2]], unit([n[0] / r[0], n[1] / r[1], n[2] / r[2]])]
}
/** Where a thread lies: `yaw` round him at that height, in the dent it has made. */
const around = (yaw: number, y: number): V3 => {
  const at = (o: number, r: number): number => Math.sqrt(Math.max(0, 1 - ((y - o) / r) ** 2)), k = Math.max(at(BELLY[1], R[1]), at(0.24, 0.2) * 0.99) + 0.018 / R[0] - DEEP / R[0] + (Math.abs(y - 0.36) < 0.12 ? 0.03 : 0)
  return [Math.cos(yaw) * R[0] * k, y, Math.sin(yaw) * R[2] * k]
}
/** A pin: so much of it is still out. */
const pin = (bone: Bone, o: V3, r: V3, yaw: number, up: number, long: number, paint: Paint, size = 0.052): Part[] => {
  const [p, n] = out(o, r, yaw, up), way = unit([n[0] + 0.25 * Math.sin(yaw * 7), n[1] + 0.12, n[2] + 0.25 * Math.cos(yaw * 5)])
  return [
    { stuff: 'wire', paint: 'steel', bone, near: 1, table: 'pins', line: { path: (t) => add(p, way, (t * 1.15 - 0.15) * long), r: 0.0115, steps: 2, sides: 6 } },
    { stuff: 'hard', paint, bone, table: 'pins', lathe: { at: add(p, way, long + size * 0.6), axis: way, rows: [-1, -0.8, -0.35, 0.2, 0.68, 0.94, 1].map((y) => [y * size, Math.max(0.001, size * Math.sqrt(1 - y * y))] as const), sides: 14 } },
  ]
}
const skins: readonly Part[] = [
  {
    stuff: 'plush', paint: 'fur', bone: 'body', soft: 0.12, rough: (p) => dent(threads(p), 0.075, DEEP), worn: (p) => 0.6 * clamp((p[1] - 0.86) / 0.2),
    lumps: [{ at: BELLY, r: R }, { at: [0, 0.24, 0], r: [0.5, 0.2, 0.48] }, { at: [0, -0.42, 0], r: [2, 0.46, 2], box: 0.02, cut: true, soft: 0.08 }],
  },
  // Embroidery thread, pulled tight.
  ...[0, 1, 2, 3, 4, 5].map((i): Part => ({ stuff: 'yarn', paint: 'thread', bone: 'body', near: 1, line: { path: (t) => around((i / 6) * Math.PI * 2, 0.09 + 1.04 * t), r: 0.024, steps: 18, sides: 7 } })),
  {
    stuff: 'plush', paint: 'fur', bone: 'head', table: 'head', soft: 0.12, seam: (p) => p[2] * (1 + 40 * Math.max(0, p[0] - HEAD[0] - 0.62)), rough: (p) => dent(p[2], 0.06, 0.03) * clamp((p[1] - HEAD[1]) / 0.3), worn: (p) => 0.75 * clamp((p[1] - HEAD[1] - 0.42) / 0.14),
    lumps: [{ at: HEAD, r: [0.63, 0.615, 0.665] }, { at: h(0.36, -0.2, 0.26), r: 0.3 }, { at: h(0.36, -0.2, -0.26), r: 0.3 }, { at: h(0.6, 0.13, 0.31), r: [0.12, 0.16, 0.12], cut: true, soft: 0.14 }, { at: h(0.6, 0.13, -0.31), r: [0.12, 0.16, 0.12], cut: true, soft: 0.14 }],
  },
  // His muzzle: white felt, two halves, and the thread between them.
  { stuff: 'felt', paint: 'white', bone: 'head', table: 'head', soft: 0.07, cell: 0.8, seam: (p) => p[2], worn: (p) => 0.4 * clamp((p[0] - HEAD[0] - 0.78) / 0.1), lumps: [{ at: h(0.57, -0.145, 0.15), r: [0.315, 0.222, 0.222] }, { at: h(0.57, -0.145, -0.15), r: [0.315, 0.222, 0.222] }] },
  { stuff: 'hard', paint: 'ink', bone: 'head', table: 'head', bead: { at: h(0.862, 0.01, 0), r: [0.12, 0.126, 0.185], out: [1, 0.2, 0] } },
  { stuff: 'hard', paint: 'ink', bone: 'eyeR', table: 'eye', pair: true, bead: { at: none, r: [0.095, 0.14, 0.06], out: [1, 0, 0] } },
  { stuff: 'hard', paint: 'white', bone: 'eyeR', table: 'eye', near: 1, worn: -0.9, bead: { at: [0.053, 0.055, -0.028], r: [0.012, 0.036, 0.028], out: [1, 0, 0] } },
  { stuff: 'hard', paint: 'white', bone: 'eyeL', table: 'eye', near: 1, worn: -0.9, bead: { at: [0.053, 0.055, -0.028], r: [0.012, 0.036, 0.028], out: [1, 0, 0] } },
  { stuff: 'felt', paint: 'ink', bone: 'jaw', table: 'jaw', aside: true, soft: 0.05, cell: 0.7, lumps: [{ at: [0.13, -0.06, 0], r: [0.21, 0.085, 0.235] }] },
  { stuff: 'felt', paint: 'tongue', bone: 'jaw', table: 'jaw', aside: true, sheet: { at: [0.285, -0.19, 0], out: [1, 0.3, 0], up: [-0.3, 1, 0], outline: [[0, 0.15], [0.05, 0.145], [0.095, 0.11], [0.12, 0.04], [0.13, -0.05], [0.122, -0.13], [0.08, -0.195], [0, -0.225], [-0.08, -0.195], [-0.122, -0.13], [-0.13, -0.05], [-0.12, 0.04], [-0.095, 0.11], [-0.05, 0.145]], thick: 0.055, bulge: 0.035 } },
  // Ears of the same velvet, a darker piece, lined.
  { stuff: 'plush', paint: ['ear', 'fur'], bone: 'earR', pair: true, table: 'ear', soft: 0.1, seam: (p) => p[2] + 0.02, lumps: [{ at: [0, -0.38, 0], r: [0.245, 0.5, 0.13] }, { at: [0, -0.05, -0.02], r: [0.17, 0.2, 0.14] }] },
  { stuff: 'felt', paint: 'red', bone: 'body', seam: (p) => Math.abs(p[1] - 0.955) - 0.052, lathe: { at: [0, 0.955, 0], axis: [0.04, 1, 0], rows: [[-0.085, 0.36], [-0.08, 0.445], [-0.03, 0.47], [0.05, 0.455], [0.085, 0.42], [0.08, 0.34]], sides: 34 } },
  { stuff: 'wire', paint: 'brass', bone: 'body', near: 1, lathe: { at: [0.475, 0.83, 0], axis: [1, 0.12, 0], rows: [[-0.02, 0.105], [0.012, 0.112], [0.025, 0.096], [0.018, 0.08], [0.02, 0.001]], sides: 20 } },
  // His front legs are one stocking each, down to a white foot.
  { stuff: 'plush', paint: 'fur', bone: 'foreR', pair: true, table: 'fore', up: [1, 0, 0], lumps: [{ at: [0.02, 0, 0], to: [0.98, 0, 0], r: 0.165, thin: 0.125 }] },
  { stuff: 'felt', paint: 'white', bone: 'pawR', pair: true, table: 'paw', soft: 0.045, cell: 0.55, lumps: [{ at: none, r: [0.18, 0.148, 0.168] }, ...[-1, 0, 1].map((k) => ({ at: [0.115 - 0.02 * k * k, -0.005, 0.092 * k] as const, r: [0.092, 0.095, 0.062] as const }))] },
  { stuff: 'plush', paint: 'fur', bone: 'hindR', pair: true, table: 'hind', lumps: [{ at: none, to: [0, -1, 0], r: 0.17, thin: 0.13 }] },
  { stuff: 'plush', paint: 'fur', bone: 'footR', pair: true, table: 'foot', soft: 0.06, seam: (p) => p[1] + 0.05, lumps: [{ at: [0.02, 0.01, 0], r: [0.335, 0.145, 0.185] }, { at: [0, -0.28, 0], r: [1, 0.2, 1], box: 0.01, cut: true, soft: 0.04 }] },
  { stuff: 'plush', paint: ['ear', 'white'], bone: 'tail', table: 'tail', patch: (p) => 0.34 - p[0], seam: (p) => p[1], soft: 0.08, up: [1, 0, 0], lumps: [{ at: [-0.42, 0, 0], to: [0.42, 0.06, 0], r: 0.115, thin: 0.13 }] },
  ...([[2.45, 0.42, 0.13, 'red'], [-2.6, 0.62, 0.17, 'white'], [2.95, 0.12, 0.1, 'blue'], [-2.1, 0.1, 0.14, 'brass'], [1.72, 0.32, 0.1, 'white'], [-1.5, 0.42, 0.13, 'red'], [3.5, -0.25, 0.12, 'white'], [2.2, -0.12, 0.12, 'blue']] as const).flatMap(([a, u, l, c]) => pin('pins', BELLY, R, a, u, l, c)),
  ...([[2.3, 1.02, 0.17, 'red'], [-2.5, 1.12, 0.11, 'blue'], [0.75, 1.05, 0.13, 'white'], [-0.6, 1.0, 0.19, 'red'], [3.05, 0.72, 0.15, 'brass'], [-1.7, 0.95, 0.15, 'white'], [1.6, 0.92, 0.12, 'brass'], [-2.75, 0.35, 0.13, 'red'], [2.6, 0.2, 0.11, 'white']] as const).flatMap(([a, u, l, c]) => pin('needles', HEAD, [0.63, 0.615, 0.665], a, u, l, c, 0.056)),
]
export const PUP = figure({
  id: 'pup', cell: 0.09, reach: 2.4,
  bones: { body: none, pins: BELLY, head: HEAD, needles: HEAD, jaw: none, tail: none, earR: none, earL: none, eyeR: none, eyeL: none, foreR: none, foreL: none, pawR: none, pawL: none, hindR: none, hindL: none, footR: none, footL: none },
  paints: { fur: 0xd8702c, ear: 0x9a4131, white: 0xfff5e0, red: 0xe8283a, ink: 0x1f1520, tongue: 0xff7f92, brass: 0xf0b430, blue: 0x2f7fe0, thread: 0xf3c558, steel: 0xc9d2de },
  skins,
})

export interface Pup {
  /** Where he sits, and the middle of his head. */
  body: Frame
  head: Frame
  /** Of each front leg, right before left: from the shoulder along x, `long` metres to the foot. */
  fore: readonly [Fore, Fore]
  /** The feet he sits on; with `runs` there are legs to them. */
  feet: readonly [V3, V3]
  runs?: boolean
  tail: Frame
  /** How far his ears stand away from him, to the side and back. */
  ears?: readonly [side: number, back: number]
  talk?: number
  mien?: Mien
  live?: Live
}
interface Fore { f: Frame; long: number }
/** Returns his head as it is drawn. */
export function pup(s: Sink, p: Pup): Frame {
  const { live, mien = {}, talk = 0 } = p, awake = (mien.shut ?? 0) < 0.6
  const sees = live && awake ? regard(live, p.head, 0.9) : null, shakes = live && awake ? rattles(live) : 0
  // He holds his head askew at whatever he looks at, now to the one side and now to the other.
  const cock = sees && live ? 0.16 * Math.sin(live.now * 0.8 + live.seed) * clamp(Math.abs(sees.turn) * 2 + 0.3) : 0
  const head = at(p.head, none, (sees?.turn ?? 0) + shakes * 0.5, cock, sees?.nod ?? 0), { body } = p
  const puffs = live ? breath(live.now * 1.5, live.seed) : 0, shut = Math.max(mien.shut ?? 0, live ? blink(live.now, live.seed) : 0)
  const [left, up] = mien.gaze ?? sees?.gaze ?? [0, 0], [side, back] = p.ears ?? [0.35, -0.29]
  const on: Partial<Record<Bone, Frame>> = {
    body: sized(body, 1 + 0.008 * puffs), pins: at(sized(body, 1 + 0.022 * puffs + 0.04 * Math.abs(shakes)), BELLY), head, needles: sized(at(head, none, shakes * -0.12), 1 + 0.01 * puffs + 0.03 * Math.abs(shakes)),
    jaw: at(head, [0.539, -0.231, 0], 0, 0, -talk * 0.62), tail: p.tail,
  }
  for (const [i, e] of (['R', 'L'] as const).entries()) {
    const k = i ? -1 : 1, { f, long } = p.fore[i]!, foot = p.feet[i]!
    on[`ear${e}`] = at(head, [-0.22, 0.24, k * 0.555], 0, -k * (side + 0.9 * Math.abs(shakes)) , back)
    const eye = at(head, [0.525 - Math.abs(left) * 0.02, 0.12 + 0.03 * up, k * 0.306 - left * 0.045], -0.56 * k, 0, 0.12)
    on[`eye${e}`] = { ...eye, y: mul(eye.y, (1 - 0.9 * shut) * (1 + 0.2 * (mien.wide ?? 0))) }
    on[`fore${e}`] = { ...f, x: mul(f.x, long) }
    on[`paw${e}`] = at(f, [long, 0, 0])
    on[`foot${e}`] = at(p.body, foot)
    if (p.runs) { const g = at(p.body, [0, 0.45, k * 0.27]), way: V3 = [foot[0], foot[1] - 0.45, 0], far = Math.hypot(...way); on[`hind${e}`] = (({ o, x, y, z }) => ({ o, x, y: mul(y, far), z }))(at(g, none, 0, 0, Math.atan2(way[0], -way[1]))) }
  }
  show(s, PUP, on, mien)
  return head
}
