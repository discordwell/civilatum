import { hex, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show } from '../craft/figure'

// What Grandma has with her: a rubber ring, something against the sun, wool.

const R = 0.79, THICK = 0.285
/** Blown up as hard as it goes: a seam inside, a valve, eight stripes. It lies flat round the origin. */
const RING = figure({
  id: 'ring', cell: 0.1, reach: 1.2, bones: { ring: [0, 0, 0] }, paints: { white: 0xfff3dc, red: 0xe8344a, valve: 0xfff8ea },
  skins: [
    {
      stuff: 'rubber', paint: ['white', 'red'], bone: 'ring',
      patch: ([x, , z]) => 0.2 * Math.sin(Math.atan2(z, x) * 4 + 0.4), seam: ([x, y, z]) => (Math.hypot(x, z) < R ? y : 9),
      // Where it is glued the skin puckers.
      line: { path: (t) => { const a = t * Math.PI * 2; return [Math.cos(a) * R, 0, Math.sin(a) * R] }, r: (t) => THICK + 0.007 * Math.cos(t * Math.PI * 2 * 26), steps: 72, closed: true, sides: 22 },
    },
    { stuff: 'rubber', paint: 'valve', bone: 'ring', near: 1, lathe: { at: [0.5, 0.262, 0.62], axis: [0.1, 1, 0.1], rows: [[-0.02, 0.05], [0.05, 0.042], [0.055, 0.056], [0.085, 0.056], [0.09, 0.001]], sides: 12 } },
  ],
})
/** Two dark glasses, hung over her own: in the space of her head (granny.ts). */
const SUN = figure({
  id: 'sun', cell: 0.1, reach: 1.2, bones: { head: [0, 0, 0] }, paints: { dark: 0x1a1422 },
  skins: [{ stuff: 'hard', paint: 'dark', bone: 'head', pair: true, lathe: { at: [0.692, 0.02, 0.318], axis: [0.943, 0, 0.333], rows: [[0, 0.236], [0.022, 0.236], [0.034, 0.21], [0.045, 0.12], [0.048, 0.001]], sides: 26 } }],
})
const round = (up: V3, r: V3) => ({ stuff: 'yarn', paint: 'wool', bone: 'ball', wound: true, up, gauge: 0.036, lumps: [{ at: [0, 0, 0], r }] } as const)
/** A ball of wool, as large as a head of cabbage. */
const WOOL = figure({
  id: 'wool', cell: 0.05, reach: 0.4, bones: { ball: [0, 0, 0] }, paints: { wool: 0x0a9b9a },
  skins: [round([0.2, 1, 0.3], [0.23, 0.2, 0.23]), round([1, 0.2, 0.3], [0.19, 0.225, 0.235]), round([-0.3, 0.4, 1], [0.235, 0.225, 0.185])],
})
/** Its net is only what the bubble lies in, and larger than it: the painter makes it round (draw/toys.ts), and from far off the net has few corners. */
const BUBBLE = figure({ id: 'bubble', cell: 0.2, reach: 1.5, clear: true, bones: { ball: [0, 0, 0] }, paints: { soap: 0xe6f6ff }, skins: [{ stuff: 'soap', paint: 'soap', bone: 'ball', bead: { at: [0, 0, 0], r: 1.35, out: [1, 0, 0] } }] })

/** Her bag: crocheted by herself, with a clasp that has seen better days. It hangs from the origin. */
const BAG = figure({
  id: 'bag', cell: 0.08, reach: 1.1, bones: { bag: [0, 0, 0] }, paints: { plum: 0xb3264f, rose: 0xff8fa8, brass: 0xe0a83a },
  skins: [
    { stuff: 'knit', paint: ['plum', 'rose'], bone: 'bag', soft: 0.1, gauge: 0.07, round: [0, 0, 0], patch: (p) => Math.abs(Math.abs(p[1] + 0.68) - 0.1) - 0.028, lumps: [{ at: [0, -0.72, 0], r: [0.46, 0.28, 0.2], box: 0.18 }, { at: [0, -0.52, 0], r: [0.36, 0.14, 0.13], box: 0.1 }] },
    { stuff: 'wire', paint: 'brass', bone: 'bag', line: { path: (t) => { const a = t * Math.PI * 2; return [0.37 * Math.cos(a), -0.4 + 0.02 * Math.cos(a * 2), 0.125 * Math.sin(a)] }, r: 0.036, steps: 30, closed: true, sides: 9 } },
    ...[0.05, -0.05].map((k) => ({ stuff: 'wire', paint: 'brass', bone: 'bag', near: 1, bead: { at: [k, -0.33, -k * 0.5] as const, r: 0.055, out: [0, 1, 0] as const } } as const)),
    ...[0.08, -0.08].map((k) => ({ stuff: 'yarn', paint: 'plum', bone: 'bag', line: { path: (t: number) => [0.29 * Math.cos(t * Math.PI), -0.4 + 0.42 * Math.sin(t * Math.PI), k * (1 - 0.8 * Math.sin(t * Math.PI))] as const, r: 0.034, steps: 18 } } as const)),
  ],
})

const strip = (x: number, y: number): readonly (readonly [number, number])[] => [[-x, -y], [0, -y], [x, -y], [x, 0], [x, y], [0, y], [-x, y], [-x, 0]]
const stripes = (n: number, at: (i: number) => V3, out: V3, up: V3, high: number, wide = 0.09) => Array.from({ length: n }, (_, i) => ({ stuff: 'felt', paint: i % 2 ? 'white' : 'red', bone: 'chair', sheet: { at: at(i), out, up, outline: strip(wide, high), thick: 0.05 } } as const))
const pole = (a: V3, b: V3, r = 0.066) => ({ stuff: 'hard', paint: 'wood', bone: 'chair', worn: 0.12, line: { path: (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], r, steps: 3, sides: 9 } } as const)
/** Her deck chair, folded: it stands in the origin's x and y, a metre and a bit high. */
const FOLDED = figure({
  id: 'folded', cell: 0.12, reach: 1.4, bones: { chair: [0, 0, 0] }, paints: { red: 0xe8344a, white: 0xfff3dc, wood: 0xa9552f },
  skins: [
    ...stripes(5, (i) => [-0.368 + i * 0.184, 0, 0.02 + 0.015 * Math.sin(i * 2)], [0, 0, 1], [0, 1, 0], 0.88), pole([-0.5, -1.05, 0], [-0.5, 1.05, 0]), pole([0.5, -1.05, 0], [0.5, 1.05, 0]),
    pole([-0.42, -1.1, -0.11], [-0.42, 0.72, -0.11], 0.05), pole([0.42, -1.1, -0.11], [0.42, 0.72, -0.11], 0.05), pole([-0.5, 0.92, 0], [0.5, 0.92, 0], 0.055), pole([-0.5, -0.92, 0], [0.5, -0.92, 0], 0.055),
  ],
})
const LEAN: V3 = [-Math.sin(0.504), Math.cos(0.504), 0], FOOT: V3 = [-0.21, 0.581, 0]
/** And open, for good: she sits in it and looks along +x. */
const CHAIR = figure({
  id: 'chair', cell: 0.12, reach: 2.4, bones: { chair: [0, 0, 0] }, paints: { red: 0x0a9b9a, white: 0xfff3dc, wood: 0xe58437, light: 0xffbf67 },
  skins: [
    ...stripes(7, (i) => [FOOT[0] + LEAN[0] * 0.93, FOOT[1] + LEAN[1] * 0.93, (i - 3) * 0.177], [LEAN[1], -LEAN[0], 0], LEAN, 0.95, 0.0875),
    ...stripes(7, (i) => [0.218, 0.6, (i - 3) * 0.177], [0, 1, 0], [1, 0, 0], 0.45, 0.0875),
    ...[0.657, -0.657].flatMap((z) => [pole(FOOT.map((v, k) => (k === 2 ? z : v)) as unknown as V3, [FOOT[0] + LEAN[0] * 1.93, FOOT[1] + LEAN[1] * 1.93, z], 0.071), pole([-1.11, 0.056, z], [0.623, 1.027, z], 0.068), pole([0.705, 0.056, z], [-0.473, 1.028, z], 0.068),
      { stuff: 'hard', paint: 'light', bone: 'chair', soft: 0, cell: 0.7, lumps: [{ at: [0.059, 1.046, z] as const, r: [0.64, 0.06, 0.12] as const, box: 0.055 }] } as const, { stuff: 'wire', paint: 'light', bone: 'chair', near: 1, bead: { at: [0.012, 0.632, z * 1.1] as const, r: [0.09, 0.09, 0.05] as const, out: [0, 0, z] as const } } as const]),
    ...[0.066, 1.874].map((y) => pole([FOOT[0] + LEAN[0] * y, FOOT[1] + LEAN[1] * y, -0.657], [FOOT[0] + LEAN[0] * y, FOOT[1] + LEAN[1] * y, 0.657], 0.076)), pole([0.64, 0.6, -0.657], [0.64, 0.6, 0.657], 0.06),
  ],
})
export const folded = (s: Sink, chair: Frame): void => show(s, FOLDED, { chair }), deckChair = (s: Sink, chair: Frame): void => show(s, CHAIR, { chair })
export const handbag = (s: Sink, bag: Frame): void => show(s, BAG, { bag })
/** `f` as large as the bubble is. */
export const bubble = (s: Sink, ball: Frame): void => show(s, BUBBLE, { ball })
export const swimRing = (s: Sink, ring: Frame): void => show(s, RING, { ring })
export const sunglasses = (s: Sink, head: Frame): void => show(s, SUN, { head })
export const wool = (s: Sink, ball: Frame, colour?: number): void => show(s, WOOL, { ball }, { paints: [colour === undefined ? undefined : hex(colour)] })
