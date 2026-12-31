import { edge, hat } from '../../hats/millinery'
import { smooth } from '../../../deadwatch/ending/mesh'
import { fits } from './make'

/** The cork of a bottle that somebody opened on the bench, and drew with on his face afterwards: one end of it is burnt. True size: 24 mm across, 45 long. */
const squeezed = ([x, y, z]: readonly [number, number, number]): readonly [number, number, number] => { const k = 1 - 0.05 * Math.exp(-(((y - 0.42) / 0.3) ** 2)) + 0.012 * Math.sin(Math.atan2(z, x) * 3 + y * 4); return [x * k + 0.05 * y * y, y, z * k] }
export const cork = fits(hat('cork', 1.12, 0.3, 0.35, {
  reach: 0.9, paints: { cork: 0xc79a6b, ring: 0x7d2338 },
  skins: [{
    stuff: 'cork', paint: ['cork', 'ring'], warp: squeezed, worn: (p) => smooth((p[1] - 0.86) / 0.3),
    // Where the wine stood.
    patch: (p) => p[1] - 0.07 - 0.02 * Math.sin(Math.atan2(p[2], p[0]) * 5),
    lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0, 0], [0, 0.29], [0.02, 0.318], [0.07, 0.324], [0.2, 0.324], [0.42, 0.324], [0.65, 0.324], [0.86, 0.324], [1, 0.322], [1.06, 0.318], [1.1, 0.3], ...edge(1.12, 0.27), [1.12, 0]] },
  }],
}), { crown: [[0, 0.27], [0.05, 0.32], [1, 0.33]] })
