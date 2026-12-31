import { dice, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { bulb, FEW, fluff, loose, shaded } from './smallstorm'

// The storm that eats the road: a wall of the same cotton wool, 90 m high, bank beside bank, and in its middle a face that is cross. One metre of the figures is ten of it.

export const TEN = 10
const m = (x: number, y: number, z: number): V3 => [x / TEN, y / TEN, z / TEN]
const none: V3 = [0, 0, 0]
type Bone = 'low' | 'high' | 'mid' | 'fore'
type Paint = 'shade' | 'tint'
const heap = (bone: Bone, paint: Paint, at: V3, r: V3, k: number): Skin<Bone, Paint>[] => loose({ stuff: 'cotton', paint, bone, worn: bulb([0, at[1], 0], 2.2), rough: fluff(0.9 + 0.1 * k, 0.12), soft: 0.55,
  // Each a heap of smaller ones, as wool lies that has been thrown on a heap.
  lumps: [{ at, r: [r[0] * 0.86, r[1] * 0.88, r[2] * 0.86] }, ...Array.from({ length: 9 }, (_, i) => {
    const a = i * 2.4 + k, y = 0.92 - (i / 8) * 1.25, w = Math.sqrt(Math.max(0, 1 - y * y)) * 0.68, q = 0.36 + 0.1 * dice(i + k * 11)
    return { at: [r[0] * w * Math.cos(a), r[1] * y * 0.66, r[2] * w * Math.sin(a)] as const, r: [r[0] * q * 1.1, r[1] * q, r[2] * q * 1.1] as const }
  })] }, 0.34, FEW)
/** Four heaps, each round its own joint: whoever draws it says how large each is. */
const BANK = figure({
  id: 'bank', cell: 0.44, reach: 9, bones: { low: none, high: none, mid: none, fore: none }, paints: { shade: 0x3d3880, tint: 0x6257ac },
  skins: [...heap('low', 'shade', none, m(18.2, 32, 22.41), 0), ...heap('high', 'tint', none, m(22.7, 25, 24.41), 1), ...heap('mid', 'shade', none, m(13.7, 19.4, 18.71), 2), ...heap('fore', 'tint', none, m(16.6, 16.8, 18), 3)]
    .map((s, i) => ({ ...s, table: `${i}` })),
})
const grown = (f: Frame, [x, y, z]: V3): Frame => ({ o: f.o, x: mul(f.x, x * TEN), y: mul(f.y, y * TEN), z: mul(f.z, z * TEN) })
/** `all`: where each heap is, and how many times its own size. The first is always there. */
export const bank = (s: Sink, all: { low: readonly [Frame, V3] } & Partial<Record<Bone, readonly [Frame, V3]>>, paints: readonly RGB[], seed: number, lit: number): void =>
  show(s, BANK, Object.fromEntries(Object.entries(all).map(([b, [f, k]]) => [b, grown(f, k)])), { paints, seed, lit })

const EYE = m(14.4, 34.31, 10.14), BROW = m(17.4, 39.6, 10.14), MOUTH = m(13.6, 12.31, 0)
const left = ([x, y, z]: V3): V3 => [x, y, -z]
type Part = 'face' | 'mouth' | 'browR' | 'browL'
type Colour = 'tint' | 'thunder' | 'edge' | 'ink' | 'tongue' | 'white'
const FACE = figure({
  id: 'frontface', cell: 0.2, reach: 6.8, bones: { face: none, mouth: MOUTH, browR: BROW, browL: left(BROW) },
  paints: { tint: 0x6257ac, thunder: 0x3d3880, edge: 0x958be0, ink: 0x302035, tongue: 0xe24965, white: 0xfff5d7 },
  skins: [
    ...loose<Part, Colour>({
      stuff: 'cotton', paint: ['tint', 'edge'], bone: 'face', soft: 0.12, worn: bulb(m(-4, 24, 0), 2.6), rough: fluff(0.9, 0.11),
      ...shaded<Part>([
        { lump: { at: m(0, 26, 0), r: m(14.9, 26, 39) }, shade: 0 }, ...[1, -1].flatMap((k) => [{ lump: { at: m(1, 21, 30 * k), r: m(12, 17, 14) }, shade: 0 as const }, { lump: { at: m(-2, 42, 18 * k), r: m(13.7, 20, 18) }, shade: 0 as const }]),
        { lump: { at: m(15.4, 24.6, 0), r: m(3.8, 3.1, 4.8), soft: 0.06 }, shade: 1 },
      ]),
    }, 0.17, FEW),
    { stuff: 'eye', paint: 'tint', bone: 'face', pair: true, bead: { at: EYE, r: [0.71, 0.74, 0.32], out: [0.985, 0, 0.12] } },
    ...loose<Part, Colour>({ stuff: 'cotton', paint: 'ink', bone: 'browR', pair: true, aside: true, soft: 0.1, cell: 0.7, rough: fluff(2.4, 0.03), lumps: [{ at: [BROW[0], BROW[1] - 0.1, BROW[2] - 0.7], to: [BROW[0] - 0.12, BROW[1] + 0.1, BROW[2] + 0.75], r: 0.17, thin: 0.21 }] }, 0.05, FEW),
    // Its mouth has a lip of felt, sewn on, and in it is nothing but a tongue and two teeth.
    { stuff: 'felt', paint: 'thunder', bone: 'mouth', aside: true, seam: (p) => Math.hypot((p[1] - MOUTH[1]) / 0.87, p[2] / 2.04) - 1.0, line: { path: (t) => { const a = t * Math.PI * 2; return [MOUTH[0] + 0.24, MOUTH[1] + 0.86 * Math.sin(a), 2.03 * Math.cos(a)] }, r: 0.13, steps: 48, sides: 10, closed: true } },
    { stuff: 'dark', paint: 'ink', bone: 'mouth', aside: true, bead: { at: [MOUTH[0] + 0.02, MOUTH[1], 0], r: [1.98, 0.82, 0.34], out: [1, 0, 0] } },
    { stuff: 'felt', paint: 'tongue', bone: 'mouth', aside: true, seam: (p) => p[2], lumps: [{ at: [MOUTH[0] + 0.3, MOUTH[1] - 0.49, 0], r: [0.12, 0.22, 1.14] }] },
    { stuff: 'felt', paint: 'white', bone: 'mouth', pair: true, aside: true, lumps: [{ at: [MOUTH[0] + 0.33, MOUTH[1] + 0.6, 0.25], r: [0.08, 0.18, 0.215], box: 0.05 }] },
  ],
})
export const frontFace = (s: Sink, bones: Record<Part, Frame>, mien: Mien): void => show(s, FACE, Object.fromEntries(Object.entries(bones).map(([b, f]) => [b, grown(f, [1, 1, 1])])) as Record<Part, Frame>, { seed: 6, ...mien })
/** Half as high and half as wide as its mouth is as it was made, in metres. */
export const MAW = { high: 8.11, wide: 19.7 } as const
export const [BROWS, MAWS] = [BROW, MOUTH].map((v) => mul(v, TEN)) as [V3, V3]
