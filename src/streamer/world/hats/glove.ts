import { bump, each, hat, oblong, sides, through } from './millinery'

// A white glove with one finger up: what an arrow turns into when there is something to click. Only it has one, and whoever gets away from it.

/** Cotton, stuffed and sewn, with a hem of blue ribbon; the three darts on its back are as on every glove of every waiter. */
export const glove = hat('glove', 1.62, 0.5, 0.9, {
  bends: [0.35, 1.62], reach: 1.55, cell: 0.05, paints: { cotton: 0xfffaf0, blue: 0x1b5cff, dark: 0x1a1726, shade: 0xe6e8f2, brass: 0xffbd17 },
  skins: [
    { stuff: 'cloth', paint: 'cotton', worn: 0.02, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0, 0], [0, 0.42], [0.02, 0.46], [0.19, 0.46], [0.21, 0.42], [0.26, 0.37], [0.36, 0.34], [0.5, 0.36]] }, warp: ([x, y, z]) => { const k = 1 + 0.03 * Math.sin(Math.atan2(z, x) * 9) * bump(y - 0.25, 0.08); return [x * k, y, z * k] } },
    { stuff: 'silk', paint: 'blue', worn: 0.02, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0.045, 0.45], [0.05, 0.478], [0.1, 0.48], [0.15, 0.478], [0.155, 0.45]] } },
    ...each([0.04, 0.16], (y) => ({ stuff: 'yarn', paint: 'dark', line: { path: (t: number) => [0.474 * Math.cos(t * 6.2832), y, 0.474 * Math.sin(t * 6.2832)] as const, r: 0.013, steps: 60, sides: 6, closed: true } } as const)),
    {
      // The hand on every screen: the finger over the middle of the head, so that the next one sits on its tip; three knuckles, each lower than the one before; the thumb away on the other side.
      stuff: 'cloth', paint: 'cotton', worn: 0.026, soft: 0.07, seam: (p) => p[0] - 0.01, rough: (p) => 0.012 * Math.sin(p[1] * 24 + p[2] * 11) * Math.sin(p[0] * 9 + p[2] * 7) * bump(p[1] - 0.55, 0.3),
      lumps: [
        { at: [0, 0.6, 0.2], r: [0.25, 0.33, 0.44] }, { at: [0, 0.5, 0], to: [0, 1.455, 0], r: 0.19, thin: 0.165, soft: 0.1 },
        { at: [0.05, 0.86, 0.31], r: [0.235, 0.19, 0.13], soft: 0.035 }, { at: [0.055, 0.76, 0.54], r: [0.23, 0.18, 0.125], soft: 0.035 }, { at: [0.05, 0.64, 0.73], r: [0.21, 0.16, 0.11], soft: 0.035 },
        { at: [0, 0.48, -0.16], to: [0.04, 0.8, -0.56], r: 0.15, thin: 0.125, soft: 0.1 },
      ],
    },
    // Darts, black and raised.
    ...each([0.02, 0.2, 0.38], (z, i) => ({ stuff: 'yarn', paint: 'dark', line: { path: (t: number) => { const y = 0.42 + t * (0.36 - i * 0.04), w = z + 0.03 * t; return [-0.012 - 0.25 * Math.sqrt(Math.max(0, 1 - ((y - 0.6) / 0.33) ** 2 - ((w - 0.2) / 0.44) ** 2)), y, w] as const }, r: (t: number) => 0.024 * Math.sin(Math.PI * (0.12 + 0.76 * t)), steps: 12, sides: 7 } } as const)),
    ...each([0.2, 0.425, 0.63], (z, i) => ({ stuff: 'yarn', paint: 'dark', line: { path: through([0.22, 0.64 - i * 0.05, z], [0.262, 0.75 - i * 0.07, z], [0.22, 0.86 - i * 0.09, z]), r: 0.017, steps: 8, sides: 7 } } as const)),
    ...each(sides, (k) => ({ stuff: 'hard', paint: 'brass', near: 1, sheet: { at: [-0.47, 0.1, 0.06 * k], out: [-1, 0, 0], outline: oblong(0.022, 0.022, 0.008), thick: 0.03, bulge: 0.01 } } as const)),
  ],
})
