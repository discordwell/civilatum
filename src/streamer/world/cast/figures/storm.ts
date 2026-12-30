import { hex, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { bulb, fluff, loose, shaded } from './pup'

// The large ones are of the same cotton wool as the small one, only that a whole roll of it went into each: the one that lies asleep over the desert, eight times as large, and
// tufts of it for whatever comes off a storm. Its lips are felt, sewn on, its eyes two buttons with lids; and in there burns the lamp that it ate, and shines through.

export const CLOUD = { deep: hex(0x3f2a68), base: hex(0x5b3a86), light: hex(0x7d58ad), rim: hex(0xa27fcb) }
const [DEEP, BASE, LIGHT, RIM] = [0x3f2a68, 0x5b3a86, 0x7d58ad, 0xa27fcb]
type Lump = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number, c: 'base' | 'light' | 'rim']
const both = ([x, y, z, rx, ry, rz, c]: Lump): Lump[] => [[x, y, z, rx, ry, rz, c], [x, y, -z, rx, ry, rz, c]]
/** In metres, from the back to the front. No two sides are quite the same. The first one ends just behind the cave: farther ahead it hung in there. */
export const LUMPS: readonly Lump[] = [
  [-16.2, 8, 0, 5.4, 9, 12, 'base'], ...both([-13.5, 5, 9.6, 5.5, 6, 6, 'base']), ...both([-5, 6, 15.6, 8, 6.6, 6, 'base']),
  [-1, 17.4, 0, 12, 8.4, 13, 'base'], [-3, 20, -1, 8.5, 7, 9.5, 'light'], [-1, 17, 8.4, 6.6, 6.4, 6.4, 'light'], [0, 16, -9, 7, 7, 6.6, 'light'],
  [-3, 24, -3, 5, 4.2, 5, 'rim'], [-2, 23, 4, 4, 3.6, 4, 'rim'], [2, 21, 0.5, 5, 4.6, 5.4, 'light'],
  ...both([1.5, 8.6, 15.8, 8, 7.6, 6.2, 'light']), [7, 3.4, 15.4, 6.6, 4.2, 5.4, 'base'], [7.6, 3, -15.8, 6.4, 3.8, 5, 'base'],
  [8.8, 15.2, 0, 6.6, 7, 9.4, 'light'],
]
/** So many metres of it are one of the figure's: the wisps are as long as on the small one, and it is the wool that is monstrous. */
export const EIGHT = 8
const m = (x: number, y: number, z: number): V3 => [x / EIGHT, y / EIGHT, z / EIGHT]
const lamp = bulb(m(-1, 11, 4), 1.05)
const paints = { base: BASE, light: LIGHT, rim: RIM, deep: DEEP, blush: 0xb7588f, lid: 0x8f6cc0, ink: 0x302035 }
const HEAP = figure({
  id: 'stormheap', cell: 0.12, reach: 3.4, bones: { body: [0, 0, 0], top: m(-1, 14, 0) }, paints: { base: BASE, light: LIGHT, rim: RIM, deep: DEEP },
  skins: loose<'body' | 'top', 'base' | 'light' | 'rim' | 'deep'>({
    stuff: 'cotton', paint: ['base', 'light', 'rim'], bone: 'body', soft: 0.09, worn: lamp, rough: fluff(1.15, 0.085),
    ...shaded<'body' | 'top'>(LUMPS.map(([x, y, z, rx, ry, rz, c]) => ({ lump: { at: m(x, y, z), r: m(rx, ry, rz), bone: y > 14 ? 'top' : 'body' }, shade: c === 'base' ? 0 : c === 'light' ? 1 : 2 }))),
  }, 0.13),
})
/** It breathes: `up` and `out` as many times as large. Its top comes a little later than its sides. */
export const stormHeap = (s: Sink, f: Frame, [up, out]: readonly [number, number], top: Frame, lit: number): void => show(s, HEAP, {
  body: { o: f.o, x: mul(f.x, out * EIGHT), y: mul(f.y, up * EIGHT), z: mul(f.z, out * EIGHT) }, top: { o: top.o, x: mul(top.x, out * EIGHT), y: mul(top.y, up * EIGHT), z: mul(top.z, out * EIGHT) },
}, { lit, seed: 2 })

const wool = { stuff: 'cotton', worn: bulb(m(6, 7, 0), 1.3), rough: fluff(1.3, 0.05) } as const
const CHEEK = m(10.6, 5.1, 9.4), NOSE = m(17.2, 9.3, 0), BROW = m(14.4, 17.5, 5.2), EYE: V3 = [0, 0, 0.5]
const left = ([x, y, z]: V3): V3 => [x, y, -z]
type Face = 'face' | 'cheekR' | 'cheekL' | 'muzzle' | 'lip' | 'nose' | 'browR' | 'browL'
const FACE = figure({
  id: 'stormface', cell: 0.105, reach: 3, paints,
  bones: { face: [0, 0, 0], cheekR: CHEEK, cheekL: left(CHEEK), muzzle: m(13, 7.9, 0), lip: m(16.7, 0, 0), nose: NOSE, browR: BROW, browL: left(BROW) },
  skins: [
    ...loose<Face, keyof typeof paints>({ ...wool, paint: 'light', bone: 'cheekR', pair: true, lumps: [{ at: CHEEK, r: m(6.2, 5.4, 5.3) }] }, 0.1),
    ...loose<Face, keyof typeof paints>({ ...wool, paint: 'light', bone: 'muzzle', soft: 0.2, lumps: [{ at: m(13, 7.9, 3), r: m(4.5, 3.1, 4) }, { at: m(13, 7.9, -3), r: m(4.5, 3.1, 4) }] }, 0.09),
    { stuff: 'felt', paint: 'blush', bone: 'cheekR', pair: true, near: 1, sheet: { at: m(16.35, 5.7, 10.2), out: [0.97, 0.05, 0.12], outline: Array.from({ length: 16 }, (_, i) => [0.27 * Math.cos((i / 16) * 6.283), 0.2 * Math.sin((i / 16) * 6.283)] as const), thick: 0.05, bulge: 0.05 } },
    // Lips: a soft roll round the cave, and one below.
    {
      stuff: 'felt', paint: 'blush', bone: 'lip', seam: (p) => p[0] - m(16.7, 0, 0)[0] - 0.02,
      line: { path: (t) => { const a = Math.PI * t; return m(16.7 + 0.5 * Math.sin(a), Math.max(0.1, 5.7 * Math.sin(a) ** 0.8), Math.cos(a) * 5.1) }, r: (t) => (0.82 + 0.24 * Math.sin(t * Math.PI)) / EIGHT, steps: 40, sides: 16 },
    },
    { stuff: 'felt', paint: 'blush', bone: 'lip', lumps: [{ at: m(16.9, 0.1, 0), r: m(1.6, 0.55, 4.6) }], cell: 0.8 },
    ...loose<Face, keyof typeof paints>({ ...wool, paint: 'rim', bone: 'nose', rough: fluff(2, 0.02), lumps: [{ at: NOSE, r: m(2.3, 1.95, 2.8) }] }, 0.05),
    { stuff: 'dark', paint: 'deep', bone: 'nose', pair: true, bead: { at: m(19.12, 8.7, 1), r: m(0.48, 0.55, 0.34), out: [0.95, -0.1, 0.33] } },
    ...loose<Face, keyof typeof paints>({ ...wool, paint: 'base', bone: 'browR', pair: true, aside: true, rough: fluff(2.2, 0.025), lumps: [{ at: BROW, r: m(1.4, 0.8, 3) }] }, 0.05),
  ],
})
/** One eye of it, for each has its own mind. x out of it; the right one is `R`. Shut it is one long line that hangs down, with three lashes. */
const EYEBALL = figure({
  id: 'stormeye', cell: 0.1, reach: 0.75, bones: { eyeR: EYE, eyeL: left(EYE), lashR: EYE, lashL: left(EYE) }, paints: { lid: 0x8f6cc0, ink: 0x302035 },
  skins: [
    { stuff: 'eye', paint: 'lid', bone: 'eyeR', pair: true, bead: { at: EYE, r: [0.39, 0.32, 0.27], out: [1, 0, 0] } },
    ...[0.2, 0.55, 0.88].map((u): Skin<'eyeR' | 'eyeL' | 'lashR' | 'lashL', 'lid' | 'ink'> => ({
      stuff: 'yarn', paint: 'ink', bone: 'lashR', pair: true, near: 1,
      line: { path: (t) => [0.27 * Math.sqrt(Math.max(0, 1 - u * u * 0.96)) + 0.05 * t, -0.085 + 0.12 * u * u - 0.085 * t - 0.02 * t * t, 0.5 + 0.385 * u + 0.07 * t * u], r: (t) => 0.017 - 0.009 * t, steps: 5, sides: 6 },
    })),
  ],
})
export function stormEye(s: Sink, f: Frame, k: number, mien: Mien): void {
  const g: Frame = { o: f.o, x: mul(f.x, EIGHT), y: mul(f.y, EIGHT), z: mul(f.z, EIGHT) }, shut = (mien.shut ?? 0) > 0.8
  // Whoever stands first in a figure is always there.
  show(s, EYEBALL, k > 0 ? { eyeR: g, ...(shut && { lashR: g }) } : { eyeR: { o: g.o, x: none, y: none, z: none }, eyeL: g, ...(shut && { lashL: g }) }, mien)
}
const none: V3 = [0, 0, 0]
export const stormMask = (s: Sink, bones: Record<Face, Frame>, lit: number): void => show(s, FACE, bones, { lit, seed: 2 })

/** A tuft that has come off: a ball, `f` as large as half of it is. Which one of many it is turns it round and pulls it about otherwise. */
const TUFT = figure({ id: 'tuft', cell: 0.17, reach: 1.35, bones: { ball: none }, paints: { wool: BASE }, skins: loose<'ball', 'wool'>({ stuff: 'cotton', paint: 'wool', worn: bulb(none, 1), rough: fluff(1.9, 0.11), lumps: [{ at: none, r: 0.95 }] }, 0.15) })
export const tuft = (s: Sink, f: Frame, r: V3 | number, c: RGB, seed = 0, lit = 0): void => {
  const [x, y, z] = typeof r === 'number' ? [r, r, r] : r
  show(s, TUFT, { ball: { o: f.o, x: mul(f.x, x), y: mul(f.y, y), z: mul(f.z, z) } }, { paints: [c], seed, lit })
}
