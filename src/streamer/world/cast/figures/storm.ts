import { hex, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
<<<<<<< HEAD
import { figure, show } from '../craft/figure'

// The storm that never left (places/exit/storm.ts): a heap of violet cotton wool, 40 m wide, and its face in it. It looks along +x and lies on the ground.

const TINTS = { deep: 0x3f2a68, base: 0x5b3a86, light: 0x7d58ad, rim: 0xa27fcb, blush: 0xb7588f } as const
export type Tint = keyof typeof TINTS
export const CLOUD = Object.fromEntries(Object.entries(TINTS).map(([name, c]) => [name, hex(c)])) as Record<Tint, RGB>

type Lump = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number, c: Tint]
const both = ([x, y, z, rx, ry, rz, c]: Lump): Lump[] => [[x, y, z, rx, ry, rz, c], [x, y, -z, rx, ry, rz, c]]
/** From the back to the front. No two sides are quite the same. The first one ends just behind the cave: farther ahead it hung in there. */
=======
import { figure, show, type Mien, type Skin } from '../craft/figure'
import { bulb, FEW, fluff, loose, shaded } from './pup'

// The large ones are of the same cotton wool as the small one, only that a whole roll of it went into each: the one that lies asleep over the desert, eight times as large, and
// tufts of it for whatever comes off a storm. Its lips are a roll of pink wool, its eyes two buttons with lids; and in there burns the lamp that it ate, and shines through.

export const CLOUD = { deep: hex(0x3f2a68), base: hex(0x5b3a86), light: hex(0x7d58ad), rim: hex(0xa27fcb) }
const [DEEP, BASE, LIGHT, RIM] = [0x3f2a68, 0x5b3a86, 0x7d58ad, 0xa27fcb]
type Lump = readonly [x: number, y: number, z: number, rx: number, ry: number, rz: number, c: 'base' | 'light' | 'rim']
const both = ([x, y, z, rx, ry, rz, c]: Lump): Lump[] => [[x, y, z, rx, ry, rz, c], [x, y, -z, rx, ry, rz, c]]
/** In metres, from the back to the front. No two sides are quite the same. The first one ends just behind the cave: farther ahead it hung in there. */
>>>>>>> boat/beat-odd~1
export const LUMPS: readonly Lump[] = [
  [-16.2, 8, 0, 5.4, 9, 12, 'base'], ...both([-13.5, 5, 9.6, 5.5, 6, 6, 'base']), ...both([-5, 6, 15.6, 8, 6.6, 6, 'base']),
  [-1, 17.4, 0, 12, 8.4, 13, 'base'], [-3, 20, -1, 8.5, 7, 9.5, 'light'], [-1, 17, 8.4, 6.6, 6.4, 6.4, 'light'], [0, 16, -9, 7, 7, 6.6, 'light'],
  [-3, 24, -3, 5, 4.2, 5, 'rim'], [-2, 23, 4, 4, 3.6, 4, 'rim'], [2, 21, 0.5, 5, 4.6, 5.4, 'light'],
  ...both([1.5, 8.6, 15.8, 8, 7.6, 6.2, 'light']), [7, 3.4, 15.4, 6.6, 4.2, 5.4, 'base'], [7.6, 3, -15.8, 6.4, 3.8, 5, 'base'],
  [8.8, 15.2, 0, 6.6, 7, 9.4, 'light'],
]
<<<<<<< HEAD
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
=======
/** So many metres of it are one of the figure's: the wisps are as long as on the small one, and it is the wool that is monstrous. */
export const EIGHT = 8
const m = (x: number, y: number, z: number): V3 => [x / EIGHT, y / EIGHT, z / EIGHT]
const lamp = bulb(m(-1, 11, 4), 1.05)
const paints = { base: BASE, light: LIGHT, rim: RIM, deep: DEEP, blush: 0xb7588f, lid: 0x8f6cc0, ink: 0x302035 }
/** Behind and above its throat, where one looked through between two heaps; nobody gets there, so whoever bumps into it knows nothing of them. */
const FILL: readonly Lump[] = [...both([-10, 11.4, 9, 5, 5, 5, 'base']), [-10.5, 13, 0, 5, 5.4, 7, 'base']]
const heaps = shaded<'body' | 'top'>([...LUMPS, ...FILL].map(([x, y, z, rx, ry, rz, c]) => ({ lump: { at: m(x, y, z), r: m(rx, ry, rz), bone: y > 14 ? 'top' : 'body' }, shade: c === 'base' ? 0 : c === 'light' ? 1 : 2 })))
const HEAP = figure({
  id: 'stormheap', cell: 0.14, reach: 3.8, bones: { body: [0, 0, 0], top: m(-1, 14, 0) }, paints: { base: BASE, light: LIGHT, rim: RIM, deep: DEEP },
  skins: loose<'body' | 'top', 'base' | 'light' | 'rim' | 'deep'>({
    stuff: 'cotton', paint: ['base', 'light', 'rim'], bone: 'body', soft: 0.09, worn: lamp, rough: fluff(1.15, 0.085), ...heaps,
    // Hollow, for whoever is swallowed.
    lumps: [...heaps.lumps, { at: m(-1, 0, 0), r: m(11.6, 11.6, 10.6), cut: true, soft: 0.05 }],
  }, 0.13, FEW),
})
/** It breathes: `up` and `out` as many times as large. Its top comes a little later than its sides. */
export const stormHeap = (s: Sink, f: Frame, [up, out]: readonly [number, number], top: Frame, lit: number): void => show(s, HEAP, {
  body: { o: f.o, x: mul(f.x, out * EIGHT), y: mul(f.y, up * EIGHT), z: mul(f.z, out * EIGHT) }, top: { o: top.o, x: mul(top.x, out * EIGHT), y: mul(top.y, up * EIGHT), z: mul(top.z, out * EIGHT) },
}, { lit, seed: 2 })

const wool = { stuff: 'cotton', worn: bulb(m(6, 7, 0), 1.3), rough: fluff(1.3, 0.05) } as const
const CHEEK = m(10.6, 5.1, 9.4), NOSE = m(17.2, 9.3, 0), BROW = m(14.4, 17.5, 5.2), EYE: V3 = [0, 0, 0.5]
const left = ([x, y, z]: V3): V3 => [x, y, -z]
/** Nothing of its face hangs into its throat, which is wider farther in. */
const CAVE = [{ at: m(1, 0, 0), to: m(11, 0, 0), r: 10.6 / EIGHT, thin: 6.4 / EIGHT, cut: true, soft: 0.04 }, { at: m(11, 0, 0), to: m(19, 0, 0), r: 6.4 / EIGHT, thin: 6.4 / EIGHT, cut: true, soft: 0.04 }] as const
const lip = (t: number): V3 => { const a = Math.PI * t; return m(16.7 + 0.5 * Math.sin(a), Math.max(0.1, 5.7 * Math.sin(a) ** 0.8), Math.cos(a) * 5.1) }, thick = (t: number): number => (0.82 + 0.24 * Math.sin(t * Math.PI)) / EIGHT
type Face = 'face' | 'cheekR' | 'cheekL' | 'muzzle' | 'lip' | 'nose' | 'browR' | 'browL'
const FACE = figure({
  id: 'stormface', cell: 0.105, reach: 3, paints,
  bones: { face: [0, 0, 0], cheekR: CHEEK, cheekL: left(CHEEK), muzzle: m(13, 7.9, 0), lip: m(16.7, 0, 0), nose: NOSE, browR: BROW, browL: left(BROW) },
  skins: [
    ...loose<Face, keyof typeof paints>({ ...wool, paint: 'light', bone: 'cheekR', pair: true, lumps: [{ at: CHEEK, r: m(6.2, 5.4, 5.3) }, ...CAVE] }, 0.1, FEW),
    ...loose<Face, keyof typeof paints>({ ...wool, paint: 'light', bone: 'muzzle', soft: 0.2, lumps: [{ at: m(13, 7.9, 3), r: m(4.5, 3.1, 4) }, { at: m(13, 7.9, -3), r: m(4.5, 3.1, 4) }, ...CAVE] }, 0.09, FEW),
    { stuff: 'felt', paint: 'blush', bone: 'cheekR', pair: true, near: 1, sheet: { at: m(16.35, 5.7, 10.2), out: [0.97, 0.05, 0.12], outline: Array.from({ length: 16 }, (_, i) => [0.18 * Math.cos((i / 16) * 6.283), 0.14 * Math.sin((i / 16) * 6.283)] as const), thick: 0.05, bulge: 0.05 } },
    // Lips: a soft roll round the cave, and one below.
    // A roll holds together in the coarsest net as well, which lumps as thin as that do not; its loose ends are lumps.
    { ...wool, paint: 'blush', bone: 'lip', worn: 0.1, line: { path: lip, r: thick, steps: 40, sides: 16 } },
    { ...wool, paint: 'blush', bone: 'lip', worn: 0.1, line: { path: (t) => m(16.9, 0, 4.7 - 9.4 * t), r: (t) => (0.35 + 0.35 * Math.sin(Math.PI * t)) / EIGHT, steps: 12, sides: 12 } },
    ...loose<Face, keyof typeof paints>({
      ...wool, paint: 'blush', bone: 'lip', soft: 0.05, cell: 0.75, worn: 0.1, lumps: Array.from({ length: 14 }, (_, i) => ({ at: lip(i / 14), to: lip((i + 1) / 14), r: thick(i / 14), thin: thick((i + 1) / 14) })),
    }, 0.045, FEW).slice(1),
    ...loose<Face, keyof typeof paints>({ ...wool, paint: 'rim', bone: 'nose', rough: fluff(2, 0.02), cell: 0.5, lumps: [{ at: NOSE, r: m(2.3, 1.95, 2.8) }] }, 0.05, FEW),
    { stuff: 'dark', paint: 'deep', bone: 'nose', pair: true, bead: { at: m(19.12, 8.7, 1), r: m(0.48, 0.55, 0.34), out: [0.95, -0.1, 0.33] } },
    ...loose<Face, keyof typeof paints>({ ...wool, paint: 'base', bone: 'browR', pair: true, aside: true, rough: fluff(2.2, 0.025), cell: 0.7, lumps: [{ at: BROW, r: m(1.4, 0.8, 3) }] }, 0.05, FEW),
  ],
})
/** One eye of it, for each has its own mind. x out of it; the right one is `R`. Shut it is one long line that hangs down, with three lashes. */
const EYEBALL = figure({
  id: 'stormeye', cell: 0.3, reach: 0.95, bones: { socket: [0, 0, 0], eyeR: EYE, eyeL: left(EYE), lashR: EYE, lashL: left(EYE) }, paints: { lid: 0x8f6cc0, ink: 0x302035 },
  skins: [
    { stuff: 'eye', paint: 'lid', bone: 'eyeR', pair: true, bead: { at: EYE, r: [0.39, 0.32, 0.27], out: [1, 0, 0] } },
    ...[0.2, 0.55, 0.88].map((u): Skin<'socket' | 'eyeR' | 'eyeL' | 'lashR' | 'lashL', 'lid' | 'ink'> => ({
      stuff: 'yarn', paint: 'ink', bone: 'lashR', pair: true, near: 1,
      line: { path: (t) => [0.27 * Math.sqrt(Math.max(0, 1 - u * u * 0.96)) + 0.05 * t, -0.085 + 0.12 * u * u - 0.085 * t - 0.02 * t * t, 0.5 + 0.385 * u + 0.07 * t * u], r: (t) => 0.017 - 0.009 * t, steps: 5, sides: 6 },
    })),
  ],
})
export function stormEye(s: Sink, f: Frame, k: number, mien: Mien): void {
  const g: Frame = { o: f.o, x: mul(f.x, EIGHT), y: mul(f.y, EIGHT), z: mul(f.z, EIGHT) }, shut = (mien.shut ?? 0) > 0.8
  show(s, EYEBALL, { socket: g, ...(k > 0 ? { eyeR: g, ...(shut && { lashR: g }) } : { eyeL: g, ...(shut && { lashL: g }) }) }, mien)
}
const none: V3 = [0, 0, 0]
/** The inside: from its lips back to where it is warm. Half as wide and as high as this, so many metres ahead of its middle. */
export const INSIDE: readonly (readonly [x: number, wide: number, high: number])[] = [
  [17.2, 4.4, 5.2], [13, 4, 4.7], [10, 4.3, 5], [6.5, 6.6, 6.7], [2.5, 8.7, 8], [-2, 9.3, 8.6], [-6, 8.1, 7.6], [-9, 5.2, 5.6], [-10.6, 1.6, 2],
]
/** Where the lamp stands that it ate. */
export const HEARTH: V3 = [-5.4, 0, 3.6]
/** Its throat: the same wool from within, all the warmer the nearer to the lamp; and a tongue of felt, with ridges. */
const THROAT = figure({
  id: 'stormthroat', cell: 0.1, reach: 2.6, bones: { throat: none }, paints: { warm: 0xa8486c, deep: 0x4a2f72, tongue: 0xf0708a },
  skins: [
    {
      // As light as day where the lamp is, and at the lips still a little.
      stuff: 'cotton', paint: ['warm', 'deep'], patch: (p) => 0.75 - Math.hypot(p[0] * EIGHT - HEARTH[0], p[2] * EIGHT - HEARTH[2]) / 14, worn: (p) => 0.2 + 0.8 * bulb(m(HEARTH[0], 2.6, HEARTH[2]), 1.05)(p), up: [1, 0, 0], round: none,
      lathe: { at: none, axis: [-1, 0, 0], sides: 44, rows: Array.from({ length: 34 }, (_, i) => {
        const x = 17.2 - (27.7 * i) / 33, k = INSIDE.findIndex((r) => r[0] <= x), [a, b] = [INSIDE[Math.max(0, k - 1)]!, INSIDE[k < 0 ? INSIDE.length - 1 : k]!], u = a === b ? 0 : (a[0] - x) / (a[0] - b[0])
        return [-x / EIGHT, ((a[1] + (b[1] - a[1]) * u) * (1.02 + 0.02 * Math.sin(i * 1.9))) / EIGHT] as const
      }) },
    },
    { stuff: 'felt', paint: 'tongue', soft: 0.05, seam: (p) => p[2], lumps: Array.from({ length: 6 }, (_, i) => ({ at: m(16.4 - i * 1.9, -0.1, 0), r: m(1.45, 0.5, 2.8 - i * 0.24) })) },
  ],
})
export const stormThroat = (s: Sink, f: Frame, wide: number, lit: number): void => show(s, THROAT, { throat: { o: f.o, x: mul(f.x, EIGHT), y: mul(f.y, EIGHT * 1.12 * wide), z: mul(f.z, EIGHT * wide) } }, { lit, seed: 4 })
export const stormMask = (s: Sink, bones: Record<Face, Frame>, lit: number): void => show(s, FACE, bones, { lit, seed: 2 })

/** A tuft that has come off: a ball, `f` as large as half of it is. Which one of many it is turns it round and pulls it about otherwise. */
const TUFT = figure({ id: 'tuft', cell: 0.17, reach: 1.35, bones: { ball: none }, paints: { wool: BASE }, skins: loose<'ball', 'wool'>({ stuff: 'cotton', paint: 'wool', worn: bulb(none, 1), rough: fluff(1.9, 0.11), lumps: [{ at: none, r: 0.95 }] }, 0.15, FEW) })
export const tuft = (s: Sink, f: Frame, r: V3 | number, c: RGB, seed = 0, lit = 0): void => {
  const [x, y, z] = typeof r === 'number' ? [r, r, r] : r
  show(s, TUFT, { ball: { o: f.o, x: mul(f.x, x), y: mul(f.y, y), z: mul(f.z, z) } }, { paints: [c], seed, lit })
>>>>>>> boat/beat-odd~1
}
