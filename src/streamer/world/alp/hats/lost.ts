import type { Frame, Hat } from '../../types'
import { each, edge, hat, round } from '../../hats/millinery'
import { add, at, bump, clamp, cross, dice, fits, hilly, lerp, mul, smooth, spot, tau, through, unit, type V3 } from './make'

// What people have lost up here.

/** The cork of a bottle that somebody opened on the bench, and drew himself a beard with: its head is burnt. The bottle sparkled, so it has a head, a neck and a skirt: straight up and down it was a tin can (a stranger before eighteen
 * black shapes, 2027-01-01). True size: 30 mm across, 44 long. */
const squeezed = ([x, y, z]: V3): V3 => { const k = 1 + 0.012 * Math.sin(Math.atan2(z, x) * 3 + y * 4); return [x * k + 0.05 * y * y, y, z * k] }
/* (Its weight is that of something that falls: as light as it is for its size it had hung in the air over him, like a feather, until he was up again: an art director, 2027-01-01. So with cone and nut in wild.ts.) */
export const cork = fits(hat('cork', 1.12, 0.64, 0.35, {
  reach: 0.9, paints: { cork: 0xc79a6b, ring: 0x7d2338 },
  skins: [{
    stuff: 'cork', bone: 'pops', paint: ['cork', 'ring'], warp: squeezed, worn: (p) => smooth((p[1] - 0.86) / 0.3),
    // Where the wine stood.
    patch: (p) => 0.35 + 14 * (p[1] - 0.05 - 0.02 * Math.sin(Math.atan2(p[2], p[0]) * 5)),
    lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0, 0], [0, 0.385], [0.02, 0.412], [0.06, 0.418], [0.13, 0.41], [0.22, 0.382], [0.32, 0.342], [0.42, 0.308], [0.52, 0.288], [0.6, 0.282], [0.66, 0.288], [0.69, 0.312], [0.715, 0.356], [0.75, 0.388], [0.8, 0.402], [0.88, 0.405], [0.96, 0.398], [1.03, 0.372], [1.08, 0.32], [1.105, 0.24], [1.12, 0.12], [1.12, 0]] },
  }],
  // He squeaks, and it says what a cork says, and is off for a moment; with something on it it only says so.
  bones: { pops: [0, 0, 0] },
}, ({ hat, m }) => ({ bones: { pops: at(hat, [0, m.under ? 0 : 0.34 * Math.sin(Math.PI * clamp(m.squeak ?? 0)), 0], 0, 0, m.under ? 0 : 0.2 * (m.squeak ?? 0)) } })), { crown: [[0, 0.14], [0.04, 0.33], [0.12, 0.4], [1, 0.42]] })

/** A thimble, silver, older than whoever lost it: worn smooth on the side where she pushed, black in its dimples, and dented where a cow has stood. Slim as a finger and round on top: broad and flat it was a bucket (a stranger before
 * eighteen black shapes, 2027-01-01). */
const dented = ([x, y, z]: V3): V3 => { const d = bump(Math.atan2(z, x) - 2.1, 0.5) * bump(y - 0.42, 0.16) * 0.045, k = 1 - d / Math.max(0.05, Math.hypot(x, z)); return [x * k, y, z * k * (1 + 0.02)] }
export const thimble = fits(hat('thimble', 1.0, 1.1, 0, {
  reach: 0.85, cell: 0.05, easy: 1, paints: { silver: 0xd9d8d4, dark: 0x55504a },
  skins: [
    // Smooth, a chased band, dimples all the way up and over its top.
    { stuff: 'silver', paint: 'silver', warp: dented, worn: (p) => 0.42 - 0.3 * smooth((p[0] + 0.1) / 0.4) + 0.3 * bump(p[1] - 0.17, 0.05), band: (p) => 1 - smooth((p[1] - 0.265) / 0.02), seam: (p) => Math.min(Math.abs(p[1] - 0.115), Math.abs(p[1] - 0.245), Math.abs(p[1] - 0.18 - 0.035 * Math.sin(Math.atan2(p[2], p[0]) * 14)) + 0.004),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0.012, 0.385], [0, 0.405], [0.004, 0.432], [0.026, 0.452], [0.056, 0.45], [0.076, 0.42], [0.095, 0.392], [0.13, 0.384], [0.2, 0.376], [0.27, 0.368], [0.36, 0.357], [0.48, 0.341], [0.58, 0.325], [0.67, 0.306], [0.75, 0.283], [0.82, 0.253], [0.88, 0.215], [0.93, 0.168], [0.968, 0.112], [0.99, 0.056], [1.0, 0]] } },
    { stuff: 'silver', paint: 'dark', warp: dented, worn: 0.85, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 36, rows: [[0.97, 0], [0.92, 0.13], [0.8, 0.238], [0.6, 0.3], [0.35, 0.335], [0.15, 0.36], [0.012, 0.386]] } },
  ],
}), { hollow: [[0, 0.38], [0.2, 0.355], [0.5, 0.315], [0.74, 0.265], [0.9, 0.15], [0.97, 0]], crown: [[0, 0.03], [0.03, 0.11], [0.12, 0.21], [0.25, 0.28], [0.5, 0.34], [0.95, 0.42]] })

/** A bell for a calf, brass, cast a little crooked. What is left of its strap still goes through the eye. Its clapper hangs loose, and it says of every bend how it was taken (alp/hats/live.ts). */
const cast = ([x, y, z]: V3): V3 => { const k = 1 + 0.02 * hilly(x * 3, y * 3, z * 3, 5); return [x * k + 0.02 * y, y, z * 0.8 * k] }
export const cowbell = fits(hat('cowbell', 1.0, 1.7, 0, {
  reach: 1.2, cell: 0.05, easy: 1, paints: { brass: 0xa97a2c, inside: 0x7a5a26, iron: 0x3b3531, strap: 0x5a3420, red: 0x9c2a24, white: 0xe8dfca, steel: 0x8d8a84 }, bones: { clapper: [0, 0.6, 0] },
  skins: [
    { stuff: 'brass', paint: 'brass', warp: cast, worn: (p) => 0.2 - 0.3 * bump(p[1] - 0.05, 0.05) + 0.25 * bump(p[1] - 0.7, 0.08), seam: (p) => Math.min(Math.abs(p[1] - 0.2), Math.abs(p[1] - 0.26), Math.abs(p[1] - 0.6)),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.01, 0.515], [0, 0.545], [0.006, 0.575], [0.04, 0.582], [0.085, 0.56], [0.14, 0.532], [0.22, 0.505], [0.32, 0.478], [0.43, 0.452], [0.54, 0.424], [0.62, 0.39], [0.68, 0.335], [0.72, 0.25], [0.738, 0.15], [0.742, 0]] } },
    { stuff: 'brass', paint: 'inside', warp: cast, worn: 0.8, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0.69, 0], [0.68, 0.2], [0.62, 0.32], [0.5, 0.39], [0.3, 0.445], [0.12, 0.495], [0.01, 0.518]] } },
    // Its eye, and the strap: cracked leather with a red edge, torn off on one side.
    { stuff: 'brass', paint: 'brass', worn: 0.15, line: { path: through([0, 0.7, -0.15], [0, 0.85, -0.165], [0, 0.955, -0.09], [0, 0.97, 0], [0, 0.955, 0.09], [0, 0.85, 0.165], [0, 0.7, 0.15]), r: 0.044, steps: 22, sides: 10 } },
    ...each([[0, 'strap', 0.115, 0.02], [0.006, 'red', 0.1, 0.022]] as const, ([up, paint, wide, thick]) => ({ stuff: 'leather', paint, worn: paint === 'strap' ? 0.5 : 0.35, line: { path: (t: number): V3 => { const q = through([-0.52, 0.66, 0.01], [-0.36, 0.735, 0], [-0.17, 0.79, 0], [0, 0.87, 0], [0.16, 0.8, 0], [0.31, 0.745, 0.01], [0.42, 0.665, 0.02])(t); return [q[0], q[1] + up, q[2]] }, r: thick, steps: 22, sides: 8, flat: (t: number): V3 => [0, 0, wide * (1 - (paint === 'red' ? 0.55 : 0)) * (1 + 0.05 * Math.sin(t * 30))] } } as const)),
    ...each([-0.42, -0.3, 0.28], (x) => ({ stuff: 'brass', paint: 'brass', worn: 0.1, near: 1, bead: { at: [x, 0.735 - 0.35 * Math.max(0, Math.abs(x) - 0.3), 0.005], r: [0.03, 0.02, 0.03], out: [1, 0, 0] } } as const)),
    ...each([0, 1, 2, 3], (i) => ({ stuff: 'yarn', paint: 'white', near: 1, line: { path: through([-0.52, 0.665, -0.07 + i * 0.045], [-0.58, 0.63 - 0.02 * dice(i), -0.08 + i * 0.05], [-0.62 - 0.05 * dice(i + 3), 0.57, -0.09 + i * 0.06]), r: 0.007, steps: 5, sides: 5 } } as const)),
    { stuff: 'iron', paint: 'iron', worn: 0.35, bone: 'clapper', line: { path: through([0, 0.68, 0], [0, 0.4, 0], [0, 0.16, 0]), r: (t) => 0.024 + 0.006 * t, steps: 6, sides: 8 } },
    { stuff: 'iron', paint: 'iron', worn: 0.6, bone: 'clapper', bead: { at: [0, 0.1, 0], r: [0.085, 0.1, 0.085], out: [1, 0, 0] } },
  ],
}, ({ hat, t, m }) => ({ bones: { clapper: at(hat, [0, 0.62, 0], 0, clamp((m.own ?? 0) * 0.55, -0.6, 0.6), 0.02 * (m.speed ?? 0) * Math.sin(t * 7)) } })), {
  hollow: [[0, 0.45], [0.2, 0.41], [0.4, 0.36], [0.55, 0.3], [0.65, 0.18], [0.69, 0]], crown: [[0, 0.06], [0.1, 0.16], [0.26, 0.2], [0.28, 0.34], [0.5, 0.42]],
})

/** The finest of all: the hat of a doll. Loden, a ribbon sewn round it, an edelweiss, and a feather of a jay. A child has cried for it for a whole evening. It is the second hand's (Codex, 2026-12-31), who had made it once as well. */
// The brim dips over the brow and rises at the back and over the ear.
const block = ([x, y, z]: V3): V3 => {
  const r = Math.hypot(x, z), a = Math.atan2(z, x)
  const brim = Math.max(0, (r - 0.55) / 0.43), up = Math.max(0, Math.min(1, (y - 0.28) / 0.57))
  const roll = 0.18 * z * z - 0.027 * x + 0.037 * z + 0.013 * Math.sin(3 * a + 1) * r
  const lift = roll * Math.max(0, 1 - y * 2.3) + brim ** 2 * (0.097 - 0.132 * Math.cos(a) + 0.104 * Math.sin(a) ** 2 + 0.056 * Math.sin(a))
    + 0.072 * bump(z + 0.86, 0.237) * bump(x + 0.185, 0.56) * brim
  // The two thumb marks taper into the long hollow in the crown.
  const pinch = bump(x - 0.334, 0.168) * bump(Math.abs(z) - 0.303, 0.17) * bump(y - 0.674, 0.193)
  const dent = bump(z + 0.033 * Math.sin(7 * x), 0.152) * bump(x, 0.416)
  const k = 1 - 0.146 * pinch + 0.011 * Math.cos(3 * a + y * 4) * r
  return [x * k * 1.028 - 0.042 * up, y + lift - 0.174 * dent * up ** 3 + 0.026 * up * Math.sin(5 * x + z * 2), z * k * (0.909 - 0.065 * up * Math.max(0, x + 0.1) - 0.116 * brim ** 2)]
}

// A jay's covert. The two webs spring from a bent shaft. A few groups of barbs have parted.
const stud = 0.756
const root = block(spot(stud, 0.605, 0.24))
const quill = (t: number): V3 => add(root, [-0.211 * t - 0.71 * t * t, 1.61 * t - 0.527 * t * t, 0.94 * t - 0.137 * t * t])
const divisions = [0.076, 0.131, 0.181, 0.237, 0.272, 0.404, 0.511, 0.563, 0.696, 0.782, 0.814, 0.901, 1]
const webs = each(divisions.slice(1), (to, i) => {
  const from = divisions[i]!, steps = Math.ceil((to - from) * 36)
  const rows: [number, number][] = Array.from({ length: steps + 1 }, (_, j) => [from + (to - from) * j / steps, 1])
  const warp = ([x, u, z]: V3): V3 => {
    const edge = Math.abs(x), cut = (i % 3 === 1 ? x < 0 : x > 0)
    const nick = cut && i > 0 ? (0.014 + 0.007 * Math.sin(i * 5.7)) * edge ** 2.6 * bump(u - from, 0.027) : 0
    const w = Math.max(0.0001, Math.sin(Math.PI * Math.max(0, (u - 0.055) / 0.945)))
    const half = 0.179 * w ** 0.61 * (x < 0 ? 0.89 : 1.12)
    const t = u + (0.083 * edge + 0.019 * x * x) * w + nick
    const along: V3 = [-0.211 - 1.42 * t, 1.61 - 1.054 * t, 0.94 - 0.274 * t]
    const across = unit(cross(along, [1, 0.14, 0.055 + 0.38 * Math.sin(4.37 * t)]))
    const out = unit(cross(across, along))
    const loft = z * 0.0045 * (1 - 0.87 * u) - 0.037 * x * x * w
    return add(add(quill(t), across, x * half), out, loft)
  }
  return { stuff: 'hatfeather', paint: 'jay', worn: 1, bone: 'feather', warp, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 16, every: 4, rows } } as const
})
const rosette = each(round(8, 0.19), (a, i) => {
  const length = i % 2 ? 0.069 : 0.084, s = Math.cos(a) * length * 0.71
  return { stuff: 'wire', paint: 'pewter', worn: 0.13, warp: block,
    sheet: { at: spot(stud + s / 0.597, 0.615, 0.266 + Math.sin(a) * length * 0.71), out: spot(stud, 1, 0.12),
      up: [-Math.sin(stud) * Math.cos(a), Math.sin(a), Math.cos(stud) * Math.cos(a)],
      thick: 0.011, bulge: 0.012,
      outline: [[0, -length], [0.02, -0.019], [0.025, 0.01], [0.015, length * 0.6], [0, length], [-0.018, length * 0.54], [-0.025, 0], [-0.015, -0.036]] } } as const
})
export const felt: Hat = { ...fits(hat('felt', 0.802, 0.47, 0.77, {
  reach: 2.04, bends: [0.15, 0.8], cell: 0.042,
  paints: { loden: 0x3a5941, dark: 0x223e31, band: 0x772f32, edge: 0x43232a, pewter: 0xd4cbb0, gold: 0xc89545, jay: 0x428db5, bone: 0xecd5a6 }, bones: { feather: root },
  skins: [
    { stuff: 'felted', paint: 'dark', worn: 0.14, warp: block, stiff: true,
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.588, 0], [0.6, 0.31], [0.554, 0.421], [0.364, 0.49], [0.1, 0.533], [0.028, 0.538], [0.004, 0.552], [0.001, 0.596], [0.002, 0.73], [0.007, 0.846], [0.031, 0.942], [0.052, 0.974]] } },
    { stuff: 'felted', paint: 'loden', worn: 0.14, warp: block, stiff: true,
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.052, 0.974], [0.07, 0.981], [0.086, 0.971], [0.082, 0.937], [0.057, 0.844], [0.05, 0.747], [0.051, 0.67], [0.059, 0.623], [0.089, 0.604]] } },
    { stuff: 'felted', paint: 'loden', warp: block, worn: (p) => 0.06 + 0.38 * bump(p[1] - 0.78, 0.09) * bump(p[0] - 0.31, 0.22),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.089, 0.604], [0.132, 0.597], [0.235, 0.585], [0.315, 0.574], [0.431, 0.559], [0.545, 0.543], [0.634, 0.524], [0.703, 0.503], [0.764, 0.479], [0.813, 0.442], [0.843, 0.398], [0.856, 0.348], [0.861, 0.291], [0.86, 0.223], [0.858, 0.161], [0.856, 0.084], [0.854, 0]] } },
    // Grosgrain, pulled tight. It turns over on itself at the two edges.
    { stuff: 'felted', paint: ['band', 'edge'], worn: -1, warp: block,
      patch: (p) => 0.088 - Math.abs(p[1] - 0.208),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.108, 0.59], [0.107, 0.615], [0.119, 0.624], [0.146, 0.62], [0.19, 0.613], [0.229, 0.611], [0.286, 0.603], [0.301, 0.604], [0.309, 0.597], [0.307, 0.566]] } },
    ...webs,
    { stuff: 'hatfeather', paint: 'bone', worn: -1, bone: 'feather', line: { path: quill, r: (t) => 0.0125 - 0.011 * t, steps: 26, sides: 7 } },
    ...each(round(11), (a, i) => {
      const sign = i % 2 ? 1 : -1, u = 0.053 + 0.022 * Math.sin(a * 3)
      const k = sign * (0.083 + 0.037 * Math.sin(4 * a))
      const length = 0.102 + 0.037 * Math.cos(3 * a)
      return { stuff: 'hatfeather', paint: 'bone', worn: -0.3, near: 1, bone: 'feather',
        line: { path: through(quill(u), add(quill(u + length * 0.27), [0.014, k * 0.23, -k * 0.51]),
          add(quill(u + length * 0.63), [0.012 * Math.sin(a), k * 0.48, -k * 0.86]),
          add(quill(u + length), [-0.021 * Math.cos(a), k * 0.59, -k * 0.98])),
          r: (t: number) => 0.0045 * (1 - 0.986 * t), steps: 7, sides: 4 } } as const
    }),
    ...rosette,
    { stuff: 'wire', paint: 'gold', worn: 0.15, warp: block,
      lathe: { at: spot(stud, 0.63, 0.266), axis: spot(stud, 1, 0.12), sides: 16, rows: [[-0.043, 0.044], [0.008, 0.049], [0.023, 0.04], [0.031, 0.019], [0.032, 0]] } },
    ...each(round(5, tau / 8), (a) => ({ stuff: 'wire', paint: 'gold', near: 1, warp: block,
      lathe: { at: spot(stud + 0.04 * Math.cos(a), 0.655, 0.271 + 0.024 * Math.sin(a)), axis: spot(stud, 1, 0.12), sides: 5, rows: [[0, 0.012], [0.011, 0.01], [0.015, 0]] } } as const)),
  ],
  // Somebody sits on it: it bends aside, or it stood before her head.
}, ({ hat, t, m }) => ({ bones: { feather: at(hat, root, 0, (m.under ? 0.42 : 0) - 0.22 * (m.lean ?? 0) + 0.03 * Math.sin(t * 3.1) + 0.01 * (m.speed ?? 0) * Math.sin(t * 17), (m.under ? 0.15 : 0) + 0.014 * (m.speed ?? 0) + 0.02 * Math.sin(t * 2.3) - 0.26 * (m.lands ?? 0)) } })), { hollow: [[0, 0.54], [0.1, 0.54], [0.36, 0.46], [0.5, 0.4], [0.56, 0.3], [0.58, 0]], crown: [[0, 0.429], [0.12, 0.514], [0.37, 0.571], [0.57, 0.629], [0.75, 1]] }), turns: 70 }

/** The house of a snail, yellow, with five bands, as they sit in every hedge. It is empty. Or not (alp/hats/live.ts). Each turn lies half in the one before it: with a deep groove between the last and all others it had been two houses, a round one and a pointed one (an art director, 2027-01-02). */
const TURNS = 4.6, coil = (t: number): { o: V3; r: number; a: number } => { const k = Math.exp(2.45 * (t - 1)), a = t * TURNS * tau + 0.55 - TURNS * tau, R = 0.31 * k, r = 0.285 * k * (1 + 0.05 * smooth((t - 0.965) / 0.035)); return { o: [R * Math.cos(a), 0.9 - 0.62 * k ** 0.95 - 0.02 * smooth((t - 0.9) / 0.1), R * Math.sin(a)], r, a } }
const dotted = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** A bone that is not there. */
const gone: Frame = { o: [0, 0, 0], x: [0, 0, 0], y: [0, 0, 0], z: [0, 0, 0] }
/** The way out of the coil at `t`, half as wide as the tube: the sweep lays its frame by it, or that would twist by four radians on its way down, and the bands with it. */
const beside = (t: number): V3 => { const { a, r } = coil(t); return [Math.cos(a) * r, 0, Math.sin(a) * r] }
const MOUTH = coil(1), OUT: V3 = [-Math.sin(MOUTH.a), 0.02, Math.cos(MOUTH.a)]
/** Which way whoever lives there looks, and how far his lips are from the middle of his head. */
const AHEAD: V3 = unit([OUT[0], 0, OUT[2]]), LIPS = 0.127
/** The tube's end: which way it goes there, and the two ways across it. */
const WAY: V3 = unit([0, 1, 2].map((k) => coil(1).o[k]! - coil(0.9985).o[k]!) as unknown as V3), ROUNDWAYS: V3 = [Math.cos(MOUTH.a), 0, Math.sin(MOUTH.a)], ACROSS: V3 = unit(add(ROUNDWAYS, WAY, -(ROUNDWAYS[0] * WAY[0] + ROUNDWAYS[2] * WAY[2]))), OVER: V3 = cross(WAY, ACROSS)
export const snail = fits(hat('snail', 0.885, 0.45, 0.05, {
  // Its door to the side and a little ahead: so whoever lives there is seen beside it when he looks out, his two feelers up, and not before it, where he was part of a lump (2027-01-01).
  yaw: 0.65,
  reach: 1.2, cell: 0.05, easy: 1, paints: { yellow: 0xe0b83e, pale: 0xf0dfa6, band: 0x43210f, lip: 0x4a2716, skin: 0xb29a7c, back: 0x857058, eye: 0x17120f }, bones: { tenant: MOUTH.o, eyeR: [0, 0, 0], eyeL: [0, 0, 0] },
  skins: [
    // Where its bands run is in the shader, by the way round the tube; near the top it is worn pale.
    { stuff: 'shelled', paint: ['yellow', 'pale', 'band'], worn: 1, patch: (p) => 0.45 + 1.4 * smooth((0.89 - p[1]) / 0.25), band: () => 20, line: { path: (t) => coil(t).o, r: (t) => coil(t).r, steps: 150, sides: 24, flat: beside } },
    { stuff: 'shelled', paint: ['lip'], worn: 1, band: () => 9, line: { path: (t) => { const a = t * tau, r = MOUTH.r; return add(add(MOUTH.o, ACROSS, Math.cos(a) * r), OVER, Math.sin(a) * r) }, r: 0.026, steps: 36, sides: 8, closed: true } },
    { stuff: 'shelled', paint: 'pale', worn: 1, band: () => 9, bead: { at: [0, 0.85, 0], r: [0.034, 0.034, 0.034], out: [1, 0, 0] } },
    { stuff: 'berry', paint: ['skin', 'back'], worn: -1, bone: 'tenant', aside: true, soft: 0.1, cell: 0.8, rough: (p) => 0.008 * Math.sin(p[0] * 60) * Math.sin(p[1] * 55) * Math.sin(p[2] * 60), patch: (p) => 1.2 - (p[1] - MOUTH.o[1]) * 9, lumps: [{ at: [MOUTH.o[0] - OUT[0] * 0.32, MOUTH.o[1] - 0.04, MOUTH.o[2] - OUT[2] * 0.32], to: [MOUTH.o[0] + OUT[0] * 0.02, MOUTH.o[1] - 0.03, MOUTH.o[2] + OUT[2] * 0.02], r: 0.165, thin: 0.125 }] },
    // And a mouth, or he was a plug in his own door (two strangers, 2027-01-02).
    { stuff: 'berry', paint: 'eye', worn: -1, bone: 'tenant', aside: true, patch: () => 9, near: 1, line: { path: (t: number): V3 => { const a = (t - 0.5) * 2.1, up = -0.3 + 0.2 * (2 * t - 1) ** 2, flat = Math.sqrt(1 - up * up), [x, z] = [AHEAD[0] * Math.cos(a) - AHEAD[2] * Math.sin(a), AHEAD[2] * Math.cos(a) + AHEAD[0] * Math.sin(a)]; return [MOUTH.o[0] + OUT[0] * 0.02 + x * flat * LIPS, MOUTH.o[1] - 0.03 + up * LIPS, MOUTH.o[2] + OUT[2] * 0.02 + z * flat * LIPS] }, r: (t: number) => 0.011 * Math.sqrt(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t)))), steps: 16, sides: 6 } },
    ...each(['eyeR', 'eyeL'] as const, (bone) => ({ stuff: 'berry', paint: ['skin', 'back'], worn: -1, aside: true, bone, patch: () => 0.8, table: 'hand', line: { path: (t: number): V3 => [0, t * 0.46, 0.02 * Math.sin(t * 3)], r: (t: number) => 0.042 - 0.016 * t, steps: 7, sides: 8 } } as const)),
    ...each(['eyeR', 'eyeL'] as const, (bone) => ({ stuff: 'berry', paint: 'eye', worn: -1, aside: true, bone, patch: () => 9, table: 'hand', bead: { at: [0, 0.475, 0], r: 0.056, out: [1, 0, 0] } } as const)),
  ],
}, ({ hat, t, m }) => {
  // He comes out as far as `own` says, feelers first, and each looks its own way. Is he in, he shuts the door with himself: open it was a black hole, and the house nobody's; and out he lies on what his house stands on, flat below, his head down over its edge. (As long as he is he had come out
  // again behind, through the wall of his own house, and hung in the air before it: two art directors, 2027-01-01.)
  const out = clamp(m.own ?? 0), ends = [-0.1, 0.52 * out] as const, long = (ends[1] - ends[0]) / 0.34, down = 0.34 * out, [c, n] = [Math.cos(down), Math.sin(down)], ahead: V3 = unit([OUT[0], 0, OUT[2]]), side: V3 = [-ahead[2], 0, ahead[0]]
  const goes: V3 = [ahead[0] * c, -n, ahead[2] * c], up: V3 = [ahead[0] * n, c, ahead[2] * n], from: V3 = [MOUTH.o[0], MOUTH.o[1] - 0.07 * out, MOUTH.o[2]], eyes = smooth((out - 0.35) / 0.65)
  const inHat = (v: V3): V3 => add(add(mul(hat.x, v[0]), hat.y, v[1]), hat.z, v[2]), spot = (v: V3): V3 => add(inHat(v), hat.o)
  // Each axis of his: so much longer the way he goes, so much broader, and so much flatter.
  const axis = (v: V3): V3 => inHat(add(add(mul(goes, dotted(v, ahead) * long), up, v[1] * lerp(1.45, 0.86, out)), side, dotted(v, side) * lerp(1.5, 1.2, out)))
  const body: Frame = { o: spot(add(from, goes, ends[0] + 0.32 * long)), x: axis([1, 0, 0]), y: axis([0, 1, 0]), z: axis([0, 0, 1]) }
  // Somebody sits on his house: then he holds his feelers out before him and short, or an eye of his stood on the cheek of the sleeping dormouse, and the frog trod on it (two art directors, 2027-01-02).
  const bows = !!m.under
  const face = at({ ...hat, o: spot(add(from, goes, ends[1] - 0.04)) }, [0, 0, 0], -Math.atan2(OUT[2], OUT[0])), feeler = (k: 1 | -1): Frame => { const f = at(face, [0.04, 0.07, 0.062 * k], 0, k * (bows ? 0.55 : 0.3) + k * 0.16 * Math.sin(t * 1.3 + k), (bows ? -1 : -0.3) + 0.22 * Math.sin(t * 1.7 + k * 2)), s = Math.max(0.02, eyes * (bows ? 0.66 : 1)); return { ...f, y: [f.y[0] * s, f.y[1] * s, f.y[2] * s] } }
  return { bones: { tenant: body, eyeR: eyes > 0.03 ? feeler(1) : gone, eyeL: eyes > 0.03 ? feeler(-1) : gone } }
}), { crown: [[0, 0.03], [0.065, 0.085], [0.135, 0.17], [0.215, 0.27], [0.325, 0.4], [0.465, 0.55]] })
