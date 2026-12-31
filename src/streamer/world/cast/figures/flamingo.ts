import { clamp, mix3, turned, within, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { through } from '../craft/clay'
import { figure, FLAMINGO_EYE, show, type Figure, type Mien, type Skin } from '../craft/figure'

// The flamingo: garden plastic, blown into a mould of two halves, so thin that the sun shines through it, bleached on top, and stuck into the ground on two wires. There are three
// moulds: one looks ahead, one looks for something it has lost, one is asleep on one leg. The upper half of the neck is a piece of its own, plugged into the lower one: so its head
// goes round, and says clack. It faces +x and is 2.85 m high; the giant in the sea (giant.ts) came out of the same shop.

/** How high one of size 1 is. */
export const TALL = 2.85

type Bone = 'body' | 'neck' | 'head'
type Paint = 'pink' | 'pale' | 'beak' | 'ink' | 'wire'
type Part = Skin<Bone, Paint>

export const PAINTS = { pink: 0xf8478f, pale: 0xffcbd4, beak: 0xffb27c, ink: 0x241a26, wire: 0x57505a } as const
/** How thick a line is along its way. */
export const lerp = (...rs: number[]) => (t: number): number => { const u = Math.min(rs.length - 1.001, t * (rs.length - 1)), i = Math.floor(u); return rs[i]! + (rs[i + 1]! - rs[i]!) * (u - i) }
/** Everything of its body but the legs. `k`: how large; `neck`: how high its breast goes up the neck. The feathers lie behind a line down its side; the wing stands out a little. */
export const trunk = (k: number, neck = 1) => {
  const p = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k], r = p
  return {
    stuff: 'blown', paint: ['pink', 'pale'], bone: 'body', soft: 0.2 * k, cell: 0.88, seam: (q: V3) => q[2],
    // Where the neck comes out of it both are of one colour.
    worn: (q: V3) => -0.5 * clamp(1.5 - Math.hypot(q[0] / k - 0.52, q[1] / k - 1.62, q[2] / k) / 0.24),
    band: (q: V3) => Math.max(q[0] / k - 0.2 + 0.5 * Math.abs(q[1] / k - 1.24), 0.86 - q[1] / k) * k,
    lumps: [
      { at: p(-0.14, 1.19), r: r(0.76, 0.455, 0.455), turn: [0, 0, -0.16] as const },
      { at: p(0.2, 1.2), r: r(0.42, 0.43, 0.41) },
      // Its tail is a point, and the feathers of it one piece.
      { at: p(-0.62, 1.32), to: p(-1.05, 1.455), r: 0.29 * k, thin: 0.09 * k, soft: 0.22 * k },
      ...[0.13, -0.13].map((z) => ({ at: p(-0.6, 1.33, z), to: p(-1.04, 1.455, z * 1.1), r: 0.22 * k, thin: 0.07 * k, soft: 0.16 * k })),
      { at: p(0.42, 1.34), to: p(0.42 + 0.18 * neck, 1.34 + 0.32 * neck), r: 0.27 * k, thin: 0.09 * k, soft: 0.2 * k },
      ...[1, -1].flatMap((z) => [
        { at: p(-0.26, 1.27, 0.335 * z), r: r(0.56, 0.265, 0.17), turn: [0.1 * z, 0, -0.16] as const, soft: 0.05 * k },
        { at: p(-0.6, 1.36, 0.3 * z), to: p(-1.06, 1.52, 0.13 * z), r: 0.17 * k, thin: 0.05 * k, soft: 0.07 * k },
      ]),
    ],
  } as const
}
/** Its head at `o`: `back` when it looks the other way. The beak was sprayed, twice. */
export const skull = (k: number, o: V3, back = false): Part[] => {
  const s = back ? -k : k, p = (x: number, y: number, z = 0): V3 => [o[0] + x * s, o[1] + y * k, z * k]
  // How far a point is along the bow of its beak: from there on it is black.
  const thick = (...rs: number[]) => lerp(...rs.map((r) => r * k))
  const tip = (q: V3): number => (1.33 - 0.86 - (q[0] - o[0]) / s) * k + 0.42 * (q[1] - o[1] + 0.12 * k)
  return [
    {
      stuff: 'blown', paint: ['pink', 'pale'], bone: 'head', soft: 0.14 * k, cell: 0.72, seam: (q) => q[2],
      lumps: [
        { at: p(0, 0), r: [0.375 * k, 0.335 * k, 0.305 * k] }, { at: p(0.17, -0.05), r: [0.25 * k, 0.225 * k, 0.225 * k] },
      ],
    },
    // Two halves, and they do not open.
    { stuff: 'blown', paint: ['beak', 'ink'], bone: 'head', patch: tip, seam: (q) => q[2], line: { path: through([p(0.18, -0.02), p(0.42, -0.05), p(0.565, -0.15), p(0.605, -0.3), p(0.585, -0.45)]), r: thick(0.2, 0.158, 0.125, 0.074, 0.012), steps: 17, sides: 15 } },
    { stuff: 'blown', paint: ['beak', 'ink'], bone: 'head', patch: tip, line: { path: through([p(0.16, -0.15), p(0.37, -0.195), p(0.485, -0.28), p(0.52, -0.4)]), r: thick(0.14, 0.112, 0.075, 0.012), steps: 11, sides: 13 } },
    { stuff: 'dark', paint: 'ink', bone: 'head', pair: true, near: 1, bead: { at: p(0.45, 0.045, 0.072), r: [0.05 * k, 0.018 * k, 0.012 * k], out: [0.2, 0.9, 0.5] } },
  ]
}
/** Where it comes out of the body it is as pale as that. */
const pipe = (bone: 'body' | 'neck', points: readonly V3[], r: (t: number) => number, steps: number): Part => ({ stuff: 'blown', paint: ['pink', 'pale'], bone, seam: (q) => q[2], worn: bone === 'body' ? (q) => 0.12 * clamp((1.74 - q[1]) / 0.26) : 0, line: { path: through(points), r, steps, sides: 20 } })
/** Where the two halves of the neck meet: a collar on each. */
const plug = (at: V3, axis: V3): Part[] => [
  { stuff: 'blown', paint: ['pink', 'pale'], bone: 'body', near: 1, lathe: { at, axis, rows: [[-0.07, 0.11], [-0.052, 0.127], [-0.013, 0.127], [-0.005, 0.117], [-0.004, 0.06]], sides: 18 } },
  { stuff: 'blown', paint: ['pink', 'pale'], bone: 'neck', near: 1, lathe: { at, axis, rows: [[0.004, 0.06], [0.005, 0.117], [0.013, 0.127], [0.04, 0.127], [0.055, 0.108]], sides: 18 } },
]
/** The end of its tail. */
const point: Part = { stuff: 'blown', paint: ['pink', 'pale'], bone: 'body', seam: (q) => q[2], line: { path: through([[-0.86, 1.41, 0], [-1.1, 1.475, 0], [-1.33, 1.56, 0]]), r: lerp(0.14, 0.072, 0.012), wide: lerp(1.6, 3, 3.6), steps: 9, sides: 14 } }
const wire = (...points: V3[]): Part => ({ stuff: 'wire', paint: 'wire', bone: 'body', line: { path: through(points), r: 0.036, steps: points.length > 2 ? 14 : 2, sides: 8 } })
/** Where a wire goes in there is a boss. */
const boss = (x: number, z: number): Part => ({ stuff: 'blown', paint: ['pink', 'pale'], bone: 'body', near: 1, lathe: { at: [x, 0.8, z], axis: [0, -1, 0], rows: [[-0.1, 0.13], [0, 0.1], [0.045, 0.078], [0.05, 0.03]], sides: 14 } })

/** One of the three. `joint`: where the head's piece sits; `head`: the middle of its head; `turns`: how far that can go round, in radians. */
export interface Build { it: Figure; joint: V3; head: V3; turns: number }
function build(id: string, joint: V3, head: V3, turns: number, back: boolean, parts: readonly Part[], afar: readonly Part[]): Build {
  const out = back ? Math.PI - 0.8 : 0.8, k = back ? -1 : 1
  return {
    joint, head, turns,
    it: figure({
      id, cell: 0.09, reach: 2.9, bones: { body: [0, 0, 0], neck: joint, head }, paints: PAINTS,
      face: { at: [head[0] + 0.225 * k, head[1] + 0.095, 0.215], out, size: FLAMINGO_EYE, tall: 0.142 },
      skins: [trunk(1), point, ...skull(1, head, back), ...parts], afar,
    }) as unknown as Figure,
  }
}
// The same from a hundred metres: tail, body and neck are one line, the rest of the neck and the head another. A line has to go from point to point: one that jumps has no direction, and a tube along it no width.
const straight = (points: readonly V3[]) => (t: number): V3 => {
  const u = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(u)), [a, b] = [points[i]!, points[i + 1]!]
  return mix3(a, b, u - i)
}
const few = (bone: Bone, points: readonly V3[], r: readonly number[], sides = 6): Part => ({ ...hull, bone, line: { path: straight(points), r: lerp(...r), steps: points.length - 1, sides } })
const hull = { stuff: 'blown', paint: ['pink', 'pale'], worn: 0.12 } as const
const hulk = (...neck: readonly (readonly [at: V3, r: number])[]): Part => few('body', [[-1.33, 1.56, 0], [-0.98, 1.4, 0], [-0.5, 1.25, 0], [0, 1.18, 0], [0.36, 1.26, 0], ...neck.map(([at]) => at)], [0.02, 0.2, 0.42, 0.48, 0.38, ...neck.map(([, r]) => r)])
const face = ([x, y]: V3, k = 1): Part[] => [
  few('head', [[x - 0.36 * k, y - 0.02, 0], [x - 0.22 * k, y, 0], [x + 0.06 * k, y, 0], [x + 0.3 * k, y - 0.02, 0]], [0.08, 0.27, 0.33, 0.18]),
  { stuff: 'blown', paint: ['beak', 'ink'], bone: 'head', patch: (q) => (0.4 - (q[0] - x) * k), line: { path: straight([[x + 0.26 * k, y - 0.05, 0], [x + 0.5 * k, y - 0.1, 0], [x + 0.6 * k, y - 0.42, 0]]), r: lerp(0.19, 0.15, 0.02), steps: 2, sides: 4 } },
]
const stick = (a: V3, b: V3): Part => ({ stuff: 'wire', paint: 'wire', bone: 'body', line: { path: straight([a, b]), r: 0.05, steps: 1, sides: 3 } })
const STICKS = [1, -1].map((k) => stick([0.17 * k - 0.18, -0.14, 0.09 * k], [-0.19 + 0.11 * k, 0.9, 0.09 * k]))

const LEGS = [1, -1].flatMap((k) => [wire([0.17 * k - 0.18, -0.14, 0.09 * k], [-0.19 + 0.11 * k, 1.02, 0.09 * k]), boss(-0.19 + 0.09 * k, 0.09 * k)])
const JOINT: V3 = [0.43, 2.04, 0]
export const UP = build('flamingo', JOINT, [0.86, 2.5, 0], Math.PI, false, [
  ...LEGS, ...plug(JOINT, [0, 1, 0]), pipe('body', [[0.38, 1.28, 0], [0.57, 1.56, 0], [0.51, 1.83, 0], [0.435, 1.96, 0], JOINT], lerp(0.25, 0.185, 0.138, 0.12, 0.112), 15),
  pipe('neck', [JOINT, [0.42, 2.2, 0], [0.475, 2.42, 0], [0.7, 2.53, 0]], lerp(0.112, 0.106, 0.116, 0.16), 14),
], [hulk([[0.58, 1.58, 0], 0.19], [JOINT, 0.112]), few('neck', [JOINT, [0.4, 2.28, 0], [0.66, 2.52, 0]], [0.112, 0.108, 0.16], 5), ...face([0.86, 2.5, 0]), ...STICKS])
const LOW: V3 = [1.0, 1.36, 0]
export const STOOPS = build('flamingo that looks for something', LOW, [1.42, 0.78, 0], 1.5, false, [
  ...LEGS, ...plug(LOW, [0.8, -0.6, 0]), pipe('body', [[0.36, 1.28, 0], [0.62, 1.54, 0], [0.84, 1.52, 0], LOW], lerp(0.25, 0.175, 0.126, 0.112), 14),
  pipe('neck', [LOW, [1.13, 1.13, 0], [1.17, 0.9, 0], [1.3, 0.77, 0]], lerp(0.112, 0.105, 0.115, 0.16), 14),
], [hulk([[0.68, 1.55, 0], 0.17], [LOW, 0.112]), few('neck', [LOW, [1.17, 1, 0], [1.26, 0.8, 0]], [0.112, 0.108, 0.16], 5), ...face([1.42, 0.78, 0]), ...STICKS])
const LIES: V3 = [0.36, 1.98, 0]
export const SLEEPS = build('flamingo asleep', LIES, [-0.3, 1.86, 0], 0, true, [
  wire([-0.12, -0.14, 0], [-0.12, 1.02, 0]), boss(-0.12, 0), wire([-0.2, 1, 0.17], [0.05, 0.6, 0.17], [0.13, 0.56, 0.17], [0.08, 0.6, 0.17], [-0.34, 0.72, 0.17], [-0.42, 0.68, 0.17]), boss(-0.16, 0.17),
  pipe('body', [[0.38, 1.28, 0], [0.6, 1.6, 0], [0.58, 1.88, 0], LIES], lerp(0.25, 0.185, 0.132, 0.115), 14), pipe('neck', [[0.41, 1.965, 0], [0.16, 2.0, 0], [-0.04, 1.93, 0], [-0.2, 1.88, 0]], lerp(0.115, 0.115, 0.13, 0.17), 10),
], [hulk([[0.6, 1.62, 0], 0.18], [[0.58, 1.86, 0], 0.13], [LIES, 0.115]), few('neck', [LIES, [0.02, 1.95, 0]], [0.115, 0.15], 5), ...face([-0.3, 1.86, 0], -1), stick([-0.12, -0.14, 0], [-0.12, 0.9, 0])])
export const BUILDS = { up: UP, stoops: STOOPS, sleeps: SLEEPS } as const
export type Mould = keyof typeof BUILDS

/** The stare of somebody whose eyes were painted on: small, black, and wide open. */
export const STARE: Mien = { wide: 1.85 }

export interface Plastic { /** Its head to its left, and how far that nods and the whole neck leans back, in radians. */ turn?: number; nod?: number; neck?: number; mould?: Mould; mien?: Mien }
/** One of them, in any picture. Returns the middle of its head. */
export function flamingoOf(s: Sink, f: Frame, { turn = 0, nod = 0, neck = 0, mould = 'up', mien }: Plastic = {}): Frame {
  const b = BUILDS[mould], g = within(f, turned(b.joint, turn, 0, neck)), [x, y, z] = b.head.map((v, i) => v - b.joint[i]!) as unknown as V3, head = within(g, turned([x, y, z], 0, 0, nod))
  show(s, b.it, { body: f, neck: g, head }, { ...STARE, ...mien })
  return head
}
