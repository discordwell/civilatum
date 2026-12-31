import { clamp, mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard, type Live } from '../craft/alive'
import { figure, show } from '../craft/figure'
import { at } from '../paint'

// A marmot who stands up to see who is coming: a pear of fat and fur, 7.6 m high for a mouse. By alp/places/rocks/marmots.ts; the young one who wants a lift is somebody else's.

const HEAD: V3 = [0.15, 5.55, 0], ARM: V3 = [0.6, 4.55, 1.02]
const flank = (p: V3): number => 0.62 - (p[0] - 0.35) * 0.9 + Math.abs(p[2]) * 0.42 + 0.12 * Math.sin(p[1] * 2.3)
export const MARMOT = figure({
  id: 'marmot', cell: 0.24, reach: 4.4,
  bones: { body: [0, 0, 0], head: HEAD, armR: ARM, armL: [ARM[0], ARM[1], -ARM[2]] },
  paints: { back: 0x8a7458, belly: 0xc79a5c, dark: 0x4c4036, grey: 0xa39a8c, black: 0x15110f, tooth: 0xe08a34, skin: 0x5a4636 },
  skins: [
    {
      stuff: 'yarn', paint: ['back', 'belly'], bone: 'body', gauge: 0.13, round: [0, 0, 0], up: [0, 1, 0], soft: 0.62, patch: flank, rough: (p) => 0.05 * Math.sin(p[1] * 5.1 + p[2] * 3.7) * Math.sin(p[0] * 4.3),
      lumps: [{ at: [-0.25, 1.7, 0], r: [1.72, 1.7, 1.72] }, { at: [0.2, 2.75, 0], r: [1.55, 1.65, 1.5] }, { at: [0.12, 4.15, 0], r: [1.2, 1.3, 1.2] }, { at: [0.05, 5.3, 0], r: [0.92, 0.95, 0.95] }, { at: [0.6, 1, 1.15], r: [1.25, 1, 0.72] }, { at: [0.6, 1, -1.15], r: [1.25, 1, 0.72] }],
    },
    { stuff: 'yarn', paint: 'dark', bone: 'body', gauge: 0.12, up: [-1, 0, 0], soft: 0.3, lumps: [{ at: [-1.5, 0.75, 0], to: [-3.7, 0.4, 0.5], r: 0.6, thin: 0.34 }] },
    { stuff: 'felt', paint: 'dark', bone: 'body', pair: true, soft: 0.1, lumps: [{ at: [0.9, 0.24, 0.95], to: [2.15, 0.15, 1.12], r: 0.32, thin: 0.22 }] },
    {
      stuff: 'yarn', paint: ['back', 'grey', 'dark'], bone: 'head', gauge: 0.1, round: HEAD, up: [-1, 0.25, 0], soft: 0.34,
      // Grey about the nose, dark on top as if he wore a cap.
      patch: (p) => 1.12 - p[0] + 0.25 * Math.abs(p[2]), band: (p) => 6.95 - p[1] - 0.16 * p[0] + 0.2 * Math.abs(p[2]),
      lumps: [{ at: [0.2, 6.4, 0], r: [1.15, 0.92, 1.03] }, { at: [1.12, 6.2, 0], r: [0.78, 0.53, 0.6] }, { at: [0.72, 5.98, 0.52], r: [0.58, 0.5, 0.42] }, { at: [0.72, 5.98, -0.52], r: [0.58, 0.5, 0.42] }],
    },
    { stuff: 'felt', paint: ['skin', 'back'], bone: 'head', pair: true, soft: 0.05, lumps: [{ at: [-0.18, 7.1, 0.74], r: [0.14, 0.3, 0.28] }] },
    { stuff: 'eye', paint: 'dark', bone: 'head', pair: true, bead: { at: [0.88, 6.68, 0.66], r: [0.2, 0.21, 0.15], out: [0.52, 0.16, 0.84] } },
    { stuff: 'felt', paint: 'black', bone: 'head', soft: 0.05, lumps: [{ at: [1.86, 6.4, 0], r: [0.14, 0.15, 0.22] }] },
    { stuff: 'hard', paint: 'tooth', bone: 'head', near: 1, lumps: [{ at: [1.68, 5.82, 0.07], r: [0.06, 0.17, 0.065], box: 0.02 }, { at: [1.68, 5.82, -0.07], r: [0.06, 0.17, 0.065], box: 0.02 }] },
    ...[-0.12, 0, 0.12].map((y, i) => ({ stuff: 'wire' as const, paint: 'grey' as const, bone: 'head' as const, pair: true, near: 1 as const, line: { path: (t: number): V3 => [1.5 + 0.25 * t, 6.18 + y * (1 + 2 * t) - 0.12 * t * t, 0.45 + 1.15 * t], r: 0.012, steps: 5, sides: 4 }, seed: i })).map(({ seed: _s, ...k }) => k),
    { stuff: 'yarn', paint: ['back', 'dark'], bone: 'armR', pair: true, gauge: 0.11, up: [0, -1, 0], soft: 0.2, patch: (p) => p[1] - 3.35, lumps: [{ at: ARM, to: [1.42, 3.55, 0.66], r: 0.46, thin: 0.27 }, { at: [1.5, 3.32, 0.56], r: [0.27, 0.32, 0.22] }] },
  ],
})
export interface MarmotPose { /** Pulled up tall, 0 to 1: something is there. */ tall?: number; /** His mouth is open: he whistles. */ calls?: number; live?: Live }
export function marmot(s: Sink, f: Frame, { tall = 0, calls = 0, live }: MarmotPose = {}): void {
  const puff = live ? breath(live.now, live.seed) : 0, body: Frame = { ...f, y: mul(f.y, 1 + 0.035 * tall + 0.006 * puff), x: mul(f.x, 1 - 0.03 * tall + 0.012 * puff), z: mul(f.z, 1 - 0.03 * tall + 0.012 * puff) }
  const rest = at(body, HEAD), look = live ? regard(live, rest, 1.5, 12) : { turn: 0, nod: 0, gaze: [0, 0] as const }
  const head = at(body, HEAD, clamp(look.turn, -1.5, 1.5), 0, 0.1 * tall + clamp(look.nod, -0.5, 0.4) + 0.24 * calls), arm = (k: 1 | -1): Frame => at(body, [ARM[0], ARM[1], ARM[2] * k], 0, 0, 0.05 * puff - 0.18 * tall)
  show(s, MARMOT, { body, head, armR: arm(1), armL: arm(-1) }, { shut: live ? blink(live.now, live.seed) : 0, gaze: look.gaze })
}
