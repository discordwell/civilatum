import type { Frame } from '../../types'
import { each, hat, round } from '../../hats/millinery'
import { at, blade, bump, clamp, dice, domed, fits, hilly, hinged, leafy, lerp, smooth, spot, tau, through, type V3 } from './make'

// What was meant for somebody's breakfast.

/** Half the shell of a brown egg, as the hen left it: cracked all round by somebody from inside, with a thin skin in it that holds a loose piece at the edge. */
const TEETH = 19
/** How high its broken edge is at that angle: straight from corner to corner, no two alike. */
const broken = (a: number): number => { const u = ((a / tau + 1) % 1) * TEETH, i = Math.floor(u), f = u - i, c = (k: number): number => (((k % TEETH) + TEETH) % TEETH) % 2 ? 0.03 * dice(k % TEETH) : 0.1 + 0.2 * dice((k % TEETH) + 30) ** 1.4, e = 0.32 + 0.36 * dice((i % TEETH) + 60); return f < e ? lerp(c(i), lerp(c(i), c(i + 1), 0.62), f / e) : lerp(lerp(c(i), c(i + 1), 0.62), c(i + 1), (f - e) / (1 - e)) }
/** Cracks that run up from the edge: angle where each begins, how high it gets, which way it goes. */
const cracks = [[0.55, 0.5, 0.5], [2.3, 0.42, -0.35], [3.9, 0.56, 0.3], [5.3, 0.36, 0.55]] as const
const crackAt = (p: V3): number => {
  const a = Math.atan2(p[2], p[0]), r = Math.hypot(p[0], p[2])
  let d = 9
  for (const [from, high, way] of cracks) if (p[1] < high) { const c = from + way * (p[1] - 0.1) + 0.12 * Math.sin(p[1] * 31 + from * 5) * (0.4 + 0.6 * Math.sign(Math.sin(p[1] * 17 + from))), b = Math.atan2(Math.sin(a - c), Math.cos(a - c)); d = Math.min(d, Math.abs(b) * r + 0.012 * smooth((p[1] - high + 0.12) / 0.12)) }
  return d
}
const EGG = [0.44, 0.58, 0.71, 0.83, 0.94, 1.05, 1.16, 1.27, 1.37, 1.47, 1.571].map((a) => [0.02 + 0.684 * Math.sin(a) ** 0.97, 0.625 * Math.max(0, Math.cos(a)) ** 0.93] as const)
const jagged = ([x, y, z]: V3): V3 => { const a = Math.atan2(z, x), e = broken(a); return [x, y < 0.27 ? lerp(e, 0.27, clamp(y / 0.27)) : y, z] }
export const egg = fits(hat('egg', 0.705, 0.18, 0.1, {
  reach: 0.95, cell: 0.05, paints: { shell: 0xd9a57c, pale: 0xf3e7d8, skin: 0xf6efe4 },
  skins: [
    { stuff: 'shelled', paint: ['shell', 'pale'], worn: 0, warp: jagged, patch: (p) => 0.2 + p[1] * 40, seam: crackAt, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 114, every: 19, rows: [[0, 0.572], [0.012, 0.58], [0.09, 0.582], [0.18, 0.577], ...EGG] } },
    // Within: white, with the skin still on it, that stands over the edge here and there.
    { stuff: 'shelled', paint: ['skin', 'pale'], worn: 0.1, warp: (p) => { const q = jagged(p), a = Math.atan2(p[2], p[0]); return [q[0], q[1] - 0.05 * smooth((0.1 - p[1]) / 0.1) * smooth(Math.sin(a * 2 + 0.6) * 2 - 0.7), q[2]] }, seam: () => 9, patch: () => 0, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 114, every: 19, rows: [...[...EGG].reverse().map(([y, r]) => [y - 0.022, Math.max(0, r - 0.022)] as const), [0.16, 0.556], [0.08, 0.558], [0, 0.565]] } },
    // One piece hangs by the skin.
    { stuff: 'shelled', paint: 'shell', worn: 0, near: 1, sheet: { at: spot(1.35, 0.585, 0.05), out: [Math.cos(1.35), -0.35, Math.sin(1.35)], outline: [[-0.075, 0.05], [-0.03, -0.075], [0.05, -0.05], [0.085, 0.035], [0.02, 0.07]], thick: 0.016, bulge: 0.01 } },
  ],
}), { hollow: [[0, 0.555], [0.2, 0.55], [0.35, 0.52], [0.5, 0.43], [0.6, 0.31], [0.66, 0.16], [0.68, 0]], crown: domed(0.6, 0.45) })

/** A strawberry from the bed, a fat one, that still has all its leaves. It is the heaviest thing of all that grew this week, and it drips once (alp/hats/live.ts). */
const berried = ([x, y, z]: V3): V3 => { const a = Math.atan2(z, x), k = 1 + 0.05 * Math.sin(a * 2 + 0.7) * smooth((y - 0.1) / 0.4) + 0.028 * Math.sin(a * 5 + 2) * smooth((y - 0.45) / 0.3) + 0.02 * hilly(x * 3, y * 3, z * 3); return [x * k + 0.06 * (0.8 - y) * y, y + 0.02 * Math.sin(a * 3), z * k] }
export const strawberry = fits(hat('strawberry', 0.93, 1.5, 0.75, {
  bends: [0.1, 0.93], reach: 1.15, cell: 0.05, paints: { red: 0xa91117, pale: 0xf0c9a0, deep: 0x6d0812, green: 0x4f8a2c, light: 0x9cbf56, dry: 0x8a7a3c }, bones: { stalk: [0, 0.82, 0] },
  skins: [
    { stuff: 'berry', paint: ['red', 'pale', 'deep'], worn: 1, warp: berried, patch: (p) => 1.05 - 1.1 * smooth((p[1] - 0.72) / 0.13) * (0.75 + 0.5 * hilly(p[0] * 6, 0, p[2] * 6)), band: (p) => 1.05 - 0.9 * smooth((0.4 - p[1]) / 0.4) * (0.6 + 0.6 * hilly(p[0] * 2, p[1] * 2, p[2] * 2, 7)),
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 54, rows: [[0, 0], [0.004, 0.13], [0.022, 0.21], [0.07, 0.3], [0.14, 0.385], [0.23, 0.465], [0.33, 0.53], [0.44, 0.575], [0.55, 0.595], [0.65, 0.58], [0.735, 0.525], [0.79, 0.43], [0.815, 0.32], [0.815, 0.2], [0.79, 0.08], [0.785, 0]] } },
    ...each(round(11, 0.2), (a, i) => {
      const l = 0.44 + 0.16 * dice(i + 2), up = 0.05 + 0.17 * dice(i + 8) * (i % 2), b = a + 0.25 * (dice(i + 4) - 0.5), dry = dice(i + 13) > 0.6
      return { stuff: 'greens', paint: ['green', dry ? 'dry' : 'light'], worn: 0.12, patch: (p: V3) => 1.25 - (dry ? 1.5 : 0.7) * smooth((Math.hypot(p[0], p[2]) - 0.3) / 0.25), line: blade([spot(a, 0.05, 0.82), spot(a, l * 0.42, 0.875 + up * 0.5), spot(b, l * 0.78, 0.865 + up), spot(b, l, 0.8 + up * 1.25 + 0.05 * dice(i + 5)), spot(b + 0.08, l * 1.12, 0.79 + up * 1.6)], a, 0.105, leafy, 0.01, 9) } as const
    }),
    { stuff: 'greens', paint: ['light', 'green'], worn: 1, bone: 'stalk', patch: (p) => (p[1] - 0.9) * 7, line: { path: through([0, 0.8, 0], [0.01, 0.92, 0.01], [0.05, 1.03, 0.05], [0.14, 1.1, 0.12]), r: (t) => 0.034 - 0.006 * t + 0.03 * bump(t, 0.15) + 0.016 * smooth((t - 0.9) / 0.1), steps: 8, sides: 8 } },
  ],
}, ({ hat, m }) => ({ bones: { stalk: hinged(hat, [0, 0.82, 0], 0.7, m.under ? 1.15 : 0) } })), { crown: [[0, 0.14], [0.05, 0.38], [0.14, 0.5], [0.4, 0.59]] })

/** A pea pod that has sprung open: worn as a soldier wears his cap, and five peas in a row look out of it. They roll to one side when he leans, all of them; when he squeaks it opens, and they come up to see who that was. */
const LONG = 1.08, KEEL = 0.25, EDGE = 0.12
const boat = (h: number): number => KEEL * Math.sin(Math.PI * clamp((h / LONG + 1) / 2) ** 0.92) ** 0.55
/** Its keel is bent up at both ends; where a pea sits it bulges. */
const podded = ([x, y, z]: V3): V3 => { const k = 1 + 0.045 * Math.cos((x / 0.36) * tau) * (1 - (x / LONG) ** 2); return [x, KEEL + 0.03 + (y - KEEL - 0.03) * k + 0.17 * (x / LONG) ** 2 * Math.abs(x / LONG), z * k * 0.9] }
const ROWS = Array.from({ length: 19 }, (_, i) => { const h = (i / 18) * 2 * LONG - LONG; return [h, boat(h)] as const })
const PEAS = [-0.7, -0.365, 0, 0.365, 0.7], SIZE = [0.155, 0.188, 0.2, 0.19, 0.15], peaAt = (i: number): V3 => [PEAS[i]!, KEEL + 0.085 + 0.17 * Math.abs(PEAS[i]! / LONG) ** 3, 0]
const wall = (side: 1 | -1) => ({
  stuff: 'greens', paint: ['green', 'light', 'dry'], bone: side > 0 ? 'right' : 'left', warp: podded, worn: 0.35,
  // The seam along its edge is pale; veins run down from it, aslant.
  patch: (p: V3) => 1.2 - 1.2 * smooth((p[1] - 0.2) / 0.16) + 0.35 * hilly(p[0] * 5, p[1] * 5, p[2] * 5), band: (p: V3) => 1.35 - 0.9 * smooth((Math.abs(p[0]) - 0.8) / 0.25), seam: (p: V3) => 0.014 + 0.05 * Math.abs(Math.sin((p[0] + 0.5 * p[1]) * 15)),
  lathe: { at: [0, KEEL + 0.03, 0], axis: [1, 0, 0], sides: 15, arc: (side > 0 ? [Math.PI / 2 - 0.02, Math.PI + EDGE] : [-EDGE, Math.PI / 2 + 0.02]) as [number, number], rows: ROWS },
} as const)
export const peapod = fits(hat('peapod', 0.53, 0.35, 0.7, {
  yaw: 0.5,
  reach: 1.6, cell: 0.05, paints: { green: 0x5f9a2e, light: 0xa9cf6a, dry: 0x9a9a52, pea: 0x86b83a, eye: 0xc6dd92, stalk: 0x6f9440 },
  bones: { right: [0, 0.05, 0], left: [0, 0.05, 0], pea0: peaAt(0), pea1: peaAt(1), pea2: peaAt(2), pea3: peaAt(3), pea4: peaAt(4) },
  skins: [
    wall(1), wall(-1),
    ...each([1, -1] as const, (k) => ({ stuff: 'greens', paint: 'light', worn: 1, bone: k > 0 ? 'right' : 'left', line: { path: (t: number): V3 => { const h = (t * 2 - 1) * LONG * 0.985, r = boat(h), a = k > 0 ? Math.PI + EDGE : -EDGE; return podded([h, KEEL + 0.03 - Math.sin(a) * r, -Math.cos(a) * r]) }, r: (t: number) => 0.008 + 0.012 * Math.sin(Math.PI * t), steps: 24, sides: 6 } } as const)),
    ...each([0, 1, 2, 3, 4] as const, (i) => ({ stuff: 'greens', paint: ['pea', 'eye'], worn: 1, bone: `pea${i}`, patch: (p: V3) => 0.55 + 0.9 * hilly(p[0] * 4, p[1] * 4, p[2] * 4, i), bead: { at: peaAt(i), r: [SIZE[i]! * 0.97, SIZE[i]!, SIZE[i]! * 1.02], out: [0.2, 1, 0.3] } } as const)),
    // Each had hung on a short thread, and has the scar of it: that is all the face it has.
    ...each([0, 1, 2, 3, 4] as const, (i) => { const o = peaAt(i), a = 0.7 * (dice(i + 4) - 0.5), y = Math.sqrt(1 - 0.62 ** 2), w: V3 = [0.62 * Math.sin(a), y, 0.62 * Math.cos(a) * (i % 2 ? 1 : -1)]; return { stuff: 'greens', paint: 'eye', worn: 1, near: 1, bone: `pea${i}`, lathe: { at: [o[0] + w[0] * SIZE[i]! * 0.985, o[1] + w[1] * SIZE[i]! * 0.985, o[2] + w[2] * SIZE[i]! * 0.985], axis: w, sides: 9, rows: [[-0.004, 0.034], [0.006, 0.026], [0.002, 0.012], [0.003, 0]] } } as const }),
    // Behind the green star of its flower and the stalk; in front a small hook.
    ...each(round(5, 0.5), (a, i) => ({ stuff: 'greens', paint: ['stalk', 'light'], worn: 0.2, patch: () => 0.8, line: { path: through([-1.09, 0.45, 0], [-1.04, 0.45 + 0.08 * Math.cos(a), 0.08 * Math.sin(a)], [-0.92, 0.43 + 0.14 * Math.cos(a), 0.14 * Math.sin(a)], [-0.82, 0.41 + (0.17 + 0.04 * (i % 2)) * Math.cos(a), 0.19 * Math.sin(a)]), r: (t: number) => 0.01 * (1 - t) + 0.002, steps: 6, sides: 6, flat: (t: number): V3 => { const w = 0.05 * Math.max(0.03, leafy(t)); return [0, -Math.sin(a) * w, Math.cos(a) * w] } } } as const)),
    { stuff: 'greens', paint: ['stalk', 'light'], worn: 1, patch: () => 0.9, line: { path: through([-1.04, 0.45, 0], [-1.18, 0.51, 0.01], [-1.33, 0.62, 0.05], [-1.42, 0.77, 0.12]), r: (t) => 0.036 - 0.01 * t + 0.014 * smooth((t - 0.88) / 0.12), steps: 9, sides: 8 } },
    { stuff: 'greens', paint: ['light', 'dry'], worn: 1, patch: (p) => (1.2 - p[0]) * 5, line: { path: through([1.03, 0.43, 0], [1.12, 0.49, 0], [1.17, 0.58, 0.01], [1.14, 0.67, 0.02]), r: (t) => 0.024 - 0.019 * t, steps: 7, sides: 6 } },
  ],
}, ({ hat, t, m }) => {
  const wide = 0.42 * (m.squeak ?? 0) + 0.12 * (m.lands ?? 0), pea = (i: number): Frame => {
    // They roll to the side he leans to, one a little after the other, and hop.
    const late = 0.12 * Math.sin(t * 7 - i * 0.9) * Math.min(1, Math.abs(m.lean ?? 0) * 3), z = clamp(((m.lean ?? 0) * 0.42 + late * 0.2), -0.075, 0.075), up = 0.11 * Math.sin(Math.PI * clamp((m.squeak ?? 0) * 1.4 - i * 0.08)) + 0.14 * (m.lands ?? 0) * Math.abs(Math.sin(t * 13 + i * 1.7)), o = peaAt(i)
    return at(hat, [o[0], o[1] + up, z], 0.1 * Math.sin(t * 0.8 + i), z * 5, 0.12 * Math.sin(t * 1.1 + i * 2) + 0.03 * (m.speed ?? 0) * Math.sin(t * 5 + i))
  }
  return { bones: { right: at(hat, [0, 0.05, 0], 0, wide), left: at(hat, [0, 0.05, 0], 0, -wide), pea0: pea(0), pea1: pea(1), pea2: pea(2), pea3: pea(3), pea4: pea(4) } }
}), { crown: [[0, 0.1], [0.06, 0.18], [0.2, 0.26]] })

/** A piece of somebody else's cheese: cut from a wheel as large as a cart's, two winters old, and somebody has bitten into it with teeth he has only just got. It is worn as admirals do. */
const BACK = 0.62, TIP = -0.72, HALF = 0.43, bites = [[-0.6, 0.42, 0.04, 0.17], [-0.5, 0.45, -0.1, 0.15], [-0.72, 0.4, -0.06, 0.18], [-0.43, 0.47, 0.06, 0.12]] as const
const far = (p: V3): number => Math.hypot(p[0] - TIP, p[2])
/** Of two cuts the deeper one, and where they meet the edge is as round as a knife leaves it. */
const meets = (a: number, b: number, soft: number): number => { const h = Math.max(0, soft - Math.abs(a - b)); return Math.max(a, b) + (h * h) / (4 * soft) }
const EYES = [[0.25, 0.27, 0.44, 0.115], [-0.07, 0.13, 0.285, 0.075], [0.1, 0.44, -0.12, 0.11], [0.36, 0.42, 0.16, 0.07], [0.32, 0.17, -0.475, 0.09], [-0.12, 0.3, -0.275, 0.1], [-0.2, 0.44, 0.12, 0.055], [0.08, 0.1, -0.37, 0.05], [0.43, 0.11, 0.52, 0.055]] as const
const cut = (p: V3): number => {
  const x = p[0] - TIP, c = Math.cos(HALF), s = Math.sin(HALF)
  let d = meets(meets(Math.abs(p[2]) * c - x * s - 0.012 * Math.sin(p[1] * 7), far(p) - (BACK - TIP) - 0.02 * bump(p[1] - 0.22, 0.14), 0.07), Math.abs(p[1] - 0.22) - 0.22 + 0.006 * hilly(p[0] * 5, 0, p[2] * 5), 0.055)
  // Out in the air nobody asks for its holes: with them everywhere its finest net took 12 ms at a stretch.
  if (d > 0.06) return d
  for (const [bx, by, bz, r] of bites) d = meets(d, r - Math.hypot(p[0] - bx, (p[1] - by) * 0.85, p[2] - bz), 0.035)
  for (const [ex, ey, ez, r] of EYES) d = meets(d, r - Math.hypot(p[0] - ex, (p[1] - ey) * 1.15, p[2] - ez), 0.03)
  return d
}
export const wedge = fits(hat('gruyere', 0.44, 0.9, 0.3, {
  yaw: Math.PI + 0.35,
  reach: 1.2, cell: 0.042, easy: 1, paints: { paste: 0xf1e6c6, dry: 0xd9bd80, rind: 0x6e4424 },
  skins: [{
    stuff: 'rind', paint: ['paste', 'dry', 'rind'], soft: 0.012, carve: cut, 
    // Towards its rind it is darker and drier.
    patch: (p) => 1.1 - 0.95 * smooth((far(p) - 1.02) / 0.26) - 0.5 * smooth((0.05 - Math.min(p[1], 0.44 - p[1])) / 0.05), band: () => 9, worn: (p) => Math.max(smooth((far(p) - (BACK - TIP) + 0.07) / 0.06), 0.9 * smooth((0.035 - p[1]) / 0.03)) , seam: (p) => { const y = p[1] - 0.19 - 0.05 * Math.sin(p[0] * 3 + 1); return Math.abs(p[2]) > 0.12 && p[0] > -0.35 && p[0] < 0.3 ? Math.abs(y) + 0.012 * smooth(Math.abs(p[0] + 0.02) / 0.3) * 2 : 9 },
    lumps: [{ at: [0, 0.22, 0], r: [0.8, 0.3, 0.74], box: 0.02 }],
  }],
}), { crown: [[0, 0.5], [0.44, 0.6]] })
