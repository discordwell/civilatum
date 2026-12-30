import { add, clamp, cross, dot, len, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard, type Live } from '../craft/alive'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { at, sized } from '../paint'

// Mom and the kid: peg dolls of beech, turned on a lathe and painted by hand, with wool for hair. Arms and legs are strung on elastic: whoever reaches far
// comes apart at the joints, and one sees the cord. They look along +x; where everything of them is, `poseOf` (cast/doll.ts) says.

const none: V3 = [0, 0, 0], HEAD: V3 = [0, 1.25, 0]
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z]
type Limb = 'arm1' | 'arm2' | 'hand' | 'finger' | 'cord1' | 'cord2' | 'leg1' | 'leg2' | 'foot'
type Sided = `${Limb}${'R' | 'L'}`
type Bone = 'body' | 'head' | 'pony' | 'prop' | 'pinned' | Sided
type Paint = 'dress' | 'skin' | 'hair' | 'white' | 'shoe' | 'ribbon' | 'brass' | 'cord'
type Part = Skin<Bone, Paint>
const LIMBS = ['arm1', 'arm2', 'hand', 'finger', 'cord1', 'cord2', 'leg1', 'leg2', 'foot'] as const
const bones = { body: none, head: HEAD, pony: none, prop: none, pinned: none, ...Object.fromEntries(LIMBS.flatMap((l) => [[`${l}R`, none], [`${l}L`, none]])) } as Record<Bone, V3>

/** From one groove to the next, for as many as there are. */
const grooves = (...of: readonly number[]) => (p: V3): number => of.reduce((best, y) => (Math.abs(p[1] - y) < Math.abs(best) ? p[1] - y : best), 9)
/** One half of a collar. */
const LEAF: readonly (readonly [number, number])[] = [[0.0, 0.135], [0.055, 0.125], [0.095, 0.085], [0.11, 0.03], [0.1, -0.035], [0.065, -0.095], [0.015, -0.135], [-0.035, -0.12], [-0.065, -0.07], [-0.08, -0.01], [-0.075, 0.05], [-0.05, 0.105]]
const hair = { stuff: 'yarn', paint: 'hair', bone: 'head', table: 'head', gauge: 0.066 } as const
/** So long is each of the two pieces of an arm, with the gap to the next. */
const PIECE = 0.4

/** What both of them are of: a head, limbs, and a body as the lathe left it. */
const turned = (leg: number, paint: Pick<Part, 'patch' | 'paint' | 'band'>, seam: Part['seam']): readonly Part[] => [
  {
    stuff: 'wood', bone: 'body', round: none, seam, ...paint, worn: (p) => 0.62 * clamp((-0.075 - p[1]) / 0.05) + 0.3,
    lathe: { at: none, axis: [0, 1, 0], rows: [[-0.14, 0.001], [-0.14, 0.36], [-0.125, 0.405], [-0.09, 0.435], [-0.04, 0.442], [0.05, 0.434], [0.115, 0.424], [0.186, 0.412], [0.257, 0.402], [0.33, 0.388], [0.44, 0.354], [0.55, 0.306], [0.62, 0.25], [0.66, 0.18], [0.69, 0.15], [0.9, 0.15]], sides: 40 },
  },
  { stuff: 'wood', paint: 'skin', bone: 'head', table: 'head', round: HEAD, worn: -1, soft: 0.05, lumps: [{ at: HEAD, r: [0.553, 0.58, 0.592] }] },
  // His nose is half a bead, glued on.
  { stuff: 'wood', paint: 'skin', bone: 'head', table: 'head', round: h(0.55, -0.115, 0), up: [1, 0, 0], worn: -1, cell: 0.5, lumps: [{ at: h(0.555, -0.115, 0), r: [0.1, 0.085, 0.097] }] },
  { stuff: 'wood', paint: 'skin', bone: 'head', table: 'head', pair: true, round: h(0.03, 0, 0.5), up: [0, 0, 1], worn: -1, cell: 0.8, lumps: [{ at: h(0.03, -0.11, 0.585), r: [0.115, 0.14, 0.1] }, { at: h(0.08, -0.11, 0.7), r: [0.07, 0.085, 0.06], cut: true, soft: 0.04 }] },
  // A sleeve, an arm, a hand with a thumb.
  {
    stuff: 'wood', paint: ['dress', 'white'], pair: true, bone: 'arm1R', table: 'arm', round: none, worn: 0.26, patch: (p) => p[1] + 0.315, seam: grooves(-0.31),
    lathe: { at: none, axis: [0, -1, 0], rows: [[-0.09, 0.001], [-0.085, 0.06], [-0.05, 0.118], [0.03, 0.155], [0.14, 0.166], [0.26, 0.15], [0.35, 0.142], [0.372, 0.128], [0.375, 0.05], [0.375, 0.001]], sides: 20 },
  },
  {
    stuff: 'wood', paint: 'skin', pair: true, bone: 'arm2R', table: 'arm2', round: none, worn: -1, seam: grooves(-0.29),
    lathe: { at: none, axis: [0, -1, 0], rows: [[0.005, 0.001], [0.008, 0.06], [0.03, 0.1], [0.12, 0.108], [0.24, 0.092], [0.29, 0.08], [0.34, 0.09], [0.38, 0.07], [0.385, 0.001]], sides: 16 },
  },
  {
    stuff: 'wood', paint: 'skin', pair: true, bone: 'handR', table: 'hand', round: none, worn: -1, cell: 0.55, soft: 0.045,
    lumps: [{ at: [0, -0.02, 0], r: [0.118, 0.15, 0.132] }, { at: [0, 0.1, 0], r: [0.075, 0.07, 0.078] }, { at: [0.05, 0.03, -0.04], to: [0.15, -0.045, -0.075], r: 0.058, thin: 0.05 }],
  },
  { stuff: 'wood', paint: 'skin', bone: 'fingerR', table: 'hand', aside: true, round: none, worn: -1, cell: 0.6, lumps: [{ at: [0.03, 0, 0], to: [0.05, -0.27, 0], r: 0.062, thin: 0.05 }] },
  ...(['cord1R', 'cord2R'] as const).map((bone): Part => ({ stuff: 'yarn', paint: 'cord', pair: true, bone, table: 'cord', near: 1, line: { path: (t) => [0, -t, 0], r: 0.034, steps: 2, sides: 7 } })),
  // Trousers, a sock with a stripe, a shoe of the same wood.
  {
    stuff: 'wood', paint: 'dress', pair: true, bone: 'leg1R', table: 'leg', round: none, worn: 0.3,
    lathe: { at: none, axis: [0, -1, 0], rows: [[-0.08, 0.001], [-0.07, 0.1], [0, 0.134], [0.4 * leg, 0.128], [0.5 * leg, 0.118], [0.52 * leg, 0.06], [0.52 * leg, 0.001]], sides: 18 },
  },
  {
    stuff: 'wood', paint: ['white', 'ribbon'], pair: true, bone: 'leg2R', table: 'leg2', round: none, worn: 0.26, patch: (p) => Math.abs(p[1] + 0.12) - 0.032,
    lathe: { at: none, axis: [0, -1, 0], rows: [[-0.005, 0.001], [0, 0.06], [0.03, 0.1], [0.12, 0.109], [0.4 * leg, 0.1], [0.5 * leg, 0.09], [0.5 * leg, 0.001]], sides: 16 },
  },
  {
    stuff: 'wood', paint: 'shoe', pair: true, bone: 'footR', table: 'foot', round: none, up: [1, 0, 0], soft: 0.08, cell: 0.75, worn: (p) => 0.26 + 0.4 * clamp((p[0] - 0.24) / 0.1),
    lumps: [{ at: [0.095, 0, 0], r: [0.225, 0.125, 0.145] }, { at: [-0.03, 0.03, 0], r: [0.13, 0.135, 0.128] }, { at: [0, -0.3, 0], r: [1, 0.2, 1], box: 0.01, cut: true, soft: 0.04 }],
  },
]
const cap = { ...hair, up: [-0.2, 0.98, 0], round: h(-0.1, 0.1, 0), soft: 0.08 } as const

const paints = { dress: 0x0a9b9a, skin: 0xf4b488, hair: 0x84402f, white: 0xfff3dc, shoe: 0xd9233f, ribbon: 0xff6882, brass: 0xe8ab34, cord: 0xf5ead2 }
const face = { at: h(0.493, -0.009, 0.244), out: 0.421, size: 0.082, tall: 0.122, dots: true } as const

export const MOM = figure({
  id: 'mom', cell: 0.085, reach: 2.6, bones, paints, face: { ...face, mouth: { at: h(0.47, -0.285, 0), wide: 0.15 } },
  skins: [
    ...turned(0.631, { paint: ['dress', 'white'], patch: (p) => p[1] + 0.045 }, grooves(-0.05)),
    { ...cap, lumps: [{ at: h(-0.14, 0.13, 0), r: [0.575, 0.585, 0.645] }, { at: h(0.55, -0.32, 0), r: [0.62, 0.66, 0.78], cut: true, soft: 0.09 }] },
    // Two rolls over her brow, a tail behind, and a ribbon to hold it.
    { ...hair, pair: true, up: [0.1, 0.34, -0.93], lumps: [{ at: h(0.29, 0.45, 0.235), r: [0.215, 0.19, 0.37], turn: [0.12, 0.34, 0] }] },
    { ...hair, bone: 'pony', table: 'pony', round: none, up: [0.1, 1, 0], soft: 0.12, lumps: [{ at: [-0.03, -0.26, 0], r: [0.25, 0.4, 0.28] }, { at: [-0.05, -0.55, 0], r: [0.13, 0.26, 0.14] }, { at: [0, 0.1, 0], r: [0.16, 0.16, 0.17] }] },
    { stuff: 'felt', paint: 'ribbon', bone: 'pony', table: 'pony', pair: true, near: 1, soft: 0.05, cell: 0.6, lumps: [{ at: [-0.11, 0.13, 0.25], r: [0.085, 0.16, 0.17] }, { at: [-0.14, 0.1, 0.08], r: [0.1, 0.09, 0.1] }, { at: [-0.18, 0.13, 0.28], r: [0.06, 0.08, 0.08], cut: true, soft: 0.04 }] },
    { stuff: 'wire', paint: 'brass', bone: 'head', table: 'head', pair: true, near: 1, bead: { at: h(0.087, -0.262, 0.625), r: [0.062, 0.09, 0.06], out: [0, 0, 1] } },
    // A collar of two leaves of felt, and three nails with round heads for buttons.
    { stuff: 'felt', paint: 'white', bone: 'pinned', pair: true, near: 1, sheet: { at: [0.33, 0.5, 0.115], out: [0.86, 0.42, 0.34], up: [-0.1, 0.8, -0.5], outline: LEAF, thick: 0.03, bulge: 0.02 } },
    ...[0.13, 0.27, 0.4].map((y): Part => ({ stuff: 'wire', paint: 'brass', bone: 'pinned', near: 1, bead: { at: [0.415 - 0.05 * (y - 0.13) - 0.22 * Math.max(0, y - 0.3), y, 0], r: [0.044, 0.044, 0.03], out: [1, 0.1, 0] } })),
  ],
})

/** To the nearest seam of the cap, eight from its top to its rim. */
const panels = ([x, , z]: V3): number => Math.sin(Math.atan2(z, x) * 4) * Math.hypot(x, z) * 0.25
/** The kid's cap, in the frame of its own middle. */
const CAP_AT = h(0, 0.492, 0)
export const KID = figure({
  id: 'kid', cell: 0.085, reach: 2.3, bones: { ...bones, prop: [CAP_AT[0], CAP_AT[1] + 0.457, 0] },
  paints: { ...paints, dress: 0xe8283a, hair: 0x7a392c, shoe: 0xd9233f, ribbon: 0x2374de }, face: { ...face, mouth: { at: h(0.47, -0.29, 0), wide: 0.14 } },
  skins: [
    // Red, with a stripe that was not measured.
    ...turned(0.436, { paint: ['dress', 'white', 'white'], patch: (p) => Math.abs(p[1] - 0.186) - 0.07, band: (p) => p[1] + 0.075 }, grooves(-0.075)),
    { ...cap, lumps: [{ at: h(-0.14, 0.13, 0), r: [0.565, 0.56, 0.635] }, { at: h(0.52, -0.2, 0), r: [0.62, 0.66, 0.78], cut: true, soft: 0.09 }] },
    {
      stuff: 'felt', paint: 'ribbon', bone: 'head', table: 'head', soft: 0.1, seam: (p) => panels([p[0] - CAP_AT[0], 0, p[2]]), worn: (p) => 0.6 * clamp(1 - Math.abs(p[1] - CAP_AT[1] + 0.12) / 0.09),
      lumps: [{ at: [CAP_AT[0], CAP_AT[1], 0], r: [0.64, 0.365, 0.66], turn: [0, 0, 0.083] }, { at: [CAP_AT[0], CAP_AT[1] - 0.63, 0], r: [2, 0.44, 2], box: 0.01, cut: true, turn: [0, 0, 0.083], soft: 0.06 }],
    },
    { stuff: 'felt', paint: 'ribbon', bone: 'head', table: 'head', soft: 0.05, cell: 0.6, seam: (p) => Math.hypot((p[0] - CAP_AT[0] - 0.45) * 1.1, p[2]) - 0.38, lumps: [{ at: [CAP_AT[0] + 0.5, CAP_AT[1] - 0.05, 0], r: [0.4, 0.062, 0.5], turn: [0, 0, 0.02] }] },
    { stuff: 'felt', paint: 'ribbon', bone: 'head', table: 'head', near: 1, line: { path: (t) => { const a = t * Math.PI * 2; return [CAP_AT[0] + 0.632 * Math.cos(a), CAP_AT[1] - 0.14 + 0.083 * 0.63 * Math.cos(a), 0.652 * Math.sin(a)] }, r: 0.028, steps: 40, closed: true } },
    // The propeller is tin, on a nail.
    { stuff: 'wire', paint: 'dress', bone: 'head', table: 'head', near: 1, line: { path: (t) => [CAP_AT[0] - 0.03, CAP_AT[1] + 0.3 + t * 0.17, 0], r: 0.036, steps: 2 } },
    ...[1, -1].map((k): Part => ({ stuff: 'wire', paint: 'brass', bone: 'prop', table: 'prop', aside: true, sheet: { at: [CAP_AT[0] + 0.23 * k, CAP_AT[1] + 0.457, 0], out: [0, 0.94, 0.34 * k], up: [k, 0, 0], outline: [[0, 0.3], [0.09, 0.24], [0.125, 0.1], [0.09, -0.06], [0.03, -0.24], [-0.03, -0.24], [-0.09, -0.06], [-0.125, 0.1], [-0.09, 0.24]], thick: 0.03 } })),
    { stuff: 'hard', paint: 'dress', bone: 'prop', table: 'prop', aside: true, near: 1, bead: { at: [CAP_AT[0], CAP_AT[1] + 0.48, 0], r: 0.062, out: [0, 1, 0] } },
  ],
})

/** What `poseOf` says of an arm and of a leg. */
export interface Limbs { k: number; thigh: Frame; knee: Frame; foot: Frame; arm: Frame; hand: Frame; length: number }
export interface Carved {
  chest: Frame
  head: Frame
  limbs: readonly Limbs[]
  /** How far his right hand points. */
  point: number
  /** Mom's hair as it swings from her head; the kid's propeller, in radians. */
  pony?: (head: Frame) => Frame
  spin?: number
  /** Collar and buttons; whoever marries has none. */
  plain?: boolean
  paints?: readonly (RGB | undefined)[]
  mien?: Mien
  live?: Live
}
/** One of them, and his head as it is drawn: he looks round by himself. */
export function carved(s: Sink, who: typeof MOM, p: Carved): Frame {
  const { live, mien = {} } = p
  const sees = live && (mien.shut ?? 0) < 0.5 ? regard(live, p.head, 0.75) : null
  const head = sees ? at(p.head, none, sees.turn, 0, sees.nod * 0.6) : p.head
  const on: Partial<Record<Bone, Frame>> = { body: live ? sized(p.chest, 1 + 0.006 * breath(live.now, live.seed)) : p.chest, head }
  if (!p.plain) on.pinned = p.chest
  if (p.pony) on.pony = p.pony(head)
  if (p.spin !== undefined) on.prop = at(head, [0, 0.949, 0], p.spin)
  // Whoever draws them smaller has smaller frames.
  const whole = len(p.chest.y), size = who === KID ? 0.8 * whole : whole
  for (const { k, thigh, knee, foot, arm, hand } of p.limbs) {
    const e = k > 0 ? 'R' : 'L', a = arm.o, b = hand.o, down = unit(sub(b, a)), far = len(sub(b, a))
    // Near by the elbow stands out behind him; too far for two pieces of wood the cord has to give.
    const back = sub(mul(p.chest.x, -0.5), mul(p.chest.z, -k)), off = unit(add(back, down, -dot(back, down)))
    const elbow = add(mul(add(a, b), 0.5), off, Math.sqrt(Math.max(0, (PIECE * size) ** 2 - (far / 2) ** 2)))
    // It hangs from there towards there.
    const hangs = (from: V3, to: V3): Frame => { const y = unit(sub(from, to)), z = unit(add(arm.z, y, -dot(arm.z, y))); return { o: from, x: cross(y, z), y, z } }
    const cord = (from: V3, to: V3): Frame => { const f = hangs(from, to); return { o: from, x: mul(f.x, whole), y: sub(from, to), z: mul(f.z, whole) } }
    const lower = hangs(elbow, b)
    on[`arm1${e}`] = sized(hangs(a, elbow), size)
    // The lower one holds on to the hand, not to the elbow.
    on[`arm2${e}`] = sized({ ...lower, o: add(b, lower.y, PIECE * size) }, size)
    if (far > 2 * PIECE * size + 0.02) { on[`cord1${e}`] = cord(a, elbow); on[`cord2${e}`] = cord(elbow, b) }
    on[`hand${e}`] = hand
    if (e === 'R' && p.point > 0.3) on.fingerR = { ...hand, y: mul(hand.y, 0.6 + 0.55 * p.point) }
    on[`leg1${e}`] = thigh
    on[`leg2${e}`] = knee
    on[`foot${e}`] = foot
  }
  show(s, who, on, { smile: 0.6, seed: live?.seed ?? 0, ...mien, gaze: mien.gaze ?? sees?.gaze, shut: Math.max(mien.shut ?? 0, live ? blink(live.now, live.seed) : 0), paints: p.paints })
  return head
}
