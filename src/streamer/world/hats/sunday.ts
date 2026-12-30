import { smooth } from '../../deadwatch/ending/mesh'
import { bump, disc, each, edge, GOLD, hat, oblong, PAPER, RED, ring, round, spot, star, straight, tau, through, type V3 } from './millinery'

// What one puts on on a Sunday: felt, straw, paper, silk, wool.

/** Felt, steamed over somebody's knee; the band is leather, the star was cut out of a tin. */
const brim = ([x, y, z]: V3): V3 => [x, y + 0.34 * z ** 4 + 0.012 * Math.sin(x * 5 + z * 3) * Math.abs(x), z * 0.88]
const creased = ([x, y, z]: V3): V3 => {
  const up = smooth((y - 0.42) / 0.4), front = smooth((x + 0.1) / 0.55)
  // Two dents along it, and two fingers and a thumb in front; and its foot follows the brim up.
  return [x * (1 + 0.05 * up), y + 0.48 * z ** 4 * (1 - smooth((y - 0.07) / 0.3)) - up * 0.19 * bump(Math.abs(z) - 0.21, 0.1) * (1 - smooth((Math.abs(x) - 0.25) / 0.3)), z * (1 - 0.3 * up * front) * 0.96]
}
export const cowboy = hat('cowboy', 0.86, 0.8, 0.8, {
  bends: [0.1, 0.86], reach: 1.2, paints: { felt: 0xe08a3c, under: 0x9c4a30, band: 0xa3172f, brass: 0xffd23c, lace: 0x7a3526 },
  skins: [
    { stuff: 'felt', paint: 'under', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0, 0], [0, 0.5], [0, 0.8], [0.002, 1.02], [0.034, 1.095]] }, warp: brim, stiff: true },
    { stuff: 'felt', paint: 'felt', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0.034, 1.095], [0.07, 1.08], [0.084, 1], [0.084, 0.8], [0.09, 0.6]] }, warp: brim, stiff: true },
    { stuff: 'leather', paint: 'lace', line: { path: (t) => brim(ring(1.09, 0.036)(t)), r: 0.036, steps: 72, sides: 8, closed: true }, stiff: true },
    { stuff: 'felt', paint: 'felt', worn: (p) => 0.62 * bump(p[1] - 0.84, 0.05), warp: creased, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0.07, 0.68], [0.1, 0.645], [0.3, 0.615], [0.5, 0.58], [0.68, 0.53], [0.78, 0.47], [0.835, 0.38], [0.862, 0.27], [0.866, 0.17], [0.862, 0.08], [0.86, 0]] } },
    { stuff: 'leather', paint: 'band', worn: 0.3, warp: creased, seam: (p) => Math.abs(p[1] - 0.2) - 0.075, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0.1, 0.65], [0.1, 0.672], [0.2, 0.668], [0.3, 0.645], [0.3, 0.62]] } },
    { stuff: 'wire', paint: 'brass', sheet: { at: [0.46, 0.375, 0.43], out: [0.72, 0.1, 0.68], outline: star(0.235, 5, 0.52), thick: 0.05, bulge: 0.035 } },
    ...each(round(5, tau / 4), (a) => ({ stuff: 'wire', paint: 'brass', near: 1, bead: { at: [0.485 - 0.16 * Math.cos(a) - 0.02 * Math.sin(a), 0.375 + 0.235 * Math.sin(a), 0.445 + 0.17 * Math.cos(a)], r: 0.032, out: [1, 0, 1] } } as const)),
  ],
})

/** Gold paper, cut out with scissors and stapled together at the back, with wine gums for jewels. In it is a velvet cushion for the next one. */
const POINTS = 7
const zigzag = ([x, y, z]: V3): V3 => {
  const a = Math.atan2(z, x) + Math.PI, u = ((a / tau) * POINTS) % 1, high = 0.3 + 0.45 * Math.abs(u * 2 - 1), k = (Math.hypot(x, z) + 0.09 * (y * high) ** 2 * 1.6) / Math.hypot(x, z)
  return [x * k, y * high, z * k]
}
/** The way out at its points, and between them. */
const tips = round(POINTS, Math.PI)
/** Between two of them, behind. */
const JOIN = Math.PI + Math.PI / POINTS
export const crown = hat('crown', 0.84, 1.4, 0.35, {
  reach: 1.05, paints: { gold: 0xffc02a, inside: 0xf1e6cf, velvet: 0xc2203a, thread: 0xffd04a, red: 0xe0103a, green: 0x0fae93, steel: 0xc9ced8 },
  skins: [
    { stuff: 'foil', paint: 'gold', worn: 0.35, warp: zigzag, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 84, every: 14, rows: [[0, 0.66], [0.15, 0.66], [0.4, 0.66], [0.65, 0.66], [0.85, 0.66], [0.985, 0.66]] } },
    // Gold on one side only: its edge and its back are card.
    { stuff: 'card', paint: 'inside', worn: 0.2, warp: zigzag, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 84, every: 14, rows: [[0.98, 0.661], [1, 0.655], [1, 0.638], [0.7, 0.636], [0.3, 0.636], [0, 0.636]] } },
    // Where it is stuck together.
    { stuff: 'foil', paint: 'gold', worn: 0.8, sheet: { at: spot(JOIN, 0.672, 0.14), out: spot(JOIN, 1, 0.06), outline: oblong(0.12, 0.13, 0.02), thick: 0.016 } },
    ...each([0.055, 0.13, 0.205], (y) => ({ stuff: 'wire', paint: 'steel', line: { path: through(spot(JOIN + 0.11, 0.66, y), spot(JOIN + 0.1, 0.694, y), spot(JOIN, 0.697, y + 0.01), spot(JOIN - 0.1, 0.694, y + 0.02), spot(JOIN - 0.11, 0.66, y + 0.02)), r: 0.012, steps: 10, sides: 6 } } as const)),
    ...each(tips, (a) => ({ stuff: 'wire', paint: 'gold', bead: { at: spot(a, 0.742, 0.755), r: 0.078, out: spot(a, 1, 0) } } as const)),
    ...each(tips, (a, i) => ({ stuff: 'gel', paint: i % 2 ? 'green' : 'red', worn: 0.35, bead: { at: spot(a, 0.672, 0.3), r: [0.1, 0.108, 0.062], out: spot(a, 1, 0.08) } } as const)),
    {
      stuff: 'plush', paint: 'velvet', worn: (p) => 0.35 * bump(Math.hypot(p[0], p[2]) - 0.3, 0.12), warp: ([x, y, z]) => { const k = 1 + 0.035 * Math.cos(Math.atan2(z, x) * 7) * smooth((y - 0.2) / 0.3); return [x * k, y, z * k] },
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0, 0], [0, 0.58], [0.04, 0.63], [0.25, 0.625], [0.45, 0.575], [0.59, 0.47], [0.67, 0.34], [0.695, 0.2], [0.67, 0.1], [0.66, 0]] },
    },
    { stuff: 'yarn', paint: 'thread', worn: 0, wound: true, gauge: 0.03, cell: 0.6, lumps: [{ at: [0, 0.75, 0], r: [0.17, 0.092, 0.17] }] },
  ],
})

/** The beetle's: silk plush, brushed one way, with a buckle that belonged to a shoe. */
export const top = hat('top', 1.14, 0.65, 0.5, {
  bends: [0.15, 1.14], reach: 1.3, paints: { silk: 0x34305c, under: 0x1f1a35, band: 0xd8203c, brass: GOLD },
  skins: [
    { stuff: 'silk', paint: 'under', warp: ([x, y, z]) => [x, y + 0.13 * z ** 4, z * 0.95], lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0, 0], [0, 0.45], [0.02, 0.78], [0.055, 0.865]] }, stiff: true },
    { stuff: 'silk', paint: 'silk', warp: ([x, y, z]) => [x, y + 0.13 * z ** 4, z * 0.95], lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0.055, 0.865], [0.075, 0.875], [0.1, 0.86], [0.115, 0.8], [0.095, 0.53]] }, stiff: true },
    { stuff: 'silk', paint: 'silk', worn: 0.016, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0.08, 0.55], [0.3, 0.523], [0.6, 0.53], [0.9, 0.572], [1.06, 0.61], [1.105, 0.62], [1.132, 0.608], [1.14, 0.58], [1.128, 0.52], [1.14, 0.2], [1.14, 0]] } },
    { stuff: 'silk', paint: 'band', worn: 0.02, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0.13, 0.545], [0.13, 0.572], [0.27, 0.562], [0.42, 0.55], [0.42, 0.52]] } },
    { stuff: 'wire', paint: 'brass', line: { path: (t) => { const a = t * tau + tau / 8, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), u = Math.cos(a) * k * 0.155, v = Math.sin(a) * k * 0.125; return [0.335 + u * -0.54, 0.28 + v, 0.475 + u * 0.84] }, r: 0.03, steps: 40, closed: true, sides: 8 } },
  ],
})

/** Straw, one plait sewn round and round, with dyed ones in it for the teeth at its edge, and it has begun to come undone. */
const TEETH = 18
const tooth = (odd: number) => ([x, , z]: V3): number => {
  const u = ((Math.atan2(z, x) / tau) * TEETH + odd + TEETH) % 2, far = Math.min(u, 2 - u)
  return (far - 0.52 * ((Math.hypot(x, z) - 1.5) / 0.42)) * 0.32
}
export const sombrero = hat('sombrero', 0.98, 1.1, 0.7, {
  bends: [0.2, 0.98], reach: 2.2, cell: 0.07, paints: { straw: 0xf6bf55, red: 0xe0283a, teal: 0x149a94, wool: 0xf04a3c, pale: 0xffe0a0 },
  skins: [
    {
      stuff: 'straw', paint: ['straw', 'red', 'teal'], worn: 0.098, patch: tooth(0), band: tooth(1),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 108, every: 36, rows: [[0, 0], [0, 0.49], [0.03, 0.9], [0.09, 1.4], [0.17, 1.68], [0.29, 1.91], [0.4, 2.01], [0.45, 2.02], [0.46, 1.99], [0.36, 1.87], [0.24, 1.66], [0.16, 1.4], [0.115, 0.9], [0.13, 0.55]] }, stiff: true,
    },
    { stuff: 'straw', paint: 'straw', worn: 0.09, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.11, 0.6], [0.16, 0.555], [0.4, 0.478], [0.62, 0.41], [0.82, 0.335], [0.93, 0.26], [0.975, 0.16], [0.98, 0]] } },
    { stuff: 'cloth', paint: ['teal', 'red', 'pale'], worn: 0.026, patch: (p) => 0.36 - p[1], band: (p) => Math.abs(p[1] - 0.335) - 0.02, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.13, 0.56], [0.13, 0.592], [0.3, 0.535], [0.32, 0.528], [0.35, 0.519], [0.37, 0.512], [0.45, 0.488], [0.45, 0.46]] } },
    { stuff: 'yarn', paint: 'red', line: { path: ring(2.03, 0.42), r: 0.05, steps: 108, sides: 8, closed: true }, stiff: true },
    { stuff: 'yarn', paint: 'teal', line: { path: ring(1.985, 0.475), r: 0.042, steps: 108, sides: 8, closed: true }, stiff: true },
    // Loose ends.
    ...each(round(13, 0.35), (a, i) => {
      const r = i % 3 ? 2 : 1.2, y = i % 3 ? 0.46 : 0.15, out = 0.13 + 0.1 * ((i * 0.618) % 1), side = (i % 2 ? 1 : -1) * 0.07
      return { stuff: 'hard', paint: 'pale', worn: -0.6, near: 1, stiff: true, line: { path: through(spot(a, r - 0.1, y - 0.03), spot(a + side * 0.4, r + out * 0.4, y + out * 0.55), spot(a + side, r + out, y + out * (i % 4 ? 1 : 0.4))), r: (t: number) => 0.017 - 0.009 * t, steps: 6, sides: 5 } } as const
    }),
    ...each([0.9, 2.6, 4.4], (a) => ({ stuff: 'hard', paint: 'pale', worn: -0.6, near: 1, line: { path: through(spot(a, 0.32, 0.8), spot(a + 0.12, 0.42, 0.9), spot(a + 0.4, 0.46, 0.94)), r: (t: number) => 0.016 - 0.008 * t, steps: 6, sides: 5 } } as const)),
  ],
})

/** Newspaper and paste over a balloon, with paper fasteners for rivets. The horns are clay, and heavier than they should be. */
export const viking = hat('viking', 0.83, 1.6, 0.1, {
  reach: 1.4, paints: { blue: 0x5a7da6, gold: 0xeeb02c, clay: 0xf0dcb8, dirt: 0x8a6248, sleeve: 0xcf7434, brass: 0xffd870 },
  skins: [
    {
      stuff: 'mache', paint: 'blue', worn: 0.6, round: [0, 0.2, 0], warp: ([x, y, z]) => { const k = 1 + 0.028 * Math.sin(x * 6 + y * 5) * Math.sin(z * 5) + 0.02 * Math.sin(z * 9 - y * 7); return [x * k, y, z * k] },
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[0, 0], [0, 0.6], [0.2, 0.645], [0.38, 0.615], [0.54, 0.54], [0.67, 0.43], [0.76, 0.29], [0.8, 0.15], [0.81, 0]] },
    },
    { stuff: 'mache', paint: 'gold', worn: 0.3, warp: ([x, y, z]) => [x, y + 0.012 * Math.sin(Math.atan2(z, x) * 5), z], lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[0.012, 0.6], [0.014, 0.675], [0.04, 0.7], [0.13, 0.705], [0.22, 0.692], [0.245, 0.67], [0.25, 0.62]] } },
    { stuff: 'mache', paint: 'gold', worn: 0.3, line: { path: (t) => { const a = t * Math.PI; return [0.66 * Math.cos(a) * (1 - 0.06 * Math.sin(a)), 0.18 + 0.62 * Math.sin(a) ** 0.9, 0] }, r: 0.05, steps: 28, sides: 8 }, warp: ([x, y, z]) => [x, Math.min(y, 0.83), z * 1.7] },
    { stuff: 'mache', paint: 'gold', worn: 0.2, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 24, rows: [[0.74, 0.17], [0.795, 0.17], [0.822, 0.13], [0.83, 0.07], [0.83, 0]] } },
    { stuff: 'clay', paint: ['clay', 'dirt'], pair: true, worn: 0.5, line: { path: through([0, 0.37, 0.5], [0, 0.34, 0.78], [0, 0.45, 1.03], [0, 0.72, 1.17]), r: (t) => 0.205 - 0.19 * t ** 1.7, steps: 26, sides: 20 }, warp: ([x, y, z]) => [x * (1 + 0.06 * Math.sin(z * 17)), y + 0.012 * Math.sin(z * 21 + x * 9), z] },
    { stuff: 'clay', paint: 'clay', pair: true, bead: { at: [0, 0.722, 1.171], r: 0.018, out: [0, 1, 0.4] } },
    { stuff: 'mache', paint: 'sleeve', pair: true, worn: 0.25, lathe: { at: [0, 0.375, 0.5], axis: [0, -0.1, 1], sides: 28, rows: [[0, 0.245], [0.16, 0.238], [0.2, 0.225], [0.205, 0.19]] } },
    ...each(round(9, 0.36), (a) => ({ stuff: 'wire', paint: 'brass', near: 1, bead: { at: spot(a, 0.7, 0.135), r: [0.056, 0.056, 0.035], out: spot(a, 1, 0) } } as const)),
  ],
})

/** Billiard-table felt, with a band and a bow of silk. */
const curled = ([x, y, z]: V3): V3 => [x, y + 0.13 * z * z * z * z * 2.2 + 0.01, z * 0.95]
export const bowler = hat('bowler', 0.738, 0.52, 0.75, {
  bends: [0.12, 0.738], reach: 1, paints: { felt: 0x12935f, under: 0x0b5a48, silk: 0x2c2a55, bow: 0x5ce0c4, brass: GOLD },
  skins: [
    { stuff: 'felt', paint: 'under', warp: curled, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[-0.01, 0], [-0.01, 0.5], [0, 0.68], [0.03, 0.78], [0.08, 0.815]] }, stiff: true },
    { stuff: 'felt', paint: 'felt', warp: curled, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.08, 0.815], [0.12, 0.8], [0.1, 0.74], [0.062, 0.66], [0.062, 0.52]] }, stiff: true },
    { stuff: 'silk', paint: 'silk', line: { path: (t) => curled(ring(0.81, 0.09)(t)), r: 0.034, steps: 60, sides: 8, closed: true }, stiff: true },
    { stuff: 'felt', paint: 'felt', worn: (p) => 0.35 * bump(p[1] - 0.7, 0.08), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.05, 0.58], [0.1, 0.56], [0.3, 0.556], [0.44, 0.53], [0.56, 0.465], [0.655, 0.36], [0.71, 0.24], [0.733, 0.12], [0.738, 0]] } },
    { stuff: 'silk', paint: 'silk', worn: 0.018, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.09, 0.56], [0.09, 0.588], [0.18, 0.586], [0.29, 0.577], [0.29, 0.55]] } },
    // The bow, a little to one side.
    {
      stuff: 'silk', paint: 'bow', worn: 0.018, soft: 0.035, cell: 0.52, stiff: true, rough: ([x, y]) => 0.008 * Math.sin((y - 0.255) * 40) * smooth(Math.abs(x - 0.12) / 0.12),
      lumps: [{ at: [0.27, 0.255, 0.575], r: [0.165, 0.1, 0.055], turn: [0.35, 0, 0.2] }, { at: [-0.03, 0.255, 0.612], r: [0.165, 0.1, 0.055], turn: [-0.05, 0, -0.2] }],
    },
    { stuff: 'silk', paint: 'brass', cell: 0.7, stiff: true, lumps: [{ at: [0.12, 0.255, 0.62], r: [0.062, 0.075, 0.05] }] },
  ],
})

/** Shiny card, rolled up and stapled; a rubber string that has lost its spring hangs round it, and the pompon was cut out of tinsel. */
const cone = (y: number): number => 0.452 - (y - 0.14) * 0.42
export const party = hat('party', 1.28, 0.36, 0.45, {
  bends: [0.2, 1.28], reach: 1.35, paints: { card: 0x8a46cc, mint: 0x3fe6c6, pink: 0xff6d92, lemon: 0xffe14d, white: PAPER, string: 0xf7f2ea, steel: 0xc9ced8 },
  skins: [
    { stuff: 'foil', paint: 'card', worn: 0.12, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[0, 0], [0, 0.44], [0.02, 0.475], [0.14, 0.452], [0.4, cone(0.4)], [0.7, cone(0.7)], [1, cone(1)], [1.12, 0.036]] } },
    // Crepe paper, gathered.
    { stuff: 'cloth', paint: 'mint', worn: 0.016, warp: ([x, y, z]) => { const a = Math.atan2(z, x), k = 1 + (0.04 * Math.sin(a * 18) + 0.018 * Math.sin(a * 7)) * smooth((Math.hypot(x, z) - 0.44) / 0.1); return [x * k, y + 0.012 * Math.sin(a * 13) * smooth(y / 0.05), z * k] }, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 108, every: 36, rows: [[0.02, 0.45], [0.014, 0.56], [0.03, 0.585], [0.09, 0.56], [0.13, 0.5], [0.16, 0.51], [0.205, 0.5], [0.17, 0.43]] } },
    // Confetti stuck on it.
    ...each(Array.from({ length: 18 }, (_, i) => i), (i) => {
      const a = i * 2.4, y = 0.26 + 0.75 * (1 - Math.sqrt(1 - (i + 0.5) / 20)), r = cone(y) + 0.009
      return { stuff: 'foil', paint: (['lemon', 'pink', 'white'] as const)[i % 3]!, worn: 0, sheet: { at: spot(a, r, y), out: [Math.cos(a), 0.42, Math.sin(a)], outline: disc(i % 4 ? 0.066 : 0.05, 12), thick: 0.012 } } as const
    }),
    { stuff: 'wire', paint: 'steel', near: 1, line: { path: straight([-cone(0.32) - 0.014, 0.3, -0.05], [-cone(0.34) - 0.014, 0.34, 0.05]), r: 0.012, steps: 2, sides: 6 } },
    { stuff: 'wire', paint: 'steel', near: 1, line: { path: straight([-cone(0.46) - 0.014, 0.44, -0.045], [-cone(0.48) - 0.014, 0.48, 0.05]), r: 0.012, steps: 2, sides: 6 } },
    { stuff: 'rubber', paint: 'string', line: { path: through([0.1, 0.2, 0.47], [0.16, 0.16, 0.59], [0.02, 0.05, 0.64], [-0.26, 0.026, 0.6], [-0.5, 0.1, 0.4], [-0.62, 0.03, 0.16], [-0.66, 0.02, -0.12], [-0.5, 0.05, -0.4], [-0.3, 0.02, -0.58], [-0.1, 0.12, -0.6], [-0.05, 0.2, -0.47]), r: 0.014, steps: 54, sides: 6 } },
    // Tinsel.
    { stuff: 'yarn', paint: 'pink', wound: true, gauge: 0.045, cell: 0.75, rough: ([x, y, z]) => 0.022 * Math.sin(x * 42) * Math.sin(y * 45 + 1) * Math.sin(z * 40), lumps: [{ at: [0, 1.135, 0], r: [0.165, 0.145, 0.165] }] },
  ],
})

/** For a doll: crocheted, with a daisy on it. */
const small = ([x, y, z]: V3): V3 => { const r = Math.hypot(x, z), a = Math.atan2(z, x); return [x, y + 0.022 * smooth((r - 0.27) / 0.15) * (1 + Math.sin(a * 5)), z] }
export const tiny = hat('tiny', 0.354, 0.23, 1, {
  bends: [0.09, 0.354], cell: 0.025, reach: 0.5, paints: { wool: 0xff7d95, ribbon: 0xc02048, petal: 0xfff4dd, yolk: 0xffc02a },
  skins: [
    { stuff: 'yarn', paint: 'wool', worn: 46.05, stiff: true, warp: small, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, every: 20, rows: [[0.012, 0], [0.012, 0.22], [0.02, 0.4], [0.05, 0.425], [0.075, 0.4], [0.08, 0.24]] } },
    { stuff: 'knit', paint: 'wool', gauge: 0.05, soft: 0.05, lumps: [{ at: [0, 0.2, 0], r: [0.262, 0.152, 0.262], box: 0.13 }] },
    { stuff: 'yarn', paint: 'wool', stiff: true, line: { path: (t) => small(ring(0.42, 0.048)(t)), r: 0.034, steps: 60, closed: true, sides: 8 } },
    { stuff: 'silk', paint: 'ribbon', worn: 0.012, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 36, rows: [[0.095, 0.27], [0.095, 0.3], [0.13, 0.303], [0.17, 0.297], [0.17, 0.26]] } },
    ...each(round(6), (a) => ({ stuff: 'yarn', paint: 'petal', gauge: 0.025, up: [0.6, 0.3, 1], cell: 0.6, lumps: [{ at: [0.09 - 0.055 * Math.cos(a), 0.17 + 0.08 * Math.sin(a), 0.265 + 0.03 * Math.cos(a)], r: 0.047 }] } as const)),
    { stuff: 'yarn', paint: 'yolk', wound: true, gauge: 0.02, cell: 0.6, lumps: [{ at: [0.105, 0.17, 0.295], r: 0.045 }] },
  ],
})

/** Out of a machine with chewing gum: hollow plastic, and one sees where the two halves met. */
export const tinier = hat('tinier', 0.208, 0.12, 0.2, {
  cell: 0.02, reach: 0.34, paints: { blue: 0x2f7fe8, red: RED, gold: GOLD, white: PAPER },
  skins: [
    { stuff: 'hard', paint: 'blue', seam: (p) => p[2], lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 36, rows: [[0, 0], [0, 0.15], [0.012, 0.166], [0.07, 0.164], [0.12, 0.142], [0.158, 0.1], [0.178, 0.05], [0.182, 0]] } },
    { stuff: 'hard', paint: 'red', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 36, rows: [[0.004, 0.15], [0.004, 0.174], [0.034, 0.174], [0.038, 0.16]] } },
    { stuff: 'hard', paint: 'red', worn: 0.15, sheet: { at: [0.19, 0.022, 0], out: [0.12, 1, 0], up: [1, 0, 0], outline: disc(0.155, 24, 0.13), thick: 0.024, bulge: 0.012 } },
    { stuff: 'hard', paint: 'gold', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 14, rows: [[0.17, 0.04], [0.195, 0.04], ...edge(0.208, 0.03), [0.208, 0]] } },
    { stuff: 'hard', paint: 'white', sheet: { at: [0.14, 0.098, 0.07], out: [0.86, 0.5, 0.45], outline: star(0.07, 5, 0.45), thick: 0.014 } },
  ],
})
