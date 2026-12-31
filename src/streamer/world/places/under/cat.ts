import { add, atIn, clamp, cross, dot, len, mul, sub, turned, unit, within, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { AT, Heap, limb, melt, NUMBERS, Shape, through, type Coat, type Lump } from '../../cast/craft/clay'
import { bow } from '../../cast/craft/figure'
import { BODY_NUMBERS } from '../../draw/wire'

// The cat that is not there. It is modelled as everybody is (cast/craft/clay.ts), but what one sees of it are lines at even steps: round the nose on its face, across trunk, legs and tail (draw/wire.ts).
// In metres of the island: he and his cheese are 3.3 high, and its head is wider than that. It looks along +x, its right is +z. There is no way from one pose to the next, for nobody ever sees it move.

/** Metres from one line to the next; and how many lines there are to a point of its face, so far forward: they come closer together towards the nose. */
const STEP = 0.29, onFace = (x: number): number => 40 + x * 4.4 + 1.7 * Math.max(0, x - 0.6) ** 2

/** Its head round the middle of its skull; and an ear round its foot. */
const HEAD: readonly Lump[] = [
  { at: [-0.1, 0, 0], r: [1.75, 1.58, 2.0] },
  { at: [0.5, 0.62, 0], r: [1.2, 0.95, 1.4], soft: 0.5 },
  { at: [0.62, -0.62, 1.0], r: [1.0, 0.82, 1.0], soft: 0.55 },
  { at: [0.62, -0.62, -1.0], r: [1.0, 0.82, 1.0], soft: 0.55 },
  // The bridge of the nose, and the two cushions the whiskers grow on.
  { at: [1.2, 0.22, 0], to: [1.86, -0.28, 0], r: 0.42, thin: 0.27, soft: 0.35 },
  { at: [1.52, -0.62, 0.36], r: [0.6, 0.43, 0.52], soft: 0.25 },
  { at: [1.52, -0.62, -0.36], r: [0.6, 0.43, 0.52], soft: 0.25 },
  { at: [1.36, -1.08, 0], r: [0.5, 0.32, 0.5], soft: 0.2 },
  { at: [2.0, -0.3, 0], r: [0.17, 0.15, 0.26], soft: 0.08 },
]
const EAR: V3 = [-0.25, 1.0, 1.2]
const EARS: readonly Lump[] = [
  { at: [0, -0.2, 0], to: [-0.1, 1.5, 0.4], r: 1.02, thin: 0.07 },
  { at: [0.86, -0.05, 0.02], to: [0.2, 1.34, 0.42], r: 0.76, thin: 0.03, cut: true, soft: 0.1 },
]
/** Where the right one of its eyes lies on its face, which way it looks, and half its height. */
const EYE = { at: [1.36, 0.16, 0.9] as V3, out: unit([0.92, 0.12, 0.36]), r: 0.7 }

/** What is drawn on its face with the same pen: how far to its right and up. A nose, what hangs from it, and three hairs to a side. */
const ON_FACE: readonly (readonly (readonly [z: number, y: number])[])[] = [
  [[-0.25, -0.2], [-0.13, -0.16], [0, -0.18], [0.13, -0.16], [0.25, -0.2], [0.17, -0.34], [0, -0.45], [-0.17, -0.34], [-0.25, -0.2]],
  [[0, -0.45], [0, -0.66]],
  [[0, -0.66], [0.12, -0.83], [0.32, -0.88], [0.52, -0.8], [0.63, -0.64]], [[0, -0.66], [-0.12, -0.83], [-0.32, -0.88], [-0.52, -0.8], [-0.63, -0.64]],
]
const HAIRS: readonly (readonly V3[])[] = ([[-0.42, 0.95, 0.26], [-0.58, 1.05, -0.08], [-0.74, 0.92, -0.42]] as const).map(([y, long, up]) => [[1.86, y, 0.62], [1.86 + 0.16, y + up * 0.4 + 0.08, 0.62 + long], [1.55, y + up * 1.1, 0.62 + long * 2.1]])

/** Asleep it holds its chin on its paws, and its tail lies round all of it. */
export type PoseId = 'asleep' | 'sits' | 'steps' | 'peeks'
/** Bones of a body: all of it, what rises when it breathes, and the end of its tail. */
const ALL = 0, BREATH = 1, TAIL = 2
type Bone = 'all' | 'breath' | 'tail'
const BONES: readonly Bone[] = ['all', 'breath', 'tail']
/** How many lines from somewhere on it a point is. */
type Field = (p: V3) => number
interface Part { lumps: readonly Lump<Bone>[]; soft: number; cell: number; field: Field }
interface Pose {
  parts: readonly Part[]
  /** Its head, as it holds it by itself; the middle of what breathes; and where the end of its tail begins, and about what it moves. */
  head: Frame
  breath: V3
  tail: { at: V3; about: V3 }
}

/** Through these points, `from` thick at the first and `to` at the last. */
const chain = (points: readonly V3[], from: number, to: number, more: Partial<Lump<Bone>> = {}): Lump<Bone>[] => points.slice(1).map((p, i) => {
  const r = (k: number): number => from + ((to - from) * k) / (points.length - 1)
  return { at: points[i]!, to: p, r: r(i), thin: r(i + 1), ...more }
})
/** Lines across a path, at even steps along it; where it bends they go over from the one direction to the other. */
function across(points: readonly V3[], step = STEP, soft = 0.55): Field {
  let long = 0
  const all = points.slice(1).map((b, i) => {
    const a = points[i]!, d = sub(b, a), l = len(d), was = long
    long += l
    return { a, d, l, was }
  })
  return (p) => {
    let [sum, k, least] = [0, 0, Infinity]
    const far = all.map(({ a, d, l }) => {
      const t = dot(sub(p, a), d) / (l * l), f = len(sub(p, add(a, d, clamp(t))))
      least = Math.min(least, f)
      return [f, t] as const
    })
    all.forEach(({ l, was }, i) => {
      const w = Math.exp((least - far[i]![0]) / soft)
      sum += w
      k += w * (was + Math.max(-1.2, Math.min(2.2, far[i]![1])) * l)
    })
    return k / sum / step
  }
}
/** Lines that stand round a middle like the slices of a cake; where the last meets the first there is a seam, on the side `cut`. */
const round = (x: number, z: number, r: number, cut: number): Field => (p) => {
  const a = Math.atan2(p[2] - z, p[0] - x) - cut
  return (((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * (r / STEP)
}
const curl = (x: number, z: number, y: number, rx: number, rz: number, from: number, to: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / n
  return [x + rx * Math.cos(a), y, z + rz * Math.sin(a)]
})
const both = (lumps: readonly Lump<Bone>[]): Lump<Bone>[] => lumps.flatMap((l) => [l, { ...l, at: [l.at[0], l.at[1], -l.at[2]] as V3, ...(l.to && { to: [l.to[0], l.to[1], -l.to[2]] as V3 }) }])
const leg = (points: readonly V3[], from: number, to: number, side = 1): Part => {
  const at = points.map((p): V3 => [p[0], p[1], p[2] * side]), foot = at.at(-1)!
  return { lumps: [...chain(at, from, to), { at: add(foot, [0.32, -0.05, 0]), r: [0.72, 0.36, 0.52], soft: 0.25 }], soft: 0.5, cell: 0.2, field: across(at) }
}

const LIES = curl(-0.3, 0.3, 0.55, 4.05, 3.45, 2.75, 0.42, 10), WRAPS: V3[] = [[-2.8, 0.5, 0.7], [-2.6, 0.45, 2.2], [-1.0, 0.42, 2.9], [0.8, 0.42, 2.7], [2.2, 0.42, 1.9]]
const ASKS: V3[] = [[-3.9, 4.6, 0], [-5.2, 4.9, 0.15], [-6.0, 6.0, 0.3], [-6.2, 7.4, 0.5], [-5.6, 8.5, 0.7]], HANGS: V3[] = [[-3.0, -8.6, 0], [-4.0, -9.4, 0.3], [-5.2, -9.0, 0.8], [-5.8, -7.8, 1.2]]
export const POSES: Readonly<Record<PoseId, Pose>> = {
  asleep: {
    parts: [
      { soft: 0.9, cell: 0.24, field: round(0.7, 1.4, 3.0, 0.95), lumps: [
        { at: [-0.9, 1.8, -0.9], r: [3.1, 2.05, 2.2], turn: [0.25], bone: 'breath' },
        { at: [-2.2, 1.75, 0.7], r: [2.0, 1.95, 2.0], bone: 'breath' },
        { at: [1.5, 1.5, -1.2], r: [1.9, 1.6, 1.7], turn: [-0.5], bone: 'breath' },
        { at: [1.9, 1.35, 0.1], r: [1.35, 1.2, 1.2], soft: 0.7 },
      ] },
      { soft: 0.5, cell: 0.2, field: across([[-2.2, 0.8, 2.3], [0.4, 0.6, 2.7]]), lumps: [{ at: [-1.2, 0.8, 2.2], r: [1.6, 0.75, 0.8], turn: [-0.2] }] },
      { soft: 0.3, cell: 0.19, field: across(LIES), lumps: chain(LIES, 0.6, 0.42).map((l, i) => ({ ...l, bone: i > 6 ? 'tail' : 'all' })) },
    ],
    head: turned([1.6, 1.85, 1.75], -0.75, -0.06, 0.16), breath: [-0.6, 0, -0.4], tail: { at: LIES[7]!, about: [0, 1, 0] },
  },
  sits: {
    parts: [
      { soft: 1.0, cell: 0.26, field: across([[-2.3, 0.4, 0], [-1.5, 2.6, 0], [-0.1, 4.8, 0], [1.0, 6.4, 0]]), lumps: [
        { at: [-1.7, 1.9, 0], to: [0.2, 4.9, 0], r: 2.0, thin: 1.45, bone: 'breath' },
        ...both([{ at: [-1.0, 1.35, 1.25], r: [1.9, 1.4, 1.0] }]),
        { at: [0.75, 4.0, 0], r: [1.05, 1.6, 1.25], bone: 'breath' },
        { at: [0.3, 5.0, 0], to: [1.0, 6.4, 0], r: 1.3, thin: 1.15 },
      ] },
      leg([[0.9, 3.9, 0.62], [1.35, 2.0, 0.6], [1.45, 0.4, 0.58]], 0.72, 0.44), leg([[0.9, 3.9, 0.62], [1.35, 2.0, 0.6], [1.45, 0.4, 0.58]], 0.72, 0.44, -1),
      { soft: 0.4, cell: 0.2, field: across(WRAPS), lumps: chain(WRAPS, 0.55, 0.4).map((l, i) => ({ ...l, bone: i > 2 ? 'tail' : 'all' })) },
    ],
    head: turned([1.55, 7.3, 0], 0), breath: [-0.6, 3.2, 0], tail: { at: WRAPS[3]!, about: [0, 1, 0] },
  },
  steps: {
    parts: [
      { soft: 1.0, cell: 0.26, field: across([[-4.2, 4.2, 0], [1.8, 4.3, 0], [3.4, 5.6, 0]]), lumps: [
        { at: [-2.7, 4.25, 0], to: [1.8, 4.35, 0], r: 1.5, thin: 1.42, bone: 'breath' },
        ...both([{ at: [-2.7, 3.8, 0.62], r: [1.45, 1.5, 0.85] }]),
        { at: [1.9, 3.9, 0], r: [1.2, 1.4, 1.25] },
        { at: [1.9, 4.8, 0], to: [3.4, 5.7, 0], r: 1.25, thin: 1.1 },
      ] },
      leg([[-2.7, 3.4, 0.95], [-2.0, 2.1, 0.95], [-3.0, 1.2, 0.95], [-2.7, 0.4, 0.95]], 0.95, 0.4), leg([[-2.9, 3.4, 0.95], [-2.8, 2.1, 0.95], [-3.9, 1.3, 0.95], [-3.8, 0.4, 0.95]], 0.95, 0.4, -1),
      leg([[1.9, 3.6, 0.8], [2.0, 1.9, 0.8], [1.9, 0.4, 0.8]], 0.8, 0.44), leg([[2.0, 3.6, 0.8], [3.3, 2.7, 0.8], [3.4, 1.6, 0.8]], 0.8, 0.44, -1),
      { soft: 0.4, cell: 0.2, field: across(ASKS), lumps: chain(ASKS, 0.5, 0.38).map((l, i) => ({ ...l, bone: i > 2 ? 'tail' : 'all' })) },
    ],
    head: turned([4.1, 6.1, 0], 0), breath: [-0.4, 4.2, 0], tail: { at: ASKS[3]!, about: [0, 0, 1] },
  },
  /** On its hind legs in the dark, its left paw on an edge that lies at the origin; its right arm is one that moves (`ARM`). */
  peeks: {
    parts: [
      { soft: 1.0, cell: 0.28, field: across([[-3.4, -9.0, 0], [-2.4, -4.0, 0], [-1.6, -0.6, 0]]), lumps: [
        { at: [-2.9, -7.2, 0], to: [-2.0, -2.2, 0], r: 2.1, thin: 1.6, bone: 'breath' },
        { at: [-1.7, -2.2, 0], r: [1.3, 1.6, 1.7], bone: 'breath' },
        { at: [-2.0, -2.0, 0], to: [-1.2, 0.2, 0], r: 1.4, thin: 1.15 },
      ] },
      leg([[-1.4, -2.2, 1.5], [-0.6, 0.5, 1.75], [0.35, 0.42, 1.8]], 0.95, 0.5, -1),
      { soft: 0.4, cell: 0.22, field: across(HANGS), lumps: chain(HANGS, 0.55, 0.4).map((l, i) => ({ ...l, bone: i > 1 ? 'tail' : 'all' })) },
    ],
    head: turned([-0.6, 1.9, 0], 0), breath: [-2.0, -3.0, 0], tail: { at: HANGS[2]!, about: [0, 0, 1] },
  },
}
/** The shoulder of the arm that moves, in the pose `peeks`. */
export const SHOULDER: V3 = [-1.5, -1.9, 1.5]

// ---- made once

export interface Mesh { data: Float32Array; ix: Uint32Array }
const coat = (field: Field): Coat => ({ stuff: 0, paints: 0, wrap: (p) => [field(p), 0, 0], marks: () => [0, 0, 0, 0] })
/** From the clay's numbers to those of the painter. */
function pressed({ data, ix, next }: Heap): Mesh {
  const out = new Float32Array(next * BODY_NUMBERS)
  for (let i = 0; i < next; i++) {
    const d = data.subarray(i * NUMBERS, (i + 1) * NUMBERS)
    out.set([d[0]!, d[1]!, d[2]!, d[3]!, d[4]!, d[5]!, d[AT.wrap]!, d[AT.bones]!, d[AT.bones + 1]!, d[AT.bones + 2]!, d[AT.weights]!, d[AT.weights + 1]!], i * BODY_NUMBERS)
  }
  return { data: out, ix: Uint32Array.from(ix) }
}
function* sculpted(parts: readonly Part[]): Generator<void, Mesh> {
  const heap = new Heap()
  for (const { lumps, soft, cell, field } of parts) {
    yield* melt(heap, new Shape(lumps as readonly Lump[], soft, (n) => Math.max(0, BONES.indexOf(n as Bone))), cell, coat(field))
    yield
  }
  return pressed(heap)
}
function* headed(): Generator<void, Mesh> {
  const heap = new Heap()
  yield* melt(heap, new Shape(HEAD, 0.4, () => 0), 0.115, coat((p) => onFace(p[0])))
  for (const side of [1, -1] as const) {
    const lumps = EARS.map((l): Lump => ({ ...l, at: add([EAR[0], EAR[1], EAR[2] * side], [l.at[0], l.at[1], l.at[2] * side]), to: add([EAR[0], EAR[1], EAR[2] * side], [l.to![0], l.to![1], l.to![2] * side]) }))
    yield* melt(heap, new Shape(lumps, 0.1, () => (side > 0 ? 1 : 2)), 0.13, coat((p) => p[1] * 4.6 + 80))
  }
  return pressed(heap)
}
/** The front of an eye, by how far to its left and up a point lies: one that shines is worked out from there. */
function eyed(): Mesh {
  const heap = new Heap(), n = 14
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1], z = 0.36 * (1 - 0.5 * (u * u + v * v))
    heap.corner([u, v, z], unit([u * 0.36, v * 0.36, 1]), [0], [1], coat(() => 0), [0, 0, 0], [0, 0, 0, 0])
  }
  heap.net(0, n, n)
  return pressed(heap)
}
const ARM = { long: 6, from: 1.05, wrist: 0.5 }
function armed(): Mesh {
  const heap = new Heap()
  limb(heap, [0, 1, 2], ARM.long, (t) => ARM.from + (ARM.wrist - ARM.from) * Math.min(1, t * 1.15), 26, 22, coat((p) => p[0]))
  // How far along it a corner is stands in its wrap, and that is what the lines go by.
  for (let i = 0; i < heap.n; i += NUMBERS) heap.data[i + AT.wrap] = heap.data[i + AT.wrap + 1]! / STEP
  return pressed(heap)
}
/** A paw, its sole down and its toes along +x: a cushion, and four toes that one sees from above. */
const PAW: readonly Lump[] = [
  { at: [0, 0, 0], r: [0.8, 0.56, 0.7] },
  // Its wrist goes a long way back, so that nobody sees where the arm begins.
  { at: [0, 0.02, 0], to: [-1.15, 0.08, 0], r: 0.54, thin: 0.53, soft: 0.35 },
  ...[-0.5, -0.17, 0.17, 0.5].map((z, i): Lump => ({ at: [0.56 - 0.12 * (Math.abs(i - 1.5) - 0.5), -0.04, z], r: [0.44, 0.38, 0.21], soft: 0.06 })),
]
/** Between two toes there is a line, from above over the front of it and under. */
function toes(): Float32Array {
  const skin = new Shape(PAW, 0.3, () => 0), out: number[] = []
  for (const z of [-0.335, 0, 0.335]) {
    const on = (u: number): V3 => {
      const a = 1.15 - 1.9 * u, way: V3 = [Math.cos(a), Math.sin(a), 0]
      let far = 2
      for (let i = 0; i < 40; i++) far -= 0.8 * skin.at(0.3 + way[0] * far, way[1] * far, z)
      return [0.3 + way[0] * (far + 0.03), way[1] * (far + 0.03), z]
    }
    for (let i = 0; i < 8; i++) out.push(...on(i / 8), ...on((i + 1) / 8), 1.3, 0.86, 0, 0.022)
  }
  return Float32Array.from(out)
}
/** Lines that lie on its face, and hairs that stand off it, in the numbers of draw/wire.ts. */
function penned(): Float32Array {
  const skin = new Shape(HEAD, 0.4, () => 0), out: number[] = []
  const line = (points: readonly V3[], strong: (u: number) => number, n: number, thick: number): void => {
    const path = through(points)
    for (let i = 0; i < n; i++) out.push(...path(i / n), ...path((i + 1) / n), strong(i / n), 0.86, 0, thick)
  }
  for (const points of ON_FACE) line(points.map(([z, y]): V3 => {
    let x = 3
    for (let i = 0; i < 40; i++) x -= 0.8 * skin.at(x, y, z)
    return [x + 0.03, y, z]
  }), () => 1.25, (points.length - 1) * 4, 0.02)
  for (const points of HAIRS) for (const side of [1, -1]) line(points.map((p): V3 => [p[0], p[1], p[2] * side]), (u) => 0.8 * (1 - u) + 0.1, 9, 0.008)
  return Float32Array.from(out)
}
export interface Cat { bodies: Record<PoseId, Mesh>; head: Mesh; eye: Mesh; arm: Mesh; paw: Mesh; pen: Float32Array; toes: Float32Array }
function* modelled(): Generator<void, Cat> {
  const head = yield* headed()
  const bodies = {} as Record<PoseId, Mesh>
  for (const id of Object.keys(POSES) as PoseId[]) bodies[id] = yield* sculpted(POSES[id].parts)
  const paw = yield* sculpted([{ lumps: PAW as readonly Lump<Bone>[], soft: 0.3, cell: 0.1, field: (p) => p[0] * 5 + 90 }])
  return { bodies, head, eye: eyed(), arm: armed(), paw, pen: penned(), toes: toes() }
}
let cat: Cat | null = null
const work = modelled()
/** Goes on modelling it for so many milliseconds; `Infinity` until it is done. */
export function models(ms: number): Cat | null {
  const until = performance.now() + ms
  while (!cat && performance.now() <= until) {
    const next = work.next()
    if (next.done) cat = next.value
  }
  return cat
}

// ---- its bones

const rows = (...frames: readonly Frame[]): Float32Array => Float32Array.from(frames.flatMap(({ o, x, y, z }) => [0, 1, 2].flatMap((i) => [x[i]!, y[i]!, z[i]!, o[i]!])))
const spin = (at: V3, about: V3, by: number): Frame => {
  const [c, s] = [Math.cos(by), Math.sin(by)], turn = (v: V3): V3 => add(add(mul(v, c), cross(about, v), s), about, dot(about, v) * (1 - c)), f: Frame = { o: [0, 0, 0], x: turn([1, 0, 0]), y: turn([0, 1, 0]), z: turn([0, 0, 1]) }
  return { ...f, o: sub(at, atIn(f, at)) }
}
const swell = (at: V3, k: number): Frame => ({ o: mul(at, 1 - k), x: [k, 0, 0], y: [0, k, 0], z: [0, 0, k] })
/** `breath` and `tap` -1 to 1. */
export function bodyBones(id: PoseId, f: Frame, breath: number, tap: number): Float32Array {
  const { breath: at, tail } = POSES[id]
  return rows(...[ALL, BREATH, TAIL].map((b) => (b === ALL ? f : within(f, b === BREATH ? swell(at, 1 + 0.022 * breath) : spin(tail.at, tail.about, 0.3 * tap)))))
}
/** `ears`: how far the right and the left one are turned out, 0 to 1, or flat back, -1. */
export const headBones = (f: Frame, ears: readonly [number, number]): Float32Array => rows(f, ...([1, -1] as const).map((side, i) =>
  within(f, spin([EAR[0], EAR[1], EAR[2] * side], unit([0.12 * side, 1, 0.1]), -side * 0.75 * ears[i]!))))
export function eyeBones(f: Frame, side: 1 | -1): Float32Array {
  const out: V3 = [EYE.out[0], EYE.out[1], EYE.out[2] * side], x = unit(cross([0, 1, 0], out)), y = cross(out, x)
  return rows(within(f, { o: [EYE.at[0], EYE.at[1], EYE.at[2] * side], x: mul(x, EYE.r), y: mul(y, EYE.r), z: mul(out, EYE.r) }))
}
/** From the shoulder to the wrist, its elbow up there; and the paw at the end of it, looking along `way`. */
export function armBones(shoulder: V3, elbow: V3, wrist: V3): Float32Array { return rows(...bow(shoulder, elbow, wrist)) }
export const pawBones = (f: Frame): Float32Array => rows(f)
