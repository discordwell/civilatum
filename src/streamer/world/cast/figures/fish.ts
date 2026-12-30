import { figure } from '../craft/figure'

/** One of those in the bowl (hats/odd.ts), in the open sea (hats/works/deep.ts). */
export const FISH = figure({
  id: 'visitor', cell: 0.05, reach: 0.6, easy: 1.7, bones: { fish: [0, 0, 0], tail: [-0.2, 0, 0] }, paints: { fish: 0xff6416, fin: 0xff9a2e, belly: 0xffd27a },
  skins: [
    {
      stuff: 'rubber', paint: ['fish', 'belly'], bone: 'fish', cell: 0.55, soft: 0.06, patch: (p) => p[1] + 0.05, table: 'hand',
      lumps: [{ at: [0, 0, 0], r: [0.2, 0.135, 0.085] }, { at: [-0.12, 0, 0], to: [-0.23, 0.01, 0], r: 0.075, thin: 0.03 }, { at: [0.17, -0.02, 0], r: [0.05, 0.04, 0.04] }],
    },
    ...([1, -1] as const).map((k) => ({ stuff: 'eye', paint: 'fish', bone: 'fish', bead: { at: [0.115, 0.035, 0.068 * k], r: 0.042, out: [0.35, 0.1, k] } } as const)),
    { stuff: 'silk', paint: 'fin', bone: 'tail', worn: 0.01, sheet: { at: [-0.31, 0.01, 0], out: [0, 0, 1], outline: [[0.11, 0.015], [0.02, 0.05], [-0.13, 0.17], [-0.1, 0.02], [-0.14, -0.15], [0.02, -0.05], [0.11, -0.015]], thick: 0.014 } },
    { stuff: 'silk', paint: 'fin', bone: 'fish', worn: 0.01, sheet: { at: [-0.02, 0.15, 0], out: [0, 0, 1], outline: [[0.09, -0.03], [-0.02, 0.075], [-0.13, 0.06], [-0.1, -0.05]], thick: 0.014 } },
  ],
})
