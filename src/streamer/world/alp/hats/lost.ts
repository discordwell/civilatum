import type { Frame } from '../../types'
import { each, edge, hat } from '../../hats/millinery'
import { at, bump, clamp, dice, fits, hilly, lerp, smooth, tau, through, type V3 } from './make'

// What people have lost up here.

/** The cork of a bottle that somebody opened on the bench, and drew himself a beard with: one end of it is burnt. True size: 25 mm across, 43 long. */
const squeezed = ([x, y, z]: V3): V3 => { const k = 1 - 0.05 * bump(y - 0.42, 0.3) + 0.012 * Math.sin(Math.atan2(z, x) * 3 + y * 4); return [x * k + 0.05 * y * y, y, z * k] }
export const cork = fits(hat('cork', 1.12, 0.3, 0.35, {
  reach: 0.9, paints: { cork: 0xc79a6b, ring: 0x7d2338 },
  skins: [{
    stuff: 'cork', paint: ['cork', 'ring'], warp: squeezed, worn: (p) => smooth((p[1] - 0.86) / 0.3),
    // Where the wine stood.
    patch: (p) => 0.35 + 14 * (p[1] - 0.05 - 0.02 * Math.sin(Math.atan2(p[2], p[0]) * 5)),
    lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0, 0], [0, 0.29], [0.02, 0.318], [0.07, 0.324], [0.2, 0.324], [0.42, 0.324], [0.65, 0.324], [0.86, 0.324], [1, 0.322], [1.06, 0.318], [1.1, 0.3], ...edge(1.12, 0.27), [1.12, 0]] },
  }],
}), { crown: [[0, 0.27], [0.05, 0.32], [1, 0.33]] })

/** A thimble, silver, older than whoever lost it: worn smooth on the side where she pushed, black in its dimples, and dented where a cow has stood. */
const dented = ([x, y, z]: V3): V3 => { const d = bump(Math.atan2(z, x) - 2.1, 0.5) * bump(y - 0.42, 0.16) * 0.045, k = 1 - d / Math.max(0.05, Math.hypot(x, z)); return [x * k, y, z * k * (1 + 0.02)] }
export const thimble = fits(hat('thimble', 0.86, 1.1, 0, {
  reach: 0.85, cell: 0.05, easy: 1, paints: { silver: 0xd9d8d4, dark: 0x55504a },
  skins: [
    // Smooth, a chased band, dimples all the way up and over its top.
    { stuff: 'silver', paint: 'silver', warp: dented, worn: (p) => 0.42 - 0.3 * smooth((p[0] + 0.1) / 0.4) + 0.3 * bump(p[1] - 0.17, 0.05), band: (p) => 1 - smooth((p[1] - 0.265) / 0.02), seam: (p) => Math.min(Math.abs(p[1] - 0.115), Math.abs(p[1] - 0.245), Math.abs(p[1] - 0.18 - 0.035 * Math.sin(Math.atan2(p[2], p[0]) * 14)) + 0.004),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0.012, 0.395], [0, 0.412], [0.004, 0.432], [0.026, 0.444], [0.052, 0.438], [0.068, 0.418], [0.09, 0.408], [0.13, 0.405], [0.2, 0.398], [0.27, 0.392], [0.36, 0.382], [0.48, 0.368], [0.6, 0.352], [0.7, 0.335], [0.77, 0.312], [0.82, 0.268], [0.847, 0.2], [0.858, 0.11], [0.86, 0]] } },
    { stuff: 'silver', paint: 'dark', warp: dented, worn: 0.85, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 36, rows: [[0.83, 0], [0.82, 0.18], [0.74, 0.3], [0.5, 0.35], [0.2, 0.38], [0.012, 0.396]] } },
  ],
}), { hollow: [[0, 0.39], [0.2, 0.375], [0.5, 0.345], [0.74, 0.295], [0.81, 0.18], [0.83, 0]], crown: [[0, 0.1], [0.02, 0.2], [0.09, 0.31], [0.3, 0.36], [0.8, 0.41]] })

/** A bell for a calf, brass, cast a little crooked. What is left of its strap still goes through the eye. Its clapper hangs loose, and it says of every bend how it was taken (alp/hats/live.ts). */
const cast = ([x, y, z]: V3): V3 => { const k = 1 + 0.02 * hilly(x * 3, y * 3, z * 3, 5); return [x * k + 0.02 * y, y, z * 0.8 * k] }
export const cowbell = fits(hat('cowbell', 1.0, 1.7, 0, {
  reach: 1.2, cell: 0.05, easy: 1, paints: { brass: 0xc99a3e, inside: 0x7a5a26, iron: 0x3b3531, strap: 0x5a3420, red: 0x9c2a24, white: 0xe8dfca, steel: 0x8d8a84 }, bones: { clapper: [0, 0.6, 0] },
  skins: [
    { stuff: 'brass', paint: 'brass', warp: cast, worn: (p) => 0.36 - 0.42 * bump(p[1] - 0.05, 0.05) + 0.25 * bump(p[1] - 0.7, 0.08), seam: (p) => Math.min(Math.abs(p[1] - 0.2), Math.abs(p[1] - 0.26), Math.abs(p[1] - 0.6)),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.01, 0.515], [0, 0.545], [0.006, 0.575], [0.04, 0.582], [0.085, 0.56], [0.14, 0.532], [0.22, 0.505], [0.32, 0.478], [0.43, 0.452], [0.54, 0.424], [0.62, 0.39], [0.68, 0.335], [0.72, 0.25], [0.738, 0.15], [0.742, 0]] } },
    { stuff: 'brass', paint: 'inside', warp: cast, worn: 0.8, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0.69, 0], [0.68, 0.2], [0.62, 0.32], [0.5, 0.39], [0.3, 0.445], [0.12, 0.495], [0.01, 0.518]] } },
    // Its eye, and the strap: cracked leather with a red edge, torn off on one side.
    { stuff: 'brass', paint: 'brass', worn: 0.15, line: { path: through([0, 0.7, -0.15], [0, 0.85, -0.165], [0, 0.955, -0.09], [0, 0.97, 0], [0, 0.955, 0.09], [0, 0.85, 0.165], [0, 0.7, 0.15]), r: 0.044, steps: 22, sides: 10 } },
    ...each([[0, 'strap', 0.115, 0.02], [0.006, 'red', 0.1, 0.022]] as const, ([up, paint, wide, thick]) => ({ stuff: 'leather', paint, worn: paint === 'strap' ? 0.5 : 0.35, line: { path: (t: number): V3 => { const q = through([-0.52, 0.66, 0.01], [-0.36, 0.735, 0], [-0.17, 0.79, 0], [0, 0.87, 0], [0.16, 0.8, 0], [0.31, 0.745, 0.01], [0.42, 0.665, 0.02])(t); return [q[0], q[1] + up, q[2]] }, r: thick, steps: 22, sides: 8, flat: (t: number): V3 => [0, 0, wide * (1 - (paint === 'red' ? 0.55 : 0)) * (1 + 0.05 * Math.sin(t * 30))] } } as const)),
    ...each([-0.42, -0.3, 0.28], (x) => ({ stuff: 'brass', paint: 'brass', worn: 0.1, near: 1, bead: { at: [x, 0.735 - 0.35 * Math.max(0, Math.abs(x) - 0.3), 0.005], r: [0.03, 0.02, 0.03], out: [0, 1, 0] } } as const)),
    ...each([0, 1, 2, 3], (i) => ({ stuff: 'yarn', paint: 'white', near: 1, line: { path: through([-0.52, 0.665, -0.07 + i * 0.045], [-0.58, 0.63 - 0.02 * dice(i), -0.08 + i * 0.05], [-0.62 - 0.05 * dice(i + 3), 0.57, -0.09 + i * 0.06]), r: 0.007, steps: 5, sides: 5 } } as const)),
    { stuff: 'iron', paint: 'iron', worn: 0.35, bone: 'clapper', line: { path: through([0, 0.68, 0], [0, 0.4, 0], [0, 0.16, 0]), r: (t) => 0.024 + 0.006 * t, steps: 6, sides: 8 } },
    { stuff: 'iron', paint: 'iron', worn: 0.6, bone: 'clapper', bead: { at: [0, 0.1, 0], r: [0.085, 0.1, 0.085], out: [0, -1, 0] } },
  ],
}, ({ hat, t, m }) => ({ bones: { clapper: at(hat, [0, 0.62, 0], 0, clamp((m.own ?? 0) * 0.55, -0.6, 0.6), 0.02 * (m.speed ?? 0) * Math.sin(t * 7)) } })), {
  hollow: [[0, 0.45], [0.2, 0.41], [0.4, 0.36], [0.55, 0.3], [0.65, 0.18], [0.69, 0]], crown: [[0, 0.06], [0.1, 0.16], [0.26, 0.2], [0.28, 0.34], [0.5, 0.42]],
})

/** The finest of all: the hat of a doll. Green loden, pressed over somebody's thumb, a cord of two wools, a feather of a jay in it, and one place where the moths have been and somebody has darned it in red. A child has cried for it for a whole evening. */
const brimmed = ([x, y, z]: V3): V3 => { const a = Math.atan2(z, x), r = Math.hypot(x, z), o = smooth((r - 0.62) / 0.42); return [x * 1.06, y + o * (0.2 * smooth((-x + 0.15) / 0.9) + 0.13 * (z / 1.02) ** 2 - 0.085 * smooth((x - 0.25) / 0.7)) + 0.014 * o * Math.sin(a * 5 + 1), z * 0.93] }
const thumbed = ([x, y, z]: V3): V3 => {
  const up = smooth((y - 0.45) / 0.34), front = smooth((x + 0.02) / 0.5)
  // One long dent along the top, and in front two fingers have taken hold of it.
  return [x * (1.06 - 0.03 * up), y + 0.05 * (z / 0.6) ** 2 * (1 - smooth(y / 0.2)) - 0.17 * up * bump(z, 0.13) * (1 - 0.65 * smooth((Math.abs(x) - 0.22) / 0.3)) + 0.03 * up * front, z * 0.93 * (1 - 0.34 * up * front * smooth((y - 0.4) / 0.3)) + 0.004 * Math.sin(x * 9)]
}
/** The feather: along its shaft from the cord up and back, so far. */
const SHAFT = through([-0.02, 0.24, 0.6], [-0.1, 0.44, 0.665], [-0.24, 0.72, 0.7], [-0.44, 1.0, 0.68], [-0.7, 1.22, 0.6])
const VANE: V3 = [0.86, 0.5, 0.06]
const along = (p: V3): number => clamp((0.24 * 0 + (p[1] - 0.24) * 0.74 + (-0.02 - p[0]) * 0.67) / 1.19)
const vane = (side: 1 | -1) => ({
  stuff: 'hatfeather', paint: side > 0 ? ['blue', 'black', 'white'] as const : ['slate', 'black'] as const, worn: 0, bone: 'feather',
  // Bars, blue and black, close as on a ruler, and each ends in white: only the jay has that, and only on the side that shows.
  patch: (p: V3) => (side > 0 ? 0.5 + 2.6 * Math.sin(along(p) * 74) : 0.9 - 0.9 * along(p)), band: (p: V3) => (side > 0 ? 1.1 - 1.3 * smooth(Math.sin(along(p) * 74 + 1.2) * 2 - 1.2) : 9),
  line: { path: (t: number): V3 => { const q = SHAFT(0.1 + 0.9 * t), w = side * 0.5 * (side > 0 ? 0.2 : 0.17) * plumed(t); return [q[0] + VANE[0] * w, q[1] + VANE[1] * w, q[2] + VANE[2] * w - 0.02 * side * plumed(t)] }, r: 0.005, steps: 30, sides: 4, flat: (t: number): V3 => { const w = 0.5 * (side > 0 ? 0.2 : 0.17) * plumed(t); return [VANE[0] * w, VANE[1] * w, VANE[2] * w - 0.02 * side] } },
} as const)
const plumed = (t: number): number => Math.max(0.02, smooth(t / 0.16) * Math.sqrt(Math.max(0, 1 - smooth((t - 0.6) / 0.4) ** 1.5)) * (1 - 0.3 * bump(t - 0.47, 0.02)))
const CORD = (turn: number) => (t: number): V3 => { const a = t * tau, b = t * tau * 27 + turn, r = 0.628 + 0.026 * Math.cos(b); return thumbed([r * Math.cos(a), 0.175 + 0.026 * Math.sin(b), r * Math.sin(a)]) }
export const felt = fits(hat('felt', 0.8, 0.55, 0.85, {
  bends: [0.16, 0.8], reach: 1.55, cell: 0.05, paints: { loden: 0x5f6b43, under: 0x4c5637, thread: 0xb79a5c, ochre: 0xc79a3e, dark: 0x3d4a2e, red: 0xa93226, blue: 0x3f86cf, black: 0x14161c, white: 0xf2f0e8, slate: 0x43474f }, bones: { feather: [-0.02, 0.24, 0.6] },
  skins: [
    { stuff: 'felted', paint: ['under', 'dark', 'thread'], worn: 0.05, warp: brimmed, stiff: true, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 72, rows: [[0.03, 0], [0.02, 0.45], [0, 0.6], [0, 0.75], [0.006, 0.9], [0.018, 1]] } },
    { stuff: 'felted', paint: ['loden', 'dark', 'thread'], worn: (p) => 0.55 * bump(Math.hypot(p[0], p[2]) - 1.01, 0.05), warp: brimmed, stiff: true, seam: (p) => Math.hypot(p[0], p[2]) - 0.945, patch: (p) => 0.75 + 0.5 * hilly(p[0] * 3, p[1] * 3, p[2] * 3, 2), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 72, rows: [[0.018, 1], [0.032, 1.018], [0.05, 1.012], [0.058, 0.97], [0.056, 0.85], [0.056, 0.72], [0.066, 0.62]] } },
    { stuff: 'felted', paint: ['loden', 'dark', 'thread'], worn: (p) => 0.62 * bump(p[1] - 0.76, 0.05), warp: thumbed, patch: (p) => 0.7 + 0.55 * hilly(p[0] * 3, p[1] * 3, p[2] * 3), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 64, rows: [[0.04, 0.66], [0.07, 0.625], [0.12, 0.612], [0.2, 0.606], [0.3, 0.592], [0.42, 0.565], [0.54, 0.528], [0.64, 0.485], [0.72, 0.425], [0.77, 0.345], [0.795, 0.25], [0.803, 0.15], [0.8, 0.07], [0.8, 0]] } },
    ...each([[0, 'ochre'], [Math.PI, 'dark']] as const, ([turn, paint]) => ({ stuff: 'yarn', paint, line: { path: CORD(turn), r: 0.027, steps: 210, sides: 6, closed: true } } as const)),
    // The knot of the cord, and its two ends with tassels.
    ...each([0, 1, 2], (i) => ({ stuff: 'yarn', paint: i === 1 ? 'dark' : 'ochre', wound: true, gauge: 0.02, cell: 0.7, lumps: [{ at: [0.03 + 0.045 * (i - 1), 0.19 + 0.02 * (i % 2), 0.6 + 0.012 * i], r: [0.05, 0.062, 0.045] }] } as const)),
    ...each([0, 1] as const, (i) => ({ stuff: 'yarn', paint: i ? 'dark' : 'ochre', line: { path: through([0.05 + 0.03 * i, 0.17, 0.62], [0.12 + 0.05 * i, 0.12, 0.69], [0.2 + 0.07 * i, 0.12, 0.78], [0.25 + 0.1 * i, 0.125, 0.88 + 0.02 * i]), r: (t: number) => 0.02 + 0.014 * smooth((t - 0.75) / 0.15), steps: 10, sides: 6 } } as const)),
    vane(1), vane(-1),
    { stuff: 'hatfeather', paint: ['white', 'slate'], worn: 1, bone: 'feather', patch: (p) => 1.3 - 1.1 * along(p), line: { path: SHAFT, r: (t) => 0.015 - 0.012 * t, steps: 16, sides: 6 } },
    // Its foot is down, as every feather's.
    ...each(Array.from({ length: 12 }, (_, i) => i), (i) => { const q = SHAFT(0.05 + 0.012 * i), k = i % 2 ? 1 : -1, l = 0.11 + 0.05 * dice(i); return { stuff: 'fluff', paint: 'white', near: 1, bone: 'feather', line: { path: through(q, [q[0] + k * VANE[0] * l * 0.5, q[1] + 0.05, q[2] + 0.04 * (dice(i + 5) - 0.3)], [q[0] + k * VANE[0] * l, q[1] + 0.02 + 0.07 * dice(i + 9), q[2] + 0.08 * (dice(i + 2) - 0.3)]), r: (t: number) => 0.009 * (1 - 0.8 * t), steps: 4, sides: 4 } } as const }),
    // Darned: five threads one way and four the other.
    ...each([0, 1, 2, 3, 4, 5, 6, 7, 8], (i) => { const u = i < 5, k = (u ? i - 2 : i - 6.5) * 0.026, o = (s: number): V3 => { const a = 1.02 + (u ? k : s) / 0.6, y = 0.42 + (u ? s : k); return thumbed([0.572 * Math.cos(a), y, 0.572 * Math.sin(a)]) }; return { stuff: 'yarn', paint: 'red', near: 1, line: { path: through(o(-0.075 + 0.012 * dice(i)), o(-0.02), o(0.03), o(0.075 - 0.014 * dice(i + 3))), r: 0.0095, steps: 7, sides: 5 } } as const }),
  ],
}, ({ hat, t, m }) => ({ bones: { feather: at(hat, [-0.02, 0.24, 0.6], 0, -0.25 * (m.lean ?? 0) + 0.03 * Math.sin(t * 3.1) + 0.012 * (m.speed ?? 0) * Math.sin(t * 17), 0.014 * (m.speed ?? 0) + 0.02 * Math.sin(t * 2.3) - 0.3 * (m.lands ?? 0)) } })), {
  hollow: [[0, 0.6], [0.02, 0.56], [0.1, 0.5]], crown: [[0, 0.12], [0.04, 0.32], [0.14, 0.46], [0.4, 0.57], [0.7, 0.62]],
})

/** The house of a snail, yellow, with five bands, as they sit in every hedge. It is empty. Or not (alp/hats/live.ts). */
const TURNS = 4.6, coil = (t: number): { o: V3; r: number; a: number } => { const k = Math.exp(2.45 * (t - 1)), a = t * TURNS * tau + 0.55 - TURNS * tau, R = 0.335 * k, r = 0.262 * k * (1 + 0.1 * smooth((t - 0.965) / 0.035)); return { o: [R * Math.cos(a), 0.84 - 0.58 * k ** 0.95 - 0.02 * smooth((t - 0.9) / 0.1), R * Math.sin(a)], r, a } }
/** Which way round the tube a point of its skin lies, from outside up: whose turn it belongs to is the one it is nearest to. A frame that goes along the coil twists by four radians on its way down, so W does not know. */
const roundTube = (p: V3): number => {
  const a = Math.atan2(p[2], p[0]), R = Math.hypot(p[0], p[2])
  let best = 9, way = 0
  for (let n = -1; n <= TURNS + 1; n++) { const t = 1 + (a - 0.55 - n * tau) / (TURNS * tau); if (t < -0.02 || t > 1.02) continue; const { o, r } = coil(clamp(t)), u = R - Math.hypot(o[0], o[2]), v = p[1] - o[1], off = Math.abs(Math.hypot(u, v) - r); if (off < best) [best, way] = [off, Math.atan2(v, u)] }
  return way
}
/** A bone that is not there. */
const gone: Frame = { o: [0, 0, 0], x: [0, 0, 0], y: [0, 0, 0], z: [0, 0, 0] }
const MOUTH = coil(1), OUT: V3 = [-Math.sin(MOUTH.a), 0.02, Math.cos(MOUTH.a)]
export const snail = fits(hat('snail', 0.88, 0.45, 0.05, {
  reach: 1.2, cell: 0.05, easy: 1, paints: { yellow: 0xe0b83e, pale: 0xf0dfa6, band: 0x43210f, lip: 0x4a2716, skin: 0xb29a7c, back: 0x857058, eye: 0x17120f }, bones: { tenant: MOUTH.o, eyeR: [0, 0, 0], eyeL: [0, 0, 0] },
  skins: [
    // Where its bands run is in the shader, by the way round the tube; near the top it is worn pale.
    { stuff: 'shelled', paint: ['yellow', 'pale', 'band'], worn: 1, patch: (p) => 0.45 + 1.4 * smooth((0.86 - p[1]) / 0.3), band: (p) => 20 + roundTube(p), line: { path: (t) => coil(t).o, r: (t) => coil(t).r, steps: 150, sides: 22 } },
    { stuff: 'shelled', paint: ['lip'], worn: 1, band: () => 9, line: { path: (t) => { const a = t * tau, r = MOUTH.r * 1.0, x = Math.cos(a) * r, y = Math.sin(a) * r; return [MOUTH.o[0] + Math.cos(MOUTH.a) * x + OUT[0] * 0.015, MOUTH.o[1] + y, MOUTH.o[2] + Math.sin(MOUTH.a) * x + OUT[2] * 0.015] }, r: 0.024, steps: 32, sides: 8, closed: true } },
    { stuff: 'shelled', paint: 'pale', worn: 1, band: () => 9, bead: { at: [0, 0.805, 0], r: [0.05, 0.05, 0.05], out: [0, 1, 0] } },
    { stuff: 'berry', paint: ['skin', 'back'], worn: -1, bone: 'tenant', aside: true, soft: 0.1, cell: 0.8, rough: (p) => 0.008 * Math.sin(p[0] * 60) * Math.sin(p[1] * 55) * Math.sin(p[2] * 60), patch: (p) => 1.2 - (p[1] - MOUTH.o[1]) * 9, lumps: [{ at: [MOUTH.o[0] - OUT[0] * 0.1, MOUTH.o[1] - 0.02, MOUTH.o[2] - OUT[2] * 0.1], to: [MOUTH.o[0] + OUT[0] * 0.02, MOUTH.o[1] - 0.05, MOUTH.o[2] + OUT[2] * 0.02], r: 0.15, thin: 0.1 }] },
    ...each(['eyeR', 'eyeL'] as const, (bone) => ({ stuff: 'berry', paint: ['skin', 'back'], worn: -1, aside: true, bone, patch: () => 0.8, table: 'hand', line: { path: (t: number): V3 => [0, t * 0.3, 0.02 * Math.sin(t * 3)], r: (t: number) => 0.026 - 0.012 * t, steps: 7, sides: 8 } } as const)),
    ...each(['eyeR', 'eyeL'] as const, (bone) => ({ stuff: 'berry', paint: 'eye', worn: -1, aside: true, bone, patch: () => 9, table: 'hand', bead: { at: [0, 0.305, 0], r: 0.027, out: [0, 1, 0] } } as const)),
  ],
}, ({ hat, t, m }) => {
  // He comes out as far as `own` says, feelers first, and each looks its own way.
  const out = clamp(m.own ?? 0), body = at(hat, [MOUTH.o[0] + OUT[0] * lerp(-0.12, 0.1, out), MOUTH.o[1] - 0.02, MOUTH.o[2] + OUT[2] * lerp(-0.12, 0.1, out)]), eyes = smooth((out - 0.35) / 0.65)
  const feeler = (k: 1 | -1) => { const f = at(body, [Math.cos(MOUTH.a) * 0.06 * k + OUT[0] * 0.03, 0.02, Math.sin(MOUTH.a) * 0.06 * k + OUT[2] * 0.03], -Math.atan2(OUT[2], OUT[0]), 0, -0.75 + 0.18 * Math.sin(t * 1.7 + k)), g = at(f, [0, 0, 0], 0, 0.3 * k + 0.25 * Math.sin(t * 1.1 + k * 2)), s = Math.max(0.02, eyes); return { o: g.o, x: g.x, y: [g.y[0] * s, g.y[1] * s, g.y[2] * s] as V3, z: g.z } }
  return { bones: { tenant: out > 0.02 ? body : gone, eyeR: eyes > 0.03 ? feeler(1) : gone, eyeL: eyes > 0.03 ? feeler(-1) : gone } }
}), { crown: [[0, 0.03], [0.08, 0.17], [0.2, 0.33], [0.36, 0.5], [0.5, 0.6]] })
