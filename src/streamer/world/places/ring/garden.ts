import { add, along as path, hex, mix3, tube, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { Distant, lathe, puff } from '../../../roll/props/kit'
import { STUFF, type Prop, type Site } from '../../types'
import { along } from './road'

// Whoever looks after this garden is very large, and has gone in for a moment: a watering can as high as a house, a trowel left in the ground, flower pots. All at their true size for somebody of eight
// centimetres.

const { metal, gloss, wood, dirt, matt } = STUFF
const ZINC = hex(0x9fb4b8), DARK = hex(0x6f868c), BRASS = hex(0xd9a441), CLAY = hex(0xc8683a), RIM = hex(0xdb8450), DUSTY = hex(0xa9522c), EARTH = hex(0x5a3d2a), RED = hex(0xdd4531), STEEL = hex(0xb9c6cc)
const fine = (s: Sink, n: number): number => (s instanceof Distant ? Math.max(6, Math.round(n * 0.45)) : n)

const can = (s: Sink): void => {
  const f = turned([0, 0, 0], 0)
  lathe(s, f, [[0, 1.72, DARK], [0.14, 1.8], [0.3, 1.7, ZINC], [1.5, 1.66], [1.58, 1.74, DARK], [1.7, 1.74], [1.78, 1.64, ZINC], [3.5, 1.52], [3.6, 1.6, DARK], [3.74, 1.6], [3.78, 1.44], [3.6, 1.4]], ZINC, fine(s, 26), metal, 'none')
  lathe(s, f, [[3.3, 1.45], [3.32, 0.02]], hex(0x2f5a66), fine(s, 20), gloss, 'none')
  // The spout, and the rose that is to make rain of it.
  tube(s, path([[1.4, 0.8, 0], [2.6, 1.5, 0], [3.9, 3.4, 0], [4.6, 4.3, 0]], (u) => 0.5 - 0.26 * u, [0, 0, 1]), { c: ZINC, segs: fine(s, 12), stuff: metal })
  lathe(s, turned([4.5, 4.2, 0], 0, 0, -0.72), [[0, 0.26], [0.5, 0.78], [0.62, 0.8, BRASS], [0.72, 0.5], [0.74, 0.02]], BRASS, fine(s, 16), metal)
  tube(s, path([[1.2, 3.7, 0], [0.7, 5, 0], [-0.7, 5.3, 0], [-1.9, 4.6, 0], [-2.35, 3, 0], [-1.6, 1.7, 0]], () => 0.15, [0, 0, 1]), { c: DARK, segs: fine(s, 9), stuff: metal })
}
/** Its point is `deep` in the ground. */
const trowel = (s: Sink): void => {
  const f = turned([0, 0, 0], 0, 0, 0.2), rows = 7
  // The blade is a little hollow, as a hand is that wants water.
  const at = (i: number, k: number): V3 => { const u = i / rows, w = 0.95 * Math.sqrt(Math.min(1, u * 1.9)) * (1 - 0.12 * u); return add(add(add(f.o, f.y, -0.5 + 3 * u), f.z, k * w), f.x, 0.28 * k * k) }
  for (let i = 0; i < rows; i++) for (let j = -2; j < 2; j++) {
    const [a, b, c, d] = [at(i, j / 2), at(i, (j + 1) / 2), at(i + 1, (j + 1) / 2), at(i + 1, j / 2)], n: V3 = [f.x[0] * -0.9, 0.1, (j + 0.5) * 0.35]
    s.quad(a, b, c, d, n, i < 3 ? mix3(EARTH, STEEL, i / 4) : STEEL, metal)
  }
  tube(s, path([[-0.5, 2.4, 0], [-0.68, 3, 0], [-0.62, 3.3, 0]].map(([x, y, z]): V3 => [x!, y!, z!]), () => 0.15, [0, 0, 1]), { c: STEEL, segs: fine(s, 9), stuff: metal })
  lathe(s, turned([-0.62, 3.2, 0], 0, 0, 0.2), [[0, 0.24, BRASS], [0.22, 0.26], [0.24, 0.3, RED], [0.9, 0.38], [1.9, 0.34], [2.3, 0.4], [2.48, 0.3], [2.52, 0.02]], RED, fine(s, 14), wood)
  puff(s, turned([0.2, 0, 0.1], 0), [1.2, 0.42, 1.3], EARTH, fine(s, 11), dirt)
}
const POT: Parameters<typeof lathe>[2] = [[0, 0.02, DUSTY], [0.01, 1.02], [1.7, 1.38], [1.72, 1.56, RIM], [2.24, 1.6], [2.26, 1.42], [1.7, 1.28, DUSTY], [1.66, 0.02, EARTH]]
const pots = (s: Sink): void => {
  const pot = (f: ReturnType<typeof turned>, c: RGB = CLAY): void => lathe(s, f, POT, c, fine(s, 22), matt, 'none')
  pot(turned([0, 0, 0], 0))
  pot(turned([0.1, 0.62, 0.05], 1, 0.03, 0.05), mix3(CLAY, RIM, 0.4))
  // One has fallen over, and what was in it lies before it.
  pot(turned([-1.7, 1.42, 2.9], 0.5, 0, Math.PI / 2 - 0.12))
  puff(s, turned([-4.6, 0, 4.4], 0.4), [1.5, 0.5, 1.2], EARTH, fine(s, 11), dirt)
  if (!(s instanceof Distant)) for (let i = 0; i < 7; i++) puff(s, turned([-5 - Math.sin(i * 2.4) * 1.7, 0.08, 4.8 + Math.cos(i * 2.4) * 1.5], i), [0.24, 0.17, 0.2], EARTH, 6, dirt, 3)
}
const thing = (id: string, draw: (s: Sink) => void, solid: (s: Sink) => void, floor: Prop['floor']): Prop => ({ id: `ring.${id}`, draw, far: draw, solid, floor, plain: 40, seen: 330 })
const round = (s: Sink, x: number, z: number, r: number, high: number): void => lathe(s, turned([x, 0, z], 0), [[-0.4, r], [high, r]], ZINC, 10)

const THINGS: readonly (readonly [prop: Prop, s: number, side: number, yaw: number])[] = [
  [thing('can', can, (s) => round(s, 0, 0, 1.75, 3.7), 'metal'), 392.5, 10.5, 0.35],
  [thing('trowel', trowel, (s) => round(s, -0.3, 0, 0.7, 4), 'metal'), 1028, -10.6, 0.6],
  [thing('pots', pots, (s) => { round(s, 0, 0, 1.55, 2.8); round(s, -2.8, 3.4, 1.5, 2.6) }, 'stone'), 527, 10.8, 1.9],
]
/** Where they stand, for whoever sows (meadow.ts). */
export const GARDEN = THINGS.map(([, s, side]) => { const p = along(s, side); return [p.x, p.z, 4.6] as const })
export function garden(site: Site): void {
  for (const [prop, s, side, yaw] of THINGS) { const p = along(s, side); site.put(prop, p.x, p.z, { yaw: p.yaw + yaw, y: -0.08, size: prop.id === 'ring.trowel' ? 1.25 : 1 }) }
}
