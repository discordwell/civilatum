import type { Hat } from '../../types'
import { each, hat, round } from '../../hats/millinery'
import { at, blade, bump, clamp, dice, domed, fits, hilly, hinged, leafy, lerp, outward, smooth, spot, tau, through, unit, type V3 } from './make'

// What the wood drops, and what grows out of its ground.

/** The cup of an acorn, a large one: scales on scales, grey as felt, and worn a little to one side, with its stalk, as painters do. One leaf has come down with it, and he wears that to the side as one wears a feather: without that it was the lid of a pan
 * (a stranger before eighteen black shapes, 2027-01-01). */
const OAK = (t: number): number => Math.sin(Math.PI * clamp(t) ** 1.2) ** 0.7 * (0.75 + 0.25 * Math.cos(tau * (t * 3.4 + 0.3)))
const tilted = ([x, y, z]: V3): V3 => { const a = Math.atan2(z, x), k = 1 + 0.03 * Math.sin(a * 2 + 1) + 0.012 * Math.sin(a * 24 + (Math.floor(y * 16) % 2) * Math.PI) * smooth(y / 0.1) * smooth((0.5 - y) / 0.1); return [x * k + 0.05 * y, y + 0.02 * Math.sin(a + 0.6) * smooth(y / 0.2), z * k] }
export const acorn = fits(hat('acorn', 0.5, 0.2, 0.15, {
  reach: 1.7, cell: 0.05, paints: { cup: 0x9c8562, tip: 0xc3ad84, dark: 0x5f4931, inside: 0xc79c63, pale: 0xe2c896, stalk: 0x7d6a45, leaf: 0x6b8a34, dry: 0x9a7434, nut: 0x9a6a2e }, bones: { stalk: [0, 0.48, 0], tassel: [0, 0.8, 0.78] },
  skins: [
    // Its scales are in the shader: `worn` under 0 says so, and `seam` how far from the stalk, in rows of them.
    { stuff: 'nut', paint: ['cup', 'tip', 'dark'], worn: -1, warp: tilted, seam: (p) => (Math.acos(clamp((p[1] - 0.02) / 0.48, 0, 1)) / (Math.PI / 2)) * 9.5, band: (p) => 1.3 - 0.9 * smooth((0.12 - p[1]) / 0.12),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 72, rows: [[0.03, 0.475], [0.005, 0.5], [0.01, 0.535], [0.05, 0.56], [0.12, 0.565], [0.2, 0.548], [0.28, 0.505], [0.35, 0.44], [0.41, 0.355], [0.455, 0.255], [0.485, 0.15], [0.498, 0.06], [0.5, 0]] } },
    // Within it is smooth, and there is the pale ring where the acorn sat.
    { stuff: 'nut', paint: ['inside', 'pale'], worn: 0.35, warp: tilted, patch: (p) => 0.25 + 9 * Math.abs(Math.hypot(p[0], p[2]) - 0.2), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0.43, 0], [0.42, 0.14], [0.38, 0.27], [0.3, 0.38], [0.2, 0.445], [0.1, 0.474], [0.03, 0.48]] } },
    { stuff: 'nut', paint: ['stalk', 'dark'], worn: 0, bone: 'stalk', patch: (p) => 0.4 + 0.9 * hilly(p[0] * 9, p[1] * 9, p[2] * 9), seam: (p) => 0.03 * Math.abs(Math.sin(Math.atan2(p[1] - 0.5, p[2]) * 3)) + 0.01,
      line: { path: through([0.02, 0.44, 0], [0.01, 0.55, 0.01], [-0.02, 0.67, 0.04], [-0.1, 0.78, 0.09], [-0.2, 0.84, 0.17]), r: (t) => 0.05 - 0.022 * t + 0.035 * bump(t, 0.12) + 0.028 * smooth((t - 0.88) / 0.1), steps: 14, sides: 10 } },
    { stuff: 'cork', paint: 'pale', worn: 0, near: 1, bone: 'stalk', sheet: { at: [-0.208, 0.845, 0.176], out: [-0.72, 0.42, 0.6], outline: Array.from({ length: 10 }, (_, i) => [0.052 * Math.cos((i / 10) * tau), 0.05 * Math.sin((i / 10) * tau)] as const), thick: 0.012 } },
    // It stands out to his left and up, its broad side ahead.
    { stuff: 'greens', paint: ['leaf', 'dry'], worn: 0.1, bone: 'stalk', patch: (p) => 1.5 - 1.3 * smooth((-p[2] - 0.5) / 0.5) + 0.5 * hilly(p[0] * 5, p[1] * 5, p[2] * 5), seam: (p) => { const u = -p[2] * 0.82 + (p[1] - 0.58) * 0.57, v = (p[1] - 0.58) * 0.82 + p[2] * 0.57; return Math.min(Math.abs(v), 0.012 + 0.06 * Math.abs(Math.sin((u - Math.abs(v)) * 11))) },
      line: { path: through([0.02, 0.56, 0], [0.03, 0.72, -0.24], [0, 0.92, -0.5], [-0.05, 1.08, -0.78], [-0.13, 1.16, -1.04]), r: (t) => 0.011 * Math.min(1, OAK(t) * 3 + 0.05), steps: 56, sides: 6, flat: (t): V3 => { const w = 0.27 * Math.max(0.03, OAK(t)); return [w * 0.3, w * (0.8 + 0.15 * t), w * (0.5 - 0.2 * t)] } } },
    // And on a twig of its own a small one that is still whole: it hangs out over his ear as a tassel does, and swings.
    { stuff: 'nut', paint: ['stalk', 'dark'], worn: 0, bone: 'stalk', line: { path: through([0, 0.56, 0.01], [0.01, 0.78, 0.2], [0.01, 0.9, 0.5], [0, 0.8, 0.78]), r: (t) => 0.036 - 0.012 * t, steps: 12, sides: 8 } },
    { stuff: 'nut', paint: ['cup', 'tip', 'dark'], worn: -1, bone: 'tassel', seam: (p) => (Math.acos(clamp((p[1] - 0.56) / 0.22, 0, 1)) / (Math.PI / 2)) * 5.5, lathe: { at: [0, 0, 0.78], axis: [0, 1, 0], sides: 36, rows: [[0.55, 0.15], [0.555, 0.2], [0.59, 0.222], [0.64, 0.215], [0.7, 0.175], [0.745, 0.11], [0.765, 0.05], [0.77, 0]] } },
    { stuff: 'nut', paint: ['nut', 'pale', 'dark'], worn: 0.8, bone: 'tassel', patch: (p) => 1 - (p[1] - 0.44) * 6, band: (p) => 1 - 1.4 * smooth((0.2 - p[1]) / 0.05), lathe: { at: [0, 0, 0.78], axis: [0, 1, 0], sides: 30, rows: [[0.14, 0], [0.145, 0.022], [0.175, 0.034], [0.2, 0.07], [0.25, 0.125], [0.32, 0.165], [0.4, 0.185], [0.5, 0.19], [0.58, 0.18]] } },
  ],
  // With another one on it its stalk lies down.
}, ({ hat, m, t }) => { const stalk = hinged(hat, [0, 0.48, 0], 2.4, m.under ? 1.05 : 0); return { bones: { stalk, tassel: at(stalk, [0, 0.32, 0.78], 0, clamp(-1.3 * (m.lean ?? 0), -0.7, 0.7) + 0.05 * Math.sin(t * 4.3), 0.03 * (m.speed ?? 0) + 0.06 * Math.sin(t * 6.1) * Math.min(1, (m.speed ?? 0) / 6)) } } }), { hollow: [[0, 0.48], [0.1, 0.47], [0.2, 0.44], [0.3, 0.37], [0.38, 0.26], [0.42, 0.13], [0.43, 0]], crown: domed(0.56, 0.4) })

/** A walnut: somebody small has gnawed it open from below and eaten it. It stands on its opening, its point up, and the seam of its two halves goes over it as the crest over a helmet.
 * Asked for like this (the lead's sheet, 2027-01-01): on the screen `#7A5230`, its furrows `#3E2716`, two thirds as wide as the helmet, 12 degrees over his left ear. Half a nut with its belly up, as wide as the helmet, had been a second
 * forehead, and a bun from afar. */
/** Its furrows run down from its point and wander so much that they break up: 1 on a ridge between two of them, -1 at the ground of one; flat at the point, at its seam and where it stands. Nine broad ones in a row had been strands, and from
 * afar the nut was his hair (a stranger before a picture 320 points wide, 2027-01-01). */
const wrinkled = ([x, y, z]: V3): number => Math.sin(Math.atan2(z, x) * 13 + 7 * hilly(x * 3.3, y * 3.4, z * 3.3, 8) + 3 * Math.sin(y * 9)) * smooth((y - 0.07) / 0.1) * smooth((0.93 - y) / 0.25) * smooth((Math.abs(z) - 0.1) / 0.06)
/** How high up the shell is bare: there somebody has scraped it off with his teeth, bite by bite. */
const scraped = (a: number): number => 0.045 + 0.05 * Math.abs(Math.sin(a * 4.5 + 0.6)) + 0.015 * Math.sin(a * 3 + 1)
const shellOf = (p: V3): V3 => {
  const [x, y, z] = p, a = Math.atan2(z, x), up = smooth(y / 0.12) * smooth((0.97 - y) / 0.25), crest = bump(Math.sin(a), 0.11) * (0.5 + 0.5 * smooth(y / 0.5)), groove = bump(Math.abs(Math.sin(a)) - 0.24, 0.09), k = 1 + 0.1 * crest - 0.06 * groove + 0.11 * Math.max(-0.6, hilly(x * 5.2, y * 3.8, z * 5.2, 3)) * up + 0.034 * wrinkled(p) - 0.03 * (1 - smooth((y - scraped(a)) / 0.05))
  // Where the teeth have been.
  const gnawed = (1 - smooth(y / 0.16)) * (0.045 * Math.abs(Math.sin(a * 4.5 + 0.6)) + 0.03 * Math.abs(Math.sin(a * 7 + 2)))
  return [x * k * 1.02, y + gnawed, z * 0.95 * k]
}
export const walnut: Hat = { ...fits(hat('walnut', 0.9, 0.64, 0.05, {
  reach: 0.95, cell: 0.042, paints: { shell: 0x744b27, bare: 0xbd9460, dark: 0x2e1a0e, inside: 0xb98f5c, wall: 0x3d2513 },
  skins: [
    { stuff: 'nut', paint: ['shell', 'bare', 'dark'], worn: -2, warp: shellOf, patch: (p) => (p[1] - scraped(Math.atan2(p[2], p[0]))) / 0.03 + 0.5, seam: (p) => (p[1] > 0.02 ? Math.abs(p[2]) : 9), band: (p) => 1 - 1.1 * smooth((-0.25 - wrinkled(p)) / 0.6),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 108, rows: [[0.02, 0.4], [0, 0.42], [0.004, 0.452], [0.04, 0.475], [0.1, 0.492], [0.18, 0.504], [0.27, 0.506], [0.36, 0.496], [0.45, 0.474], [0.54, 0.44], [0.62, 0.395], [0.69, 0.342], [0.75, 0.282], [0.8, 0.216], [0.84, 0.15], [0.875, 0.092], [0.91, 0.05], [0.945, 0.026], [0.96, 0]] } },
    { stuff: 'nut', paint: ['inside', 'wall'], worn: 0.2, patch: (p) => 1.05 - 2.6 * p[1] + 0.5 * hilly(p[0] * 7, p[1] * 7, p[2] * 7), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0.7, 0], [0.66, 0.13], [0.56, 0.25], [0.42, 0.33], [0.25, 0.355], [0.1, 0.37], [0.02, 0.4]] } },
  ],
}), { hollow: [[0, 0.4], [0.2, 0.43], [0.4, 0.41], [0.55, 0.35], [0.68, 0.24], [0.78, 0]], crown: [[0, 0.03], [0.08, 0.16], [0.17, 0.3], [0.3, 0.42], [0.5, 0.5], [0.86, 0.5]] }), cocks: -12 }

/** A small fly agaric, pulled out with a bit of the wood it stood in. It is his parasol; when he lands it smokes (alp/hats/live.ts). Short and thick, as a young one is, and its warts lie flat on it: on a long thin stem, with an edge of
 * warts, it had been a tree (a stranger before eighteen black shapes, 2027-01-01). */
export const CAP = 0.66
const BROAD = 0.72, DOME = 0.5
/** Its warts: once a white skin that lay over all of it, torn into pieces as it grew. */
const warts = Array.from({ length: 34 }, (_, i) => { const u = (i + 0.4) / 34, r = BROAD * 0.985 * Math.sqrt(u) ** 0.86, a = i * 2.39996 + 0.5 * dice(i); return { a, r, k: (0.066 - 0.028 * u) * (0.65 + 0.7 * dice(i + 50)), gone: dice(i + 9) < 0.14 } }).filter((w) => !w.gone)
/** It is a young one: half a ball, and from below, where one mostly sees it from, there is red round the gills. */
const capHigh = (r: number): number => CAP - 0.02 + DOME * Math.max(0, 1 - (r / (BROAD * 1.012)) ** 2.5) ** 0.52
const capped = ([x, y, z]: V3): V3 => { const a = Math.atan2(z, x), r = Math.hypot(x, z), e = smooth((r - 0.35) / 0.4); return [x * (1 + 0.025 * e * Math.sin(a * 3 + 1)), y + 0.028 * e * Math.sin(a * 2 + 0.4) + 0.012 * e * Math.sin(a * 5), z * (1 + 0.025 * e * Math.sin(a * 3 + 1))] }
const leant = ([x, y, z]: V3): V3 => [x + 0.05 * Math.sin(y * 2.6), y, z - 0.03 * Math.sin(y * 3)]
export const agaric = fits(hat('agaric', CAP + 0.47, 0.4, 0.55, {
  // (It lies right beside the way into the wood: in its coarsest net, which keeps a third of all sides, its warts had four corners there.)
  bends: [0.12, 0.85], reach: 1.3, cell: 0.05, easy: 0.15, paints: { red: 0xb81a10, orange: 0xdc5a1a, white: 0xf3eddb, cream: 0xe8dcbd, flesh: 0xf1e8d2, earth: 0x4b3a28, moss: 0x6d8c33 },
  skins: [
    { stuff: 'mushroom', paint: ['red', 'orange'], worn: 0, warp: capped, patch: (p) => 1.25 - 1.1 * smooth((CAP + 0.12 - p[1]) / 0.2) * (0.8 + 0.5 * hilly(p[0] * 4, 0, p[2] * 4)),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 64, rows: [[CAP - 0.085, BROAD * 0.93], [CAP - 0.082, BROAD * 0.97], [CAP - 0.05, BROAD], ...[1, 0.985, 0.95, 0.89, 0.8, 0.68, 0.54, 0.39, 0.23, 0.1, 0].map((r) => [capHigh(r * BROAD), r * BROAD] as const)] } },
    // Below: gills, white, and round the edge what is left of the skin hangs down in teeth.
    { stuff: 'mushroom', paint: 'white', worn: -1, warp: capped, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[CAP + 0.07, 0.09], [CAP + 0.03, 0.2], [CAP - 0.015, 0.36], [CAP - 0.04, 0.5], [CAP - 0.05, 0.6], [CAP - 0.08, BROAD * 0.935]] } },
    { stuff: 'mushroom', paint: 'white', worn: 1, near: 1, warp: ([x, y, z]) => capped([x, y - 0.03 * smooth((CAP - 0.08 - y) / 0.01) * (1.1 + 1.5 * hilly(Math.cos(Math.atan2(z, x)) * 5.5, 0, Math.sin(Math.atan2(z, x)) * 5.5, 9) + 0.5 * hilly(Math.cos(Math.atan2(z, x)) * 14, 0, Math.sin(Math.atan2(z, x)) * 14, 3)), z]), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 96, rows: [[CAP - 0.092, BROAD * 0.965], [CAP - 0.076, BROAD * 0.995], [CAP - 0.05, BROAD * 1.022], [CAP - 0.035, BROAD * 1.012]] } },
    ...each(warts, ({ a, r, k }, i) => {
      const y = capHigh(r), e = 0.01, slope = (capHigh(r + e) - capHigh(Math.max(0, r - e))) / (2 * e)
      return { stuff: 'mushroom', paint: i % 3 ? 'white' : 'cream', worn: 1, warp: ([x, yy, z]: V3): V3 => { const n = 1 + 0.26 * hilly(x * 15, yy * 15, z * 15, i), c = spot(a, r, y); return capped([c[0] + (x - c[0]) * n, yy, c[2] + (z - c[2]) * n]) }, lathe: { at: spot(a, r, y), axis: outward(a, 1 / Math.max(0.12, -slope)), sides: 20, rows: [[-0.012, k * 1.08], [k * 0.12, k * 1.04], [k * 0.22, k * 0.9], [k * 0.29, k * 0.66], [k * 0.33, k * 0.38], [k * 0.34, 0]] } } as const
    }),
    // The stem: white, scaly below, with a ring like a skirt, and thick where it came out of the ground.
    { stuff: 'mushroom', paint: ['white', 'cream'], worn: 1, warp: leant, patch: (p) => 0.4 + p[1], seam: () => 9, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 30, rows: [[0, 0], [0, 0.16], [0.015, 0.22], [0.05, 0.262], [0.09, 0.274], [0.13, 0.264], [0.155, 0.248], [0.17, 0.246], [0.185, 0.238], [0.2, 0.222], [0.215, 0.218], [0.23, 0.208], [0.27, 0.19], [0.36, 0.175], [0.46, 0.165], [CAP - 0.08, 0.158], [CAP + 0.1, 0.16]] } },
    { stuff: 'mushroom', paint: 'white', worn: 0.6, warp: ([x, y, z]) => { const a = Math.atan2(z, x), f = smooth((Math.hypot(x, z) - 0.17) / 0.12); return leant([x * (1 + 0.1 * f * Math.sin(a * 9)), y + 0.02 * f * Math.sin(a * 9 + 1.5) - 0.02 * f * Math.sin(a * 2), z * (1 + 0.1 * f * Math.sin(a * 9))]) }, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 54, rows: [[CAP - 0.12, 0.155], [CAP - 0.135, 0.19], [CAP - 0.17, 0.25], [CAP - 0.23, 0.305], [CAP - 0.24, 0.31], [CAP - 0.23, 0.295], [CAP - 0.18, 0.23], [CAP - 0.15, 0.16]] } },
    ...each(Array.from({ length: 16 }, (_, i) => i), (i) => ({ stuff: 'mushroom', paint: 'earth', worn: 1, near: 1, lathe: { at: spot(i * 2.4, 0.19 + 0.09 * dice(i), 0.03 + 0.05 * dice(i + 5)), axis: outward(i * 2.4, 0.6), sides: 6, rows: [[-0.02, 0.03], [0.012, 0.032 * (0.7 + dice(i + 2))], [0.03, 0]] } } as const)),
    ...each(Array.from({ length: 11 }, (_, i) => i), (i) => { const a = i * 1.9 + 0.5; return { stuff: 'greens', paint: ['moss'], worn: 0.1, near: 1, line: blade([spot(a, 0.21, 0.03), spot(a, 0.28, 0.08), spot(a + 0.2, 0.33 + 0.05 * dice(i), 0.13 + 0.06 * dice(i + 4))], a, 0.016, leafy, 0.004, 4, 4) } as const }),
  ],
}), { crown: domed(0.74, 0.4) })

/** A chestnut in its husk: that has burst into four, and the chestnut looks out on top, brown and bare, as an egg out of its cup. Nothing sits still on it. Shut but for a gap it had been a sea urchin (a stranger before eighteen black
 * shapes, 2027-01-01). */
const BALL: V3 = [0, 0.49, 0], GREAT = 0.46, UPTO = 2.02
/** How far up the husk still goes at that angle, from its foot, in radians: in four points, no two alike. */
const edged = (a: number): number => UPTO - 0.78 * (0.5 - 0.5 * Math.cos(a * 4 + 0.5)) ** 0.8 - 0.16 * (0.5 + 0.5 * Math.sin(a * 2 + 1))
/** `p` on the ball as if the husk went up to UPTO everywhere: where it is then, and how far its points have bent outwards. */
const split = ([x, y, z]: V3): V3 => {
  const r = Math.hypot(x, y - BALL[1], z), a = Math.atan2(z, x), up = Math.acos(clamp(-(y - BALL[1]) / r, -1, 1)) * (edged(a) / UPTO), bends = smooth((up - 1.1) / 0.9), k = r * Math.sin(up) + 0.3 * bends * bends + 0.012 * hilly(x * 6, y * 6, z * 6)
  return [k * Math.cos(a), BALL[1] - r * Math.cos(up) - 0.03 * bends, k * Math.sin(a)]
}
const ballAt = (up: number, a: number, r: number): V3 => [r * Math.sin(up) * Math.cos(a), BALL[1] - r * Math.cos(up), r * Math.sin(up) * Math.sin(a)]
const rowsOf = (r: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * UPTO; return [-Math.cos(a) * r, Math.sin(a) * r] })
const quills = Array.from({ length: 330 }, (_, i) => ({ up: Math.acos(1 - (1 - Math.cos(UPTO)) * ((i + 0.5) / 330)), a: i * 2.39996, i })).filter(({ up }) => up > 0.5)
export const husk = fits(hat('husk', 1.06, 0.7, 0.35, {
  reach: 1.3, cell: 0.05, paints: { green: 0x8ea33a, lime: 0xbcc659, brown: 0x93682f, felt: 0xefe3c2, nut: 0x6e2c10, dark: 0x35130a, pale: 0xd9b98a },
  skins: [
    { stuff: 'greens', paint: ['green', 'brown'], worn: 0.9, warp: split, patch: (p) => 0.75 + 0.7 * hilly(p[0] * 4, p[1] * 4, p[2] * 4, 4), lathe: { at: BALL, axis: [0, 1, 0], sides: 56, every: 8, rows: rowsOf(GREAT, 14) } },
    // Its lining is white and soft, and shows at the edges.
    { stuff: 'felted', paint: 'felt', worn: 0, warp: split, lathe: { at: BALL, axis: [0, 1, 0], sides: 56, every: 8, rows: rowsOf(GREAT - 0.05, 12).reverse() } },
    { stuff: 'felted', paint: 'felt', worn: 0, line: { path: (t: number): V3 => split(ballAt(UPTO, t * tau, GREAT - 0.025)), r: 0.031, steps: 72, sides: 7, closed: true } },
    // The chestnut: smooth, its point up with a tuft on it, and paler towards that.
    { stuff: 'nut', paint: ['nut', 'pale', 'dark'], worn: 1, soft: 0.14, patch: (p) => 1 + (0.95 - p[1]) * 5, band: (p) => 1.15 - 1.5 * smooth((p[1] - 0.94) / 0.12), lumps: [{ at: [0, 0.62, 0], r: [0.43, 0.36, 0.41] }, { at: [0, 0.94, 0], to: [0.01, 1.07, 0], r: 0.09, thin: 0.02 }] },
    ...each([0, 1, 2, 3, 4], (i) => ({ stuff: 'greens', paint: 'brown', worn: 1, near: 1, line: { path: (t: number): V3 => [0.01 + 0.05 * t * Math.cos(i * 1.3), 1.05 + 0.07 * t, 0.05 * t * Math.sin(i * 1.3)], r: (t: number) => 0.008 - 0.006 * t, steps: 2, sides: 4 } } as const)),
    // Spines, in tufts, each its own way.
    ...each(quills, ({ up, a, i }) => {
      const p = split(ballAt(up, a, GREAT)), q0 = split(ballAt(up, a, GREAT + 0.1)), l = (0.15 + 0.12 * dice(i)) * (up < 0.8 ? 0.5 : 1), w = unit([q0[0] - p[0], q0[1] - p[1], q0[2] - p[2]]), q: V3 = [w[0] + 0.7 * (dice(i + 3) - 0.5), w[1] + 0.7 * (dice(i + 5) - 0.5), w[2] + 0.7 * (dice(i + 7) - 0.5)]
      return { stuff: 'greens', paint: ['lime', 'brown'], worn: 0.6, patch: (c: V3) => 1.6 - 5 * Math.max(0, Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]) - 0.05) * dice(i + 21), line: { path: (t: number): V3 => [p[0] + q[0] * l * t, p[1] + q[1] * l * t - 0.02 * t * t, p[2] + q[2] * l * t], r: (t: number) => 0.016 * (1 - t) + 0.0015, steps: 2, sides: 4 } } as const
    }),
  ],
}), { hollow: [[0, 0.5], [0.05, 0.4], [0.09, 0.2]], crown: [[0, 0.02], [0.1, 0.1], [0.2, 0.26], [0.4, 0.38], [0.6, 0.62]] })

/** The cone of a mountain pine. In the sun it opens, scale by scale, and in the wet it shuts (alp/hats/live.ts): what is far out on a scale is held by a second bone that is wider than the first. */
const SCALES = 46
export const pinecone = fits(hat('pinecone', 1.04, 0.64, 0.1, {
  reach: 1.1, cell: 0.05, paints: { wood: 0x6d4527, honey: 0xb07b45, dark: 0x3a2416 }, bones: { wide: [0, 0, 0] },
  skins: [
    { stuff: 'scale', paint: 'dark', worn: -1, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 16, rows: [[0, 0], [0, 0.17], [0.05, 0.2], [0.3, 0.2], [0.6, 0.14], [0.85, 0.07], [1.02, 0]] } },
    { stuff: 'cork', paint: 'honey', worn: 0, near: 1, lathe: { at: [0.02, 0, 0], axis: [0, 1, 0], sides: 9, rows: [[-0.004, 0], [-0.004, 0.07], [0.04, 0.09]] } },
    ...each(Array.from({ length: SCALES }, (_, i) => i), (i) => {
      const u = (i + 0.5) / SCALES, a = i * 2.39996, y = 0.05 + 0.95 * u ** 0.95, core = lerp(0.17, 0.03, u ** 1.4), long = 0.36 * Math.sin(Math.PI * clamp(0.2 + 0.7 * u)) * (0.94 + 0.12 * dice(i)), steep = lerp(0.35, 1.15, u) - (u < 0.12 ? 0.5 : 0), c = Math.cos(steep), s = Math.sin(steep)
      const way = (t: number): V3 => { const r = core + long * c * t, h = y + long * s * t + 0.035 * t * t; return [r * Math.cos(a), h, r * Math.sin(a)] }, wide = (0.168 - 0.098 * u) * (0.95 + 0.15 * dice(i + 7))
      // Its width goes round the cone, its thickness out of its own way.
      const over: V3 = [-Math.cos(a) * s, c, -Math.sin(a) * s], broad = (t: number): number => wide * (0.42 + 0.58 * smooth(t / 0.6)) * Math.sqrt(Math.max(0.02, 1 - smooth((t - 0.74) / 0.3) ** 2)), thick = (t: number): number => (0.014 + 0.05 * smooth((t - 0.5) / 0.3) * (1 - 0.8 * smooth((t - 0.86) / 0.14))) * (1.1 - 0.5 * u)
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

