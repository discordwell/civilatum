import { hex, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Figure } from '../craft/figure'

// What the ducks have on: each in the frame of a head (duck.ts), its middle in the origin, looking along +x.

/** To the nearest of `n` seams, an even number, that run from the top of a cap to its rim. */
const panels = (n: number, [x, , z]: V3): number => {
  return Math.sin((Math.atan2(z, x) * n) / 2) * Math.hypot(x, z) * (2 / n)
}

/** The skater's cap, the wrong way round. */
const CAP = figure({
  id: 'cap', cell: 0.06, reach: 1.3, bones: { head: [0, 0, 0] }, paints: { red: 0xe0301f, white: 0xfff3dc, strap: 0x8e1a1c },
  skins: [
    {
      stuff: 'felt', paint: ['red', 'white'], bone: 'head', soft: 0.06, seam: (p) => panels(6, p), worn: (p) => 0.55 * Math.max(0, 1 - Math.abs(p[1] - 0.27) / 0.09),
      lumps: [
        { at: [0, 0.235, 0], r: [0.72, 0.63, 0.705] },
        { at: [0, -0.52, 0], r: [2, 0.74, 2], box: 0.01, cut: true, soft: 0.04 },
        // The hole over the strap: it is at his forehead now.
        { at: [0.72, 0.24, 0], r: [0.4, 0.2, 0.23], cut: true, soft: 0.04 },
      ],
    },
    { stuff: 'felt', paint: 'red', bone: 'head', cell: 0.62, seam: (p) => Math.hypot((p[0] + 0.62) / 1.05, p[2]) - 0.4, worn: (p) => 0.7 * Math.max(0, (-0.98 - p[0]) / 0.12), lumps: [{ at: [-0.7, 0.25, 0], r: [0.46, 0.066, 0.5], turn: [0, 0, 0.16] }] },
    { stuff: 'felt', paint: 'strap', bone: 'head', line: { path: (t) => [0.705 * Math.cos((t - 0.5) * 0.7), 0.275, 0.705 * Math.sin((t - 0.5) * 0.7)], r: 0.034, steps: 12 } },
    // Its rim is hemmed, and so is the hole.
    { stuff: 'felt', paint: 'red', bone: 'head', line: { path: (t) => { const a = 0.3 + t * (Math.PI * 2 - 0.6); return [0.718 * Math.cos(a), 0.222, 0.703 * Math.sin(a)] }, r: 0.032, steps: 44 } },
    { stuff: 'felt', paint: 'red', bone: 'head', line: { path: (t) => { const a = (t - 0.5) * Math.PI, z = 0.235 * Math.sin(a), y = 0.232 + 0.205 * Math.cos(a); return [0.72 * Math.sqrt(Math.max(0, 1 - ((y - 0.235) / 0.63) ** 2 - (z / 0.705) ** 2)), y, z] }, r: 0.045, steps: 22, sides: 9 } },
    { stuff: 'felt', paint: 'white', bone: 'head', cell: 0.7, lumps: [{ at: [0, 0.865, 0], r: [0.085, 0.05, 0.085] }] },
  ],
})
/** Number 1's helmet: a bowl, cut off aslant from his brow to his neck. */
const BOWL = { at: [-0.05, 0.12, 0] as const, r: [0.755, 0.705, 0.745] as const }, SLANT = 0.42, BROW = 0.02
/** Where the bowl has been cut, once round: that far from the axis it is still in the plane of the cut. */
const rim = (t: number): V3 => {
  const a = t * Math.PI * 2
  let [lo, hi] = [0.2, 1]
  const p = (r: number): V3 => [BOWL.at[0] + r * Math.cos(a), BROW + SLANT * r * Math.cos(a), r * Math.sin(a)]
  for (let i = 0; i < 24; i++) {
    const r = (lo + hi) / 2, q = p(r)
    if (((q[0] - BOWL.at[0]) / BOWL.r[0]) ** 2 + ((q[1] - BOWL.at[1]) / BOWL.r[1]) ** 2 + (q[2] / BOWL.r[2]) ** 2 < 1) lo = r
    else hi = r
  }
  return p(lo)
}
const HELMET = figure({
  id: 'helmet', cell: 0.07, reach: 1.3, bones: { head: [0, 0, 0] }, paints: { shell: 0x12a3a0, white: 0xfff3dc, dark: 0x2b2438, pad: 0xf6c33c },
  skins: [
    {
      stuff: 'hard', paint: ['shell', 'white'], bone: 'head', soft: 0.01, patch: (p) => Math.abs(p[2]) - 0.125, worn: (p) => 0.3 * Math.max(0, 1 - Math.abs(p[1] - 0.8) / 0.08),
      // Turned, a box has its upper side where the cut is.
      lumps: [BOWL, { at: [BOWL.at[0] + 2 * Math.sin(Math.atan(SLANT)), BROW - 2 * Math.cos(Math.atan(SLANT)), 0], r: [4, 2, 4], box: 0, turn: [0, 0, Math.atan(SLANT)], cut: true }],
    },
    { stuff: 'rubber', paint: 'dark', bone: 'head', line: { path: rim, r: 0.032, steps: 56, closed: true, sides: 8 } },
    { stuff: 'hard', paint: 'white', bone: 'head', cell: 0.55, soft: 0.03, lumps: [{ at: [0.72, 0.39, 0], r: [0.24, 0.04, 0.4], turn: [0, 0, -0.06] }, { at: [0.1, 0.1, 0], r: [0.62, 0.8, 0.8], cut: true, soft: 0.02 }] },
    { stuff: 'felt', paint: 'dark', bone: 'head', pair: true, lathe: { at: [-0.07, -0.02, 0.62], axis: [0, 0, 1], rows: [[0, 0.27], [0.09, 0.29], [0.17, 0.27], [0.2, 0.2], [0.2, 0.001]], sides: 20 } },
    { stuff: 'hard', paint: 'pad', bone: 'head', pair: true, near: 1, lathe: { at: [-0.07, -0.02, 0.81], axis: [0, 0, 1], rows: [[0, 0.13], [0.035, 0.12], [0.045, 0.09], [0.045, 0.001]], sides: 16 } },
  ],
})
/** Foam from the bath. */
const FOAM = figure({
  id: 'foam', cell: 0.06, reach: 1.3, bones: { head: [0, 0, 0] }, paints: { foam: 0xfdf6ee },
  skins: [{
    stuff: 'rubber', paint: 'foam', bone: 'head', soft: 0.05,
    lumps: ([[0, 0.57, 0.19, 0.236], [-0.14, 0.62, -0.064, 0.27], [0.18, 0.71, -0.075, 0.19], [-0.04, 0.88, 0.053, 0.115], [0.2, 0.54, 0.05, 0.17], [-0.3, 0.5, 0.12, 0.17], [-0.22, 0.52, -0.26, 0.15], [0.07, 0.6, -0.26, 0.16],
      [-0.1, 0.76, 0.14, 0.13], [0.36, 0.55, -0.12, 0.1], [0.16, 0.55, 0.32, 0.12], [-0.46, 0.36, -0.06, 0.12]] as const).map(([x, y, z, r]) => ({ at: [x, y, z] as const, r })),
  }],
})
/** A lens that is nearly a box: `n` points round it. */
const lens = (wide: number, high: number, n = 24, square = 0.5): [number, number][] => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, p = (v: number) => Math.sign(v) * Math.abs(v) ** square
  return [wide * p(Math.cos(a)), high * p(Math.sin(a)) * (Math.sin(a) < 0 ? 1.06 - 0.1 * Math.abs(p(Math.cos(a))) : 1)]
})
/** Glasses one does not see his eyes behind, and a strap for the bends: one knows him by it from behind. */
const SHADES = figure({
  id: 'shades', cell: 0.036, reach: 1.2, bones: { head: [0, 0, 0] }, paints: { black: 0x1d1826, strap: 0xff3f7d },
  skins: [
    { stuff: 'hard', paint: 'black', bone: 'head', pair: true, sheet: { at: [0.69, 0.125, 0.36], out: [Math.cos(0.58), 0.06, Math.sin(0.58)], outline: lens(0.29, 0.205), thick: 0.075, bulge: 0.05 } },
    { stuff: 'hard', paint: 'black', bone: 'head', line: { path: (t) => [0.79 - 0.05 * Math.abs(t - 0.5) * 2, 0.215 + 0.03 * Math.sin(t * Math.PI), (t - 0.5) * 0.3], r: 0.045, steps: 8 } },
    { stuff: 'hard', paint: 'black', bone: 'head', pair: true, line: { path: (t) => [0.52 - 0.62 * t, 0.235 - 0.03 * t, 0.575 + 0.13 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5)], r: (t) => 0.05 - 0.012 * t, steps: 10 } },
    { stuff: 'felt', paint: 'strap', bone: 'head', line: { path: (t) => { const a = Math.PI * (0.53 + 0.94 * t); return [0.695 * Math.cos(a), 0.205 + 0.03 * Math.cos(a * 2), 0.695 * Math.sin(a)] }, r: 0.042, steps: 26, sides: 8 } },
  ],
})
const RIM = 0.235
/** And one through which he reads the rules. */
const SPECS = figure({
  id: 'specs', cell: 0.05, reach: 1.2, bones: { head: [0, 0, 0] }, paints: { wire: 0x9a6b2f, cord: 0x2a9d8f },
  skins: [
    // On a cord, so that he does not lose them.
    { stuff: 'yarn', paint: 'cord', bone: 'head', line: { path: (t) => { const a = Math.PI * (0.56 + 0.88 * t); return [0.7 * Math.cos(a) * (1 + 0.1 * Math.sin(t * Math.PI)), 0.02 - 0.2 * Math.sin(t * Math.PI), 0.7 * Math.sin(a)] }, r: 0.024, steps: 30, sides: 7 } },
    { stuff: 'wire', paint: 'wire', bone: 'head', pair: true, line: { path: (t) => { const a = t * Math.PI * 2, x = Math.cos(a) * RIM; return [0.62 - x * 0.56, 0.11 + Math.sin(a) * RIM, 0.37 + x * 0.82] }, r: 0.024, steps: 36, closed: true } },
    { stuff: 'wire', paint: 'wire', bone: 'head', line: { path: (t) => [0.752, 0.13 + 0.05 * Math.sin(t * Math.PI), (t - 0.5) * 0.36], r: 0.022, steps: 8 } },
    { stuff: 'wire', paint: 'wire', bone: 'head', pair: true, line: { path: (t) => [0.49 - t * 0.68, 0.15 - 0.16 * t * t * t, 0.565 + 0.11 * Math.sin(t * 1.8)], r: 0.02, steps: 10 } },
  ],
})
/** Behind where his ear would be. */
const PENCIL = figure({
  id: 'pencil', cell: 0.05, reach: 1.2, bones: { head: [0, 0, 0] }, paints: { wood: 0xffc53d, lead: 0x2b2438, rubber: 0xff8fa3 },
  skins: [
    { stuff: 'hard', paint: 'wood', bone: 'head', line: { path: (t) => [0.32 - 0.98 * t, 0.2 + 0.24 * t, -0.6], r: 0.05, steps: 3, sides: 6 } },
    { stuff: 'hard', paint: 'lead', bone: 'head', line: { path: (t) => [0.32 + 0.13 * t, 0.2 - 0.032 * t, -0.6], r: (t) => 0.05 * (1 - t) + 0.004, steps: 3, sides: 8 } },
    { stuff: 'rubber', paint: 'rubber', bone: 'head', bead: { at: [-0.68, 0.445, -0.6], r: 0.056, out: [-1, 0.2, 0] } },
  ],
})
/** The judge who likes everything: a cone of paper from somebody's birthday. */
const PARTY = figure({
  id: 'party', cell: 0.06, reach: 1.3, bones: { head: [0, 0, 0] }, paints: { paper: 0x0fa3a1, stripe: 0xfff3dc, wool: 0xff6b88 },
  skins: [
    { stuff: 'felt', paint: ['paper', 'stripe'], bone: 'head', patch: (p) => Math.sin(p[1] * 19 + Math.atan2(p[2], p[0]) * 1) * 0.05 + 0.012, lathe: { at: [0, 0.5, 0], axis: [0, 1, 0], rows: [[0, 0.31], [0.12, 0.25], [0.24, 0.185], [0.36, 0.115], [0.48, 0.045], [0.5, 0.001]], sides: 24 } },
    { stuff: 'yarn', paint: 'wool', bone: 'head', cell: 0.7, rough: (p) => 0.018 * Math.sin(p[0] * 60) * Math.sin(p[1] * 55) * Math.sin(p[2] * 58), lumps: [{ at: [0, 1, 0], r: 0.1 }] },
  ],
})
/** Mother's bow. */
const BOW = figure({
  id: 'bow', cell: 0.05, reach: 0.9, bones: { bow: [0, 0, 0] }, paints: { ribbon: 0xff6f8d, knot: 0xfff3dc },
  skins: [
    {
      stuff: 'felt', paint: 'ribbon', bone: 'bow', pair: true, soft: 0.06, rough: ([, y, z]) => 0.022 * Math.sin(y * 34) * Math.max(0, 1 - Math.abs(z - 0.16) * 5),
      lumps: [{ at: [0, 0, 0.27], r: [0.1, 0.19, 0.2] }, { at: [0.02, 0.01, 0.12], r: [0.08, 0.1, 0.13] }, { at: [-0.02, -0.17, 0.16], r: [0.05, 0.16, 0.08], turn: [0, 0.5] }, { at: [0.1, 0, 0.3], r: [0.07, 0.11, 0.1], cut: true, soft: 0.05 }],
    },
    { stuff: 'felt', paint: 'knot', bone: 'bow', lumps: [{ at: [0.03, 0, 0], r: [0.115, 0.115, 0.1] }] },
  ],
})

const wears = (it: Figure<'head'>) => (s: Sink, head: Frame): void => show(s, it, { head })
export const cap = wears(CAP), helmet = wears(HELMET), foam = wears(FOAM), shades = wears(SHADES), specs = wears(SPECS), pencil = wears(PENCIL), party = wears(PARTY)
export const bow = (s: Sink, f: Frame, ribbon?: number): void => show(s, BOW, { bow: f }, { paints: [ribbon === undefined ? undefined : hex(ribbon)] })
