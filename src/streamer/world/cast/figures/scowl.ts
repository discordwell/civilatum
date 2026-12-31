import { mix3, hex, mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, regard, type Live } from '../craft/alive'
import { figure, show, type Skin } from '../craft/figure'
import { at } from '../paint'
import { bulb, fluff, loose } from './smallstorm'

// The cloud that hangs over him alone and is cross about it: the same cotton wool as the other storms, the battery in it, and two bolts of yellow felt that it only shows when it
// means it. Its front is along +z, its foot on y 0, as roll/props/storm.ts `cloud` has it, whose place it takes.

const MID: V3 = [0, 1.16, 0]
const g = (x: number, y: number, z: number): V3 => [MID[0] + x, MID[1] + y, MID[2] + z]
const none: V3 = [0, 0, 0]
type Bone = 'cloud' | 'browA' | 'browB' | 'boltA' | 'boltB'
type Paint = 'wool' | 'ink' | 'bolt'
/** Its left side, as one looks at it, and its right one. */
const SIDES = [['A', -1], ['B', 1]] as const
const BROW = (k: number): V3 => g(0.79 * k + 0.03 * k, 0.365, 1.5), BOLT = (k: number): V3 => g(1.66 * k, -0.87, 0.31)
const SCOWL = figure({
  id: 'scowl', cell: 0.115, reach: 3.6, bones: { cloud: none, browA: BROW(-1), browB: BROW(1), boltA: BOLT(-1), boltB: BOLT(1) }, paints: { wool: 0x686299, ink: 0x302035, bolt: 0xffbd17 },
  skins: [
    ...loose<Bone, Paint>({
      stuff: 'cotton', paint: 'wool', bone: 'cloud', soft: 0.06, worn: bulb(g(0, 0, 0.1), 1.25), rough: fluff(0.9, 0.055),
      lumps: [
        { at: MID, r: [2.36, 1.155, 1.46] }, { at: g(-0.24, 0.64, 0), r: [1.29, 1.49, 1.21] },
        ...SIDES.flatMap(([, k]) => [{ at: g(1.94 * k, -0.18, 0), r: [1.14, 0.95, 1.06] as const }, { at: g(1.205 * k, 0.37 + 0.21 * k, -0.09), r: [1.07, 1.08, 1.08] as const }]),
      ],
    }, 0.1),
    ...SIDES.flatMap(([e, k]): Skin<Bone, Paint>[] => [
      { stuff: 'eye', paint: 'wool', bone: 'cloud', bead: { at: g(0.79 * k, 0.05, 1.36), r: [0.45, 0.46, 0.2], out: [0.23 * k, 0, 0.97] } },
      { stuff: 'felt', paint: 'ink', bone: `brow${e}`, aside: true, line: { path: (t) => [BROW(k)[0] + k * (1.3 * t - 0.65), BROW(k)[1] + 0.03 * Math.sin(Math.PI * t), BROW(k)[2] + 0.02 - 0.16 * t * t], r: (t) => 0.13 - 0.045 * t, steps: 10, sides: 10 } },
      { stuff: 'felt', paint: 'bolt', bone: `bolt${e}`, aside: true, near: 1, sheet: { at: [BOLT(k)[0], BOLT(k)[1] - 1.1, BOLT(k)[2]], out: [0, 0, 1], outline: ([[-0.24, 0], [0.26, 0], [0.4, -0.8], [0.52, -1.2], [0.54, -2.35], [0.1, -1.6], [-0.4, -0.85], [-0.2, -0.75]] as const).map(([x, y]) => [x * k, y + 1.1] as const), thick: 0.13, bulge: 0.02 } },
    ]),
    // The corners of its mouth hang.
    { stuff: 'felt', paint: 'ink', bone: 'cloud', line: { path: (t) => g(0.42 * (2 * t - 1), -0.36 - 0.24 * (2 * t - 1) ** 2, 1.47 - 0.07 * (2 * t - 1) ** 2), r: 0.082, steps: 12, sides: 9 } },
  ],
})
const wool = hex(0x686299), hot = hex(0xffedab), bolts = hex(0xffbd17)
/** `flash`: it lightens, 0 to 1, and its bolts are a light of their own then: in its weather felt is brown. */
export function scowl(s: Sink, f: Frame, { flash = 0, live }: { flash?: number; live?: Live } = {}): void {
  const c = at(f, none, 0, 0, -0.08 * flash), sees = live && regard(live, at(c, g(0, 0.05, 1.3), -Math.PI / 2), 0.0001)
  const brow = (k: number): Frame => at(c, BROW(k), 0, 0, k * (0.38 + 0.34 * flash)), bolt = (k: number): Frame => { const b = at(c, BOLT(k), 0, 0, k * 0.38); return { ...b, x: mul(b.x, flash), y: mul(b.y, flash) } }
  show(s, SCOWL, { cloud: c, browA: brow(-1), browB: brow(1), ...(flash > 0.02 && { boltA: bolt(-1), boltB: bolt(1) }) },
    { shut: live ? blink(live.now, live.seed + 3) : 0, wide: flash, gaze: sees?.gaze ?? [0, -0.3], lit: 0.3 + 1.8 * flash, seed: 8, paints: flash ? [mix3(wool, hot, 0.65 * flash), undefined, mul(bolts, 1 + 1.3 * flash)] : undefined })
}
