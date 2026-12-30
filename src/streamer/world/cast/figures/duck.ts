import { clamp } from '../../../deadwatch/ending/mesh'
import { figure } from '../craft/figure'

// A rubber duck, out of a mould of two halves: one sees where they met. Its bill is of a harder stuff, worn pale at the tip, its eyes were painted on by hand,
// and in its belly is the squeaker. It faces +x and is as tall as cast/duck.ts has always drawn it.

const X = 0.31, Y = 1.211
/** The feathers at the end of its wing: ridges in the mould. */
const feathers = (x: number, y: number): number => 0.043 * Math.sin((y - 0.47 + 0.42 * (x + 0.2) ** 2) / 0.043)

export const DUCK = figure({
  id: 'duck', cell: 0.082, reach: 2.1,
  bones: { body: [0, 0, 0], head: [X, Y, 0], jaw: [X + 0.42, Y - 0.17, 0], wingR: [-0.08, 0.642, 0.56], wingL: [-0.08, 0.642, -0.56], footR: [0.13, 0.084, 0.311], footL: [0.13, 0.084, -0.311], tuft: [0.21, 1.824, 0] },
  paints: { skin: 0xffcb1a, wing: 0xffbf14, bill: 0xff6a18, jaw: 0xe23a22, plug: 0xfff0d0, tongue: 0xff7f8e },
  face: { at: [X + 0.5, Y + 0.12, 0.375], out: 0.66, size: 0.128, tall: 0.182 },
  skins: [
    {
      stuff: 'rubber', paint: 'skin', bone: 'body', soft: 0.24, seam: (p) => p[2],
      worn: (p) => 0.35 * clamp((p[0] + 1.05) / -0.12),
      lumps: [
        { at: [-0.1, 0.49, 0], r: [0.93, 0.5, 0.7] },
        { at: [0.32, 0.56, 0], r: [0.56, 0.5, 0.6] },
        // Its tail stands up.
        { at: [-0.8, 0.72, 0], r: [0.42, 0.19, 0.4], turn: [0, 0, -0.62], soft: 0.3 },
        // Three broad feathers, the middle one the longest.
        ...[-1, 0, 1].map((k) => ({ at: [-0.92, 0.84, 0.18 * k] as const, to: [-1.15 + 0.07 * k * k, 1.04 - 0.05 * k * k, 0.23 * k] as const, r: 0.16, thin: 0.115, soft: 0.13 })),
        { at: [0.24, 0.8, 0], to: [0.29, 1, 0], r: 0.44, soft: 0.2 },
        { at: [X, Y, 0], r: [0.665, 0.655, 0.65], bone: 'head', soft: 0.09 },
        { at: [X + 0.27, Y - 0.12, 0.3], r: 0.31, bone: 'head', soft: 0.3 },
        { at: [X + 0.27, Y - 0.12, -0.3], r: 0.31, bone: 'head', soft: 0.3 },
        // It can stand.
        { at: [0, -0.55, 0], r: [3, 0.585, 3], box: 0.02, cut: true, soft: 0.12 },
      ],
    },
    {
      stuff: 'hard', paint: 'bill', bone: 'head', soft: 0.14, cell: 0.5, worn: (p) => clamp((p[0] - X - 0.86) / 0.24), seam: (p) => p[2],
      lumps: [
        { at: [X + 0.6, Y - 0.08, 0], r: [0.42, 0.12, 0.4] },
        { at: [X + 0.86, Y - 0.075, 0], r: [0.27, 0.078, 0.37], turn: [0, 0, 0.12] },
        { at: [X + 0.56, Y + 0.02, 0], to: [X + 0.86, Y - 0.03, 0], r: 0.13, thin: 0.06 },
      ],
    },
    { stuff: 'dark', paint: 'jaw', bone: 'head', pair: true, near: 1, bead: { at: [X + 0.72, Y + 0.052, 0.115], r: [0.024, 0.016, 0.046], out: [0.25, 1, 0.45] } },
    {
      stuff: 'hard', paint: 'jaw', bone: 'jaw', soft: 0.1, cell: 0.55, worn: (p) => clamp((p[0] - X - 0.8) / 0.3) * 0.7,
      lumps: [{ at: [X + 0.64, Y - 0.2, 0], r: [0.38, 0.082, 0.35] }, { at: [X + 0.82, Y - 0.19, 0], r: [0.2, 0.06, 0.3] }],
    },
    { stuff: 'rubber', paint: 'tongue', bone: 'jaw', near: 1, cell: 0.7, lumps: [{ at: [X + 0.66, Y - 0.158, 0], r: [0.29, 0.05, 0.22] }] },
    { stuff: 'rubber', paint: 'wing', bone: 'wingR', pair: true, cell: 0.8, soft: 0.1, lumps: [{ at: [-0.09, 0.545, 0.7], r: [0.36, 0.27, 0.15], turn: [0.12, 0, 0.06] }] },
    {
      stuff: 'rubber', paint: 'wing', bone: 'wingR', pair: true, soft: 0.2, cell: 0.7, seam: (p) => feathers(p[0], p[1]),
      lumps: [
        { at: [-0.2, 0.53, 0.68], r: [0.36, 0.28, 0.12], turn: [0.14, 0, -0.08] },
        { at: [-0.48, 0.6, 0.645], r: [0.32, 0.21, 0.1], turn: [0.3, 0, -0.36] },
        { at: [-0.64, 0.66, 0.62], to: [-0.86, 0.8, 0.56], r: 0.1, thin: 0.06 },
      ],
    },
    {
      stuff: 'rubber', paint: 'bill', bone: 'footR', pair: true, soft: 0.1, cell: 0.8,
      lumps: [
        { at: [0.17, 0.075, 0.311], r: [0.24, 0.07, 0.17] },
        ...[-0.42, 0, 0.42].map((a) => ({ at: [0.12, 0.08, 0.311] as const, to: [0.12 + 0.33 * Math.cos(a), 0.052, 0.311 + 0.33 * Math.sin(a)] as const, r: 0.066, thin: 0.052 })),
        { at: [0.04, 0.11, 0.311], to: [0.01, 0.52, 0.29], r: 0.075, thin: 0.085, soft: 0.08 },
      ],
    },
    { stuff: 'hard', paint: 'plug', bone: 'body', near: 1, lathe: { at: [-0.1, 0.072, 0], axis: [0, -1, 0], rows: [[-0.03, 0.2], [0.02, 0.2], [0.035, 0.175], [0.022, 0.15], [0.018, 0.075], [0.034, 0.065], [0.03, 0.036]], sides: 26 } },
    { stuff: 'dark', paint: 'plug', bone: 'body', near: 1, lathe: { at: [-0.1, 0.072, 0], axis: [0, -1, 0], rows: [[0.029, 0.04], [0.03, 0.001]], sides: 12 } },
    {
      stuff: 'rubber', paint: 'wing', bone: 'tuft', aside: true, soft: 0.08, cell: 0.7,
      lumps: [
        { at: [0.17, 1.76, 0], to: [0.35, 2.11, 0], r: 0.12, thin: 0.06 }, { at: [0.35, 2.11, 0], to: [0.5, 2.08, 0], r: 0.06, thin: 0.04 },
        { at: [0.12, 1.78, 0], to: [0.06, 2.06, 0], r: 0.1, thin: 0.045 }, { at: [0.08, 1.76, 0], to: [-0.1, 1.93, 0], r: 0.08, thin: 0.04 },
      ],
    },
  ],
})
