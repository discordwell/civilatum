import { hex, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show } from '../craft/figure'

// The storm that never left (places/exit/storm.ts): a heap of violet cotton wool, 40 m wide, and its face in it. It looks along +x and lies on the ground.

const TINTS = { deep: 0x3f2a68, base: 0x5b3a86, light: 0x7d58ad, rim: 0xa27fcb, blush: 0xb7588f } as const
export type Tint = keyof typeof TINTS
export const CLOUD = Object.fromEntries(Object.entries(TINTS).map(([name, c]) => [name, hex(c)])) as Record<Tint, RGB>

type Lump = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number, c: Tint]
const both = ([x, y, z, rx, ry, rz, c]: Lump): Lump[] => [[x, y, z, rx, ry, rz, c], [x, y, -z, rx, ry, rz, c]]
/** From the back to the front. No two sides are quite the same. The first one ends just behind the cave: farther ahead it hung in there. */
export const LUMPS: readonly Lump[] = [
  [-16.2, 8, 0, 5.4, 9, 12, 'base'], ...both([-13.5, 5, 9.6, 5.5, 6, 6, 'base']), ...both([-5, 6, 15.6, 8, 6.6, 6, 'base']),
  [-1, 17.4, 0, 12, 8.4, 13, 'base'], [-3, 20, -1, 8.5, 7, 9.5, 'light'], [-1, 17, 8.4, 6.6, 6.4, 6.4, 'light'], [0, 16, -9, 7, 7, 6.6, 'light'],
  [-3, 24, -3, 5, 4.2, 5, 'rim'], [-2, 23, 4, 4, 3.6, 4, 'rim'], [2, 21, 0.5, 5, 4.6, 5.4, 'light'],
  ...both([1.5, 8.6, 15.8, 8, 7.6, 6.2, 'light']), [7, 3.4, 15.4, 6.6, 4.2, 5.4, 'base'], [7.6, 3, -15.8, 6.4, 3.8, 5, 'base'],
  [8.8, 15.2, 0, 6.6, 7, 9.4, 'light'],
]
/** The last of them is its forehead, and goes where its face goes. */
const BROW = LUMPS.at(-1)!
/** Pulled apart by hand: tufts as large as a car, and smaller ones on them. */
const tufts = (much: number) => ([x, y, z]: V3): number =>
  -much * (Math.abs(Math.sin(x * 0.43 + 1.7 * Math.sin(z * 0.21)) * Math.sin(y * 0.47 + 0.6) * Math.sin(z * 0.41 + x * 0.12)) * 1.5 + 0.42 * Math.sin(x * 1.13 + y * 0.7) * Math.sin(z * 1.21 - y * 0.5) - 0.3)
const heap = (c: Tint, soft: number) => ({ stuff: 'felt', paint: c, soft, rough: tufts(0.62), lumps: LUMPS.filter((l) => l[6] === c && l !== BROW).map(([x, y, z, rx, ry, rz]) => ({ at: [x, y, z] as V3, r: [rx, ry, rz] as V3 })) } as const)
const BODY = figure({ id: 'storm', cell: 1.4, reach: 30, bones: { heap: [0, 0, 0] }, paints: TINTS, skins: [heap('base', 3), heap('light', 3.4), heap('rim', 2.4)] })
/** Its cheeks, its muzzle, its nose and its brows: what moves when it breathes. */
const JOINTS = { cheek: [10.6, 5.1, 9.4], muzzle: [13, 7.9, 3], nose: [17.2, 9.3, 0], brow: [14.4, 17.5, 5.2] } as const
const flip = ([x, y, z]: V3): V3 => [x, y, -z]
const FACE = figure({
  id: 'stormface', cell: 0.8, reach: 24, paints: TINTS,
  bones: { face: [0, 0, 0], cheekR: JOINTS.cheek, cheekL: flip(JOINTS.cheek), muzzleR: JOINTS.muzzle, muzzleL: flip(JOINTS.muzzle), nose: JOINTS.nose, browR: JOINTS.brow, browL: flip(JOINTS.brow) },
  skins: [
    { stuff: 'felt', paint: 'light', bone: 'face', rough: tufts(0.45), lumps: [{ at: [BROW[0], BROW[1], 0], r: [BROW[3], BROW[4], BROW[5]] }] },
    { stuff: 'felt', paint: 'light', bone: 'cheekR', pair: true, rough: tufts(0.3), lumps: [{ at: JOINTS.cheek, r: [6.2, 5.4, 5.3] }] },
    { stuff: 'felt', paint: 'blush', bone: 'cheekR', pair: true, lumps: [{ at: [15.2, 5.6, 9.9], r: [1.6, 1.5, 2] }] },
    { stuff: 'felt', paint: 'light', bone: 'muzzleR', pair: true, lumps: [{ at: JOINTS.muzzle, r: [4.5, 3.1, 4] }] },
    { stuff: 'felt', paint: 'rim', bone: 'nose', lumps: [{ at: JOINTS.nose, r: [2.3, 1.9, 2.7] }] },
    { stuff: 'felt', paint: 'base', bone: 'browR', pair: true, soft: 0.8, lumps: [{ at: JOINTS.brow, r: [1.4, 0.8, 1.9] }, { at: [14.2, 17.8, 6.9], r: [1.2, 0.75, 1.5] }] },
  ],
})

const sized = (f: Frame, [a, b, c]: V3): Frame => ({ o: f.o, x: mul(f.x, a), y: mul(f.y, b), z: mul(f.z, c) })
/** All of it but its face: `out` and `up` as large as it is when it has breathed in. */
export const stormHeap = (s: Sink, f: Frame, out: number, up: number): void => show(s, BODY, { heap: sized(f, [out, up, out]) })
/** `mouth` 0 shut to 1; `brow` -1 cross to 1 surprised; `turned`: a frame at a point of `f`, as `at` makes them. */
export function stormFlesh(s: Sink, f: Frame, { full, mouth, brow }: { full: number; mouth: number; brow: number }, turned: (o: V3, yaw?: number, pitch?: number) => Frame): void {
  // What it breathes in goes into its cheeks.
  const fat = 1 + 0.13 * full
  const side = (k: 1 | -1) => ({
    cheek: sized(turned([10.6, 5.1, k * (9.4 + 0.3 * full)]), [fat, fat, fat]), muzzle: turned([13, 7.9 - (1 - mouth) * 2.4, k * 3]),
    // At rest its brows hang down outside, as a sleeper's do; surprised they are up, and level.
    brow: turned([14.4, 17.5 + brow * (brow < 0 ? 1.3 : 0.6), k * 5.2], k * -0.2, k * (0.2 + brow * (brow < 0 ? 0.6 : -0.32))),
  })
  const [r, l] = [side(1), side(-1)]
  show(s, FACE, { face: f, cheekR: r.cheek, cheekL: l.cheek, muzzleR: r.muzzle, muzzleL: l.muzzle, browR: r.brow, browL: l.brow,
    nose: sized(turned([17.2, 9.3, 0]), [1, 1 + 0.08 * full, 1 + 0.09 * full]) })
}
