import { blend, CORNER, dice, mix, outward, Plant, step } from './leafage'
import type { Flower } from './sown'

// The plants of the alp, each true to its kind, in metres of this world (one is six centimetres): the twelve flowers, the grasses that have come into ear, and what creeps in the turf. Three times each: from a hand's breadth, from across the path, and from far away, where
// it is a stalk and a spot of colour. How they stand, bend and look to the sun is said below in KINDS, and done by the painter (draw/alp/bloom.ts).

type RGB = readonly [r: number, g: number, b: number]
type P3 = readonly [x: number, y: number, z: number]
/** 0 close by, 1 from across the path, 2 far away. */
export type Near = 0 | 1 | 2
const TAU = Math.PI * 2
const LEAF: RGB = [0.36, 0.51, 0.19], DEEP: RGB = [0.27, 0.42, 0.16], PALE: RGB = [0.46, 0.58, 0.26], STALK: RGB = [0.4, 0.54, 0.22]

/** A stalk of so many metres round it, from the ground to the head, and `tip` of that at its end. */
function stalk(p: Plant, near: Near, r: number, colour: RGB = STALK, top: RGB = colour, to = 1, tip = 0.75): void {
  // From across the path it is a band that turns to whoever looks (draw/alp/bloom.ts): it faces no way of its own.
  if (near) return p.sheet((u, v) => [u * r * mix(1, tip, v), 0, 0], { part: 'stalk', net: [1, near === 1 ? 3 : 1], colour: (_, v) => blend(colour, top, v), at: (v) => v * to, thin: 0.35, faces: () => [0, 0, 0] })
  p.sheet((u, v) => [Math.cos(u * Math.PI) * r * mix(1, tip, v), 0, Math.sin(u * Math.PI) * r * mix(1, tip, v)], { part: 'stalk', net: [4, 6], colour: (_, v) => blend(colour, top, v), at: (v) => v * to, thin: 0.35, faces: (u) => [Math.cos(u * Math.PI), 0, Math.sin(u * Math.PI)] })
}
/** A thin branch from the stalk at `at` to a point beside it. */
function branch(p: Plant, near: Near, at: number, to: P3, r: number, colour: RGB = STALK, sag = 0): void {
  const l = Math.hypot(to[0], to[2]) || 1
  if (near) return p.sheet((u, v) => [to[0] * v - (to[2] / l) * u * r, to[1] * v, to[2] * v + (to[0] / l) * u * r], { part: 'stalk', net: [1, 1], colour, at, thin: 0.35 })
  p.sheet((u, v) => [to[0] * v + Math.cos(u * Math.PI) * r, to[1] * v - Math.sin(v * Math.PI) * sag, to[2] * v + Math.sin(u * Math.PI) * r], { part: 'stalk', net: [3, 3], colour, at, thin: 0.35 })
}
/** A leaf like a lance or a spoon, along the ground or up the stalk. */
function leaf(p: Plant, near: Near, at: number, turn: number, long: number, wide: number, { rise = 0.5, hang = 0.3, fold = 0.35, spoon = 0, colour = LEAF, from = [0, 0, 0] as P3, teeth = 0 } = {}): void {
  const body = (v: number): number => wide * (spoon ? mix(0.18, 1, step(0.3, 0.72, v)) * Math.sqrt(Math.max(0, 1 - step(0.75, 1, v) ** 2)) : Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08) ** 0.75)) * (teeth ? 1 - teeth * (0.5 + 0.5 * Math.cos(v * 38)) * step(0.05, 0.3, v) : 1)
  p.sheet(outward({ turn, from, fold, along: (v) => [long * v * (1 - 0.12 * v), long * (rise * v - hang * v * v)], wide: body, waves: near ? [0, 0] : [0.12, 9] }), {
    part: 'leaf', net: [2, near === 0 ? (teeth ? 15 : 5) : near === 1 ? 3 : 1], colour: (_, v) => blend(blend(colour, DEEP, 0.4), colour, v), at, thin: 0.75 })
}
/** The dome in the middle of a head. */
function dome(p: Plant, near: Near, r: number, high: number, colour: (v: number) => RGB, y = 0, part: 'heart' | 'seed' = 'heart'): void {
  p.sheet((u, v) => { const a = (v * Math.PI) / 2; return [Math.cos(u * Math.PI) * r * Math.cos(a), y + high * Math.sin(a), -Math.sin(u * Math.PI) * r * Math.cos(a)] }, { part, net: [[12, 7, 4][near]!, [4, 2, 1][near]!], colour: (_, v) => colour(v), thin: 0.1 })
}
/** Petals in a ring: `many` of them, from `inner` to `outer`, `lift` how they rise, `droop` how they come down again. */
function ring(p: Plant, near: Near, many: number, inner: number, outer: number, wide: number, { lift = 0.1, droop = 0, y = 0, turn = 0, notch = 0, blunt = 0.6, tip = 0.45, fold = 0.25, colour, seed = 1, uneven = 0.12, across = 2, along = [3, 2, 1] as readonly number[], thin = 0.85, from }: {
  lift?: number; droop?: number; y?: number; turn?: number; notch?: number; blunt?: number; /** How broad it still is at its end, of its breadth. */ tip?: number; fold?: number; colour: (u: number, v: number) => RGB; seed?: number; uneven?: number; across?: number; along?: readonly number[]; thin?: number; from?: P3
}): void {
  const roll = dice(seed)
  for (let i = 0; i < many; i++) {
    const [a, b, c] = [roll() - 0.5, roll() - 0.5, roll() - 0.5], long = (outer - inner) * (1 + a * uneven * 2)
    const f = outward({
      turn: turn + ((i + b * uneven * 2.4) / many) * TAU, from: from ?? [0, y, 0], fold: fold * (1 + c), twist: near ? 0 : c * 0.7,
      along: (v) => [inner + long * v * Math.cos(lift * 0.6), long * (lift * v - droop * v * v) + c * uneven * long * v * 0.6],
      wide: (v) => wide * Math.sin(Math.PI * Math.min(1, mix(0.12, 0.5, Math.min(1, v / blunt)))) * Math.sqrt(Math.max(0, 1 - (1 - tip * tip) * Math.max(0, (v - blunt) / (1 - blunt)) ** 2)),
    })
    p.sheet(notch ? (u, v) => { const q = f(u, v), k = 1 - notch * step(0.7, 1, v) * (1 - Math.abs(u)); return [q[0] * k, q[1], q[2] * k] } : f, { part: 'petal', net: [near === 2 ? 1 : across, along[near]!], colour, thin })
  }
}
/** The green cup under a head. */
function cup(p: Plant, near: Near, r: number, deep: number, colour: RGB = LEAF, open = 1): void {
  if (near === 2) return
  p.sheet((u, v) => { const k = Math.sin((v * Math.PI) / 2) ** open; return [Math.cos(u * Math.PI) * r * k, -deep * (1 - v), Math.sin(u * Math.PI) * r * k] }, { part: 'leaf', net: [near ? 6 : 12, near ? 1 : 2], colour: (_, v) => blend(colour, DEEP, 0.5 - 0.5 * v), thin: 0.3 })
  // Its small leaves lie along the petals.
  if (near === 0) for (let i = 0; i < 13; i++) { const a = i * 0.4833; spike(p, [Math.cos(a) * r * 0.8, -0.012, Math.sin(a) * r * 0.8], [Math.cos(a) * 0.93, 0.36, Math.sin(a) * 0.93], r * 0.75, r * 0.17, () => blend(colour, PALE, 0.35), { part: 'leaf', thin: 0.35 }) }
}
/** Points on a ball or a dome that are nowhere crowded. */
const spread = (n: number, from = 0, to = 1): P3[] => Array.from({ length: n }, (_, i) => {
  const y = mix(1 - 2 * from, 1 - 2 * to, (i + 0.5) / n), r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996
  return [Math.cos(a) * r, y, Math.sin(a) * r]
})
/** A small thing that points outwards along `d`: a floret, a seed. */
function spike(p: Plant, from: P3, d: P3, long: number, wide: number, colour: (u: number, v: number) => RGB, how: { part?: 'petal' | 'leaf' | 'hair' | 'seed'; at?: number; along?: number; thin?: number; blunt?: boolean; round?: boolean } = {}): void {
  const s: P3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [-d[2], 0, d[0]], l = Math.hypot(...s) || 1
  p.sheet((u, v) => {
    const w = wide * (how.round ? [0.45, 0.85, 1, 0.4][Math.round(v * 3)]! : how.blunt ? mix(0.5, 1, v) : Math.sin(Math.PI * mix(0.2, 1, v))) * u
    return [from[0] + d[0] * long * v + (s[0] / l) * w, from[1] + d[1] * long * v + (s[1] / l) * w, from[2] + d[2] * long * v + (s[2] / l) * w]
  }, { part: how.part ?? 'petal', net: [1, how.along ?? 2], colour, at: how.at ?? 2, thin: how.thin ?? 0.7 })
}

/** A petal by its outline: for each row how far out it is, half how broad and how high; `bowl`: how much its sides stand up, `crinkled` how much it is creased silk. */
function outlined(p: Plant, turn: number, rows: readonly (readonly [out: number, wide: number, up: number])[], across: number, bowl: number, crinkled: number, colour: (u: number, v: number) => RGB, thin = 0.85, from: P3 = [0, 0, 0], at = 2): void {
  const [c, s] = [Math.cos(turn), Math.sin(turn)], n = rows.length - 1
  p.sheet((u, v) => {
    const i = Math.min(n - 1, Math.floor(v * n)), k = v * n - i, [a, b] = [rows[i]!, rows[i + 1]!], [out, w, up] = [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
    const y = up + w * (bowl * u * u + Math.sin(u * 8 + out * 5 + turn * 3) * crinkled * v)
    return [from[0] + c * out - s * u * w, from[1] + y, from[2] + s * out + c * u * w]
  }, { part: 'petal', net: [across, n], colour, thin, at })
}
/** The bowl of a poppy or a buttercup, of one petal, for a head of size 1. */
const BOWL: readonly (readonly [out: number, wide: number, up: number])[] = [[0.03, 0.09, -0.05], [0.25, 0.36, 0.02], [0.55, 0.86, 0.16], [0.79, 1, 0.4], [0.93, 0.85, 0.56], [1, 0.63, 0.638], [1.036, 0.35, 0.669], [1.055, 0.12, 0.68]]
const bowl = (size: number, wide: number, up: number, rows: readonly number[]) => rows.map((i) => { const [a, b, c] = BOWL[i]!; return [a * size, b * size * wide, (c * (0.62 + 0.38 * up)) * size] as const })

const WHITE: RGB = [0.84, 0.84, 0.81], YOLK: RGB = [0.86, 0.6, 0.06], BUTTER: RGB = [0.84, 0.78, 0.07]

/** Clover leaves: three hearts with a pale arrow on them, on a stalk. The arrow is the shader's. */
function trefoil(p: Plant, near: Near, at: number, from: P3, r: number, turn: number, tilt = 0.12): void {
  for (let i = 0; i < 3; i++) p.sheet(outward({ turn: turn + (i / 3) * TAU, from, fold: 0.3, along: (v) => [r * v, r * tilt * v], wide: (v) => r * 0.52 * Math.sin(Math.PI * Math.min(0.5, 0.08 + v * 0.62)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.72) / 0.281) ** 2)) }), {
    part: 'leaf', net: [2, [4, 2, 1][near]!], colour: (u, v) => blend(blend([0.24, 0.42, 0.15], [0.33, 0.5, 0.19], v), [0.52, 0.64, 0.4], near === 2 ? 0.15 : 0.55 * Math.max(0, 1 - Math.abs(v - 0.62 + Math.abs(u) * 0.22) * 9)), at, thin: 0.55 })
}

const HEADS: Record<Flower, (p: Plant, near: Near) => void> = {
  daisy(p, near) {
    stalk(p, near, 0.015, [0.42, 0.5, 0.24], [0.5, 0.48, 0.3])
    cup(p, near, 0.082, 0.055)
    const petal = (_: number, v: number): RGB => blend(WHITE, [0.86, 0.62, 0.7], step(0.75, 1, v) * 0.5)
    ring(p, near, [18, 11, 8][near]!, 0.07, 0.3, [0.04, 0.062, 0.115][near]!, { lift: 0.28, droop: 0.26, colour: petal, seed: 3, blunt: 0.72 })
    if (near === 0) ring(p, near, 13, 0.07, 0.275, 0.04, { lift: 0.5, droop: 0.36, colour: petal, seed: 4, blunt: 0.72, turn: 0.15, y: 0.01 })
    dome(p, near, 0.105, 0.075, (v) => blend(YOLK, [0.8, 0.66, 0.1], v))
    if (near < 2) for (let i = 0; i < 5; i++) leaf(p, near, 0, i * 1.26 + 0.4, 0.62, 0.13, { spoon: 1, rise: 0.4, hang: 0.34 })
  },
  clover(p, near) {
    stalk(p, near, 0.02, STALK, [0.5, 0.46, 0.28])
    // Within it a ball, so that no light comes through its middle, and round that some hundred small tubes that stand up a little.
    if (near < 2) p.sheet((u, v) => { const a = (v - 0.5) * Math.PI; return [Math.cos(u * Math.PI) * (near ? 0.175 : 0.14) * Math.cos(a), 0.14 + (near ? 0.17 : 0.13) * Math.sin(a), -Math.sin(u * Math.PI) * (near ? 0.175 : 0.14) * Math.cos(a)] }, { part: 'petal', net: [near ? 5 : 8, near ? 3 : 5], colour: (_, v) => blend([0.6, 0.5, 0.46], [0.6, 0.24, 0.42], v), thin: 0.2 })
    const n = [92, 44, 14][near]!
    for (const [i, [x, y, z]] of spread(n, 0, 0.86).entries()) {
      const d: P3 = [x * 0.95, y * 0.8 + 0.42, z * 0.95], l = Math.hypot(...d)
      spike(p, [x * 0.1, 0.13 + y * 0.1, z * 0.1], [d[0] / l, d[1] / l, d[2] / l], [0.125, 0.12, 0.17][near]! + 0.016 * (i % 3), [0.021, 0.03, 0.09][near]!, (_, v) => blend([0.84, 0.7, 0.74], blend([0.74, 0.36, 0.55], [0.66, 0.2, 0.44], (i % 5) / 4), v), near === 0 ? { along: 3, round: true } : { along: 1, blunt: true })
    }
    if (near < 2) {
      for (const [t, a] of [[0.35, 0.6], [0.6, 2.9], [0.86, 4.9]] as const) {
        const to: P3 = [Math.cos(a) * 0.34, 0.26, Math.sin(a) * 0.34]
        branch(p, near, t, to, 0.016)
        trefoil(p, near, t, to, 0.36, a)
      }
      trefoil(p, near, 1, [0, -0.02, 0], 0.22, 1.2, -0.3)
    }
  },
  dandelion(p, near) {
    stalk(p, near, 0.036, [0.5, 0.5, 0.3], [0.46, 0.56, 0.28])
    cup(p, near, 0.13, 0.17, [0.28, 0.42, 0.18])
    // Straps with blunt ends in one spiral, the outer ones long and flat, the inner ones short and upright.
    const n = [84, 34, 9][near]!
    for (let i = 0; i < n; i++) {
      const t = i / n, a = i * 2.39996, d = ((i * 0.7548) % 1), long = (0.42 - 0.335 * t * t) * (0.86 + 0.28 * d), w = [0.024, 0.042, 0.13][near]!, up = 0.03 + 0.09 * d + 0.17 * t
      outlined(p, a, near === 2 ? [[0.03, 0.03, -0.01], [long, w, up]] : [[0.035, 0.011, -0.015], [0.7 * long, w * 0.7, 0.035 + up * 0.6], [long, w, up]], 1, 0.4, 0, (_, v) => blend([0.8, 0.6, 0.03], blend([0.84, 0.8, 0.1], [0.86, 0.7, 0.05], t), v), 0.8)
    }
    if (near < 2) dome(p, 1, 0.12, 0.16, (v) => blend([0.84, 0.54, 0.03], YOLK, v))
    if (near < 2) for (let i = 0; i < 5; i++) leaf(p, near, 0, i * 1.26 + 0.3, 1.35 + (i % 3) * 0.3, 0.22, { rise: 0.5, hang: 0.5, teeth: near ? 0 : 0.62, colour: [0.34, 0.51, 0.18] })
  },
  // Its stalk, its bald middle and its leaves. Its parachutes are things of their own (draw/alp/fluff.ts), but for far off, where it is a pale ball.
  clock(p, near) {
    stalk(p, near, 0.034, [0.52, 0.5, 0.32], [0.56, 0.52, 0.36])
    dome(p, near, 0.075, 0.07, () => [0.78, 0.74, 0.6])
    // From across the path and farther: a pale ball with a ragged rim.
    if (near === 2) {
      p.sheet((u, v) => { const t = (v - 0.5) * Math.PI; return [Math.cos(u * Math.PI) * 0.17 * Math.cos(t), 0.03 + 0.17 * Math.sin(t), -Math.sin(u * Math.PI) * 0.17 * Math.cos(t)] }, { part: 'petal', net: [5, 2], colour: () => [0.5, 0.47, 0.42], thin: 0.5 })
      for (const [x, y, z] of spread(30)) spike(p, [x * 0.12, 0.03 + y * 0.12, z * 0.12], [x, y, z], 0.29, 0.05, (_, v) => blend([0.56, 0.54, 0.5], [0.74, 0.74, 0.72], v), { part: 'petal', along: 1, thin: 0.8, blunt: true })
    }
    cup(p, near, 0.075, 0.07, [0.5, 0.5, 0.32])
    if (near < 2) {
      for (let i = 0; i < 8; i++) spike(p, [Math.cos(i * 0.785) * 0.06, -0.03, Math.sin(i * 0.785) * 0.06], [Math.cos(i * 0.785) * 0.45, -0.89, Math.sin(i * 0.785) * 0.45], 0.2, 0.022, () => [0.46, 0.5, 0.26], { part: 'hair', thin: 0.4 })
      for (let i = 0; i < 4; i++) leaf(p, near, 0, i * 1.6 + 0.9, 1.3 + (i % 3) * 0.28, 0.21, { rise: 0.5, hang: 0.5, teeth: near ? 0 : 0.6, colour: [0.34, 0.51, 0.18] })
    }
  },
  buttercup(p, near) {
    stalk(p, near, 0.02)
    const flower = (at: P3, r: number, seed: number, t: number): void => {
      const q = new Plant()
for (let i = 0; i < 5; i++) outlined(q, (i / 5) * TAU + seed, bowl(r * (0.96 + 0.09 * ((i * 0.618) % 1)), 0.6, i % 2, [[0, 1, 2, 3, 4, 6], [0, 2, 3, 6], [0, 3, 6]][near]!), near === 0 ? 4 : near === 1 ? 2 : 1, 0.43, near ? 0 : 0.03, (_, v) => blend([0.76, 0.5, 0.03], BUTTER, Math.min(1, v * 1.3)), 0.6)
      if (near < 2) {
        for (const [x, y, z] of spread(near ? 5 : 16, 0, 0.42)) spike(q, [x * 0.02, 0.02, z * 0.02], [x * 0.75, 0.35 + y * 0.6, z * 0.75], r * 0.42, 0.012, (_, v) => blend([0.66, 0.66, 0.16], [0.88, 0.68, 0.1], v), { part: 'hair', thin: 0.5, blunt: true, along: 1 })
        dome(q, near === 0 ? 1 : 2, r * 0.16, r * 0.2, () => [0.55, 0.62, 0.16])
      }
      for (let i = 0; i < q.data.length; i += CORNER) { q.data[i]! += at[0]; q.data[i + 1]! += at[1]; q.data[i + 2]! += at[2]; q.data[i + 3] = t }
      p.data.push(...q.data)
    }
    flower([0, 0, 0], 0.31, 5, 2)
    if (near < 2) for (const [t, a, h] of [[0.52, 0.8, 1.5], [0.66, 3.4, 0.95]] as const) {
      const to: P3 = [Math.cos(a) * 0.55, h, Math.sin(a) * 0.55]
      branch(p, near, t, to, 0.018)
      flower(to, 0.27, 6 + a, t)
      // Its leaves are cut deep: each a hand of five.
      if (near === 0) for (let i = 0; i < 5; i++) leaf(p, 1, t, a + 1.6 + (i - 2) * 0.42, 0.62 - Math.abs(i - 2) * 0.09, 0.06, { rise: 0.5, hang: 0.3 })
    }
    if (near < 2) for (let k = 0; k < 3; k++) for (let i = 0; i < (near ? 1 : 5); i++) leaf(p, 1, 0.1 + 0.05 * k, k * 1.7 + (i - 2) * (near ? 0 : 0.34), 1.15 - Math.abs(i - 2) * (near ? 0 : 0.13), near ? 0.3 : 0.085, { rise: 0.75, hang: 0.45 })
  },
  bellflower(p, near) {
    stalk(p, near, 0.015, [0.36, 0.48, 0.22], [0.36, 0.42, 0.28])
    const bell = (at: number, to: P3, long: number, a: number): void => {
      branch(p, near, at, to, 0.014, [0.38, 0.46, 0.26], -0.05)
      // It hangs, and its rim is five points that turn out.
      const lean = 0.35, f = (u: number, v: number): P3 => {
        const t = u * Math.PI, tip = 0.5 + 0.5 * Math.cos(t * 5), r = long * (0.13 + 0.24 * Math.min(1, v * 2.4) ** 0.6 + 0.2 * v ** 5 * (0.35 + tip)), y = -long * v * (0.9 + 0.14 * tip * v * v)
        const [x, z] = [Math.cos(t) * r, Math.sin(t) * r], out = -y * lean
        return [to[0] + x + Math.cos(a) * out, to[1] + y + (Math.cos(a) * x + Math.sin(a) * z) * lean, to[2] + z + Math.sin(a) * out]
      }
      p.sheet(f, { part: 'petal', net: [[15, 10, 5][near]!, [5, 2, 1][near]!], colour: (_, v) => blend([0.36, 0.3, 0.66], [0.46, 0.38, 0.78], v), at, thin: 0.75 })
      if (near === 0) {
        spike(p, [to[0], to[1] - 0.04, to[2]], [Math.cos(a) * lean, -0.94, Math.sin(a) * lean], long * 0.92, 0.014, () => [0.84, 0.82, 0.66], { part: 'hair', at, blunt: true })
        for (let i = 0; i < 5; i++) spike(p, to, [Math.cos(i * 1.257) * 0.75, -0.3, Math.sin(i * 1.257) * 0.75], long * 0.4, 0.014, () => [0.34, 0.45, 0.2], { part: 'hair', at, thin: 0.4 })
      }
    }
    bell(1, [0.12, 0.05, 0], 0.46, 0)
    if (near < 2) {
      bell(0.88, [-0.16, 0.12, 0.14], 0.43, 2.4)
      bell(0.77, [0.02, 0.12, -0.24], 0.44, 4.7)
      bell(0.66, [0.24, 0.12, 0.12], 0.38, 0.5)
      for (let i = 0; i < 6; i++) leaf(p, near, 0.08 + i * 0.09, i * 2.4, 0.62 - i * 0.05, 0.045, { rise: 0.7, hang: 0.4 })
    } else bell(0.8, [-0.1, 0.12, 0.14], 0.45, 2.4)
  },
  yarrow(p, near) {
    stalk(p, near, 0.028, [0.42, 0.5, 0.3])
    // Branches of unequal length bring the small heads to one level, a few of them on each; every head has five round rays.
    const [arms, each] = [[8, 4], [8, 2], [5, 1]][near]! as [number, number]
    for (let i = 0; i < arms; i++) {
      const a = i * 2.39996, l = 0.12 + i * 0.075, o: P3 = [Math.cos(a) * l, 0.4 - l * l * 0.4 + 0.07 * ((i * 0.618) % 1), Math.sin(a) * l], t = 0.97 - i * 0.012
      branch(p, near === 0 ? 1 : near, t, o, 0.015, [0.44, 0.54, 0.3])
      for (let j = 0; j < each; j++) {
        const b = j * 2.39996 + i, r = near === 2 ? 0 : 0.055 + j * 0.045, q: P3 = [o[0] + Math.cos(b) * r, o[1] + 0.055 + 0.03 * ((j * 0.37) % 1), o[2] + Math.sin(b) * r]
        if (near === 0) branch(p, 1, t, q, 0.008, [0.44, 0.54, 0.3])
        const size = [1, 1.35, 2.7][near]!, tint = blend(WHITE, [0.86, 0.76, 0.78], ((i * 3 + j) % 4) * 0.12)
        for (let k = 0; k < (near === 2 ? 4 : 5); k++) outlined(p, (k / (near === 2 ? 4 : 5)) * TAU + b, [[0.012, 0.018, 0], [0.066 * size, 0.05 * size, 0.018], ...(near ? [] : [[0.095, 0.03, 0.012] as const])], 1, 0.2, 0, () => tint, 0.55, q, t)
        if (near < 2) { const m = new Plant(); dome(m, 2, 0.036, 0.03, () => [0.76, 0.66, 0.3]); for (let k = 0; k < m.data.length; k += CORNER) { m.data[k]! += q[0]; m.data[k + 1]! += q[1]; m.data[k + 2]! += q[2]; m.data[k + 3] = t } p.data.push(...m.data) }
      }
    }
    // Its leaves are feathers.
    if (near < 2) for (let i = 0; i < 5; i++) {
      const [t, a, long] = [0.05 + i * 0.15, i * 2.2, 1.35 - i * 0.16], c = Math.cos(a), s = Math.sin(a)
      if (near) { leaf(p, near, t, a, long, 0.13, { rise: 0.7, hang: 0.5, colour: [0.33, 0.46, 0.22] }); continue }
      for (let k = 1; k < 11; k++) for (const side of [-1, 1]) {
        const v = k / 11, out = long * v, y = long * (0.7 * v - 0.5 * v * v), w = 0.22 * Math.sin(Math.PI * Math.min(1, v + 0.12))
        spike(p, [c * out, y, s * out], [(c * 0.55 - s * side * 0.8), 0.25, (s * 0.55 + c * side * 0.8)], w, 0.026, () => [0.36, 0.5, 0.24], { part: 'hair', at: t, along: 1, thin: 0.5 })
      }
    }
  },
  plantain(p, near) {
    stalk(p, near, 0.017, [0.44, 0.52, 0.28], [0.5, 0.5, 0.3])
    // A brown cone, and round its middle a wreath of stamens that shine like a halo.
    dome(p, near === 0 ? 0 : 1, 0.075, 0.34, (v) => blend([0.42, 0.32, 0.2], [0.24, 0.2, 0.13], v), 0, 'seed')
    if (near < 2) {
      const n = near ? 14 : 38
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996, y = 0.05 + 0.15 * ((i * 0.618) % 1), d: P3 = [Math.cos(a) * 0.94, 0.12 + 0.3 * ((i * 0.37) % 1), Math.sin(a) * 0.94]
        spike(p, [Math.cos(a) * 0.05, y, Math.sin(a) * 0.05], d, 0.17, 0.007, () => [0.8, 0.78, 0.66], { part: 'hair', along: 1, blunt: true })
        spike(p, [d[0] * 0.2, y + d[1] * 0.17, d[2] * 0.2], d, 0.045, 0.02, () => [0.86, 0.82, 0.62], { part: 'petal', along: 1 })
      }
      for (let i = 0; i < 6; i++) leaf(p, near, 0, i * 1.05, 1.6 + 0.3 * (i % 2), 0.15, { rise: 0.9, hang: 0.55, colour: [0.34, 0.5, 0.18] })
    }
  },
  poppy(p, near) {
    stalk(p, near, 0.018, [0.42, 0.5, 0.26])
    const red = (u: number, v: number): RGB => blend(blend([0.16, 0.03, 0.05], [0.6, 0.13, 0.09], step(0.06, 0.34, v)), [0.66, 0.23, 0.15], v * (1 - Math.abs(u) * 0.5))
    // Two broad petals outside and two within that stand higher, like silk that has been crumpled.
    for (let k = 0; k < 4; k++) outlined(p, (k * Math.PI) / 2, bowl(0.6 * (0.97 + 0.03 * k), 0.92, k % 2, [[0, 1, 2, 3, 4, 5, 7], [0, 1, 2, 3, 5, 7], [0, 3, 6]][near]!), [8, 4, 1][near]!, 0.29, near ? 0.06 : 0.1, red, 0.95)
    if (near < 2) {
      dome(p, 1, 0.075, 0.15, (v) => blend([0.34, 0.42, 0.2], [0.44, 0.48, 0.28], v), 0, 'seed')
      const n = near ? 9 : 24
      for (let i = 0; i < n; i++) { const a = i * 2.39996, k = 0.6 + 0.4 * ((i * 0.618) % 1); spike(p, [Math.cos(a) * 0.05, 0.03, Math.sin(a) * 0.05], [Math.cos(a) * 0.72, 0.62, Math.sin(a) * 0.72], 0.2 * k, 0.013, (_, v) => (v > 0.6 ? [0.1, 0.07, 0.12] : [0.16, 0.08, 0.12]), { part: 'hair', blunt: true, along: 1, thin: 0.1 }) }
      // A bud that still hangs its head, and hairs that catch the light.
      branch(p, near, 0.45, [0.5, 1.4, 0.2], 0.022, [0.42, 0.5, 0.26])
      p.sheet((u, v) => { const r = 0.12 * Math.sin(Math.PI * mix(0.06, 0.96, v)); return [0.56 + Math.cos(u * Math.PI) * r, 1.42 - 0.34 * v, 0.22 + Math.sin(u * Math.PI) * r] }, { part: 'leaf', net: [near ? 5 : 8, near ? 3 : 5], colour: [0.32, 0.44, 0.22], at: 0.45, thin: 0.2 })
      if (near === 0) for (let i = 0; i < 40; i++) { const a = i * 2.39996; spike(p, [0, 0, 0], [Math.cos(a) * 0.98, 0.15, Math.sin(a) * 0.98], 0.1, 0.004, () => [0.66, 0.62, 0.42], { part: 'hair', at: 0.15 + 0.84 * (i / 40), along: 1 }) }
      for (let i = 0; i < 5; i++) for (const side of near ? [0] : [-1, 0, 1]) leaf(p, near, 0.06 + i * 0.09, i * 2.3 + side * 0.5, (1.35 - i * 0.12) * (side ? 0.62 : 1), near ? 0.17 : 0.09, { rise: 0.75, hang: 0.55, colour: [0.32, 0.46, 0.2] })
    }
  },
  cornflower(p, near) {
    stalk(p, near, 0.018, [0.42, 0.5, 0.36])
    p.sheet((u, v) => { const r = 0.12 * Math.sin(Math.PI * mix(0.1, 0.8, v)); return [Math.cos(u * Math.PI) * r, -0.24 + 0.26 * v, Math.sin(u * Math.PI) * r] }, { part: 'seed', net: [near ? 5 : 9, near ? 2 : 4], colour: (_, v) => blend([0.32, 0.4, 0.22], [0.3, 0.28, 0.2], v), thin: 0.1 })
    // Outside trumpets with five teeth, within a tuft of violet.
    const n = [9, 8, 6][near]!
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.2 * Math.sin(i * 5), lift = 0.42 + 0.14 * Math.sin(i * 3)
      const f = outward({ turn: a, fold: 0.5, along: (v) => [0.05 + 0.34 * v, 0.38 * lift * v + 0.02], wide: (v) => mix(0.012, near === 2 ? 0.16 : 0.13, step(0.3, 1, v)) })
      p.sheet((u, v) => { const q = f(u, v), k = near === 0 ? 1 + 0.32 * step(0.72, 1, v) * Math.abs(Math.cos(u * Math.PI * 2)) : 1; return [q[0] * k, q[1] * k, q[2] * k] }, { part: 'petal', net: [[6, 2, 1][near]!, [3, 2, 1][near]!], colour: (_, v) => blend([0.3, 0.26, 0.66], [0.16, 0.24, 0.76], v), thin: 0.75 })
    }
    if (near < 2) for (const [x, y, z] of spread(near ? 9 : 24, 0, 0.4)) spike(p, [x * 0.04, 0, z * 0.04], [x * 0.6, 0.55 + y * 0.4, z * 0.6], 0.2, 0.014, (_, v) => blend([0.4, 0.2, 0.56], [0.22, 0.1, 0.36], v), { along: 1, blunt: true })
    if (near < 2) for (let i = 0; i < 6; i++) leaf(p, near, 0.08 + i * 0.13, i * 2.4, 1.25 - i * 0.12, 0.05, { rise: 0.9, hang: 0.45, colour: [0.38, 0.47, 0.3] })
  },
  sorrel(p, near) {
    const rust: RGB = [0.56, 0.24, 0.14]
    stalk(p, near, 0.022, [0.44, 0.42, 0.22], rust)
    // Whorls of small round papery seeds up the last third, and branches of them.
    const seeds = (at: number, from: P3, d: P3, long: number, many: number, seed: number): void => {
      const roll = dice(seed)
      for (let i = 0; i < many; i++) {
        const v = (i + 0.5) / many, a = i * 2.39996, r = 0.075 * (1 - 0.4 * v), c: P3 = [from[0] + d[0] * long * v + Math.cos(a) * r, from[1] + d[1] * long * v + (roll() - 0.5) * 0.05, from[2] + d[2] * long * v + Math.sin(a) * r]
        const w = (near === 0 ? 0.04 : near === 1 ? 0.065 : 0.11) * (0.75 + 0.5 * roll()), t = blend([0.66, 0.2, 0.14], [0.68, 0.46, 0.2], roll()), k = roll() * 3
        p.sheet((u, q) => { const h = Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)) * (near ? 1 : 0.92); return [c[0] + Math.cos(k + a) * u * w * h, c[1] + (q - 0.5) * w * 2, c[2] + Math.sin(k + a) * u * w * h] }, { part: 'petal', net: [1, near === 2 ? 2 : 3], colour: (u, q) => blend(t, [0.72, 0.42, 0.24], 0.45 * Math.abs(u) + 0.2 * q), at, thin: 0.85 })
      }
    }
    const up: P3 = [0, 1, 0]
    seeds(0.72, [0, 0, 0], up, 2.1, [70, 26, 13][near]!, 21)
    if (near < 2) {
      for (let i = 0; i < 5; i++) {
        const a = i * 2.2, d: P3 = [Math.cos(a) * 0.42, 0.9, Math.sin(a) * 0.42], long = 1.05 - i * 0.13
        branch(p, near, 0.6 + i * 0.07, [d[0] * long, d[1] * long, d[2] * long], 0.014, rust)
        seeds(0.6 + i * 0.07, [d[0] * 0.12, d[1] * 0.12, d[2] * 0.12], d, long, near ? 8 : 26, 30 + i)
      }
      for (let i = 0; i < 4; i++) leaf(p, near, 0.03 + i * 0.1, i * 1.8, 1.7 - i * 0.28, 0.2, { rise: 0.8, hang: 0.5, colour: [0.3, 0.45, 0.16] })
    }
  },
  aster(p, near) {
    stalk(p, near, 0.018, [0.42, 0.48, 0.28], [0.44, 0.4, 0.3])
    cup(p, near, 0.1, 0.075)
    const violet = (_: number, v: number): RGB => blend([0.62, 0.5, 0.78], [0.44, 0.32, 0.7], v)
    ring(p, near, [22, 13, 8][near]!, 0.1, 0.45, [0.036, 0.06, 0.16][near]!, { lift: 0.24, droop: 0.24, colour: violet, seed: 17, blunt: 0.7 })
    if (near === 0) ring(p, near, 12, 0.1, 0.41, 0.034, { lift: 0.42, droop: 0.34, colour: violet, seed: 18, blunt: 0.7, y: 0.012 })
    dome(p, near, 0.15, 0.08, (v) => blend([0.84, 0.52, 0.05], [0.84, 0.68, 0.1], v))
    if (near < 2) for (let i = 0; i < 8; i++) leaf(p, near, i < 5 ? 0 : 0.2 * (i - 4), i * 1.4, 0.85 - i * 0.05, 0.12, { spoon: 1, rise: 0.55, hang: 0.4, colour: [0.32, 0.45, 0.22] })
  },
  // Its trumpet is longer than its stalk: a tube with five folds in it, and at its mouth five lobes that bend back, each with a point and a keel, and between two of them a small tooth. As long as he is from his chin to his belt, and no larger.
  gentian(p, near) {
    stalk(p, near, 0.024, [0.3, 0.4, 0.17], [0.32, 0.36, 0.2])
    for (let i = 0; i < (near === 2 ? 2 : 6); i++) leaf(p, near, 0.02, i * 1.05 + 0.4, 0.44 + 0.08 * (i % 2), 0.11, { rise: 0.2, hang: 0.1, fold: 0.3, spoon: 0.4, colour: [0.25, 0.39, 0.14] })
    const size = 0.6, long = 0.86, mouth = 0.56, lip = 0.2
    const f = (u: number, v: number): P3 => {
      // `s`: 0 in the middle of a lobe, 1 between two of them.
      const t = u * Math.PI, s = Math.abs(((u * 5 + 11) % 2) - 1), tube = Math.min(1, v / mouth), open = Math.max(0, (v - mouth) / (1 - mouth))
      const belly = 0.055 + (lip - 0.055) * step(0, 0.72, tube) - 0.02 * step(0.75, 1, tube), pleat = 1 - 0.17 * s ** 3 * step(0.25, 0.9, tube) * (1 - open)
      const lobe = 0.34 * Math.max(0, 1 - s ** 1.25) ** 0.72 + 0.075 * Math.max(0, 1 - ((1 - s) / 0.24) ** 2)
      const r = belly * pleat + lobe * (open * (1.25 - 0.25 * open)), y = long * tube - 0.1 + lobe * (0.62 * open - 0.78 * open * open) + 0.045 * open * (1 - Math.abs(s - 0.5) * 2) - 0.03 * open * (1 - s)
      return [Math.cos(t) * r * size, y * size, Math.sin(t) * r * size]
    }
    // (The throat, its specks, the stripes outside and the light on its edge are the painter's: draw/alp/bloom.ts.)
    p.sheet(f, { part: 'trumpet', net: [[50, 20, 10][near]!, [8, 4, 2][near]!], colour: (_, v) => blend([0.1, 0.15, 0.376], [0.172, 0.286, 0.627], step(0.3, 0.72, v)), thin: 0.42 })
    // The calyx: a green sleeve with five teeth, a third of the way up.
    if (near < 2) for (let i = 0; i < 5; i++) spike(p, [Math.cos(i * 1.257) * 0.03, -0.06, Math.sin(i * 1.257) * 0.03], [Math.cos(i * 1.257) * 0.3, 0.95, Math.sin(i * 1.257) * 0.3], 0.27, 0.045, (_, v) => blend([0.27, 0.37, 0.16], [0.24, 0.26, 0.2], v), { part: 'leaf', thin: 0.25 })
  },
  // White felt, and in the middle of the star a few small yellow heads.
  edelweiss(p, near) {
    const felt: RGB = [0.8, 0.82, 0.76]
    stalk(p, near, 0.028, [0.52, 0.58, 0.46], [0.62, 0.66, 0.56])
    for (let i = 0; i < (near === 2 ? 2 : 6); i++) leaf(p, near, 0.03 + 0.12 * i, i * 2.4, 0.42 - 0.03 * i, 0.055, { rise: 0.5, hang: 0.2, fold: 0.3, colour: [0.52, 0.6, 0.44] })
    ring(p, near, 6, 0.07, 0.52, 0.12, { lift: 0.06, droop: 0.1, blunt: 0.4, tip: 0.35, fold: 0.16, colour: (_: number, v: number) => blend([0.72, 0.76, 0.62], felt, step(0, 0.4, v)) })
    ring(p, near, 6, 0.06, 0.36, 0.1, { lift: 0.1, droop: 0.05, y: 0.03, turn: 0.52, blunt: 0.4, tip: 0.35, fold: 0.16, colour: () => felt })
    if (near < 2) for (let i = 0; i < 6; i++) {
      const [x, z] = i ? [Math.cos(i * 1.257) * 0.105, Math.sin(i * 1.257) * 0.105] : [0, 0], q = i ? 0.05 : 0.07
      p.sheet((u, v) => { const t = u * Math.PI, a = v * 1.5; return [x + Math.cos(t) * Math.cos(a) * q, 0.06 + Math.sin(a) * q * 1.2, z + Math.sin(t) * Math.cos(a) * q] }, { part: 'heart', net: near ? [4, 1] : [8, 3], colour: (_, v) => blend([0.66, 0.66, 0.5], [0.76, 0.64, 0.2], v), thin: 0.1 })
    }
  },
  // A cushion as firm as a stone, and all over it small pink stars.
  campion(p, near) {
    const r = 1.05, high = 0.42
    p.sheet((u, v) => { const t = u * Math.PI, a = v * 1.57, q = r * (1 + 0.08 * Math.sin(t * 3) + 0.05 * Math.sin(t * 7)); return [Math.cos(t) * Math.cos(a) * q, Math.sin(a) * high - 0.1, Math.sin(t) * Math.cos(a) * q] }, { part: 'leaf', at: 0, net: [[20, 10, 6][near]!, [5, 3, 1][near]!], colour: (u, v) => blend([0.15, 0.27, 0.08], [0.33, 0.48, 0.16], v * 0.7 + 0.3 * Math.abs(Math.sin(u * 40 + v * 23))), thin: 0.1 })
    const d = dice(41), many = [46, 26, 9][near]!
    for (let i = 0; i < many; i++) {
      const t = d() * TAU, q = Math.sqrt(d()) * 0.93, x = Math.cos(t) * q * r, z = Math.sin(t) * q * r, y = Math.sqrt(1 - q * q) * high - 0.1 + 0.05, k = 0.085 + 0.03 * d(), turn = d() * TAU
      if (near) { p.sheet((u, v) => [x + u * k, y + 0.015, z + (v * 2 - 1) * k], { part: 'petal', at: 0, net: [1, 1], colour: [0.78, 0.3, 0.5], thin: 0.5, faces: () => [0, 1, 0] }); continue }
      for (let j = 0; j < 5; j++) p.sheet(outward({ turn: turn + j * 1.257, along: (v) => [v * k, 0.02 * v], wide: (v) => k * 0.4 * Math.sin(Math.min(1, v * 1.15) * 2.6), from: [x, y, z] }), { part: 'petal', at: 0, net: [1, 2], colour: (_, v) => blend([0.6, 0.2, 0.36], [0.84, 0.4, 0.6], v), thin: 0.6 })
    }
  },
  // Thick leaves in a rose, green with red tips, and small ones round their mother.
  houseleek(p, near) {
    const rose = (x: number, z: number, r: number, turn: number): void => {
      const many = [26, 14, 6][near]!
      for (let i = 0; i < many; i++) {
        const k = 1 - i / many, long = r * (0.3 + 0.7 * k), up = 0.9 - 0.75 * k
        p.sheet(outward({ turn: turn + i * 2.4, along: (v) => [long * v * (1 - 0.25 * up), r * 0.12 + long * v * up + 0.12 * r * v * v], wide: (v) => r * 0.2 * Math.sin(Math.min(1, 0.25 + v) * 2.5) * (1 - v ** 4), fold: 0.42, from: [x, -0.03, z] }), { part: 'leaf', at: 0, net: near ? [2, 2] : [2, 5], colour: (_, v) => blend(blend([0.36, 0.5, 0.26], [0.46, 0.6, 0.34], v), [0.5, 0.16, 0.13], step(0.6, 1, v)), thin: 0.35 })
      }
    }
    rose(0, 0, 0.62, 0)
    for (const [x, z, r] of [[0.8, 0.2, 0.36], [-0.55, 0.62, 0.32], [-0.4, -0.72, 0.38], [0.45, -0.66, 0.24]] as const) rose(x, z, r, x * 5)
  },
}

/** Grasses in ear, and what grows in the turf. */
export const OTHERS = ['panicle', 'timothy', 'quaking', 'straw', 'trefoil', 'moss', 'stone', 'litter'] as const
export type Other = (typeof OTHERS)[number]
const EARS: Record<Exclude<Other, keyof typeof LITTER>, (p: Plant, near: Near) => void> = {
  // Meadow grass: whorls of threads, and at their ends small spikelets that hang.
  panicle(p, near) {
    stalk(p, near, 0.02, [0.46, 0.54, 0.24], [0.6, 0.54, 0.32], 1, 0.18)
    const roll = dice(41), levels = [7, 5, 2][near]!
    for (let k = 0; k < levels; k++) {
      const t = 0.74 + 0.25 * (k / levels), many = near === 0 ? 4 : near === 1 ? 3 : 2, out = 0.62 * (1 - k / (levels + 1))
      for (let i = 0; i < many; i++) {
        const a = roll() * TAU, to: P3 = [Math.cos(a) * out, out * (0.45 + 0.3 * roll()), Math.sin(a) * out]
        if (near < 2) branch(p, 1, t, to, 0.005, [0.58, 0.52, 0.32], -0.03)
        for (let j = 0; j < [4, 3, 2][near]!; j++) {
          const v = [0.5 + 0.17 * j, 0.42 + 0.29 * j, 0.6 + 0.4 * j][near]!, b = roll() * TAU
          spike(p, [to[0] * v, to[1] * v, to[2] * v], [Math.cos(b) * 0.4, 0.2 - 0.75 * roll(), Math.sin(b) * 0.4], [0.14, 0.2, 0.4][near]!, [0.019, 0.03, 0.08][near]!, (_, q) => blend([0.6, 0.54, 0.32], [0.72, 0.56, 0.42], q), { part: 'hair', at: t, along: near ? 1 : 2 })
        }
      }
    }
    if (near < 2) leaf(p, near, 0.35, 1, 1.9, 0.05, { rise: 0.9, hang: 0.7 }), leaf(p, near, 0.55, 3.9, 1.5, 0.045, { rise: 0.9, hang: 0.7 })
  },
  // A bottle brush, with a haze of bristles.
  timothy(p, near) {
    stalk(p, near, 0.026, [0.42, 0.54, 0.24], [0.48, 0.54, 0.28])
    p.sheet((u, v) => { const r = (near === 2 ? 0.1 : 0.075) * Math.sin(Math.PI * mix(0.08, 0.94, v)) ** 0.5; return [Math.cos(u * Math.PI) * r, 0.95 * v, Math.sin(u * Math.PI) * r] }, { part: 'seed', net: [near ? 4 : 7, near ? 2 : 7], colour: (_, v) => blend([0.5, 0.54, 0.3], [0.6, 0.55, 0.38], v), thin: 0.25, at: 0.86 })
    if (near < 2) for (let i = 0; i < (near ? 26 : 90); i++) { const v = i / (near ? 26 : 90), a = i * 2.39996; spike(p, [Math.cos(a) * 0.065, 0.04 + 0.88 * v, Math.sin(a) * 0.065], [Math.cos(a) * 0.8, 0.55, Math.sin(a) * 0.8], near ? 0.12 : 0.085, near ? 0.014 : 0.007, () => [0.68, 0.62, 0.44], { part: 'hair', at: 0.86, along: 1 }) }
    if (near < 2) leaf(p, near, 0.4, 2, 2, 0.055, { rise: 0.95, hang: 0.7 }), leaf(p, near, 0.62, 5, 1.4, 0.05, { rise: 0.9, hang: 0.7 })
  },
  // Quaking grass: small hearts on threads, that never hang still.
  quaking(p, near) {
    stalk(p, near, 0.017, [0.46, 0.52, 0.24], [0.5, 0.42, 0.28], 1, 0.2)
    const roll = dice(77)
    for (let k = 0; k < [16, 10, 5][near]!; k++) {
      const t = 0.7 + 0.29 * (k / [16, 10, 5][near]!), a = k * 2.39996, out = 0.62 * (1.05 - (t - 0.7) * 2.6), to: P3 = [Math.cos(a) * out, out * 0.55, Math.sin(a) * out]
      if (near < 2) branch(p, 1, t, to, 0.006, [0.5, 0.42, 0.28], -0.06)
      const w = [0.06, 0.062, 0.12][near]!, b = roll() * 3, long = [0.17, 0.18, 0.3][near]!
      p.sheet((u, v) => { const h = Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.84)) ** 0.8; return [to[0] + Math.cos(b) * u * w * h, to[1] - long * v, to[2] + Math.sin(b) * u * w * h] }, { part: 'petal', net: [near ? 1 : 2, near === 0 ? 5 : near === 1 ? 3 : 2], colour: (u, v) => blend(blend([0.58, 0.58, 0.3], [0.6, 0.44, 0.34], v), [0.74, 0.7, 0.46], 0.5 * Math.abs(u)), at: t, thin: 0.9 })
    }
  },
  // Of last year: bleached, and mostly broken over.
  straw(p, near) {
    const dry: RGB = [0.7, 0.6, 0.38]
    stalk(p, near, 0.022, [0.6, 0.5, 0.32], dry, 0.66)
    p.sheet((u, v) => [1.35 * v + Math.cos(u * Math.PI) * 0.02, 0.35 * v - 1.35 * v * v, Math.sin(u * Math.PI) * 0.02], { part: 'stalk', net: [2, near ? 2 : 4], colour: dry, at: 0.66, thin: 0.3 })
    if (near < 2) for (let i = 0; i < 9; i++) spike(p, [0.8 + 0.06 * i, 0.28 + 0.02 * i - 1.35 * (0.59 + 0.05 * i) ** 2, 0], [0.45, -0.75, i % 2 ? 0.45 : -0.45], 0.17, 0.018, () => dry, { part: 'hair', at: 0.66, along: 2 })
    if (near < 2) leaf(p, near, 0.3, 2, 1.5, 0.04, { rise: 0.4, hang: 0.9, colour: dry })
  },
  // White clover's leaves, by the hundred, over the turf and out over the path.
  trefoil(p, near) {
    const roll = dice(5)
    for (let i = 0; i < [5, 3, 2][near]!; i++) {
      const a = i * 1.4 + roll(), r = 0.1 + 0.3 * roll(), y = 0.22 + 0.34 * roll(), to: P3 = [Math.cos(a) * r, y, Math.sin(a) * r]
      if (near < 2) branch(p, 1, 0, to, 0.012, [0.42, 0.5, 0.26])
      trefoil(p, near, 0, to, 0.15 + 0.07 * roll(), roll() * TAU, 0.05)
    }
  },
  // A cushion of three humps, close as velvet: short stars that stand so near to one another that one sees no ground between them.
  moss(p, near) {
    const roll = dice(63)
    for (const [ox, oz, k] of [[0, 0, 1], [0.34, 0.12, 0.68], [-0.2, 0.3, 0.58]].slice(0, near === 2 ? 1 : 3) as [number, number, number][]) {
      p.sheet((u, v) => { const a = (v * Math.PI) / 2; return [ox + Math.cos(u * Math.PI) * 0.36 * k * Math.cos(a), 0.15 * k * Math.sin(a) - 0.02, oz - Math.sin(u * Math.PI) * 0.32 * k * Math.cos(a)] }, { part: 'hair', net: [[10, 6, 5][near]!, [3, 2, 1][near]!], colour: (_, v) => blend([0.2, 0.29, 0.08], [0.36, 0.48, 0.13], v), at: 0, thin: 0.3 })
      if (near < 2) for (const [x, y, z] of spread(Math.round((near ? 80 : 300) * k), 0, 0.5)) spike(p, [ox + x * 0.35 * k, y * 0.145 * k - 0.02, oz + z * 0.31 * k], [x * 0.6 + (roll() - 0.5) * 0.5, 0.7, z * 0.6 + (roll() - 0.5) * 0.5], (near ? 0.08 : 0.07) * (0.6 + 0.8 * roll()), near ? 0.016 : 0.008, (_, v) => blend([0.3, 0.42, 0.1], [0.5, 0.6, 0.18], v), { part: 'hair', at: 0, along: 1, thin: 0.7 })
    }
  },
}

// What lies between the plants is made as they are, and lies where the turf is low.
const LITTER: Record<'stone' | 'litter', (p: Plant, near: Near) => void> = {
  // A small stone with a cap of lichen: no two sides of it are alike, and it is sunk in up to a third.
  stone(p, near) {
    p.sheet((u, v) => {
      const a = u * Math.PI, b = v * Math.PI * 0.62, k = 1 + 0.16 * Math.sin(a * 2 + 1) + 0.09 * Math.sin(a * 5 + v * 7) + 0.07 * Math.cos(v * 9 + a * 3), r = Math.sin(b) * 0.3 * k
      return [Math.cos(a) * r * 1.25, 0.19 * Math.cos(b) * k + 0.01, -Math.sin(a) * r]
    }, { part: 'leaf', net: [[13, 8, 5][near]!, [7, 4, 2][near]!], at: 0, thin: 0.01, colour: (u, v) => {
      const lichen = step(0.25, 0.6, 0.5 + 0.5 * Math.sin(u * 9 + v * 13) * Math.cos(v * 11 - u * 5)) * step(0.9, 0.3, v)
      return blend(blend([0.42, 0.41, 0.39], [0.54, 0.53, 0.5], 0.5 + 0.5 * Math.sin(u * 7 + 2)), [0.58, 0.58, 0.36], lichen * 0.7)
    } })
  },
  // A leaf of last year that has curled up, and a twig beside it.
  litter(p, near) {
    p.sheet((u, v) => { const w = 0.17 * Math.sin(Math.PI * mix(0.06, 0.97, v)), curl = u * 1.15; return [0.62 * (v - 0.5), 0.05 + 0.13 * (1 - Math.cos(curl)) + 0.12 * (v - 0.4) ** 2, w * Math.sin(curl)] }, { part: 'leaf', net: [near ? 2 : 6, [8, 4, 2][near]!], colour: (u, v) => blend([0.5, 0.34, 0.17], [0.4, 0.24, 0.13], Math.abs(u) * 0.6 + 0.4 * v), at: 0, thin: 0.5 })
    if (near < 2) p.sheet((u, v) => { const r = 0.024 * (1 - 0.6 * v); return [0.95 * v - 0.5, 0.05 + 0.05 * Math.sin(v * 5) + Math.cos(u * Math.PI) * r, 0.34 - 0.3 * v + 0.05 * Math.sin(v * 9) + Math.sin(u * Math.PI) * r] }, { part: 'leaf', net: [near ? 3 : 4, near ? 2 : 5], colour: [0.33, 0.26, 0.2], at: 0, thin: 0.02 })
  },
}

/** How a kind stands: metres from one to the next where it is densest, how high it is (from, to), how much of the wind it takes, where its head looks (up, to the sun, any way), and how large its head is where it stands far off. */
export interface Kind { id: Flower | Other; draw: (p: Plant, near: Near) => void; apart: number; tall: readonly [number, number]; limp: number; looks: readonly [up: number, sun: number, any: number]; /** Its finest net is drawn from so many times as far: it is large. */ fine?: number }
const kind = (id: Flower, apart: number, tall: readonly [number, number], limp: number, looks: Kind['looks']): Kind => ({ id, draw: HEADS[id], apart, tall, limp, looks })
const other = (id: Other, apart: number, tall: readonly [number, number], limp: number): Kind => ({ id, draw: { ...EARS, ...LITTER }[id], apart, tall, limp, looks: [1, 0, 0.2] })
export const KINDS: readonly Kind[] = [
  kind('daisy', 0.62, [1.2, 1.9], 0.5, [1, 0.75, 0.5]), kind('clover', 0.95, [1.7, 3], 0.5, [1, 0.15, 0.35]), kind('dandelion', 1.5, [1.6, 3.4], 0.6, [1, 0.6, 0.35]), kind('clock', 1.9, [2.3, 3.5], 0.22, [1, 0, 0.2]),
  kind('buttercup', 1.05, [3.4, 6], 1, [1, 0.45, 0.5]), kind('bellflower', 1.05, [2.6, 4.6], 0.9, [1, 0, 0.1]), kind('yarrow', 1.7, [4.2, 6.6], 0.6, [1, 0.1, 0.15]), kind('plantain', 1.1, [2.6, 4.6], 0.8, [1, 0, 0.12]),
  { ...kind('poppy', 1.5, [4.4, 7], 1.1, [1, 0.7, 0.6]), fine: 2 }, kind('cornflower', 1.4, [4.4, 6.8], 0.9, [1, 0.45, 0.5]), kind('sorrel', 1.7, [5.4, 8], 0.8, [1, 0, 0.1]), kind('aster', 0.85, [1.3, 2.4], 0.4, [1, 0.8, 0.45]),
  kind('gentian', 0.95, [0.22, 0.46], 0.15, [1, 0.35, 0.95]), kind('edelweiss', 0.95, [1.1, 1.8], 0.35, [1, 0.5, 0.4]), kind('campion', 1.9, [1, 1], 0, [1, 0, 0]), kind('houseleek', 1.7, [1, 1], 0, [1, 0, 0]),
]
export const EARED: readonly Kind[] = [other('panicle', 0.72, [5, 9], 1.2), other('timothy', 1.35, [4.6, 7.8], 0.9), other('quaking', 1.5, [3, 5], 1.2), other('straw', 3, [4, 7], 0.8), other('trefoil', 0.36, [1, 1], 0), other('moss', 1.1, [1, 1], 0), other('stone', 2.3, [1, 1], 0), other('litter', 3.4, [1, 1], 0)]
