import type { Frame, Hat } from '../../types'
import { each, hat, round } from '../../hats/millinery'
import { at, blade, bump, clamp, dice, fits, hilly, hinged, leafy, outward, smooth, spoon, spot, strap, tau, through, type V3 } from './make'

// What flowers.

/** A bellflower, picked by nobody: a hail stone has knocked it off. Five lobes, each with a rib, that part at the mouth and turn back; round the end of its stalk five green sepals. Its flower and the skin of that are the second hand's (Codex, 2026-12-31). */
const bell = ([x, h, z]: V3): V3 => {
  const a = Math.atan2(z, x), b = a - 0.12 * h + 0.044 * Math.sin(4 * a + 2 * h)
  const u = Math.abs(((a / tau * 5 + 5.5) % 1) * 2 - 1)
  const lobe = 1 - u, tip = lobe ** 4
  const free = (1 - h) ** 3, fold = Math.cos(5 * a)
  const r = Math.hypot(x, z), k = 1 + 0.105 * fold - 0.048 * Math.cos(10 * a) + 0.023 * Math.sin(15 * a + 0.5)
    + 0.035 * Math.sin(a * 3 + 2 * h) + free * (0.21 * lobe + 0.29 * tip) * (1 + 0.18 * Math.sin(a * 2))
  const y = 0.269 + h * 0.504 - free * (0.313 * lobe - 0.076 * tip + 0.034 * Math.cos(3 * a + 1))
    + r * (0.058 * Math.sin(2 * a + h) + 0.035 * Math.cos(a)) + free * (0.007 * Math.sin(23 * a) + 0.0035 * Math.sin(41 * a))
  return [r * Math.cos(b) * k - 0.075 * h * h, y, r * Math.sin(b) * k * 0.97 + 0.043 * h * h]
}
/** Where its stalk comes out. */
const FOOT: V3 = [-0.075, 0.79, 0.043]
export const bluebell = fits(hat('bluebell', 0.84, 0.16, 0.9, {
  bends: [0.2, 0.84], reach: 1.15, cell: 0.045, paints: { blue: 0x7266e6, green: 0x5f8a3c, dark: 0x39572c, lime: 0x92ac48, pale: 0xa9a4ea, cream: 0xf1ecd0 }, bones: { tongue: [-0.05, 0.7, 0.03], stalk: FOOT },
  skins: [
    { stuff: 'petal', paint: 'blue', worn: 2, warp: bell, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 120, every: 20, rows: [[0, 0.457], [0.017, 0.441], [0.04, 0.431], [0.085, 0.42], [0.155, 0.407], [0.245, 0.399], [0.36, 0.39], [0.47, 0.38], [0.58, 0.361], [0.68, 0.33], [0.76, 0.287], [0.84, 0.227], [0.904, 0.159], [0.957, 0.105], [1, 0.02]] } },
    { stuff: 'greens', paint: ['green', 'dark'], worn: 0.9, patch: (p) => (0.9 - p[1]) * 6, lathe: { at: FOOT, axis: [-0.17, 1, 0.04], sides: 16, rows: [[-0.05, 0.12], [-0.01, 0.115], [0.02, 0.09], [0.045, 0.06], [0.06, 0.03]] } },
    ...each(round(5, 0.63), (a, i) => ({ stuff: 'greens', paint: ['green', 'dark'], worn: 0.25, patch: (p: V3) => 0.3 + 2.4 * (Math.hypot(p[0] - FOOT[0], p[2] - FOOT[2]) - 0.1), line: blade([spot(a, 0.07, 0.0), spot(a, 0.2, 0.0), spot(a + 0.05, 0.34, -0.04 - 0.02 * (i % 2)), spot(a + 0.12, 0.45, -0.07 + 0.05 * (i % 3)), spot(a + 0.16, 0.52, -0.01 + 0.05 * (i % 3))].map((q) => [q[0] + FOOT[0], q[1] + FOOT[1] + 0.015, q[2] + FOOT[2]] as const), a, 0.05, leafy, 0.012, 8) } as const)),
    { stuff: 'greens', paint: ['green', 'lime'], worn: 1, bone: 'stalk', patch: (p) => 1.6 - 5 * (p[1] - 0.8), line: { path: through(FOOT, [-0.085, 0.9, 0.055], [-0.13, 0.98, 0.1], [-0.21, 1.01, 0.17]), r: (t) => 0.034 - 0.01 * t + 0.008 * smooth((t - 0.9) / 0.1), steps: 10, sides: 8 } },
    // Its tongue: three curls at the end, and pollen on it.
    { stuff: 'petal', paint: ['cream', 'pale'], worn: 0.9, bone: 'tongue', patch: (p) => 1.6 - 2 * p[1], near: 1, line: { path: through([-0.06, 0.76, 0.03], [-0.03, 0.56, 0.02], [0, 0.36, 0]), r: 0.022, steps: 5, sides: 7 } },
    ...each(round(3), (a) => ({ stuff: 'petal', paint: 'cream', worn: 0.9, bone: 'tongue', near: 1, line: { path: through([0, 0.38, 0], [0.05 * Math.cos(a), 0.32, 0.05 * Math.sin(a)], [0.08 * Math.cos(a), 0.36, 0.08 * Math.sin(a)]), r: 0.014, steps: 4, sides: 6 } } as const)),
  ],
}, ({ hat, t, m }) => ({ bones: { stalk: hinged(hat, FOOT, 2.36, m.under ? 1.2 : 0), tongue: at(hat, [-0.05, 0.7, 0.03], 0, 0.7 * (m.lean ?? 0) + 0.05 * Math.sin(t * 5), 0.03 * (m.speed ?? 0) * Math.sin(t * 6) - 0.4 * (m.lands ?? 0)) } })), {
  hollow: [[0, 0.355], [0.28, 0.34], [0.48, 0.32], [0.6, 0.27], [0.7, 0.14], [0.75, 0]], crown: [[0, 0.12], [0.09, 0.22], [0.22, 0.36], [0.57, 0.49], [0.82, 0.65]],
})

/** A tulip out of the bed before the hut, its head alone, of an old kind that is flamed: three petals without, three within, black at their foot. It stands open by day; when it gets dark it shuts, and whoever sits in it is a guest for the night. */
const PETALS = Array.from({ length: 6 }, (_, i) => ({ a: (i * tau) / 6 + 0.35, inner: i % 2 === 1 }))
const HALF = 0.8
/** `p` stands on an arc round the axis: made narrower to its foot, bellied, its edge a little wavy, and its tip a point that turns out: with round ones it had been half an egg shell (a stranger before eighteen black shapes, 2027-01-01). */
const cup = (mid: number, inner: boolean, own: number) => ([x, y, z]: V3): V3 => {
  let a = Math.atan2(z, x) - mid
  a = Math.atan2(Math.sin(a), Math.cos(a))
  const t = clamp(y / 1.08), side = a / HALF, wide = (0.36 + 0.78 * Math.sin(Math.PI * clamp(t * 0.7 + 0.1)) ** 0.7) * (0.03 + 0.97 * (1 - clamp((t - 0.45) / 0.55) ** 2.1))
  const r = (0.1 + 0.44 * Math.sin(Math.PI * clamp(0.1 + 0.9 * t)) ** 0.75 - (inner ? 0.055 : 0)) * (1 - 0.09 * side * side) + (inner ? 0.06 : 0.3) * clamp((t - 0.7) / 0.3) ** 1.6 + 0.012 * Math.sin(y * 13 + own * 3) * side * side
  const b = mid + side * HALF * wide * (inner ? 0.94 : 1), high = y * (inner ? 0.94 : 1.2) * (1 - 0.06 * side * side) + 0.03 * bump(side, 0.16) * smooth((t - 0.8) / 0.2) + 0.018 * Math.sin(side * 9 + own) * smooth((t - 0.6) / 0.3) - 0.03 * (inner ? 1 : 0)
  return [r * Math.cos(b), high, r * Math.sin(b)]
}
const petalled = PETALS.map(({ a, inner }, i) => ({
  stuff: 'petal', paint: ['red', 'ivory', 'black'], bone: `p${i}` as 'p0', warp: cup(a, inner, i),
  // An old kind, flamed: the shader paints that (`worn` under 0), and black is its foot.
  patch: () => 1, band: (p: V3) => 0.1 + p[1] * 5.2, worn: -1,
  seam: (p: V3) => { let b = Math.atan2(p[2], p[0]) - a; b = Math.atan2(Math.sin(b), Math.cos(b)); return Math.abs(b) * 0.5 },
  lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 14, arc: [a - HALF + Math.PI, a + HALF + Math.PI], rows: [0.03, 0.1, 0.19, 0.3, 0.42, 0.55, 0.68, 0.8, 0.9, 0.98, 1.04, 1.08].map((y) => [y, 0.5] as const) },
} as const))
export const tulip = fits(hat('tulip', 0.66, 0.3, 0.8, {
  reach: 1.2, cell: 0.05, paints: { red: 0x8e1230, ivory: 0xeadfc0, black: 0x23142a, green: 0x86a65a, pale: 0xe9e0a0, dust: 0x2b1a30 },
  bones: Object.fromEntries(PETALS.map(({ a }, i) => [`p${i}`, spot(a, 0.08, 0.08)])) as Record<'p0' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5', V3>,
  skins: [
    { stuff: 'greens', paint: ['green', 'pale'], worn: 1, patch: (p) => (0.13 - p[1]) * 9 + 0.6, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 18, rows: [[0, 0], [0, 0.085], [0.02, 0.1], [0.05, 0.12], [0.09, 0.13], [0.13, 0.09], [0.14, 0]] } },
    ...petalled,
    // Within: the green tower with its three yellow lips, and six black anthers round it.
    { stuff: 'greens', paint: ['green', 'pale'], worn: 1, patch: (p) => (0.5 - p[1]) * 9, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 12, rows: [[0.1, 0.075], [0.3, 0.085], [0.42, 0.07], [0.45, 0.11], [0.49, 0.115], [0.51, 0.06], [0.5, 0]] } },
    ...each(round(6, 0.2), (a) => ({ stuff: 'fluff', paint: 'dust', near: 1, line: { path: through(spot(a, 0.1, 0.1), spot(a, 0.16, 0.24), spot(a, 0.19, 0.3), spot(a, 0.2, 0.42), spot(a, 0.21, 0.52)), r: (t: number) => (t < 0.5 ? 0.012 : 0.03 * Math.sin(Math.PI * (t - 0.45) / 0.6)), steps: 8, sides: 6 } } as const)),
  ],
}, ({ hat, t, m }) => {
  const open = 0.17 * (1 - (m.dark ?? 0)) + 0.02 * Math.sin(t * 1.3) + 0.12 * (m.lands ?? 0) - 0.06, wind = Math.min(0.16, 0.012 * (m.speed ?? 0))
  return { bones: Object.fromEntries(PETALS.map(({ a, inner }, i) => [`p${i}`, hinged(hat, spot(a, 0.08, 0.08), a, open * (inner ? 0.8 : 1) - wind * Math.cos(a) * (1 + 0.25 * Math.sin(t * 9 + i * 2)))])) as Partial<Record<'p0', Frame>> }
}), { crown: [[0, 0.42], [0.2, 0.5], [0.6, 0.45]] })

/** Seven daisies, each with its stalk through a slit in the next one's: a child has made it for a doll, and the doll has lost it. Two have lost petals (he loves me). Each stands by itself, broad and open, with air between it and the next:
 * nine small ones side by side had been a bird's nest (a stranger before eighteen black shapes, 2027-01-01). */
const DAISIES = 7, ROUND = 0.66
/** It sits low over his forehead, and those behind stand up over those in front like the points of a crown. */
const tips = (a: number): number => 0.16 - 0.24 * Math.cos(a)
const daisy = (i: number) => {
  const a = (i / DAISIES) * tau + 0.12 * (dice(i) - 0.5), back = 0.5 - 0.5 * Math.cos(a), up = 0.1 + 0.25 * dice(i + 7) + 0.35 * back, k = 1.5 + 0.22 * dice(i + 3), o = spot(a, ROUND + 0.04, 0.2 + 0.05 * dice(i + 5) + tips(a)), out = outward(a + 0.4 * (dice(i + 11) - 0.5), up)
  // Two ways across it.
  const side: V3 = [-Math.sin(a), 0, Math.cos(a)], over: V3 = [side[1] * out[2] - side[2] * out[1], side[2] * out[0] - side[0] * out[2], side[0] * out[1] - side[1] * out[0]], n = 13
  const on = (r: number, b: number, h: number): V3 => [0, 1, 2].map((q) => o[q]! + (side[q]! * Math.cos(b) + over[q]! * Math.sin(b)) * r + out[q]! * h) as unknown as V3
  return [
    { stuff: 'mushroom', paint: ['yolk', 'rust'], worn: 1, patch: (p: V3) => 0.4 + 9 * Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) ** 1.5 * 3, lathe: { at: o, axis: out, sides: 16, rows: [[-0.01, 0.096], [0.024, 0.108], [0.06, 0.082], [0.078, 0.042], [0.082, 0]] } },
    { stuff: 'greens', paint: 'green', worn: 0.7, near: 1, lathe: { at: o, axis: out, sides: 10, rows: [[-0.06, 0.024], [-0.035, 0.07], [-0.006, 0.1]] } },
    ...each(round(n), (b, j) => {
      // Each a little longer or shorter than the last, a fold along its middle, and it rises from the heart of the flower before it bends down.
      const l = k * (0.165 + 0.025 * dice(i * 31 + j)), droop = 0.07 * dice(i * 17 + j) - 0.03, c = b + 0.1 * (dice(j + i * 7) - 0.5), lost = (i === 2 && j > 3 && j < 8) || (i === 5 && j === 3)
      const path = through(on(0.07, c, 0.01), on(0.07 + l * 0.5, c, 0.05), on(0.07 + l, c, 0.045 - droop)), across = [0, 1, 2].map((q) => -side[q]! * Math.sin(c) + over[q]! * Math.cos(c)) as unknown as V3
      return { stuff: 'petal', paint: ['white', 'pink'], worn: 0.1, near: 0 as unknown as undefined, patch: (p: V3) => 3.4 - 11 * Math.max(0, Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) - 0.05) * (0.7 + 0.5 * dice(i)), line: { path: lost ? through(on(0.05, c, 0), on(0.055, c, 0.004), on(0.06, c, 0)) : path, r: 0.0045, steps: 6, sides: 4, flat: (t: number): V3 => across.map((v) => v * (lost ? 0.004 : 0.039 * k) * Math.max(0.05, spoon(t))) as unknown as V3 } } as const
    }),
  ] as const
}
export const daisies: Hat = { ...fits(hat('daisies', 0.16, 0.14, 1, {
  reach: 1.25, cell: 0.05, paints: { white: 0xefe9da, pink: 0xe58aa2, yolk: 0xf0b01c, rust: 0xb8741a, green: 0x6d9440, dark: 0x4c6d30 },
  skins: [
    ...Array.from({ length: DAISIES }, (_, i) => daisy(i)).flat(),
    // Their stalks: each through the next one, and its end stands off.
    ...each(Array.from({ length: DAISIES }, (_, i) => i), (i) => {
      const a = (i / DAISIES) * tau, b = a - tau / DAISIES, y = 0.06 + 0.03 * dice(i + 20), end = 0.1 + 0.2 * dice(i + 40)
      return { stuff: 'greens', paint: ['green', 'dark'], worn: 1, patch: (p: V3) => 0.5 + 0.8 * hilly(p[0] * 5, p[1] * 5, p[2] * 5, i), line: { path: through(spot(a, ROUND - 0.02, 0.14 + tips(a)), spot(a - 0.18, ROUND - 0.02, y + tips(a - 0.18)), spot((a + b) / 2, ROUND + 0.015, y - 0.02 + tips((a + b) / 2)), spot(b + 0.12, ROUND - 0.01, y + 0.01 + tips(b + 0.12)), spot(b - 0.1, ROUND + 0.03, y + 0.02 + tips(b - 0.1)), spot(b - 0.1 - end, ROUND + 0.05 + end * 0.2, y - 0.04 + 0.2 * end * dice(i + 60) + tips(b - 0.1 - end))), r: (t: number) => 0.028 - 0.007 * t, steps: 12, sides: 6 } } as const
    }),
  ],
}), { hollow: [[0, 0.68], [0.05, 0.64], [0.09, 0.5]], crown: [[0, 0.6], [0.1, 0.75]] }), ring: true }

/** The clock of a dandelion, on what is left of its stalk. In the wind one parachute after the other lets go (alp/hats/live.ts says how many have, the vertex leaves them out: draw/toys.ts); when he stands still none does. Bald it is a pincushion with freckles. */
export const SEEDS = 104
const HEAD: V3 = [0, 0.86, 0], KNOB = 0.145, FAR = 0.52
/** Where seed `i` sits, out of the middle of the ball; and in which order they go: those before the wind first, and not quite. */
export const seedWay = (i: number): V3 => { const y = 1 - (2 * (i + 0.5)) / SEEDS, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a)] }
const rank = Array.from({ length: SEEDS }, (_, i) => i).sort((a, b) => { const k = (i: number) => -0.55 * seedWay(i)[0] - 0.35 * seedWay(i)[1] + 1.3 * dice(i + 90); return k(a) - k(b) })
/** For seed `i`: 0 to 1, when it goes. */
export const goes = (i: number): number => (rank.indexOf(i) + 1) / SEEDS
/** The seed that goes as number `n`. */
export const goesAs = (n: number): number => rank[Math.min(SEEDS - 1, n)]!
export const HAIRS = 13
/** One parachute: its seed at the origin, its crown up along y. For the ball, and for those in the air. */
export function parachute(out: V3, o: V3, n: number, seed: number) {
  const [x, y, z] = out, s = unit2(Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0], out), c: V3 = [y * s[2] - z * s[1], z * s[0] - x * s[2], x * s[1] - y * s[0]]
  const p = (r: number, a: number, h: number): V3 => [0, 1, 2].map((q) => o[q]! + out[q]! * h + (s[q]! * Math.cos(a) + c[q]! * Math.sin(a)) * r) as unknown as V3
  return {
    seed: { path: (t: number): V3 => p(0, 0, 0.1 * t - 0.02), r: (t: number) => 0.013 * Math.sin(Math.PI * (0.12 + 0.76 * t)), steps: 3, sides: 4 },
    thread: { path: (t: number): V3 => p(0, 0, 0.08 + t * (FAR - KNOB - 0.09)), r: 0.0042, steps: 2, sides: 4 },
    hairs: Array.from({ length: n }, (_, i): readonly [V3, V3, V3] => { const a = ((i + 0.6 * dice(seed * 13 + i)) / n) * tau, l = 0.15 + 0.03 * dice(seed * 7 + i), h = FAR - KNOB - 0.012, up = 0.055 + 0.05 * dice(seed * 3 + i); return [p(0.004, a - 1.3, h), p(0.004, a + 1.3, h), p(l, a, h + up)] }),
  }
}
const unit2 = (a: V3, n: V3): V3 => { const d = a[0] * n[0] + a[1] * n[1] + a[2] * n[2], v: V3 = [a[0] - n[0] * d, a[1] - n[1] * d, a[2] - n[2] * d], l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l] }
export const clock = fits(hat('clock', 1.36, 0.1, 1, {
  bends: [0.1, 0.8], reach: 1.45, cell: 0.05, easy: 1, paints: { silk: 0xf3f0e6, seed: 0x7a5a34, knob: 0xd8d3ae, dots: 0x7d7446, green: 0x7f9a4c, red: 0x9a6a4c },
  skins: [
    { stuff: 'greens', paint: ['green', 'red'], worn: 1, patch: (p) => 0.2 + p[1] * 2.2, line: { path: through([0, 0, 0], [0.02, 0.2, 0.01], [0.03, 0.42, 0], [0, 0.6, 0], [0, 0.78, 0]), r: (t) => 0.062 - 0.014 * t + 0.03 * bump(t, 0.06), steps: 12, sides: 12 } },
    // The leaves that held it shut hang down.
    ...each(round(9, 0.2), (a, i) => ({ stuff: 'greens', paint: ['green', 'red'], worn: 0.3, near: 1, patch: (p: V3) => (p[1] - 0.5) * 5, line: blade([spot(a, 0.05, 0.77), spot(a, 0.13, 0.75), spot(a, 0.16, 0.66), spot(a, 0.14 + 0.03 * (i % 2), 0.54)], a, 0.03, strap, 0.006, 6, 4) } as const)),
    { stuff: 'mushroom', paint: ['knob', 'dots'], worn: 1, patch: (p) => 0.55 + 0.6 * hilly(p[0] * 26, p[1] * 26, p[2] * 26), bead: { at: HEAD, r: [KNOB, KNOB * 0.86, KNOB], out: [1, 0, 0] } },
    ...Array.from({ length: SEEDS }, (_, i) => {
      const w = seedWay(i), o: V3 = [HEAD[0] + w[0] * KNOB, HEAD[1] + w[1] * KNOB, HEAD[2] + w[2] * KNOB], { seed, thread, hairs } = parachute(w, o, HAIRS, i), when = goes(i)
      return [
        { stuff: 'fluff', paint: 'seed', near: 1, band: () => when, line: seed } as const, { stuff: 'fluff', paint: 'silk', near: 1, band: () => when, line: thread } as const, { stuff: 'fluff', paint: 'silk', band: () => when, folds: { faces: hairs } } as const,
      ]
    }).flat(),
  ],
}, ({ m }) => ({ mien: { lit: m.own ?? 0 } })), { crown: [[0, 0.1], [0.05, 0.3], [0.3, 0.55]] })
