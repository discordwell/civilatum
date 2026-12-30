import type { Frame, Sink, V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Skin } from '../craft/figure'

// What the five ducks drive, and drove off with: a tub, a shoe, a shopping trolley, a filing cabinet, a racing car. Each stands on its wheels at y = 0 and goes along +x.

const none: V3 = [0, 0, 0], pow = (v: number, e: number): number => Math.sign(v) * Math.abs(v) ** e
/** Round a box with round corners, flat, once. */
const round = (x: number, y: number, z: number, square = 0.55) => (t: number): V3 => { const a = t * Math.PI * 2; return [x * pow(Math.cos(a), square), y, z * pow(Math.sin(a), square)] }
/** Round a box again, but as a box is: straight sides, and corners of radius `r`. */
const rim = (x: number, y: number, z: number, r: number) => (t: number): V3 => {
  const a = t * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)], [dx, dz] = [x - r, z - r]
  // Out along this way until the wall is there.
  let [lo, hi] = [0, x + z]
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2, u = Math.abs(m * c) - dx, v = Math.abs(m * s) - dz
    if (Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) < r) lo = m
    else hi = m
  }
  return [lo * c, y, lo * s]
}
const straight = (a: V3, b: V3) => (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** One wheel for all of them, of radius 1; its outer side looks to +z. */
const WHEEL = figure({
  id: 'wheel', cell: 0.2, reach: 1.3, bones: { wheel: none }, paints: { tyre: 0x2a2b3d, white: 0xfff3dc, hub: 0xaab6cc, gold: 0xf6b92c },
  skins: [
    { stuff: 'rubber', paint: ['tyre', 'white'], bone: 'wheel', patch: (p) => (p[2] > 0.2 ? Math.abs(Math.hypot(p[0], p[1]) - 0.8) - 0.055 : 1), lathe: { at: none, axis: [0, 0, 1], rows: [[-0.42, 0.55], [-0.47, 0.78], [-0.42, 0.93], [-0.28, 1], [0.28, 1], [0.42, 0.93], [0.47, 0.78], [0.42, 0.6], [0.3, 0.57]], sides: 34 } },
    { stuff: 'wire', paint: 'hub', bone: 'wheel', lathe: { at: none, axis: [0, 0, 1], rows: [[0.3, 0.6], [0.44, 0.56], [0.36, 0.42], [0.36, 0.26], [0.52, 0.2], [0.56, 0.12], [0.56, 0.001]], sides: 26 } },
    { stuff: 'hard', paint: 'gold', bone: 'wheel', near: 1, cell: 0.4, lumps: Array.from({ length: 5 }, (_, i) => ({ at: [0.42 * Math.cos(i * 1.2566), 0.42 * Math.sin(i * 1.2566), 0.4] as const, r: 0.07 })) },
  ],
})

const TUB = figure({
  id: 'tub', cell: 0.12, reach: 2.4, bones: { tub: none }, paints: { white: 0xfff6e6, blue: 0x9fdfea, brass: 0xe0a83a, red: 0xe8344a, dark: 0x35283f },
  skins: [
    {
      stuff: 'hard', paint: ['white', 'blue'], bone: 'tub', soft: 0.1, patch: (p) => p[1] - 0.62, worn: (p) => 0.7 * Math.max(0, 1 - Math.abs(p[1] - 0.4) / 0.12),
      lumps: [{ at: [0, 1.12, 0], r: [1.66, 0.76, 0.94], box: 0.5 }, { at: [0, 2.44, 0], r: [3, 1, 3], box: 0, cut: true, soft: 0.02 }, { at: [0, 1.7, 0], r: [1.42, 1.1, 0.7], box: 0.36, cut: true, soft: 0.05 }],
    },
    { stuff: 'hard', paint: 'white', bone: 'tub', line: { path: rim(1.6, 1.44, 0.88, 0.46), r: 0.145, steps: 84, closed: true, sides: 12 } },
    // Lion's feet.
    ...[1, -1].map((k): Skin<'tub', 'brass'> => ({ stuff: 'wire', paint: 'brass', bone: 'tub', pair: true, near: 1, soft: 0.06, cell: 0.5, lumps: [{ at: [0.62 * k, 0.42, 0.68], to: [0.66 * k, 0.27, 0.84], r: 0.13, thin: 0.09 }, { at: [0.68 * k, 0.24, 0.88], r: [0.15, 0.08, 0.12] }] })),
    { stuff: 'wire', paint: 'brass', bone: 'tub', line: { path: (t) => (t < 0.5 ? [1.62, 1.42 + t * 0.9, 0] : [1.62 - 0.2 * (1 - Math.cos((t - 0.5) * 5.4)), 1.87 + 0.2 * Math.sin((t - 0.5) * 5.4), 0]), r: 0.075, steps: 18, sides: 10 } },
    { stuff: 'hard', paint: 'red', bone: 'tub', lathe: { at: [1.62, 1.5, 0.42], axis: [0, 1, 0], rows: [[-0.1, 0.06], [0.08, 0.06], [0.1, 0.14], [0.17, 0.15], [0.19, 0.1], [0.19, 0.001]], sides: 14 } },
    { stuff: 'hard', paint: 'blue', bone: 'tub', lathe: { at: [1.62, 1.5, -0.42], axis: [0, 1, 0], rows: [[-0.1, 0.06], [0.08, 0.06], [0.1, 0.14], [0.17, 0.15], [0.19, 0.1], [0.19, 0.001]], sides: 14 } },
  ],
})
/** What is in it: it stays together when it flies out. */
const BATH = figure({
  id: 'bath', cell: 0.13, reach: 1.9, bones: { bath: none }, paints: { water: 0x6fdcec, foam: 0xfdf6ee },
  skins: [
    { stuff: 'hard', paint: 'water', bone: 'bath', soft: 0.05, rough: (p) => 0.02 * Math.sin(p[0] * 5) * Math.cos(p[2] * 6), lumps: [{ at: [0, 1.02, 0], r: [1.46, 0.33, 0.76], box: 0.3 }] },
    {
      stuff: 'rubber', paint: 'foam', bone: 'bath', soft: 0.06, cell: 0.62,
      lumps: ([[-1.14, 0.36, 0.25], [-0.96, 0.6, 0.17], [0.62, 0.6, 0.19], [0.94, 0.48, 0.25], [1.16, 0.2, 0.19], [-1.3, 0.05, 0.2], [0.35, 0.66, 0.13], [-0.7, 0.66, 0.13], [1.22, -0.12, 0.15]] as const).flatMap(([x, z, r]) => [1, -1].map((k) => ({ at: [x + (k < 0 ? 0.08 : 0), 1.36, z * k] as const, r }))),
    },
  ],
})

const lace = (i: number): V3 => [0.531 + i * 0.139, 1.33 - i * 0.168, 0.5]
const SHOE = figure({
  id: 'shoe', cell: 0.115, reach: 2.4, bones: { upper: none, sole: none }, paints: { blue: 0x2a74d8, white: 0xfff3dc, red: 0xe8344a, dark: 0x2b2438, gold: 0xf6b92c },
  skins: [
    {
      stuff: 'felt', paint: 'blue', bone: 'upper', soft: 0.22, worn: (p) => 0.7 * Math.max(0, 1 - Math.abs(p[1] - 1.55) / 0.08), seam: (p) => (p[0] > -0.2 ? p[0] - 0.36 + (p[1] - 1) * 0.5 : p[0] + 1.02 + (p[1] - 1) * 0.12),
      lumps: [
        { at: [-0.4, 1.06, 0], r: [1.12, 0.52, 0.74], box: 0.4 }, { at: [0.55, 0.78, 0], r: [1.1, 0.33, 0.77], box: 0.32 }, { at: [0.5, 1, 0], r: [0.6, 0.34, 0.6], turn: [0, 0, -0.75], soft: 0.3 },
        { at: [-0.42, 1.65, 0], r: [0.98, 0.52, 0.58], box: 0.4, cut: true, soft: 0.06 },
      ],
    },
    { stuff: 'felt', paint: 'white', bone: 'upper', line: { path: (t) => { const p = round(1.05, 0, 0.66, 0.7)(t); return [p[0] - 0.42, 1.56, p[2]] }, r: 0.055, steps: 44, closed: true, sides: 9 } },
    { stuff: 'rubber', paint: 'white', bone: 'upper', cell: 0.8, soft: 0.05, seam: (p) => p[0] - 1.2, lumps: [{ at: [1.1, 0.72, 0], r: [0.72, 0.42, 0.88], box: 0.36 }, { at: [0.5, 0.9, 0], r: [0.5, 1, 1.4], cut: true }] },
    { stuff: 'felt', paint: ['white', 'gold'], bone: 'upper', pair: true, seam: (p) => Math.hypot(p[0] + 0.86, p[1] - 1.05) - 0.27, patch: (p) => { const a = Math.atan2(p[1] - 1.05, p[0] + 0.86); return Math.hypot(p[0] + 0.86, p[1] - 1.05) - 0.12 - 0.06 * Math.cos(a * 5 - 1.57) }, lathe: { at: [-0.86, 1.05, 0.7], axis: [0, 0, 1], rows: [[0, 0.33], [0.045, 0.32], [0.055, 0.29], [0.055, 0.15], [0.055, 0.001]], sides: 26 } },
    // Laces, from eye to eye.
    ...[0, 1, 2, 3].map((i): Skin<'upper', 'white'> => ({ stuff: 'yarn', paint: 'white', bone: 'upper', line: { path: (t) => { const k = i % 2 ? 1 : -1, a = lace(Math.min(2.6, i * 0.9)), b = lace(Math.min(2.6, i * 0.9 + 0.7)); return [a[0] + (b[0] - a[0]) * t + 0.17 * Math.sin(t * Math.PI), a[1] + (b[1] - a[1]) * t + 0.27 * Math.sin(t * Math.PI), k * (t - 0.5) * 1.1] }, r: 0.055, steps: 14 } })),
    ...[1, -1].map((k): Skin<'upper', 'white'> => ({ stuff: 'yarn', paint: 'white', bone: 'upper', near: 1, line: { path: (t) => [0.72 + 0.3 * k * Math.sin(t * Math.PI) * t ** 0.3, 1.58 + 0.17 * Math.sin(t * Math.PI * 1.2) - 0.12 * t, 0.42 * Math.sin(t * Math.PI) * k], r: 0.036, steps: 18 } })),
    {
      stuff: 'rubber', paint: ['white', 'red'], bone: 'sole', soft: 0.04, patch: (p) => Math.abs(p[1] - 0.5) - 0.035, seam: (p) => p[1] - 0.36, worn: (p) => 0.5 * Math.max(0, 1 - Math.abs(p[1] - 0.3) / 0.06),
      lumps: [{ at: [0, 0.44, 0], r: [1.83, 0.2, 0.94], box: 0.18 }],
    },
  ],
})

const bar = (a: V3, b: V3, r: number, near?: 1): Skin<'cart', 'steel'> => ({ stuff: 'wire', paint: 'steel', bone: 'cart', near, line: { path: straight(a, b), r, steps: 2, sides: 6 } })
const both = (a: V3, b: V3, r: number, near?: 1) => [bar(a, b, r, near), bar([a[0], a[1], -a[2]], [b[0], b[1], -b[2]], r, near)]
const CART = figure({
  id: 'cart', cell: 0.12, reach: 2.5, bones: { cart: none }, paints: { steel: 0xb9c4d6, red: 0xe8344a, white: 0xfff3dc },
  skins: [
    { stuff: 'wire', paint: 'steel', bone: 'cart', line: { path: round(1.24, 0.83, 0.77, 0.4), r: 0.05, steps: 40, closed: true } },
    { stuff: 'wire', paint: 'steel', bone: 'cart', line: { path: round(1.43, 1.8, 0.8, 0.4), r: 0.062, steps: 44, closed: true } },
    { stuff: 'wire', paint: 'steel', bone: 'cart', near: 1, line: { path: round(1.32, 1.3, 0.785, 0.4), r: 0.032, steps: 40, closed: true } },
    { stuff: 'wire', paint: 'steel', bone: 'cart', line: { path: round(1.3, 0.31, 0.72, 0.4), r: 0.06, steps: 40, closed: true } },
    ...both([1.0, 0.31, 0.72], [-1.19, 0.83, 0.76], 0.05), ...both([-1.3, 0.31, 0.74], [-1.43, 1.8, 0.78], 0.06), ...both([-1.43, 1.8, 0.78], [-1.85, 2.18, 0.8], 0.065),
    ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].flatMap((i) => both([i * 0.27, 0.83, 0.765], [i * 0.31, 1.8, 0.795], 0.026, 1)),
    ...[-2, -1, 0, 1, 2].flatMap((i) => [1, -1].map((k) => bar([1.23 * k, 0.83, i * 0.27], [1.42 * k, 1.8, i * 0.27], 0.026, 1))),
    ...[-3, -2, -1, 0, 1, 2, 3].map((i) => bar([i * 0.36, 0.83, -0.76], [i * 0.36, 0.83, 0.76], 0.026, 1)),
    { stuff: 'rubber', paint: 'red', bone: 'cart', line: { path: straight([-1.854, 2.189, -0.92], [-1.854, 2.189, 0.92]), r: 0.11, steps: 4, sides: 12 } },
    { stuff: 'hard', paint: ['red', 'white'], bone: 'cart', pair: true, soft: 0, cell: 0.5, patch: (p) => Math.max(Math.abs(p[1] - 1.4) - 0.06, Math.abs(p[0]) - 0.24), lumps: [{ at: [0, 1.4, 0.83], r: [0.42, 0.25, 0.04], box: 0.035 }] },
  ],
})

const CABINET = figure({
  id: 'cabinet', cell: 0.13, reach: 1.9, bones: { cabinet: none }, paints: { green: 0x4fb59d, dark: 0x2b2438 },
  skins: [
    {
      stuff: 'hard', paint: 'green', bone: 'cabinet', soft: 0.05, worn: (p) => 0.9 * Math.max(0, Math.max(Math.abs(p[0]) - 0.93, Math.abs(p[2]) - 0.82) / 0.06) * Math.max(0, 1 - Math.abs(p[1] - 0.4) / 0.35),
      // Somebody has run into it.
      rough: (p) => 0.05 * Math.exp(-((p[0] - 0.1) ** 2 + (p[1] - 1.1) ** 2 + (p[2] - 0.88) ** 2) * 9) + 0.045 * Math.exp(-((p[0] + 0.4) ** 2 + (p[1] - 1.8) ** 2 + (p[2] + 0.88) ** 2) * 12),
      lumps: [{ at: [0, 1.326, 0], r: [1, 1.03, 0.888], box: 0.08 }, { at: [1, 1.345, 0], r: [0.12, 0.95, 0.8], box: 0.03, cut: true, soft: 0.02 }],
    },
    { stuff: 'dark', paint: 'dark', bone: 'cabinet', lumps: [{ at: [0.86, 1.345, 0], r: [0.05, 0.94, 0.79], box: 0.02 }] },
    { stuff: 'rubber', paint: 'dark', bone: 'cabinet', near: 1, lumps: [{ at: [0, 2.365, 0], r: [0.86, 0.03, 0.75], box: 0.028 }] },
  ],
})
const DRAWER = figure({
  id: 'drawer', cell: 0.09, reach: 1.7, bones: { drawer: none }, paints: { green: 0x57c0a7, steel: 0xb9c4d6, paper: 0xfff3dc, card: 0xf0b93a, dark: 0x2b2438 },
  skins: [
    { stuff: 'hard', paint: 'green', bone: 'drawer', soft: 0.02, lumps: [{ at: none, r: [0.085, 0.288, 0.77], box: 0.05 }] },
    { stuff: 'wire', paint: 'steel', bone: 'drawer', lumps: [{ at: [-0.74, -0.215, 0], r: [0.72, 0.035, 0.7], box: 0.02 }] },
    { stuff: 'wire', paint: 'steel', bone: 'drawer', near: 1, line: { path: (t) => [0.09 + 0.13 * Math.sin(t * Math.PI) ** 0.5, -0.12, (t - 0.5) * 0.52], r: 0.034, steps: 14, sides: 8 } },
    { stuff: 'hard', paint: ['paper', 'dark'], bone: 'drawer', near: 1, cell: 0.5, soft: 0, worn: -0.9, patch: (p) => Math.max(Math.abs(p[1] - 0.1 - 0.012 * Math.sin(p[2] * 60)) - 0.012, Math.abs(p[2]) - 0.15), lumps: [{ at: [0.093, 0.1, 0], r: [0.02, 0.075, 0.24], box: 0.012 }] },
    ...[0, 1, 2, 3].flatMap((i): Skin<'drawer', 'card' | 'paper'>[] => [
      { stuff: 'felt', paint: 'card', bone: 'drawer', near: 1, soft: 0, lumps: [{ at: [-0.25 - i * 0.19, 0.0, 0], r: [0.05, 0.215, 0.67], box: 0.03, turn: [0, 0, 0.19] }] },
      { stuff: 'felt', paint: 'paper', bone: 'drawer', near: 1, cell: 0.7, soft: 0, lumps: [{ at: [-0.29 - i * 0.19, 0.2, i % 2 ? -0.32 : 0.3], r: [0.04, 0.06, 0.18], box: 0.03, turn: [0, 0, 0.19] }] },
    ]),
  ],
})

const KART = figure({
  id: 'kart', cell: 0.1, reach: 2.2, bones: { kart: none }, paints: { red: 0xe8302f, white: 0xfff3dc, dark: 0x2b2438, gold: 0xf6b92c, steel: 0xb9c4d6 },
  skins: [
    {
      stuff: 'hard', paint: ['red', 'white'], bone: 'kart', soft: 0.18, seam: (p) => (p[1] > 0.4 ? p[1] - 0.52 : 9), patch: (p) => Math.min(Math.abs(p[2]) - 0.085, Math.hypot((p[0] - 1.28) / 1.3, p[2]) - 0.19) + (p[0] < 0.3 ? 1 : 0), worn: (p) => 0.6 * Math.max(0, (p[0] - 1.55) / 0.2),
      lumps: [
        { at: [-0.1, 0.55, 0], r: [1.26, 0.4, 0.66] }, { at: [0.9, 0.53, 0], r: [0.95, 0.27, 0.35], turn: [0, 0, -0.16] }, { at: [-0.1, 0.44, 0.62], r: [0.62, 0.24, 0.24] }, { at: [-0.1, 0.44, -0.62], r: [0.62, 0.24, 0.24] },
        { at: [-1.05, 0.72, 0], to: [-0.65, 1.02, 0], r: 0.2, thin: 0.3 }, { at: [-0.1, 1.08, 0], r: [0.62, 0.34, 0.5], cut: true, soft: 0.1 },
      ],
    },
    { stuff: 'hard', paint: 'dark', bone: 'kart', soft: 0, lumps: [{ at: [0, 0.31, 0], r: [1.42, 0.08, 0.64], box: 0.06 }] },
    { stuff: 'hard', paint: 'red', bone: 'kart', soft: 0, cell: 0.8, lumps: [{ at: [1.64, 0.24, 0], r: [0.24, 0.055, 1.1], box: 0.05 }] },
    { stuff: 'hard', paint: 'red', bone: 'kart', soft: 0, cell: 0.8, lumps: [{ at: [-1.44, 1.12, 0], r: [0.32, 0.06, 1], box: 0.05, turn: [0, 0, -0.17] }] },
    { stuff: 'hard', paint: 'gold', bone: 'kart', pair: true, soft: 0, cell: 0.6, lumps: [{ at: [1.64, 0.27, 1.1], r: [0.26, 0.15, 0.045], box: 0.04 }] },
    { stuff: 'hard', paint: 'gold', bone: 'kart', pair: true, soft: 0, cell: 0.6, lumps: [{ at: [-1.44, 1.13, 1.01], r: [0.34, 0.22, 0.05], box: 0.045 }] },
    { stuff: 'wire', paint: 'steel', bone: 'kart', pair: true, line: { path: straight([-1.36, 0.6, 0.38], [-1.42, 1.08, 0.38]), r: 0.055, steps: 2 } },
    { stuff: 'wire', paint: 'steel', bone: 'kart', pair: true, line: { path: (t) => [-0.95 - 0.75 * t, 0.42 + 0.16 * t * t, 0.2], r: (t) => 0.09 + 0.035 * t, steps: 8, sides: 12 } },
    { stuff: 'dark', paint: 'dark', bone: 'kart', pair: true, near: 1, cell: 0.5, lumps: [{ at: [-1.7, 0.58, 0.2], r: [0.012, 0.1, 0.1] }] },
  ],
})

export const wheel = (s: Sink, f: Frame, r: number): void => show(s, WHEEL, { wheel: { o: f.o, x: [f.x[0] * r, f.x[1] * r, f.x[2] * r], y: [f.y[0] * r, f.y[1] * r, f.y[2] * r], z: [f.z[0] * r, f.z[1] * r, f.z[2] * r] } })
export const tub = (s: Sink, f: Frame): void => show(s, TUB, { tub: f }), bath = (s: Sink, f: Frame): void => show(s, BATH, { bath: f })
export const shoe = (s: Sink, upper: Frame, sole: Frame): void => show(s, SHOE, { upper, sole })
export const cart = (s: Sink, f: Frame): void => show(s, CART, { cart: f })
export const cabinet = (s: Sink, f: Frame): void => show(s, CABINET, { cabinet: f }), drawer = (s: Sink, f: Frame): void => show(s, DRAWER, { drawer: f })
export const kart = (s: Sink, f: Frame): void => show(s, KART, { kart: f })
