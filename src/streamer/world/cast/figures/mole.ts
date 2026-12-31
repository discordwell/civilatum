import { mul, unit, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard, type Live } from '../craft/alive'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { at, sized } from '../paint'

// Dad (places/exit/dad.ts): a mole of velvet, as high as the mark on the door says he is, in what one wears on a family vacation: a shirt for the evening, a camera, socks in sandals. His glasses are red,
// and so strong that his eyes are as large as they are.

const none: V3 = [0, 0, 0], BELLY: V3 = [0, 0.5, 0], R: V3 = [0.42, 0.46, 0.45], HEAD: V3 = [0.1, 1.03, 0]
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z]
type Bone = 'body' | 'head' | 'armR' | 'armL' | 'handR' | 'handL' | 'footR' | 'footL'
type Paint = 'fur' | 'pink' | 'shirt' | 'leaf' | 'red' | 'white' | 'sock' | 'strap' | 'ink' | 'steel'
type Part = Skin<Bone, Paint>
/** The lenses: how far out, how large; and where they sit. */
const LENS = { r: 0.17, at: h(0.33, 0.115, 0.185), out: unit([1, 0.1, 0.42]) } as const
const rim = (r: number) => (t: number): V3 => {
  const a = t * Math.PI * 2, [ox, , oz] = LENS.out, l = Math.hypot(ox, oz), side: V3 = [-oz / l, 0, ox / l]
  return [LENS.at[0] + 0.05 * ox + side[0] * Math.cos(a) * r, LENS.at[1] + Math.sin(a) * r, LENS.at[2] + 0.05 * oz + side[2] * Math.cos(a) * r]
}
/** Leaves on his shirt, printed by somebody who had seen a palm once. */
const leaves = ([x, y, z]: V3): number => {
  const a = Math.atan2(z, x) * 0.44
  return 0.05 - Math.hypot(((a * 4.6 + Math.floor(y * 4.4) * 0.5 + 40) % 1 - 0.5) / 4.6 * (1 + 0.6 * Math.sin(y * 40)), ((y * 4.4) % 1 - 0.5) / 4.4 * 0.62)
}

const skins: readonly Part[] = [
  {
    stuff: 'plush', paint: 'fur', bone: 'body', soft: 0.1, seam: (p) => p[2],
    lumps: [{ at: BELLY, r: R }, { at: [0, 0.24, 0], r: [0.36, 0.2, 0.4] }, { at: [0, -0.42, 0], r: [2, 0.46, 2], box: 0.02, cut: true, soft: 0.06 }],
  },
  // A shirt that is a size too small: under it one sees his belly.
  {
    stuff: 'cloth', paint: ['shirt', 'leaf'], bone: 'body', soft: 0.08, patch: (p) => -leaves(p), seam: (p) => (p[0] > 0 ? p[2] : 9), carve: (p) => Math.max(0.3 - p[1] + 0.02 * Math.sin(Math.atan2(p[2], p[0]) * 7), p[1] - 0.86),
    lumps: [{ at: [0, 0.51, 0], r: [0.445, 0.475, 0.475] }],
  },
  ...[0, 1].map((k): Part => ({ stuff: 'hard', paint: 'white', bone: 'body', near: 1, lathe: { at: [0.44 - 0.03 * k * k, 0.6 - 0.17 * k, 0], axis: [1, 0.1, 0], rows: [[0, 0.03], [0.012, 0.028], [0.016, 0.001]], sides: 12 } })),
  // His head goes out into his nose, and there is no neck to speak of.
  {
    stuff: 'plush', paint: 'fur', bone: 'head', table: 'head', soft: 0.16, seam: (p) => p[2],
    lumps: [{ at: HEAD, r: [0.38, 0.33, 0.37] }, { at: h(0.2, -0.1, 0), to: h(0.6, -0.1, 0), r: 0.22, thin: 0.115 }, { at: h(-0.08, -0.2, 0), r: [0.33, 0.22, 0.34] }],
  },
  { stuff: 'felt', paint: 'pink', bone: 'head', table: 'head', soft: 0.04, cell: 0.6, lumps: [{ at: h(0.7, -0.085, 0), r: [0.085, 0.085, 0.11] }, { at: h(0.77, -0.1, 0.045), r: [0.025, 0.03, 0.022], cut: true, soft: 0.02 }, { at: h(0.77, -0.1, -0.045), r: [0.025, 0.03, 0.022], cut: true, soft: 0.02 }] },
  // What hair he has he has put across.
  ...[-0.09, -0.02, 0.05, 0.12].map((z, i): Part => ({ stuff: 'yarn', paint: 'ink', bone: 'head', table: 'head', near: 1, line: { path: (t) => h(-0.06 + 0.05 * i - 0.02 * t, 0.33 + 0.05 * Math.sin(t * Math.PI) - 0.09 * t * t, z - 0.17 + 0.36 * t), r: 0.013, steps: 9, sides: 6 } })),
  { stuff: 'eye', paint: ['fur', 'white'], bone: 'head', pair: true, bead: { at: LENS.at, r: [0.075, LENS.r - 0.012, LENS.r - 0.012], out: LENS.out } },
  { stuff: 'hard', paint: 'red', bone: 'head', pair: true, line: { path: rim(LENS.r + 0.012), r: 0.036, steps: 34, closed: true, sides: 10 } },
  { stuff: 'hard', paint: 'red', bone: 'head', line: { path: (t) => h(0.405 + 0.03 * Math.sin(t * Math.PI), 0.15 + 0.03 * Math.sin(t * Math.PI), (t - 0.5) * 0.13), r: 0.03, steps: 8 } },
  { stuff: 'hard', paint: 'red', bone: 'head', pair: true, line: { path: (t) => h(0.27 - 0.47 * t, 0.15 - 0.03 * t - 0.09 * t ** 6, 0.345 + 0.05 * Math.sin(t * 2.4)), r: 0.026, steps: 10 } },
  // Mended.
  { stuff: 'cloth', paint: 'white', bone: 'head', near: 1, lathe: { at: h(0.432, 0.178, 0), axis: [0, 0, 1], rows: [[-0.035, 0.001], [-0.033, 0.042], [0.033, 0.044], [0.035, 0.001]], sides: 12 } },
  // Arms with short sleeves, and what a mole digs with.
  { stuff: 'plush', paint: 'fur', bone: 'armR', pair: true, table: 'arm', up: [1, 0, 0], lumps: [{ at: [0.02, 0, 0], to: [0.98, 0, 0], r: 0.1, thin: 0.085 }] },
  { stuff: 'cloth', paint: ['shirt', 'leaf'], bone: 'armR', pair: true, table: 'arm', up: [1, 0, 0], carve: (p) => p[0] - 0.52, lumps: [{ at: [0, 0, 0], to: [0.7, 0, 0], r: 0.135, thin: 0.145 }] },
  {
    stuff: 'felt', paint: 'pink', bone: 'handR', pair: true, table: 'hand', soft: 0.035, cell: 0.55,
    lumps: [{ at: [0.09, 0, 0], r: [0.135, 0.065, 0.13] }, ...[-1.5, -0.5, 0.5, 1.5].map((k) => ({ at: [0.14, 0, 0.07 * k] as const, to: [0.3 - 0.025 * k * k, 0.02, 0.082 * k] as const, r: 0.045, thin: 0.03 }))],
  },
  // Socks, in sandals.
  { stuff: 'knit', paint: 'sock', bone: 'footR', pair: true, table: 'foot', gauge: 0.05, soft: 0.05, lumps: [{ at: [0.08, 0.1, 0], r: [0.22, 0.095, 0.125] }, { at: [-0.02, 0.12, 0], to: [-0.02, 0.27, 0], r: 0.1, thin: 0.105 }] },
  { stuff: 'leather', paint: 'strap', bone: 'footR', pair: true, table: 'foot', lumps: [{ at: [0.08, 0.02, 0], r: [0.25, 0.03, 0.15], box: 0.12 }] },
  ...[0.0, 0.16].map((x): Part => ({ stuff: 'leather', paint: 'strap', bone: 'footR', pair: true, table: 'foot', line: { path: (t) => [x + 0.02, 0.03 + 0.175 * Math.sin(t * Math.PI) ** 0.7, Math.cos(t * Math.PI) * 0.138], r: 0.022, steps: 14, sides: 7 } })),
  // The camera.
  { stuff: 'hard', paint: ['ink', 'steel'], bone: 'body', patch: (p) => 0.6 - p[1], lumps: [{ at: [0.5, 0.53, 0], r: [0.07, 0.095, 0.15], box: 0.03 }] },
  { stuff: 'hard', paint: 'ink', bone: 'body', lathe: { at: [0.55, 0.52, 0], axis: [1, 0.05, 0], rows: [[0, 0.075], [0.09, 0.075], [0.1, 0.06], [0.07, 0.05], [0.07, 0.001]], sides: 18 } },
  { stuff: 'leather', paint: 'strap', bone: 'body', pair: true, line: { path: (t) => [0.5 - 0.42 * t + 0.03 * Math.sin(t * Math.PI), 0.6 + 0.29 * t, 0.14 + 0.1 * Math.sin(t * Math.PI)], r: 0.016, steps: 12, sides: 6 } },
]
export const MOLE = figure({
  id: 'mole', cell: 0.06, reach: 1.5,
  bones: { body: none, head: h(0, -0.2, 0), armR: none, armL: none, handR: none, handL: none, footR: none, footL: none },
  paints: { fur: 0x8b7d92, pink: 0xf59a94, shirt: 0xf7e2b0, leaf: 0x2aa39a, red: 0xe5243b, white: 0xfffaf0, sock: 0xfff5e4, strap: 0x7a4a2c, ink: 0x241d2e, steel: 0xd6dbe2 },
  skins,
})

export interface Mole {
  /** One hand up and waving, 0 to 1; at the back of his head, 0 to 1. */
  wave?: number
  scratch?: number
  /** Beside what he looks at by himself: how far his head goes to the left, and up. */
  turn?: number
  nod?: number
  mien?: Mien
  live?: Live
}
const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
/** He stands in the origin of `f` and looks along +x. */
export function mole(s: Sink, f: Frame, { wave = 0, scratch = 0, turn = 0, nod = 0, mien = {}, live }: Mole = {}): Frame {
  const now = live?.now ?? 0, puffs = live ? breath(now, live.seed) : 0
  const neck = at(f, h(0, -0.2, 0)), sees = live ? regard(live, at(f, HEAD), 0.95) : null
  // Whoever looks up that far leans back for it.
  const body = at(f, none, (sees?.turn ?? 0) * 0.25, 0, Math.max(0, sees?.nod ?? 0) * 0.12)
  const head = at(neck, none, (sees?.turn ?? 0) + turn, 0.12 * scratch + 0.05 * Math.sin(now * 0.7), (sees?.nod ?? 0) * 0.9 + nod + 0.05)
  const on: Partial<Record<Bone, Frame>> = { body: sized(body, 1 + 0.008 * puffs), head }
  for (const [e, k] of [['R', 1], ['L', -1]] as const) {
    const from: V3 = [0.02, 0.76, 0.35 * k]
    // At his side; or up beside his ear, going to and fro; or behind it.
    const rest: V3 = [0.2, 0.36, 0.52 * k], up: V3 = [0.12, 1.36, (0.6 + 0.12 * Math.sin(now * 9)) * k], back: V3 = [-0.18, 1.2 + 0.03 * Math.sin(now * 17), 0.32 * k]
    const to = k > 0 ? mix3(mix3(rest, up, wave), back, scratch) : rest, way: V3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], long = Math.hypot(...way)
    const arm = at(body, from, Math.atan2(-way[2], way[0]), 0, Math.atan2(way[1], Math.hypot(way[0], way[2])))
    on[`arm${e}`] = { ...arm, x: mul(arm.x, long) }
    on[`hand${e}`] = at(arm, [long, 0, 0], 0, k * (0.5 + 0.9 * wave * (k > 0 ? 1 : 0)), 0.2 * wave)
    on[`foot${e}`] = at(f, [0.02, 0, 0.19 * k], -0.24 * k)
  }
  show(s, MOLE, on, { gaze: sees?.gaze, ...mien, shut: Math.max(mien.shut ?? 0, live ? blink(now, live.seed) : 0) })
  return head
}
