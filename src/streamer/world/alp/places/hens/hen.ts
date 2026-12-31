import { add, atIn, clamp, cross, dirIn, mix3, mul, sub, turned, unit, within, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { blink } from '../../../cast/craft/alive'
import { through } from '../../../cast/craft/clay'
import { figure, show, type Figure, type Skin } from '../../../cast/craft/figure'

// A hen, as high as a house, and a cock. Stand-ins until alp/folk/hens.ts is there: whoever has that replaces `hen` and `cock` below, and keeps what they are given (HenPose). They face +x; the ground is y = 0.

type Bone = 'body' | 'neck' | 'head' | 'jaw' | 'comb' | 'wingR' | 'wingL' | 'tail' | 'legR' | 'legL' | 'shankR' | 'shankL' | 'footR' | 'footL'
type Paint = 'coat' | 'edge' | 'hackle' | 'plume' | 'red' | 'horn' | 'leg' | 'white' | 'iris' | 'down'
/** Where the joints are as she was made: she stands straight and looks ahead. */
export const J = { body: [0, 3.7, 0], neck: [1.55, 4.5, 0], head: [2.5, 6.1, 0], hip: [-0.05, 3, 0.82], hock: [-0.55, 1.5, 0.8], sole: [0.05, 0.12, 0.8], wing: [0.95, 4.2, 1.18], tail: [-1.95, 4.35, 0] } as const satisfies Record<string, V3>
const neg = ([x, y, z]: V3): V3 => [x, y, -z]
const h = (x: number, y: number, z = 0): V3 => [J.head[0] + x, J.head[1] + y, z]

/** One feather as a piece of its own: from its root to its tip, so wide, a little hollow. `out` is where its face looks. */
const plume = (bone: Bone, root: V3, tip: V3, wide: number, out: V3, paint: readonly [Paint, Paint], pair = false, bow = 0): Skin<Bone, Paint> => {
  const mid = mix3(root, tip, 0.55), up = unit(sub(tip, root)), long = Math.hypot(...sub(tip, root)) / 2, n = 9
  const edge = (t: number): number => wide * Math.sin(Math.min(1, 0.16 + t * 0.92) * Math.PI) ** 0.62 * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1)
  const side = Array.from({ length: n + 1 }, (_, i) => i / n), line = [...side.map((t): readonly [number, number] => [edge(t), (t * 2 - 1.1) * long]), ...[...side].reverse().map((t): readonly [number, number] => [-edge(t), (t * 2 - 1.1) * long])]
  return { stuff: 'felt', paint, bone, pair, sheet: { at: mid, out: unit(out), up, thick: 0.05, bulge: 0.1 * wide, outline: line }, patch: (p) => 0.62 * long - ((p[0] - mid[0]) * up[0] + (p[1] - mid[1]) * up[1] + (p[2] - mid[2]) * up[2]), ...(bow ? { warp: (p: V3): V3 => { const t = clamp(((p[0] - root[0]) * up[0] + (p[1] - root[1]) * up[1] + (p[2] - root[2]) * up[2]) / (long * 2)); return add(p, [0, -bow * t * t, 0]) } } : {}) } as Skin<Bone, Paint>
}
/** The coat lies in rows: each feather is a scale with a rounded end that lies over the next. Metres to the nearest edge of one. */
const scales = (wide: number) => (p: V3): number => {
  const a = Math.atan2(p[2], p[1] - 3.6) * 1.5 / wide, u = (p[0] + 0.34 * Math.abs(p[2]) - 0.12 * (p[1] - 3.6)) / wide, row = Math.floor(u), k = a + (row % 2) * 0.5, side = k - Math.round(k)
  return (0.5 - Math.abs(u - row - 0.62 + 1.1 * side * side) * 1.6) * wide * 0.4 * (Math.abs(u - row) > 1 ? 1 : 1)
}

interface Look { id: string; paints: Readonly<Record<Paint, number>>; cock?: boolean; /** Spots: where her second colour is. */ spots?: (p: V3) => number; fat: number }
function bird({ id, paints, cock = false, spots, fat }: Look): Figure<Bone, Paint> {
  const comb = cock ? 1.55 : 1
  const tail: Skin<Bone, Paint>[] = cock
    ? [0, 1, 2, 3, 4, 5].flatMap((i) => [plume('tail', [-1.7, 4.3 + i * 0.05, 0.08 + i * 0.07], [-3.3 - i * 0.24 + (i > 3 ? 0.9 : 0), 7.3 - i * 0.72, 0.18 + i * 0.12], 0.42, [-0.25, 0.35, 1], ['plume', 'edge'], true, 0.7 + i * 0.32)])
    : [0, 1, 2, 3, 4].flatMap((i) => [plume('tail', [-1.7, 4.4 - i * 0.12, 0.05 + i * 0.09], [-3.35 + i * 0.08, 6.15 - i * 0.52, 0.1 + i * 0.17], 0.4, [-0.1, 0.2, 1], ['plume', 'edge'], true, 0.12)])
  const wing: Skin<Bone, Paint>[] = [
    { stuff: 'plush', paint: ['coat', 'edge'], bone: 'wingR', pair: true, soft: 0.25, cell: 0.8, seam: scales(0.62), ...(spots && { patch: spots }), lumps: [{ at: [0.35, 3.95, 1.36 * fat], r: [1.05, 0.72, 0.26], turn: [0.08, 0, 0.1] }, { at: [-0.55, 3.85, 1.32 * fat], r: [1.15, 0.6, 0.2], turn: [-0.12, 0, 0.12] }] },
    ...[0, 1, 2, 3, 4].map((i) => plume('wingR', [0.1 - i * 0.12, 3.95 - i * 0.16, (1.5 - i * 0.015) * fat], [-2.35 + i * 0.26, 4.18 - i * 0.24, (1.02 + i * 0.05) * fat], 0.27, [0.1, 0.25, 1], ['coat', 'edge'], true)),
  ]
  /** Pointed ones that hang down round the neck, in three rings. */
  const hackle: Skin<Bone, Paint>[] = [0, 1, 2].flatMap((ring) => Array.from({ length: 5 }, (_, i) => {
    const a = -1.15 + (i * 2.3) / 4 + ring * 0.25, u = ring / 2, c = mix3([2.42, 5.75, 0], [1.75, 4.75, 0], u), r = 0.5 + 0.42 * u, z = Math.cos(a * 0.9), x = Math.sin(a)
    const root: V3 = [c[0] + x * r * 0.75, c[1] + 0.12 * x, z * r * 0.92], tip: V3 = [root[0] - 0.3 + x * 0.42, root[1] - 1.35 - 0.2 * u, root[2] + 0.42 + 0.12 * u]
    return plume(ring === 0 ? 'head' : 'neck', root, tip, 0.21 + 0.05 * u, [x * 0.8, 0.35, z], ['hackle', 'edge'], true)
  }))
  return figure({
    id, cell: 0.2, reach: 6.4,
    bones: { body: J.body, neck: J.neck, head: J.head, jaw: h(0.35, -0.12), comb: h(0.1, 0.42), wingR: J.wing, wingL: neg(J.wing), tail: J.tail, legR: J.hip, legL: neg(J.hip), shankR: J.hock, shankL: neg(J.hock), footR: J.sole, footL: neg(J.sole) },
    paints,
    skins: [
      {
        stuff: 'plush', paint: ['coat', 'edge', 'hackle'], bone: 'body', soft: 0.7, seam: scales(0.7), ...(spots && { patch: spots }), band: (p) => (cock ? 5.1 - p[1] + 0.5 * p[0] - 0.7 : 9),
        lumps: [
          { at: [-0.2, 3.55, 0], r: [2.1, 1.38, 1.36 * fat], turn: [0, 0, -0.14] },
          { at: [0.95, 3.45, 0], r: [1.35, 1.35, 1.24 * fat] },
          // Under the tail she is all fluff.
          { at: [-1.5, 3.35, 0], r: [1.15, 0.95, 1.05 * fat], soft: 0.6 },
          { at: [-1.6, 4.1, 0], to: [-2.35, 4.75, 0], r: 0.72, thin: 0.34, soft: 0.5 },
          { at: [1.35, 4.1, 0], to: [1.95, 5.05, 0], r: 1.02, thin: 0.66, bone: 'neck', soft: 0.7 },
          { at: [1.95, 5.05, 0], to: [2.42, 5.95, 0], r: 0.64, thin: 0.48, bone: 'neck', soft: 0.4 },
          { at: h(0, 0), r: [0.56, 0.5, 0.44], bone: 'head', soft: 0.28 },
          ...[1, -1].map((k) => ({ at: [-0.05, 2.75, 0.78 * k] as V3, r: [0.72, 0.95, 0.56] as V3, turn: [0, 0, 0.3] as const, bone: (k > 0 ? 'legR' : 'legL') as Bone, soft: 0.5 })),
        ],
      },
      ...tail, ...wing, ...hackle,
      // Her face is bare and red, and so is what stands on it and hangs from it.
      { stuff: 'rubber', paint: 'red', bone: 'head', soft: 0.12, cell: 0.5, lumps: [{ at: h(0.2, 0.05, 0.2), r: [0.36, 0.3, 0.26] }, { at: h(0.2, 0.05, -0.2), r: [0.36, 0.3, 0.26] }, { at: h(0.36, 0.02), r: [0.22, 0.24, 0.24] }] },
      ...[-1, 1].map((k): Skin<Bone, Paint> => ({ stuff: 'rubber', paint: 'red', bone: 'comb', soft: 0.06, cell: 0.42, lumps: [{ at: h(0.42, -0.42 * comb, 0.13 * k), r: [0.17, 0.36 * comb, 0.1], turn: [0.25 * k, 0, 0.1] }] })),
      { stuff: 'rubber', paint: 'red', bone: 'comb', soft: 0.1, cell: 0.42, lumps: [{ at: h(0.08, 0.5), r: [0.5 * comb, 0.17, 0.085] }, ...[0, 1, 2, 3, 4].map((i) => ({ at: h(0.45 - i * 0.24 * comb, 0.5, 0.02 * (i % 2 ? 1 : -1)), to: h(0.5 - i * 0.29 * comb, 0.62 + (i === 1 || i === 2 ? 0.52 : 0.36) * comb, 0.03 * (i % 2 ? 1 : -1)), r: 0.12, thin: 0.05, soft: 0.1 }))] },
      { stuff: 'rubber', paint: 'white', bone: 'head', pair: true, cell: 0.5, lumps: [{ at: h(-0.08, -0.12, 0.42), r: [0.13, 0.17, 0.05] }] },
      { stuff: 'hard', paint: 'horn', bone: 'head', line: { path: through([h(0.42, 0.06), h(0.78, 0.03), h(1.04, -0.08), h(1.14, -0.24)]), r: (t) => 0.21 - 0.1 * t - 0.1 * t ** 4, steps: 12, sides: 14 } },
      { stuff: 'dark', paint: 'iris', bone: 'head', pair: true, near: 1, bead: { at: h(0.72, 0.1, 0.11), r: [0.08, 0.026, 0.02], out: [0.1, 0.6, 0.8] } },
      { stuff: 'hard', paint: 'horn', bone: 'jaw', line: { path: through([h(0.36, -0.1), h(0.7, -0.13), h(0.96, -0.18)]), r: (t) => 0.15 - 0.12 * t ** 1.6, steps: 7, sides: 11 } },
      // An eye on each side of her head, round, orange, and it never tells what she thinks.
      { stuff: 'eye', paint: ['red', 'iris'], bone: 'head', pair: true, bead: { at: h(0.2, 0.13, 0.33), r: [0.15, 0.15, 0.13], out: [0.32, 0.05, 1] } },
      // Legs: yellow, in scales, a spur behind, three toes ahead and one back.
      { stuff: 'hard', paint: 'leg', bone: 'shankR', pair: true, seam: (p) => 0.07 * Math.sin(p[1] / 0.055), line: { path: through([[-0.42, 1.95, 0.8], [-0.55, 1.5, 0.8], [-0.28, 0.8, 0.8], [0, 0.16, 0.8]]), r: (t) => 0.2 - 0.07 * Math.sin(t * Math.PI) + 0.05 * Math.exp(-(((t - 0.25) / 0.09) ** 2)), steps: 14, sides: 11 } },
      ...([[0.05, 1.45, 0.17], [0.52, 1.22, 0.15], [-0.5, 1.22, 0.15], [Math.PI - 0.15, 0.75, 0.14]] as const).map(([a, long, r]): Skin<Bone, Paint> => ({ stuff: 'hard', paint: ['leg', 'horn'], bone: 'footR', pair: true, seam: (p) => 0.07 * Math.sin(Math.hypot(p[0], p[2] - 0.8) / 0.055), patch: (p) => long * 0.84 - Math.hypot(p[0], p[2] - 0.8), line: { path: through([0, 0.35, 0.7, 0.88, 1].map((u, i): V3 => [Math.cos(a) * long * u, [0.2, 0.24, 0.16, 0.14, 0.02][i]!, 0.8 + Math.sin(a) * long * u])), r: (t) => r * (1 - 0.35 * t) * (1 + 0.16 * Math.sin(t * 15)) * (t > 0.85 ? 1 - (t - 0.85) * 5.6 : 1), steps: 15, sides: 9 } })),
      ...(cock ? [{ stuff: 'hard', paint: 'horn', bone: 'shankR', pair: true, line: { path: through([[-0.3, 0.85, 0.8], [-0.62, 0.95, 0.76], [-0.82, 1.2, 0.74]]), r: (t: number) => 0.12 * (1 - 0.9 * t), steps: 6, sides: 8 } } as Skin<Bone, Paint>] : []),
    ],
  })
}
const RED = 0xb0211a, HORN = 0xc9ab6c, LEG = 0xd9a13a, IRIS = 0xe8842a
/** Grains of another colour in her coat: large enough for the net. */
const speckled = (p: V3): number => 0.32 * Math.sin(p[0] * 3.9 + 1.7 * Math.sin(p[1] * 2.3)) * Math.sin(p[1] * 4.3 + 1.3 * Math.sin(p[2] * 3.1 + p[0])) + 0.09
/** Made when somebody first asks: whoever is on the island never has to wait for them. */
const once = <T>(make: () => T): (() => T) => { let it: T | undefined; return () => (it ??= make()) }
const WHITE = () => bird({ id: 'alpHenWhite', fat: 1.06, paints: { coat: 0xe6dfcf, edge: 0xd2c6b0, hackle: 0xf0e9da, plume: 0xe2d9c6, red: RED, horn: HORN, leg: LEG, white: 0xe8dcc8, iris: IRIS, down: 0xf4efe4 } })
const BROWN = () => bird({ id: 'alpHenBrown', fat: 1, paints: { coat: 0x9a4f22, edge: 0x5c2a12, hackle: 0xc27a35, plume: 0x3c1d10, red: RED, horn: HORN, leg: LEG, white: 0xd8c2a4, iris: IRIS, down: 0xc68a55 } })
const SPECKLED = () => bird({ id: 'alpHenSpeckled', fat: 0.96, spots: speckled, paints: { coat: 0x4a4744, edge: 0xd6d0c4, hackle: 0x8f8a82, plume: 0x3a3836, red: RED, horn: HORN, leg: 0xc9a660, white: 0xe4dccc, iris: IRIS, down: 0xa8a298 } })
export const COCK = once(() => bird({ id: 'alpCock', fat: 0.94, cock: true, paints: { coat: 0x7a2f14, edge: 0x1c4a3a, hackle: 0xd98a2a, plume: 0x123c30, red: 0xc21f16, horn: 0xc9ab6c, leg: 0xdba63c, white: 0xe8dcc8, iris: IRIS, down: 0x2a1a12 } }))
export const HENS = once(() => [WHITE(), BROWN(), SPECKLED()] as const)
/** So much larger than a hen he is. */
export const COCK_SIZE = 1.16

/** All one has to know to draw one: plain numbers. Lengths in her own metres, angles in radians. */
export interface HenPose {
  at: V3
  yaw: number
  /** Which way she leans as she stands on something steep: nose up. */
  pitch?: number
  /** Where she is in her step, 0 to 1 for both feet; how long that is, in metres; and how high she lifts them. */
  step: number
  stride: number
  lift?: number
  /** Her head beside where it is at rest: ahead and up; turned to her left, nodding down, laid on one side. */
  head: readonly [ahead: number, up: number]
  turn?: number
  nod?: number
  cock?: number
  /** Beak open, eyes shut, wings out: 0 to 1. */
  open?: number
  shut?: number
  wings?: number
  /** Flapping, in radians up and down. */
  flap?: number
  /** Her body lower or higher; nose up (as the cock when he crows) or down (as she runs). */
  low?: number
  rear?: number
  /** From side to side as she runs. */
  sway?: number
  tail?: number
  size?: number
}
const rot = (f: Frame, o: V3, yaw = 0, pitch = 0, roll = 0): Frame => within(f, turned(o, yaw, pitch, roll))
/** Turns in the plane of x and y: nose up. */
const nose = (f: Frame, o: V3, a: number): Frame => within(f, { o, x: [Math.cos(a), Math.sin(a), 0], y: [-Math.sin(a), Math.cos(a), 0], z: [0, 0, 1] })
const stretched = (o: V3, from: V3, to: V3, side: V3, long: number): Frame => { const y = unit(sub(from, to)), x = unit(cross(y, side)), k = Math.hypot(...sub(from, to)) / long; return { o, x, y: mul(y, k), z: cross(x, y) } }

export function hen(sink: Sink, it: Figure<Bone, Paint>, p: HenPose, seed: number, now: number): Frame {
  const size = p.size ?? 1, base = turned(p.at, p.yaw), tilt = p.pitch ?? 0
  const g: Frame = { o: base.o, x: mul(add(mul(base.x, Math.cos(tilt)), base.y, Math.sin(tilt)), size), y: mul(add(mul(base.y, Math.cos(tilt)), base.x, -Math.sin(tilt)), size), z: mul(base.z, size) }
  const sway = p.sway ?? 0, breathe = 0.03 * Math.sin(now * 2.6 + seed * 2)
  // Bones are frames as they stand now; as she was made each of them stands upright at its joint.
  const body = nose({ ...g }, [J.body[0], J.body[1] - (p.low ?? 0) + breathe, J.body[2] + sway * 0.25], p.rear ?? 0)
  const rolled = within(body, turned([0, 0, 0], 0, 0, 0)), b: Frame = { ...rolled, y: add(mul(rolled.y, Math.cos(sway * 0.16)), rolled.z, Math.sin(sway * 0.16)), z: add(mul(rolled.z, Math.cos(sway * 0.16)), rolled.y, -Math.sin(sway * 0.16)) }
  const inB = (q: V3): V3 => sub(q, J.body)
  // Her head goes where it wants to be, and the neck follows.
  const rest = atIn(b, inB(J.head)), head_: V3 = add(add(rest, g.x, p.head[0]), g.y, p.head[1]), root = atIn(b, inB(J.neck))
  const way = sub(head_, root), was = sub(J.head, J.neck), long = Math.hypot(...was) * size, much = Math.hypot(...way) / long
  const bend = Math.atan2(was[1], was[0]), up = unit(way), ny: V3 = up, nz = unit(cross(up, unit(add(g.y, g.x, -1.2)))), nx = cross(ny, nz)
  // The neck as it was made leans ahead by `bend`: turned into the frame whose y goes from its root to her head.
  const [c, s] = [Math.cos(Math.PI / 2 - bend), Math.sin(Math.PI / 2 - bend)]
  const zz = Math.sign(nz[0] * g.z[0] + nz[1] * g.z[1] + nz[2] * g.z[2]) || 1, zN = mul(nz, zz), xN = mul(nx, zz)
  const neck: Frame = { o: root, x: mul(add(mul(xN, c), ny, s * 1), size), y: mul(add(mul(ny, c * much), xN, -s * much), size), z: mul(zN, size) }
  const turn = p.turn ?? 0, nod = p.nod ?? 0, tip = p.cock ?? 0
  const head = nose(rot({ ...g, o: head_ }, [0, 0, 0], turn, 0, 0), [0, 0, 0], -nod), hd: Frame = { ...head, y: add(mul(head.y, Math.cos(tip)), head.z, Math.sin(tip)), z: add(mul(head.z, Math.cos(tip)), head.y, -Math.sin(tip)) }
  const inH = (q: V3): V3 => sub(q, J.head)
  const wobble = 0.1 * Math.sin(now * 9 + seed) * clamp(p.stride / 3 + (p.open ?? 0))
  const wing = (k: 1 | -1): Frame => { const o = atIn(b, inB(k > 0 ? J.wing : neg(J.wing))), out = (p.wings ?? 0) * 1.15 + (p.flap ?? 0), [ca, sa] = [Math.cos(out), Math.sin(out) * k]; return { o, x: add(b.x, b.y, 0.12 * (p.wings ?? 0)), y: add(mul(b.y, ca), b.z, sa), z: add(mul(b.z, ca), b.y, -sa) } }
  /** One foot: on the ground it goes back as she goes on, then it is lifted, folded, and set down ahead. */
  const leg = (k: 1 | -1): { leg: Frame; shank: Frame; foot: Frame } => {
    const u = (((p.step + (k > 0 ? 0 : 0.5)) % 1) + 1) % 1, down = u < 0.6, v = down ? u / 0.6 : (u - 0.6) / 0.4, half = p.stride / 2, e = v * v * (3 - 2 * v)
    const x = down ? half * (1 - 2 * v) : -half + 2 * half * e, y = down ? 0 : (p.lift ?? 0.7) * Math.sin(Math.PI * v) ** 0.8 * Math.min(1, p.stride * 1.4), curl = down ? 0 : Math.sin(Math.PI * v)
    const sole: V3 = atIn(g, [J.sole[0] + x, J.sole[1] + y, (J.sole[2] - 0.1 * Math.min(1, p.stride / 3)) * k]), hip = atIn(b, inB(k > 0 ? J.hip : neg(J.hip)))
    const [a, d] = [1.62 * size, 1.55 * size], gap = sub(hip, sole), l = Math.min(Math.hypot(...gap), a + d - 0.02), m = unit(gap), q = clamp((l * l + d * d - a * a) / (2 * l * d), -1, 1)
    // The hock bends backwards.
    const back = unit(add(mul(g.x, -1), m, m[0] * g.x[0] / size + m[1] * g.x[1] / size + m[2] * g.x[2] / size)), hock = add(add(sole, m, d * q), back, d * Math.sqrt(1 - q * q))
    const f = nose({ ...g, o: sole }, [0, 0, 0], -curl * 1.1)
    return { leg: { ...b, o: hip }, shank: straight(hock, sole, g.z, size), foot: { ...f, x: add(f.x, dirIn(g, [0, 0, 0])) } }
  }
  const [r, l] = [leg(1), leg(-1)], t = p.tail ?? 0
  show(sink, it, {
    body: b, neck, head: hd, jaw: nose(hd, inH(h(0.35, -0.12)), -(p.open ?? 0) * 0.62), comb: rot(hd, inH(h(0.1, 0.42)), 0, wobble, 0), wingR: wing(1), wingL: wing(-1), tail: nose(b, inB(J.tail), t),
    legR: r.leg, legL: l.leg, shankR: r.shank, shankL: l.shank, footR: r.foot, footL: l.foot,
  }, { shut: Math.max(p.shut ?? 0, blink(now * 1.3, seed)) })
  void stretched
  return hd
}
/** The shank as it was made leans: from the hock down to the sole. */
function straight(hock: V3, sole: V3, side: V3, size: number): Frame {
  const was = sub(J.hock, J.sole), long = Math.hypot(was[0], was[1]), a = Math.atan2(was[0], was[1]), y = unit(sub(hock, sole)), z = unit(side), x = unit(cross(y, z)), k = Math.hypot(...sub(hock, sole)) / (long * size), [c, s] = [Math.cos(a), Math.sin(a)]
  return { o: hock, x: mul(add(mul(x, c), y, s), size), y: mul(add(mul(y, c * k), x, -s * k), size), z: mul(z, size) }
}
