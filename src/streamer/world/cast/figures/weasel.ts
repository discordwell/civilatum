import { add, clamp, cross, dot, len, mul, smooth, sub, unit, within, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import type { Leaf } from '../craft/plant'

// The least weasel (Mustela nivalis): three metres and a half from her nose to the end of her tail, and half a metre thick, so that she goes in wherever her head does. Made as she runs, along x, her nose in front, the joint of her
// head in the origin; and laid along any line one likes (`weasel`), longer than she is if she has to be, and as much thinner.

const SPINE = [0, 1, 2, 3, 4, 5, 6, 7] as const, TAIL = [1, 2, 3] as const
type Bone = `s${(typeof SPINE)[number]}` | `t${(typeof TAIL)[number]}` | 'head' | 'jaw' | `fore${'R' | 'L'}` | `hind${'R' | 'L'}`
type Paint = 'coat' | 'belly' | 'skin' | 'nose' | 'iris' | 'claw' | 'hair' | 'throat'
type Part = Skin<Bone, Paint>
/** Metres from one joint of her back to the next; where her tail begins, and how far it is from joint to joint there; and how long she is behind her head. */
const STEP = 0.3, RUMP = 2.2, LINK = 0.3
export const BEHIND = RUMP + 0.9
/** How thick she is at each joint. */
const THICK = [0.205, 0.215, 0.245, 0.24, 0.235, 0.245, 0.255, 0.185] as const
/** Which joint carries her forelegs, and which her hind ones. */
const FORE = 2, HIND = 6

const least = Math.min, most = Math.max
const at = (x: number, y = 0, z = 0): V3 => [x, y, z]
const EYE: V3 = [0.455, 0.075, 0.158], NOSE: V3 = [0.7, -0.008, 0]
/** White below: from her upper lip along her cheek and her neck down to her belly, in a line that is not quite straight; less than nothing: white. */
const white = (p: V3): number => {
  const [x, y] = p, line = x > 0.1 ? -0.035 - 0.05 * smooth((x - 0.42) / 0.12) : -0.035 - 0.06 * smooth((0.1 - x) / 1.4) - 0.12 * smooth((-1.7 - x) / 0.35)
  return y - line - 0.018 * Math.sin(x * 11) - 0.012 * Math.sin(x * 29 + 1)
}
/** Along her face the hair lies away from her nose, everywhere else back. */
const back = ([x, y, z]: V3): V3 => (x > 0.05 ? [x - 0.95, y * 0.9, z * 0.9] : [-1, -0.1, z * 0.25])
const bare = (p: V3): number => least(1, most(0, Math.hypot(p[0] - EYE[0], p[1] - EYE[1], Math.abs(p[2]) - EYE[2]) - 0.075) * 30, most(0, Math.hypot(p[0] - NOSE[0], p[1] - NOSE[1], p[2]) - 0.06) * 30)

const whiskers = ([1, -1] as const).flatMap((k) => [0, 1, 2, 3, 4, 5].map((i): Leaf => {
  const o: V3 = [0.6 - 0.025 * (i % 3), -0.05 - 0.022 * Math.floor(i / 2), 0.082 * k], l = 0.4 + 0.07 * (i % 3), up = 0.3 - 0.14 * i
  return { path: (t) => [o[0] + 0.05 * t - 0.3 * l * t * t, o[1] + up * l * t - 0.16 * t * t, o[2] + k * l * t], out: [0.4, 1, 0], wide: 0.0055, leaf: [1, 0.9, 0.7, 0.45, 0.15], root: 0.9 }
}))
const paw = (bone: 'foreR' | 'hindR', long: number, r: number): Part[] => [
  {
    stuff: 'hide', paint: ['coat', 'belly'], bone, pair: true, table: bone, soft: 0.06, cell: 0.7, patch: (p) => p[1] + long * 0.72 - 0.3 * p[0],
    lumps: [{ at: [0, 0.02, 0], to: [bone === 'hindR' ? -0.09 : 0.03, -long * 0.55, 0], r, thin: r * 0.62 }, { at: [bone === 'hindR' ? -0.09 : 0.03, -long * 0.55, 0], to: [0, -long * 0.93, 0], r: r * 0.6, thin: r * 0.5 }, { at: [0.055, -long * 0.96, 0], r: [0.105, 0.045, 0.066] },
      ...[-1.5, -0.5, 0.5, 1.5].map((u) => ({ at: [0.1, -long * 0.96, 0.03 * u] as V3, to: [0.165 - 0.008 * u * u, -long * 0.98, 0.034 * u] as V3, r: 0.027, thin: 0.021, soft: 0.02 }))],
    grows: [{ every: 0.055, way: () => [0.25, -1, 0], long: 0.1, wide: 0.022, lift: 0.12, curl: 0.1, wild: 0.4, near: 1 }],
  },
  ...[-1.5, -0.5, 0.5, 1.5].map((u): Part => ({ stuff: 'hoof', paint: ['claw', 'nose'], bone, pair: true, table: bone, near: 2, worn: 0.2, line: { path: (t) => [0.175 - 0.008 * u * u + 0.045 * t, -long * 0.975 - 0.03 * t * t, 0.034 * u], r: (t) => 0.009 * (1 - 0.8 * t), steps: 4, sides: 5 } })),
]

export const WEASEL = figure({
  id: 'alp.weasel', alp: true, cell: 0.06, reach: 4,
  bones: {
    ...(Object.fromEntries(SPINE.map((i) => [`s${i}`, at(-STEP * i)])) as Record<`s${(typeof SPINE)[number]}`, V3>), ...(Object.fromEntries(TAIL.map((i) => [`t${i}`, at(-RUMP - LINK * (i - 1), 0.03)])) as Record<`t${(typeof TAIL)[number]}`, V3>),
    head: at(0.02), jaw: [0.3, -0.07, 0], foreR: [0, 0, 0], foreL: [0, 0, 0], hindR: [0, 0, 0], hindL: [0, 0, 0],
  },
  paints: { coat: 0x7b4726, belly: 0xefe6d6, skin: 0xc48a78, nose: 0x4c2a26, iris: 0x2a160c, claw: 0xd8c4a8, hair: 0xe8dfd0, throat: 0x8c3436 },
  skins: [
    {
      stuff: 'hide', paint: ['coat', 'belly'], bone: 's0', soft: 0.16, patch: white,
      lumps: [
        ...SPINE.slice(0, -1).map((i) => ({ at: at(-STEP * i), to: at(-STEP * (i + 1)), r: THICK[i]!, thin: THICK[i + 1]!, bone: `s${i}` as Bone })),
        { at: at(-STEP * 7), to: at(-RUMP - 0.1, 0.03), r: THICK[7], thin: 0.09, bone: 's7' },
        ...TAIL.map((i) => ({ at: at(-RUMP - LINK * (i - 1), 0.03), to: at(-RUMP - LINK * i, 0.03), r: 0.088 - 0.009 * (i - 1), thin: i === 3 ? 0.045 : 0.079 - 0.009 * (i - 1), bone: `t${i}` as Bone, soft: 0.07 })),
        // Her shoulders and her haunches.
        ...([1, -1] as const).flatMap((k) => [{ at: at(-0.6, -0.05, 0.13 * k), r: [0.19, 0.16, 0.12] as V3, bone: 's2' as const, soft: 0.12 }, { at: at(-1.8, -0.02, 0.13 * k), r: [0.24, 0.19, 0.14] as V3, bone: 's6' as const, soft: 0.12 }]),
      ],
      grows: [{ every: 0.047, way: back, long: (p) => 0.17 - 0.05 * smooth((-1.75 - p[0]) / 0.3) + 0.09 * smooth((-RUMP - p[0]) / 0.25), wide: 0.0145, leaf: [0.8, 1, 0], lift: (p) => 0.1 + 0.14 * smooth((-RUMP - 0.1 - p[0]) / 0.3), curl: 0.08, wild: 0.34, root: 0.62 }],
    },
    {
      stuff: 'hide', paint: ['coat', 'belly'], bone: 'head', soft: 0.1, cell: 0.62, patch: white,
      lumps: [
        { at: at(0.29, 0.03), r: [0.3, 0.195, 0.232] }, { at: at(0.42, 0), to: at(0.6, -0.025), r: 0.155, thin: 0.098, soft: 0.1 }, { at: at(-0.06, 0), to: at(0.16, 0.01), r: 0.2, thin: 0.2, bone: 's0', soft: 0.14 },
        ...([1, -1] as const).flatMap((k) => [{ at: at(0.605, -0.045, 0.05 * k), r: [0.09, 0.062, 0.062] as V3, soft: 0.05 }, { at: at(0.4, 0.105, 0.115 * k), r: [0.11, 0.055, 0.07] as V3, soft: 0.06 }, { at: at(0.26, -0.03, 0.13 * k), r: [0.16, 0.14, 0.115] as V3, soft: 0.1 },
          { at: EYE.map((v, i) => (i === 2 ? v * k * 1.12 : v)) as unknown as V3, r: 0.058, cut: true, soft: 0.03 }]),
        { at: at(0.34, -0.1), to: at(0.575, -0.108), r: 0.095, thin: 0.058, bone: 'jaw', soft: 0.035 },
      ],
      grows: [{ every: 0.032, way: back, long: (p) => 0.04 + 0.11 * smooth((0.62 - p[0]) / 0.5), wide: 0.0095, leaf: [0.8, 1, 0], lift: 0.1, curl: 0.08, wild: 0.34, root: 0.66, where: bare }],
    },
    // Low round ears, like two halves of a hazelnut shell.
    {
      stuff: 'hide', paint: ['coat', 'skin'], bone: 'head', pair: true, table: 'ear', soft: 0.025, cell: 0.45, patch: (p) => Math.hypot((p[1] - 0.2) * 1.0, (p[2] - 0.2) * 1.05) + 0.6 * most(0, 0.155 - p[0]) - 0.066,
      lumps: [{ at: at(0.14, 0.19, 0.195), r: [0.05, 0.11, 0.095], turn: [-0.45, 0.35] }, { at: at(0.195, 0.205, 0.21), r: [0.05, 0.078, 0.066], turn: [-0.45, 0.35], cut: true }],
      grows: [{ every: 0.04, way: (p) => [-0.3, p[1] - 0.12, p[2] - 0.17], long: 0.06, wide: 0.014, lift: 0.1, wild: 0.4, near: 1, where: (p) => (Math.hypot(p[1] - 0.2, p[2] - 0.2) + 0.6 * most(0, 0.155 - p[0]) < 0.07 ? 0 : 1) }],
    },
    { stuff: 'pearl', paint: ['nose', 'iris'], bone: 'head', pair: true, worn: -1, bead: { at: EYE, r: [0.064, 0.063, 0.05], out: [0.6, 0.22, 0.76] } },
    { stuff: 'flesh', paint: 'nose', bone: 'head', worn: 0.8, soft: 0.02, cell: 0.35, band: () => 0.012, lumps: [{ at: NOSE, r: [0.032, 0.036, 0.05] }, { at: add(NOSE, [-0.005, -0.035, 0]), r: [0.022, 0.03, 0.018] }, ...([1, -1] as const).map((k) => ({ at: add(NOSE, [0.022, -0.006, 0.024 * k]), r: 0.011, cut: true, soft: 0.008 }))] },
    { stuff: 'flesh', paint: 'throat', bone: 'jaw', worn: 1, near: 1, soft: 0.03, cell: 0.5, lumps: [{ at: at(0.46, -0.075), r: [0.13, 0.026, 0.055] }] },
    ...([1, -1] as const).map((k): Part => ({ stuff: 'hoof', paint: ['hair', 'claw'], bone: 'head', near: 1, worn: 0.1, line: { path: (t) => at(0.612 - 0.012 * t, -0.075 - 0.062 * t, 0.036 * k), r: (t) => 0.0105 * (1 - 0.85 * t), steps: 4, sides: 6 } })),
    { stuff: 'hide', paint: 'hair', bone: 'head', near: 1, leaves: whiskers },
    ...paw('foreR', 0.36, 0.09), ...paw('hindR', 0.36, 0.115),
  ],
})

/** What she does now, beside where she lies. */
export interface Weasel {
  /** The line she lies on: a point so many metres behind the joint of her head. She may be longer than she is: `long` times, and as much thinner. */
  line(d: number): V3
  /** Which way is up on her back there. */
  up?: V3 | ((d: number) => V3)
  long?: number
  /** Which way her nose points; left out it is where the line comes from. And how far her head is tipped to her side, in radians. */
  looks?: V3
  tips?: number
  /** Her forelegs and her hind ones: 0 they stand below her, less than nothing they lie back along her, in radians; and half a step, 0 to 1. */
  fore?: number
  hind?: number
  step?: number
  /** Her mouth, 0 to 1. */
  gape?: number
  mien?: Mien
}
/** Returns her head. */
export function weasel(s: Sink, { line, up = [0, 1, 0], long = 1, looks, tips = 0, fore = 0, hind = 0, step = 0, gape = 0, mien }: Weasel): Frame {
  // As much thinner as she is longer, but a weasel all the same.
  const thin = most(0.66, 1 / Math.sqrt(long)), on: Partial<Record<Bone, Frame>> = {}
  const frame = (d: number, lift = 0): Frame => {
    const e = 0.12 * long, o = line(d * long), x = unit(sub(line(most(-0.1, d * long - e)), line(d * long + e))), u = typeof up === 'function' ? up(d * long) : up, y0 = add(u, x, -dot(u, x)), y = len(y0) > 1e-3 ? unit(y0) : unit(cross([0, 0, 1], x)), z = cross(x, y)
    return { o: add(o, y, lift * thin), x: mul(x, long), y: mul(y, thin), z: mul(z, thin) }
  }
  for (const i of SPINE) on[`s${i}`] = frame(STEP * i)
  for (const i of TAIL) on[`t${i}`] = frame(RUMP + LINK * (i - 1), 0.03)
  const neck = on.s0!, ahead = looks ? unit(looks) : unit(neck.x), u0 = add([0, 1, 0], ahead, -ahead[1]), y0 = len(u0) > 0.15 ? unit(u0) : unit(neck.y), z0 = unit(cross(ahead, y0)), y = cross(z0, ahead)
  const head = within({ o: neck.o, x: ahead, y, z: z0 }, turned([0, 0, 0], 0, tips))
  // Her head is as large as ever.
  on.head = { ...head, o: add(head.o, head.x, 0.02) }
  on.jaw = within(on.head, turned([0.28, -0.07, 0], 0, 0, -0.36 * clamp(gape)))
  for (const [name, i, a, k] of [['foreR', FORE, fore, 1], ['foreL', FORE, fore, -1], ['hindR', HIND, hind, 1], ['hindL', HIND, hind, -1]] as const) {
    const b = on[`s${i}`]!, f: Frame = { o: b.o, x: unit(b.x), y: unit(b.y), z: unit(b.z) }, front = i === FORE
    on[name] = within(f, turned([front ? 0.02 : -0.02, (front ? -0.09 : -0.07) * thin, (front ? 0.13 : 0.15) * k * thin], 0, 0.12 * k, a + 0.5 * Math.sin((step + (k > 0 ? 0 : 0.16) + (front ? 0 : 0.45)) * Math.PI * 2) * (step ? 1 : 0)))
  }
  show(s, WEASEL, on, mien)
  return on.head
}
