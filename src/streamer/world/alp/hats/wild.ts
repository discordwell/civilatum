import { each, hat, round } from '../../hats/millinery'
import { at, blade, bump, clamp, dice, domed, fits, hilly, hinged, leafy, lerp, outward, smooth, spot, tau, through, type V3 } from './make'

// What the wood drops, and what grows out of its ground.

/** The cup of an acorn, a large one: scales on scales, grey as felt, and worn a little to one side, with its stalk, as painters do. */
const tilted = ([x, y, z]: V3): V3 => { const a = Math.atan2(z, x), k = 1 + 0.03 * Math.sin(a * 2 + 1) + 0.012 * Math.sin(a * 24 + (Math.floor(y * 16) % 2) * Math.PI) * smooth(y / 0.1) * smooth((0.5 - y) / 0.1); return [x * k + 0.05 * y, y + 0.02 * Math.sin(a + 0.6) * smooth(y / 0.2), z * k] }
export const acorn = fits(hat('acorn', 0.5, 0.2, 0.15, {
  reach: 0.95, cell: 0.05, paints: { cup: 0x9c8562, tip: 0xc3ad84, dark: 0x5f4931, inside: 0xc79c63, pale: 0xe2c896, stalk: 0x7d6a45 }, bones: { stalk: [0, 0.48, 0] },
  skins: [
    // Its scales are in the shader: `worn` under 0 says so, and `seam` how far from the stalk, in rows of them.
    { stuff: 'nut', paint: ['cup', 'tip', 'dark'], worn: -1, warp: tilted, seam: (p) => (Math.acos(clamp((p[1] - 0.02) / 0.48, 0, 1)) / (Math.PI / 2)) * 9.5, band: (p) => 1.3 - 0.9 * smooth((0.12 - p[1]) / 0.12),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 72, rows: [[0.03, 0.475], [0.005, 0.5], [0.01, 0.535], [0.05, 0.56], [0.12, 0.565], [0.2, 0.548], [0.28, 0.505], [0.35, 0.44], [0.41, 0.355], [0.455, 0.255], [0.485, 0.15], [0.498, 0.06], [0.5, 0]] } },
    // Within it is smooth, and there is the pale ring where the acorn sat.
    { stuff: 'nut', paint: ['inside', 'pale'], worn: 0.35, warp: tilted, patch: (p) => 0.25 + 9 * Math.abs(Math.hypot(p[0], p[2]) - 0.2), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0.43, 0], [0.42, 0.14], [0.38, 0.27], [0.3, 0.38], [0.2, 0.445], [0.1, 0.474], [0.03, 0.48]] } },
    { stuff: 'nut', paint: ['stalk', 'dark'], worn: 0, bone: 'stalk', patch: (p) => 0.4 + 0.9 * hilly(p[0] * 9, p[1] * 9, p[2] * 9), seam: (p) => 0.03 * Math.abs(Math.sin(Math.atan2(p[1] - 0.5, p[2]) * 3)) + 0.01,
      line: { path: through([0.02, 0.44, 0], [0.01, 0.55, 0.01], [-0.02, 0.67, 0.04], [-0.1, 0.78, 0.09], [-0.2, 0.84, 0.17]), r: (t) => 0.05 - 0.022 * t + 0.035 * bump(t, 0.12) + 0.028 * smooth((t - 0.88) / 0.1), steps: 14, sides: 10 } },
    { stuff: 'cork', paint: 'pale', worn: 0, near: 1, bone: 'stalk', sheet: { at: [-0.208, 0.845, 0.176], out: [-0.72, 0.42, 0.6], outline: Array.from({ length: 10 }, (_, i) => [0.052 * Math.cos((i / 10) * tau), 0.05 * Math.sin((i / 10) * tau)] as const), thick: 0.012 } },
  ],
  // With another one on it its stalk lies down.
}, ({ hat, m }) => ({ bones: { stalk: hinged(hat, [0, 0.48, 0], 2.4, m.under ? 1.05 : 0) } })), { hollow: [[0, 0.48], [0.1, 0.47], [0.2, 0.44], [0.3, 0.37], [0.38, 0.26], [0.42, 0.13], [0.43, 0]], crown: domed(0.56, 0.4) })

/** Half a walnut. It has the seam, the point in front, and the wrinkles of somebody who has thought too much; within, the paper wall that stood between the two halves. */
const shellOf = ([x, y, z]: V3): V3 => { const point = bump(Math.atan2(z, x), 0.24) * 0.1 * clamp(1 - y / 0.35), k = 1 + 0.03 * hilly(x * 3.4, y * 4, z * 5.5, 3); return [x * 1.12 * k + point, y * (0.6 + 0.4 * k), z * 0.94 * k] }
export const walnut = fits(hat('walnut', 0.56, 0.5, 0.05, {
  reach: 0.95, cell: 0.05, paints: { shell: 0xc2986a, light: 0xdcbf92, dark: 0x6a4527, inside: 0xb98b58, wall: 0x8e6238 },
  skins: [
    { stuff: 'nut', paint: ['shell', 'light', 'dark'], worn: -2, warp: shellOf,
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 64, rows: [[0.012, 0.5], [0, 0.53], [0.004, 0.592], [0.03, 0.6], [0.055, 0.585], [0.075, 0.562], [0.12, 0.557], [0.18, 0.545], [0.24, 0.523], [0.3, 0.49], [0.36, 0.445], [0.41, 0.392], [0.455, 0.325], [0.495, 0.25], [0.525, 0.17], [0.545, 0.09], [0.555, 0.04], [0.56, 0]] } },
    { stuff: 'nut', paint: ['inside', 'wall'], worn: 0.2, warp: ([x, y, z]) => [x * 1.12, y, z * 0.94], patch: (p) => 0.9 + 0.8 * hilly(p[0] * 7, p[1] * 7, p[2] * 7), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0.49, 0], [0.47, 0.17], [0.41, 0.3], [0.31, 0.41], [0.18, 0.475], [0.06, 0.5], [0.012, 0.505]] } },
    // The wall: thin, brown, broken out in the middle.
    ...each([-1, 1] as const, (k) => ({ stuff: 'nut', paint: 'wall', worn: 0, sheet: { at: [k * 0.34, 0.26, 0], out: [0, 0, 1], outline: [[-0.2, -0.17], [-0.05, -0.23], [0.12, -0.21], [0.17, -0.02], [0.08, 0.13], [-0.08, 0.2], [-0.2, 0.16]].map(([x, y]) => [x! * k, y!] as const).sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])), thick: 0.018 } } as const)),
  ],
}), { hollow: [[0, 0.47], [0.15, 0.45], [0.3, 0.38], [0.4, 0.28], [0.46, 0.15], [0.49, 0]], crown: domed(0.6, 0.42) })

/** A small fly agaric, pulled out with a bit of the wood it stood in. It is his parasol; when he lands it smokes (alp/hats/live.ts). */
const CAP = 0.93, BROAD = 0.68, DOME = 0.5
/** Its warts: once a white skin that lay over all of it, torn into pieces as it grew. */
const warts = Array.from({ length: 34 }, (_, i) => { const u = (i + 0.4) / 34, r = BROAD * 0.985 * Math.sqrt(u) ** 0.86, a = i * 2.39996 + 0.5 * dice(i); return { a, r, k: (0.062 - 0.026 * u) * (0.65 + 0.7 * dice(i + 50)), gone: dice(i + 9) < 0.14 } }).filter((w) => !w.gone)
/** It is a young one: half a ball, and from below, where one mostly sees it from, there is red round the gills. */
const capHigh = (r: number): number => CAP - 0.02 + DOME * Math.max(0, 1 - (r / (BROAD * 1.012)) ** 2.5) ** 0.52
const capped = ([x, y, z]: V3): V3 => { const a = Math.atan2(z, x), r = Math.hypot(x, z), e = smooth((r - 0.35) / 0.4); return [x * (1 + 0.025 * e * Math.sin(a * 3 + 1)), y + 0.028 * e * Math.sin(a * 2 + 0.4) + 0.012 * e * Math.sin(a * 5), z * (1 + 0.025 * e * Math.sin(a * 3 + 1))] }
const leant = ([x, y, z]: V3): V3 => [x + 0.05 * Math.sin(y * 2.6), y, z - 0.03 * Math.sin(y * 3)]
export const agaric = fits(hat('agaric', 1.4, 0.4, 0.55, {
  bends: [0.15, 1.1], reach: 1.55, cell: 0.05, paints: { red: 0xb81a10, orange: 0xdc5a1a, white: 0xf3eddb, cream: 0xe8dcbd, flesh: 0xf1e8d2, earth: 0x4b3a28, moss: 0x6d8c33 },
  skins: [
    { stuff: 'mushroom', paint: ['red', 'orange'], worn: 0, warp: capped, patch: (p) => 1.25 - 1.1 * smooth((CAP + 0.12 - p[1]) / 0.2) * (0.8 + 0.5 * hilly(p[0] * 4, 0, p[2] * 4)),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 64, rows: [[CAP - 0.085, BROAD * 0.93], [CAP - 0.082, BROAD * 0.97], [CAP - 0.05, BROAD], ...[1, 0.985, 0.95, 0.89, 0.8, 0.68, 0.54, 0.39, 0.23, 0.1, 0].map((r) => [capHigh(r * BROAD), r * BROAD] as const)] } },
    // Below: gills, white, and round the edge what is left of the skin hangs down in teeth.
    { stuff: 'mushroom', paint: 'white', worn: -1, warp: capped, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[CAP + 0.07, 0.09], [CAP + 0.03, 0.2], [CAP - 0.015, 0.36], [CAP - 0.04, 0.5], [CAP - 0.05, 0.6], [CAP - 0.08, BROAD * 0.935]] } },
    { stuff: 'mushroom', paint: 'white', worn: 1, near: 1, warp: ([x, y, z]) => capped([x, y - 0.03 * smooth((CAP - 0.08 - y) / 0.01) * (1.1 + 1.5 * hilly(Math.cos(Math.atan2(z, x)) * 5.5, 0, Math.sin(Math.atan2(z, x)) * 5.5, 9) + 0.5 * hilly(Math.cos(Math.atan2(z, x)) * 14, 0, Math.sin(Math.atan2(z, x)) * 14, 3)), z]), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 96, rows: [[CAP - 0.092, BROAD * 0.965], [CAP - 0.076, BROAD * 0.995], [CAP - 0.05, BROAD * 1.022], [CAP - 0.035, BROAD * 1.012]] } },
    ...each(warts, ({ a, r, k }, i) => {
      const y = capHigh(r), e = 0.01, slope = (capHigh(r + e) - capHigh(Math.max(0, r - e))) / (2 * e)
      return { stuff: 'mushroom', paint: i % 3 ? 'white' : 'cream', worn: 1, warp: ([x, yy, z]: V3): V3 => { const n = 1 + 0.26 * hilly(x * 15, yy * 15, z * 15, i), c = spot(a, r, y); return capped([c[0] + (x - c[0]) * n, yy, c[2] + (z - c[2]) * n]) }, lathe: { at: spot(a, r, y), axis: outward(a, 1 / Math.max(0.12, -slope)), sides: 12, rows: [[-0.012, k * 1.05], [k * 0.28, k * 1.02], [k * 0.5, k * 0.9], [k * 0.66, k * 0.68], [k * 0.75, k * 0.4], [k * 0.78, 0]] } } as const
    }),
    // The stem: white, scaly below, with a ring like a skirt, and thick where it came out of the ground.
    { stuff: 'mushroom', paint: ['white', 'cream'], worn: 1, warp: leant, patch: (p) => 0.4 + p[1], seam: () => 9, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 30, rows: [[0, 0], [0, 0.11], [0.015, 0.16], [0.05, 0.195], [0.09, 0.205], [0.13, 0.198], [0.155, 0.184], [0.17, 0.182], [0.185, 0.176], [0.2, 0.162], [0.215, 0.158], [0.23, 0.15], [0.27, 0.13], [0.4, 0.115], [0.6, 0.103], [0.85, 0.095], [CAP + 0.1, 0.1]] } },
    { stuff: 'mushroom', paint: 'white', worn: 0.6, warp: ([x, y, z]) => { const a = Math.atan2(z, x), f = smooth((Math.hypot(x, z) - 0.12) / 0.12); return leant([x * (1 + 0.1 * f * Math.sin(a * 9)), y + 0.02 * f * Math.sin(a * 9 + 1.5) - 0.02 * f * Math.sin(a * 2), z * (1 + 0.1 * f * Math.sin(a * 9))]) }, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 54, rows: [[0.83, 0.098], [0.815, 0.13], [0.77, 0.19], [0.7, 0.245], [0.69, 0.25], [0.7, 0.235], [0.76, 0.17], [0.79, 0.1]] } },
    ...each(Array.from({ length: 16 }, (_, i) => i), (i) => ({ stuff: 'mushroom', paint: 'earth', worn: 1, near: 1, lathe: { at: spot(i * 2.4, 0.13 + 0.09 * dice(i), 0.03 + 0.05 * dice(i + 5)), axis: outward(i * 2.4, 0.6), sides: 6, rows: [[-0.02, 0.03], [0.012, 0.032 * (0.7 + dice(i + 2))], [0.03, 0]] } } as const)),
    ...each(Array.from({ length: 11 }, (_, i) => i), (i) => { const a = i * 1.9 + 0.5; return { stuff: 'greens', paint: ['moss'], worn: 0.1, near: 1, line: blade([spot(a, 0.15, 0.03), spot(a, 0.21, 0.08), spot(a + 0.2, 0.26 + 0.05 * dice(i), 0.13 + 0.06 * dice(i + 4))], a, 0.016, leafy, 0.004, 4, 4) } as const }),
  ],
}), { crown: domed(0.72, 0.4) })

/** A chestnut in its husk: it has opened, and one sees it lie there. Nothing sits still on it. */
const BALL: V3 = [0, 0.585, 0], GREAT = 0.46
/** How far open it is at that angle: 1 in the middle of the gap, 0 where the husk is. */
const GAP = 0.62
const split = ([x, y, z]: V3): V3 => {
  const a = Math.atan2(z, x), off = Math.abs(a - GAP) < Math.PI ? a - GAP : a - GAP - Math.sign(a - GAP) * tau, e = bump(Math.abs(off) - 0.62, 0.3), h = y - BALL[1], k = 1 + 0.16 * e * Math.cos(h * 2.4) + 0.03 * hilly(x * 6, y * 6, z * 6)
  return [x * k, y, z * k]
}
const quills = Array.from({ length: 300 }, (_, i): readonly [V3, number] => { const y = 1 - (2 * (i + 0.5)) / 300, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [[r * Math.cos(a), y, r * Math.sin(a)], i] }).filter(([w]) => { const a = Math.atan2(w[2], w[0]) - GAP, off = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(off) > 0.68 || Math.abs(w[1]) > 0.93 })
export const husk = fits(hat('husk', 1.19, 0.7, 0.35, {
  reach: 1.5, cell: 0.05, paints: { green: 0x8ea33a, lime: 0xbcc659, brown: 0x93682f, felt: 0xefe3c2, nut: 0x6e2c10, dark: 0x35130a, pale: 0xd9b98a },
  skins: [
    { stuff: 'greens', paint: ['green', 'brown'], worn: 0.9, warp: split, patch: (p) => 0.75 + 0.7 * hilly(p[0] * 4, p[1] * 4, p[2] * 4, 4), lathe: { at: BALL, axis: [0, 1, 0], sides: 40, arc: [GAP + 0.6 + Math.PI, GAP + tau - 0.6 + Math.PI], rows: Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [-Math.cos(a) * GREAT, Math.sin(a) * GREAT] as const }) } },
    // Its lining is white and soft, and shows at the edges.
    { stuff: 'felted', paint: 'felt', worn: 0, warp: split, lathe: { at: BALL, axis: [0, 1, 0], sides: 40, arc: [GAP + 0.585 + Math.PI, GAP + tau - 0.585 + Math.PI], rows: Array.from({ length: 13 }, (_, i) => { const a = (1 - i / 12) * Math.PI; return [-Math.cos(a) * (GREAT - 0.055), Math.sin(a) * (GREAT - 0.055)] as const }) } },
    ...each([-1, 1] as const, (k) => ({ stuff: 'felted', paint: 'felt', worn: 0, line: { path: (t: number): V3 => { const h = (t - 0.5) * 2.75, a = GAP + k * 0.6; return split([Math.cos(h) * (GREAT - 0.028) * Math.cos(a), BALL[1] + Math.sin(h) * (GREAT - 0.028), Math.cos(h) * (GREAT - 0.028) * Math.sin(a)]) }, r: (t: number) => 0.012 + 0.03 * Math.sin(Math.PI * t), steps: 18, sides: 7 } } as const)),
    { stuff: 'nut', paint: ['nut', 'pale', 'dark'], worn: 1, soft: 0.1, patch: (p) => (p[1] - 0.225) * 9, band: (p) => 1.15 - 1.6 * smooth((p[1] - 0.785) / 0.2), lumps: [{ at: [0.05, 0.585, 0.035], r: [0.4, 0.375, 0.37], turn: [-0.6] }, { at: [0.1, 0.895, 0.08], r: 0.07, soft: 0.16 }] },
    // Spines, in tufts, each its own way.
    ...each(quills, ([w, i]) => {
      const p = split([BALL[0] + w[0] * GREAT, BALL[1] + w[1] * GREAT, BALL[2] + w[2] * GREAT]), l = (0.15 + 0.12 * dice(i)) * (w[1] < -0.6 ? 0.5 : 1), q: V3 = [w[0] + 0.7 * (dice(i + 3) - 0.5), w[1] + 0.7 * (dice(i + 5) - 0.5), w[2] + 0.7 * (dice(i + 7) - 0.5)]
      return { stuff: 'greens', paint: ['lime', 'brown'], worn: 0.6, patch: (c: V3) => 1.6 - 5 * Math.max(0, Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]) - 0.05) * dice(i + 21), line: { path: (t: number): V3 => [p[0] + q[0] * l * t, p[1] + q[1] * l * t - 0.02 * t * t, p[2] + q[2] * l * t], r: (t: number) => 0.016 * (1 - t) + 0.0015, steps: 2, sides: 4 } } as const
    }),
  ],
}), { hollow: [[0, 0.5], [0.05, 0.4], [0.09, 0.2]], crown: [[0, 0.02], [0.1, 0.22], [0.2, 0.4], [0.5, 0.6]] })

/** The cone of a mountain pine. In the sun it opens, scale by scale, and in the wet it shuts (alp/hats/live.ts): what is far out on a scale is held by a second bone that is wider than the first. */
const SCALES = 66
export const pinecone = fits(hat('pinecone', 0.98, 0.35, 0.1, {
  reach: 1.1, cell: 0.05, paints: { wood: 0x6d4527, honey: 0xb07b45, dark: 0x3a2416 }, bones: { wide: [0, 0, 0] },
  skins: [
    { stuff: 'scale', paint: 'dark', worn: -1, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 16, rows: [[0, 0], [0, 0.17], [0.05, 0.2], [0.3, 0.2], [0.6, 0.14], [0.85, 0.07], [0.95, 0]] } },
    { stuff: 'cork', paint: 'honey', worn: 0, near: 1, lathe: { at: [0.02, 0, 0], axis: [0, 1, 0], sides: 9, rows: [[-0.004, 0], [-0.004, 0.07], [0.04, 0.09]] } },
    ...each(Array.from({ length: SCALES }, (_, i) => i), (i) => {
      const u = (i + 0.5) / SCALES, a = i * 2.39996, y = 0.05 + 0.86 * u ** 0.92, core = lerp(0.17, 0.03, u ** 1.4), long = 0.33 * Math.sin(Math.PI * clamp(0.3 + 0.62 * u)) ** 0.9 * (0.94 + 0.12 * dice(i)), steep = lerp(0.35, 1.15, u) - (u < 0.12 ? 0.5 : 0), c = Math.cos(steep), s = Math.sin(steep)
      const way = (t: number): V3 => { const r = core + long * c * t, h = y + long * s * t + 0.035 * t * t; return [r * Math.cos(a), h, r * Math.sin(a)] }, wide = (0.135 - 0.075 * u) * (0.95 + 0.15 * dice(i + 7))
      // Its width goes round the cone, its thickness out of its own way.
      const over: V3 = [-Math.cos(a) * s, c, -Math.sin(a) * s], broad = (t: number): number => wide * (0.42 + 0.58 * smooth(t / 0.6)) * Math.sqrt(Math.max(0.02, 1 - smooth((t - 0.74) / 0.3) ** 2)), thick = (t: number): number => (0.012 + 0.036 * smooth((t - 0.5) / 0.3) * (1 - 0.8 * smooth((t - 0.86) / 0.14))) * (1.1 - 0.5 * u)
      return {
        stuff: 'scale', paint: 'wood', worn: 0.15 + 0.6 * dice(i + 31), also: { bone: 'wide', by: (p: V3) => 0.95 * clamp(p[1]) ** 1.3 },
        warp: ([x, t, z]: V3): V3 => { const o = way(t), w = x * broad(t), q = z * thick(t) - 0.03 * (x * x) * smooth(t); return [o[0] - Math.sin(a) * w + over[0] * q, o[1] + over[1] * q, o[2] + Math.cos(a) * w + over[2] * q] },
        lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 10, rows: [[0, 1], [0.35, 1], [0.62, 1], [0.78, 1], [0.9, 1], [0.985, 1], [1, 0.05]] },
      } as const
    }),
    // One needle would not let go.
    { stuff: 'greens', paint: 'dark', worn: 1, near: 1, line: { path: through([-0.2, 0.42, 0.2], [-0.34, 0.6, 0.3], [-0.46, 0.68, 0.46], [-0.6, 0.7, 0.62]), r: (t) => 0.011 - 0.006 * t, steps: 6, sides: 5 } },
  ],
}, ({ hat, m }) => { const open = 1 - (m.own ?? 0), k = lerp(0.62, 1.42, open); return { bones: { wide: { o: at(hat, [0, lerp(0.05, -0.1, open), 0]).o, x: [hat.x[0] * k, hat.x[1] * k, hat.x[2] * k], y: hat.y, z: [hat.z[0] * k, hat.z[1] * k, hat.z[2] * k] } } } }), { crown: [[0, 0.04], [0.1, 0.14], [0.3, 0.27], [0.6, 0.4]] })

