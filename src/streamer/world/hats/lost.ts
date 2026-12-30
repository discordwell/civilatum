import { smooth } from '../../deadwatch/ending/mesh'
import { at, bump, disc, each, edge, hat, oblong, PAPER, RED, round, sides, sparkle, spot, straight, tau, through, WORLD, type V3 } from './millinery'

// What is left of the deleted games: a carton, a prize, a wheel, Dad's suitcase, a jury's ten, a wagon, a cube, and the piece of cheese that was missing.

/** Corrugated cardboard, taped shut, with a barcode, the way up printed on it, and two holes to look out of. */
const BARS = [3, 1, 1, 2, 1, 3, 2, 1, 1, 1, 3, 1, 2, 2, 1, 1, 3, 1, 1, 2]
const bars = BARS.reduce<{ at: number; list: [number, number][] }>(({ at: x, list }, w, i) => ({ at: x + w, list: i % 2 ? list : [...list, [x + w / 2, w]] }), { at: 0, list: [] })
export const boxHat = hat('box', 0.98, 0.58, 0.35, {
  cell: 0.06, reach: 1.15, bones: { aid: [0, 0, 0] }, paints: { card: 0xd0975c, inner: 0xe3b681, tape: 0xe6c27e, dark: 0x1c1420, print: 0x54301f, label: PAPER, ink: 0x201a28, aid: 0xf4c79c, pad: 0xe0a272 },
  skins: [
    {
      stuff: 'card', paint: 'card', soft: 0.01, seam: (p) => (p[1] > 0.95 ? Math.abs(p[2]) : 9),
      worn: (p) => 0.75 * Math.max(bump(Math.abs(p[0]) - 0.543, 0.03) * bump(Math.abs(p[2]) - 0.656, 0.03), 0.8 * bump(p[1] - 0.96, 0.025), 0.9 * bump(p[1], 0.03)),
      // Somebody has sat on one corner of it, and its sides are no longer quite flat.
      warp: ([x, y, z]) => { const d = Math.exp(-((x + 0.5) ** 2 + (z - 0.62) ** 2 + (y - 0.95) ** 2) / 0.05), b = 0.016 * Math.cos((y - 0.48) * 3.2); return [x * (1 + b * (1 - (z / 0.66) ** 2)) + 0.09 * d, y - 0.11 * d, z * (1 + b * (1 - (x / 0.55) ** 2)) - 0.07 * d] },
      lumps: [{ at: [0, 0.48, 0], r: [0.543, 0.48, 0.656], box: 0.022 }, ...sides.map((k) => ({ at: [0.55, 0.477, 0.294 * k] as const, r: [0.12, 0.17, 0.17] as const, cut: true, soft: 0.008 }))],
    },
    // The cut edge of a hole: one sees the waves inside the card.
    ...each(sides, (k) => ({ stuff: 'card', paint: 'inner', worn: 0.6, line: { path: (t: number): V3 => { const a = t * tau, r = 0.172 + 0.006 * Math.sin(a * 23); return [0.538, 0.477 + r * Math.sin(a), 0.294 * k + r * Math.cos(a)] }, r: 0.022, steps: 48, sides: 7, closed: true } } as const)),
    ...each(sides, (k) => ({ stuff: 'dark', paint: 'dark', sheet: { at: [0.5, 0.477, 0.294 * k], out: [1, 0, 0], outline: disc(0.17, 22), thick: 0.01 } } as const)),
    // Tape, over the top and a hand down each side.
    { stuff: 'hard', paint: 'tape', worn: -0.35, sheet: { at: [0, 0.967, 0], out: [0, 1, 0], up: [1, 0, 0], outline: oblong(0.672, 0.105), thick: 0.016 } },
    ...each(sides, (k) => ({ stuff: 'hard', paint: 'tape', worn: -0.35, sheet: { at: [0, 0.82, 0.668 * k], out: [0, 0, k], outline: [[0.105, -0.15], [0.105, 0.155], [-0.105, 0.155], [-0.105, -0.17], [-0.06, -0.15], [-0.02, -0.175], [0.03, -0.152], [0.07, -0.172]], thick: 0.012 } } as const)),
    // The way up: two arrows over a line, printed at both sides and behind.
    ...[[0, 1], [0, -1], [-1, 0]].flatMap(([bx, bz]) => {
      const out: V3 = [bx!, 0, bz!], right: V3 = [bz!, 0, -bx!], p = (u: number, y: number): V3 => [out[0] * 0.555 + right[0] * u, y, out[2] * 0.668 + right[2] * u]
      return [
        ...each([-0.09, 0.09], (u) => ({ stuff: 'card', paint: 'print', sheet: { at: p(0.24 + u, 0.24), out, outline: [[0.022, -0.105], [0.022, 0.01], [0.062, 0.01], [0, 0.105], [-0.062, 0.01], [-0.022, 0.01], [-0.022, -0.105]], thick: 0.008 } } as const)),
        { stuff: 'card', paint: 'print', sheet: { at: p(0.24, 0.105), out, outline: oblong(0.16, 0.013), thick: 0.008 } } as const,
      ]
    }),
    // A barcode, behind, where one sees it all day.
    { stuff: 'card', paint: 'label', worn: 0, sheet: { at: [-0.552, 0.62, -0.2], out: [-1, 0, 0], outline: oblong(0.25, 0.17, 0.015), thick: 0.012 } },
    ...each(bars.list, ([x, w]) => ({ stuff: 'card', paint: 'ink', near: 1, sheet: { at: [-0.561, 0.645, -0.2 + (x / bars.at - 0.5) * 0.42], out: [-1, 0, 0], outline: oblong((w * 0.42) / bars.at / 2, 0.105), thick: 0.004 } } as const)),
    { stuff: 'card', paint: 'ink', near: 1, sheet: { at: [-0.561, 0.505, -0.2], out: [-1, 0, 0], outline: oblong(0.15, 0.012), thick: 0.004 } },
    // It has taken a fall for him: a plaster on every side, until it is as good as new.
    ...([[1, 0, 0.555, 1], [-1, 0, 0.56, -1], [0, 1, 0.668, 1], [0, -1, 0.668, -1]] as const).flatMap(([x, z, r, k]) => {
      const out: V3 = [x, 0, z], up: V3 = [z * 0.7 * k, 0.72, -x * 0.7 * k], o = (d: number): V3 => [x * (r + d), 0.6, z * (r + d)]
      return [
        { stuff: 'cloth', paint: 'aid', bone: 'aid', aside: true, worn: 0.016, sheet: { at: o(0.012), out, up, outline: oblong(0.075, 0.27, 0.05), thick: 0.02 } } as const,
        { stuff: 'cloth', paint: 'pad', bone: 'aid', aside: true, worn: 0.03, sheet: { at: o(0.02), out, up, outline: oblong(0.075, 0.085), thick: 0.02, bulge: 0.012 } } as const,
      ]
    }),
  ],
}, ({ hat: f, m: { works = 0 } }) => ({ bones: { aid: works < 0.1 ? undefined : f } }))

/** The prize of the Cone Rally: a rubber cone like all the others, sprayed gold in a hurry. One sees the orange where it has been picked up. */
export const golden = hat('cone', 1.2006, 1, 0.6, {
  bends: [0.2, 1.2006], reach: 1.3, cell: 0.055, paints: { gold: 0xffb01c, pale: 0xffd670, orange: 0xf0641c },
  skins: [
    { stuff: 'rubber', paint: 'orange', worn: 0.15, soft: 0.02, lumps: [{ at: [0, 0.055, 0], r: [0.45, 0.055, 0.45], box: 0.045 }] },
    { stuff: 'foil', paint: ['gold', 'orange'], worn: -0.2, soft: 0.03, patch: (p) => { const e = Math.max(Math.abs(p[0]), Math.abs(p[2])); return (0.452 - e) + 0.03 * Math.sin(p[0] * 17 + p[2] * 9) - 0.05 * smooth((0.1 - p[1]) / 0.05) }, lumps: [{ at: [0, 0.128, 0], r: [0.445, 0.05, 0.445], box: 0.045 }] },
    {
      stuff: 'foil', paint: ['gold', 'pale', 'orange'], worn: 0.05, patch: (p) => Math.min(Math.abs(p[1] - 0.565), Math.abs(p[1] - 0.92)) - 0.085, band: (p) => 1.155 + 0.02 * Math.sin(Math.atan2(p[2], p[0]) * 5) - p[1],
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[0.165, 0.42], [0.18, 0.39], [0.22, 0.365], [0.48, 0.295], [0.482, 0.3], [0.65, 0.255], [0.652, 0.248], [0.835, 0.199], [0.837, 0.204], [1.005, 0.158], [1.007, 0.152], [1.15, 0.114], [1.19, 0.1], [1.2006, 0.085], [1.2006, 0]] },
    },
  ],
}, undefined, (s, { hat: f, t }) => {
  // What everybody sees in a prize.
  for (const [i, [y, r, a]] of ([[0.394, 0.33, 0.1], [0.765, 0.225, 1.45]] as const).entries()) sparkle(s, at(at(f, [0, y, 0], a), [0, 0, r], 0, -0.26), 0.05 + 0.085 * Math.max(0, Math.sin(t * 2.1 + i * 2.4)))
})

/** The stunt car's fourth wheel: it hit the edge of a ramp. The goggles are still miraculously intact. */
const bitten = ([x, y, z]: V3): V3 => {
  const a = Math.atan2(z, x), r = Math.hypot(x, z), by = Math.exp(-(((a - 2.3) / 0.42) ** 2)) * smooth((r - 0.3) / 0.35)
  return [x * (1 - 0.24 * by), y * (1 - 0.2 * by), z * (1 - 0.24 * by)]
}
export const goggles = hat('goggles', 0.636, 1.29, 0.45, {
  reach: 1.05, paints: { tyre: 0x34343f, rim: 0xb4bccb, white: 0xf2ead8, strap: 0xe0283a, frame: 0x2a2433, glass: 0x26b0ff, glare: 0xeaffff },
  skins: [
    // It lies on its side, and he looks over it.
    { stuff: 'rubber', paint: ['tyre', 'white'], worn: 0.55, warp: bitten, patch: (p) => (p[1] > 0.5 ? Math.abs(Math.hypot(p[0], p[2]) - 0.545) - 0.034 : p[1] < 0.05 ? Math.abs(Math.hypot(p[0], p[2]) - 0.5) - 0.034 : 1), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0, 0], [0, 0.42], [0.02, 0.55], [0.075, 0.655], [0.15, 0.69], [0.4, 0.69], [0.475, 0.655], [0.53, 0.58], [0.545, 0.5], [0.52, 0.42], [0.45, 0.4]] } },
    ...round(20).flatMap((a) => each([0.12, 0.45], (y, i) => ({ stuff: 'rubber', paint: 'tyre', worn: 0.5, warp: bitten, sheet: { at: spot(a + i * 0.157, 0.7, y), out: spot(a + i * 0.157, 1, (y - 0.285) * 1.1), up: spot(a + i * 0.157 + tau / 4, i ? 0.45 : -0.45, 1), outline: oblong(0.062, 0.1), thick: 0.075 } } as const))),
    { stuff: 'tin', paint: 'rim', worn: 0.12, warp: bitten, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[0.46, 0.44], [0.545, 0.425], [0.55, 0.395], [0.5, 0.37], [0.47, 0.3], [0.5, 0.2], [0.55, 0.15], ...edge(0.6, 0.145), [0.61, 0.1], [0.636, 0.07], [0.636, 0]] } },
    ...each(round(5, 0.3), (a) => ({ stuff: 'wire', paint: 'rim', near: 1, lathe: { at: spot(a, 0.245, 0.47), axis: [0, 1, 0], sides: 6, rows: [[0, 0.04], [0.05, 0.04], [0.055, 0.03], [0.055, 0]] } } as const)),
    // Its strap runs once round the tyre.
    { stuff: 'cloth', paint: 'strap', worn: 0.03, warp: bitten, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0.225, 0.69], [0.225, 0.748], [0.285, 0.752], [0.345, 0.748], [0.345, 0.69]] } },
    { stuff: 'wire', paint: 'rim', near: 1, warp: bitten, line: { path: (t) => { const a = t * tau + tau / 8, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return spot(2.75 + 0.09 * Math.cos(a) * k, 0.765, 0.285 + 0.1 * Math.sin(a) * k) }, r: 0.018, steps: 24, sides: 6, closed: true } },
    ...sides.flatMap((k) => {
      const out: V3 = [0.89, 0, 0.45 * k], o = (d: number): V3 => [0.62 + out[0] * d, 0.315, 0.315 * k + out[2] * d]
      return [
        { stuff: 'rubber', paint: 'strap', lathe: { at: o(-0.08), axis: out, sides: 36, rows: [[0, 0.3], [0.08, 0.305], [0.13, 0.29], [0.14, 0.25]] } } as const,
        { stuff: 'rubber', paint: 'frame', lathe: { at: o(0.03), axis: out, sides: 36, rows: [[0, 0.27], [0.05, 0.272], [0.085, 0.25], [0.09, 0.215], [0.06, 0.2]] } } as const,
        { stuff: 'gel', paint: 'glass', worn: 0, lathe: { at: o(0.075), axis: out, sides: 30, rows: [[0, 0.215], [0.03, 0.19], [0.05, 0.12], [0.056, 0]] } } as const,
        { stuff: 'hard', paint: 'glare', near: 1, sheet: { at: [o(0.128)[0] + 0.045 * k * 0.45, 0.35, o(0.128)[2] - 0.045], out, up: [-0.25, 1, 0.5], outline: oblong(0.018, 0.085, 0.012), thick: 0.006 } } as const,
      ]
    }),
    { stuff: 'rubber', paint: 'strap', cell: 0.6, soft: 0.04, lumps: [{ at: [0.72, 0.37, -0.08], to: [0.72, 0.37, 0.08], r: 0.055 }] },
  ],
})

/** Vulcanised fibre and leather straps, brass, and a label from a hotel. It wears what Dad left on the roof. */
export const dad = hat('dad', 1.362, 1.63, 0.15, {
  yaw: -tau / 4, cell: 0.06, reach: 1.4, paints: { red: 0xd4253a, strap: 0x5c3324, brass: 0xe8b13a, frame: 0x2c2440, lens: 0x9fe4ff, label: PAPER, sea: 0x2a78cf, sun: 0xf6a01c, thread: 0xf0c890 },
  skins: [
    {
      stuff: 'leather', paint: 'red', soft: 0.02, seam: (p) => p[0] - 0.05,
      worn: (p) => 0.75 * Math.max(bump(Math.abs(p[2]) - 0.86, 0.06) * Math.max(bump(p[1] - 0.04, 0.1), bump(p[1] - 1.06, 0.1)), 0.6 * bump(p[1] - 0.02, 0.05)),
      lumps: [{ at: [0, 0.548, 0], r: [0.355, 0.54, 0.88], box: 0.13 }],
    },
    // Corners somebody has nailed on.
    ...sides.flatMap((k) => sides.flatMap((u) => each([0.09, 1.005], (y) => ({ stuff: 'leather', paint: 'strap', near: 1, worn: 0.35, cell: 0.7, soft: 0.04, lumps: [{ at: [0.265 * k, y + (y < 0.5 ? 0.02 : 0), 0.79 * u], r: [0.115, 0.12, 0.115], box: 0.1 }] } as const)))),
    ...each(sides, (u) => ({ stuff: 'leather', paint: 'strap', worn: 0.25, line: { path: (t: number): V3 => { const a = t * tau, q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.32; return [0.372 * q(Math.cos(a)), 0.552 + 0.548 * q(Math.sin(a)), 0.535 * u] }, r: 0.017, steps: 72, sides: 6, closed: true }, warp: ([x, y, z]: V3): V3 => [x, Math.max(0, y), 0.535 * u + (z - 0.535 * u) * 4.2] } as const)),
    ...each(sides, (u) => ({ stuff: 'wire', paint: 'brass', line: { path: (t: number): V3 => { const a = t * tau + tau / 8, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [0.402, 0.86 + 0.06 * Math.sin(a) * k, 0.535 * u + 0.1 * Math.cos(a) * k] }, r: 0.017, steps: 28, sides: 7, closed: true } } as const)),
    // The handle, sewn; the next hat stands on it.
    { stuff: 'leather', paint: 'strap', worn: 0.45, line: { path: through([0, 1.08, -0.2], [0, 1.24, -0.23], [0, 1.31, -0.12], [0, 1.315, 0], [0, 1.31, 0.12], [0, 1.24, 0.23], [0, 1.08, 0.2]), r: 0.047, steps: 40, sides: 10 } },
    ...each(sides, (u) => ({ stuff: 'wire', paint: 'brass', lathe: { at: [0, 1.07, 0.2 * u], axis: [0, 1, 0], sides: 14, rows: [[0, 0.09], [0.03, 0.09], [0.045, 0.06], [0.06, 0.055]] } } as const)),
    // GREETINGS, and a sun going down into the sea; behind, where one rides and sees it.
    { stuff: 'card', paint: 'label', worn: 0.3, sheet: { at: [-0.358, 0.62, 0.02], out: [-1, 0, 0], up: [0, 1, 0.3], outline: disc(0.27, 24, 0.19), thick: 0.012 } },
    { stuff: 'card', paint: 'sun', near: 1, sheet: { at: [-0.367, 0.64, 0.01], out: [-1, 0, 0], up: [0, 1, 0.3], outline: disc(0.085, 16), thick: 0.004 } },
    { stuff: 'card', paint: 'sea', near: 1, sheet: { at: [-0.369, 0.555, -0.01], out: [-1, 0, 0], up: [0, 1, 0.3], outline: [[0.19, -0.02], [0.12, 0.045], [0.06, 0.02], [0, 0.045], [-0.06, 0.02], [-0.12, 0.045], [-0.19, -0.02], [-0.12, -0.075], [0, -0.09], [0.12, -0.075]], thick: 0.004 } },
    // His glasses.
    ...sides.flatMap((u) => [
      { stuff: 'hard', paint: 'frame', worn: 0.1, line: { path: (t: number): V3 => { const a = t * tau, q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62; return [0.475 - 0.03 * Math.abs(Math.cos(a)), 0.629 + 0.225 * q(Math.sin(a)), 0.352 * u + 0.285 * q(Math.cos(a))] }, r: 0.05, steps: 56, sides: 10, closed: true } } as const,
      { stuff: 'gel', paint: 'lens', worn: 0, sheet: { at: [0.462, 0.629, 0.352 * u], out: [1, 0, 0], outline: Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * tau, q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62; return [0.27 * q(Math.cos(a)), 0.21 * q(Math.sin(a))] as const }), thick: 0.03, bulge: 0.035 } } as const,
      { stuff: 'hard', paint: 'frame', line: { path: through([0.44, 0.72, 0.66 * u], [0.38, 0.73, 0.8 * u], [0.12, 0.735, 0.915 * u], [-0.12, 0.69, 0.92 * u]), r: 0.034, steps: 14, sides: 8 } } as const,
    ]),
    { stuff: 'hard', paint: 'frame', line: { path: through([0.47, 0.69, -0.1], [0.505, 0.735, 0], [0.47, 0.69, 0.1]), r: 0.042, steps: 10, sides: 9 } },
  ],
})

/** What a program shows when there is nothing yet: a cube. Somebody has cast it in concrete, and scratched its corners in with a nail. */
export const cube = hat('cube', 0.89, 1, 0, {
  cell: 0.05, reach: 0.85, paints: { grey: 0x9da1a9, mark: 0x4e4c50 },
  skins: [
    {
      stuff: 'stone', paint: 'grey', soft: 0.02, rough: ([x, y, z]) => 0.004 * Math.sin(x * 23 + y * 17) * Math.sin(z * 21),
      seam: (p) => (p[1] - 0.31) * (p[1] - 0.6) * 3.4, worn: (p) => 0.8 * Math.max(bump(Math.abs(p[0]) - 0.44, 0.03) * bump(Math.abs(p[2]) - 0.44, 0.03), bump(p[1] - 0.885, 0.025) * Math.max(bump(Math.abs(p[0]) - 0.44, 0.05), bump(Math.abs(p[2]) - 0.44, 0.05))),
      lumps: [
        { at: [0, 0.445, 0], r: 0.445, box: 0.026 }, { at: [-0.46, 0.9, 0.44], r: 0.13, cut: true, soft: 0.02 }, { at: [-0.42, 0.93, 0.33], r: 0.08, cut: true, soft: 0.02 }, { at: [0.47, 0, -0.45], r: 0.1, cut: true, soft: 0.02 },
        ...[[-0.445, 0.5, -0.2, 0.045], [-0.45, 0.32, 0.12, 0.032], [-0.45, 0.7, -0.05, 0.026], [0.15, 0.38, 0.45, 0.04], [-0.2, 0.62, 0.45, 0.03], [0.22, 0.7, 0.45, 0.024], [0.45, 0.3, 0.2, 0.04], [0.1, 0.895, -0.2, 0.034], [-0.2, 0.895, -0.05, 0.024], [0.2, 0.5, -0.45, 0.04]].map(([x, y, z, r]) => ({ at: [x!, y!, z!] as const, r: r!, cut: true, soft: 0.01 })),
      ],
    },
    ...round(4).flatMap((a) => {
      const f = at(WORLD, WORLD.o, a), p = (u: number, v: number): V3 => [f.x[0] * u + f.z[0] * 0.446, 0.445 + v, f.x[2] * u + f.z[2] * 0.446]
      return sides.flatMap((k) => each([[[0.2, 0.355], [0.37, 0.358]], [[0.357, 0.37], [0.35, 0.2]]] as const, ([[a0, b0], [a1, b1]]) => ({ stuff: 'stone', paint: 'mark', near: 1, line: { path: straight(p(a0 * k, b0 * k), p(a1 * k, b1 * k)), r: 0.011, steps: 3, sides: 5 } } as const)))
    }),
  ],
})

/** Small enough to leave the ox at home: carved, nailed and covered with a piece of somebody's sheet. */
const HOOPS = [-0.76, -0.38, 0, 0.38, 0.76]
/** The cloth over the hoops: `u` along it, `v` over it, each from -1 to 1. It hangs a little between them. */
const canvas = (x: number, a: number): V3 => { const near = Math.min(...HOOPS.map((h) => Math.abs(x - h))), sag = 1 - 0.05 * smooth(near / 0.19); return [x, 0.47 + 0.55 * sag * Math.cos(a), 0.385 * sag * Math.sin(a)] }
export const wagon = hat('wagon', 1.045, 1.32, 0.25, {
  cell: 0.055, reach: 1.25, bones: { front: [0.51, 0.225, 0], back: [-0.51, 0.225, 0] }, paints: { oak: 0x9a5433, board: 0xd48a44, sheet: 0xffeccb, hoop: 0xc98f4e, iron: 0x4b4a58, dark: 0x1e1520, red: 0xcf3a34 },
  skins: [
    { stuff: 'wood', paint: 'oak', up: [1, 0, 0], worn: 0.5, soft: 0.01, lumps: [{ at: [0, 0.115, 0], r: [0.23, 0.115, 0.24], box: 0.02 }] },
    // Its sides are two planks each, with a gap between them.
    ...sides.flatMap((k) => each([0.245, 0.375], (y, i) => ({ stuff: 'wood', paint: 'board', worn: 0.35 + 0.25 * i, sheet: { at: [0, y + 0.015, 0.35 * k], out: [0, 0.02 * i, k], up: [1, 0, 0], outline: oblong(0.056, 0.765, 0.012), thick: 0.056 } } as const))),
    ...sides.flatMap((k) => each([0.245, 0.375], (y) => ({ stuff: 'wood', paint: 'board', worn: 0.5, sheet: { at: [0.752 * k, y + 0.015, 0], out: [k, 0, 0], up: [0, 0, 1], outline: oblong(0.056, 0.35, 0.012), thick: 0.052 } } as const))),
    { stuff: 'wood', paint: 'board', worn: 0.6, sheet: { at: [0, 0.215, 0], out: [0, 1, 0], up: [1, 0, 0], outline: oblong(0.34, 0.75), thick: 0.05 } },
    ...each(sides, (k) => ({ stuff: 'wood', paint: 'oak', up: [1, 0, 0], worn: 0.3, line: { path: straight([-0.79, 0.462, 0.375 * k], [0.79, 0.462, 0.375 * k]), r: 0.036, steps: 4, sides: 8 } } as const)),
    // The sheet, tied down.
    {
      stuff: 'cloth', paint: 'sheet', worn: 0.024, lathe: { at: [0, 0, 0], axis: [1, 0, 0], sides: 26, arc: [-tau / 4 - 1.62, 1.62 - tau / 4], rows: Array.from({ length: 17 }, (_, i) => [-0.8 + i * 0.1, 0.5] as const) },
      warp: ([x, y, z]: V3): V3 => { const a = Math.atan2(y, z) - tau / 4; return canvas(x * 0.99, -a) },
    },
    ...each(HOOPS, (x) => ({ stuff: 'cloth', paint: 'hoop', worn: 0.03, line: { path: (t: number): V3 => { const [, y, z] = canvas(x, (t - 0.5) * Math.PI); return [x, y + 0.006, z * 1.012] }, r: 0.02, steps: 24, sides: 6 } } as const)),
    // Its ends are drawn together with a cord, but for a hole.
    ...each(sides, (k) => ({
      stuff: 'cloth', paint: 'sheet', worn: 0.024, lathe: { at: [0.77 * k, 0.7, 0], axis: [k, 0, 0], sides: 72, every: 24, rows: [[0, 0.4], [0.035, 0.33], [0.06, 0.26], [0.06, 0.205]] },
      warp: ([x, y, z]: V3): V3 => { const a = Math.atan2(z, y - 0.7), r = Math.hypot(z, y - 0.7), low = Math.cos(a) < -0.3 ? 0.62 : 1, rim = smooth((r - 0.2) / 0.2); return [x + k * 0.016 * Math.cos(a * 8) * (1 - rim), Math.max(0.475, 0.7 + (y - 0.7) * (0.8 + (low - 0.8 + (Math.cos(a) > 0 ? -0.12 : 0)) * rim)), z * (1 - 0.06 * rim)] },
    } as const)),
    ...each(sides, (k) => ({ stuff: 'yarn', paint: 'hoop', line: { path: (t: number): V3 => { const a = t * tau; return [0.832 * k, 0.7 + 0.168 * Math.sin(a), 0.205 * Math.cos(a)] }, r: 0.017, steps: 36, sides: 6, closed: true } } as const)),
    ...each(sides, (k) => ({ stuff: 'dark', paint: 'dark', sheet: { at: [0.815 * k, 0.7, 0], out: [k, 0, 0], outline: disc(0.205, 20, 0.168), thick: 0.01 } } as const)),
    // The next one stands on a peg.
    { stuff: 'wood', paint: 'oak', worn: 0.4, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 14, rows: [[1, 0.09], [1.03, 0.085], [1.045, 0.06], [1.045, 0]] } },
    // Four wheels: iron round wood.
    ...sides.flatMap((u) => sides.flatMap((k) => {
      const x = 0.51 * u, o = (z: number): V3 => [x, 0.225, z * k], bone = u > 0 ? 'front' as const : 'back' as const
      return [
        { stuff: 'iron', paint: 'iron', bone, worn: 0.35, lathe: { at: o(0.445), axis: [0, 0, 1], sides: 30, rows: [[-0.032, 0.195], [-0.032, 0.222], [0.032, 0.222], [0.032, 0.195]] } } as const,
        { stuff: 'wood', paint: 'red', bone, worn: 0.45, lathe: { at: o(0.445), axis: [0, 0, 1], sides: 30, rows: [[-0.028, 0.15], [-0.03, 0.198], [0.03, 0.198], [0.028, 0.15], [-0.028, 0.15]] } } as const,
        ...each(round(4), (a) => ({ stuff: 'wood', paint: 'red', bone, worn: 0.45, up: [Math.cos(a / 2), Math.sin(a / 2), 0], line: { path: straight([x - 0.17 * Math.cos(a / 2), 0.225 - 0.17 * Math.sin(a / 2), 0.445 * k], [x + 0.17 * Math.cos(a / 2), 0.225 + 0.17 * Math.sin(a / 2), 0.445 * k]), r: 0.02, steps: 2, sides: 6 } } as const)),
        { stuff: 'wood', paint: 'oak', bone, worn: 0.3, lathe: { at: o(0.38), axis: [0, 0, k], sides: 14, rows: [[0, 0.05], [0.1, 0.05], [0.12, 0.035], [0.12, 0]] } } as const,
      ]
    })),
  ],
}, ({ hat: f, m: { turn = 0 } }) => ({ bones: { front: at(f, [0.51, 0.225, 0], 0, 0, -turn * 1.7), back: at(f, [-0.51, 0.225, 0], 0, 0, -turn * 1.7) } }))

/** The jury's, or rather the tenth duck's: plywood on a broomstick, painted by somebody who meant every stroke of it. It stands in a rubber foot. */
export const ten = hat('ten', 1.42, 0.48, 0.5, {
  yaw: 0.43 - tau / 4, bends: [0.2, 1.42], reach: 1.45, paints: { ply: 0xe2b277, paper: 0xfff6dc, ink: 0x211a2c, pole: 0xc98b4a, rubber: 0x34303f, tape: RED },
  skins: [
    { stuff: 'rubber', paint: 'rubber', worn: 0.12, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 28, rows: [[0, 0], [0, 0.2], [0.03, 0.215], [0.08, 0.205], [0.12, 0.14], [0.16, 0.075], [0.2, 0.066], [0.2, 0.05]] } },
    { stuff: 'wood', paint: 'pole', worn: 0.55, line: { path: straight([0, 0.12, 0], [0, 0.86, 0]), r: 0.044, steps: 4, sides: 12 } },
    { stuff: 'cloth', paint: 'tape', worn: 0.02, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 16, rows: [[0.66, 0.045], [0.66, 0.055], [0.79, 0.056], [0.79, 0.045]] } },
    { stuff: 'wood', paint: 'ply', up: [0, 0, 1], worn: 0.7, soft: 0.01, cell: 0.7, lumps: [{ at: [0, 1.09, 0], r: [0.036, 0.33, 0.345], box: 0.02 }] },
    ...sides.flatMap((k) => [
      { stuff: 'card', paint: 'paper', worn: 0.12, sheet: { at: [0.038 * k, 1.09, 0], out: [k, 0, 0], outline: oblong(0.315, 0.3, 0.02), thick: 0.01 } } as const,
      // One stroke for the one and its nose, one for the nought.
      { stuff: 'hard', paint: 'ink', worn: -0.6, line: { path: through([0.046 * k, 1.23, 0.235 * k], [0.05 * k, 1.29, 0.16 * k], [0.05 * k, 1.27, 0.13 * k], [0.05 * k, 1.08, 0.137 * k], [0.046 * k, 0.9, 0.125 * k]), r: 0.035, steps: 24, sides: 8 }, warp: ([x, y, z]: V3): V3 => [k * (0.044 + (Math.abs(x) - 0.044) * 0.25), y, z] } as const,
      { stuff: 'hard', paint: 'ink', worn: -0.6, line: { path: (t: number): V3 => { const a = t * tau; return [0.048 * k, 1.09 + 0.185 * Math.sin(a), (-0.105 - 0.115 * Math.cos(a) + 0.02 * Math.sin(a)) * k] }, r: 0.036, steps: 36, sides: 8, closed: true }, warp: ([x, y, z]: V3): V3 => [k * (0.044 + (Math.abs(x) - 0.044) * 0.25), y, z] } as const,
      ...each([-0.09, 0.09], (z) => ({ stuff: 'wire', paint: 'rubber', near: 1, bead: { at: [0.042 * k, 0.8, z], r: [0.008, 0.017, 0.017], out: [k, 0, 0] } } as const)),
    ]),
  ],
})

/** The piece that is missing: the shark had it. He looks at the hole in his cheese, and puts it on. */
const HALF = 0.42, LONG = 1.25, HIGH = 0.6
const onCut = (k: number, r: number, y: number, size: number): readonly [number, number, number, number] => [-0.5 + Math.cos(HALF) * r, y, k * Math.sin(HALF) * r, size]
const HOLES = [onCut(1, 0.45, 0.24, 0.1), onCut(1, 0.74, 0.42, 0.085), onCut(1, 0.95, 0.17, 0.095), onCut(1, 0.3, 0.45, 0.05), onCut(1, 0.68, 0.12, 0.05), onCut(-1, 0.5, 0.36, 0.1), onCut(-1, 0.86, 0.22, 0.11), onCut(-1, 0.78, 0.5, 0.06),
  onCut(-1, 0.36, 0.15, 0.055), [0.28, HIGH, 0.12, 0.085], [0.02, HIGH, -0.03, 0.05], [0.46, HIGH, -0.2, 0.06]] as const
/** Two knives, and the round of the wheel it came out of: metres to them, more than nothing outside. */
const knives = (x: number, z: number, r: number): number => Math.max(Math.abs(z) * Math.cos(HALF) - (x + 0.5) * Math.sin(HALF), Math.hypot(x + 0.5, z) - r)
/** The same cheese as his: paste with real holes, and a rind of red wax that is thicker than one thinks. */
export const wedge = hat('wedge', HIGH, 0.7, 0.55, {
  cell: 0.038, reach: 1, paints: { paste: 0xffc62c, deep: 0xf2a21c, wax: 0xe8202c },
  skins: [
    { stuff: 'cheese', paint: 'paste', soft: 0.02, carve: ([x, y, z]) => Math.max(knives(x, z, LONG - 0.06), ...HOLES.map(([a, b, c, r]) => r - Math.hypot(x - a, y - b, z - c))), lumps: [{ at: [0.1, HIGH / 2, 0], r: [0.66, HIGH / 2, 0.6], box: 0.025 }] },
    { stuff: 'rubber', paint: 'wax', worn: 0.05, soft: 0.02, cell: 0.9, carve: ([x, , z]) => Math.max(knives(x, z, LONG) - 0.006, LONG - 0.115 - Math.hypot(x + 0.5, z)), lumps: [{ at: [0.5, HIGH / 2, 0], r: [0.3, HIGH / 2, 0.6], box: 0.03 }] },
  ],
})
