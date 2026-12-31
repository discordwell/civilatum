import { clamp, dirIn, mix3, mul, smooth, sub, within } from '../../deadwatch/ending/mesh'
import { duck as rubber } from '../cast/duck'
import { sized } from '../cast/paint'
import { bow } from '../cast/craft/figure'
import { at, bump, disc, each, GOLD, hat, INK, oblong, PAPER, ring, round, scale, sides, sparkle, spot, star, straight, tau, through, WORLD, type V3 } from './millinery'

// What moves by itself.

/** Eight gores of cloth, sewn together, a button, and a propeller out of a tin toy. */
const GORES = [0x2374de, 0x2374de, 0xffbd17, 0xffbd17, 0x1dc471, 0x1dc471, 0xef273a, 0xef273a]
export const spinner = hat('propeller', 0.995, 0.56, 0.85, {
  bends: [0.12, 0.995], reach: 1.1, bones: { prop: [0, 0.841, 0] }, paints: { blue: GORES[0]!, gold: GORES[2]!, green: GORES[4]!, red: GORES[6]!, brim: 0xd0203a, brass: 0xe8b13a, blade: 0xe8283a, yellow: 0xffc72c },
  skins: [
    ...each(round(8), (a, i) => ({
      stuff: 'cloth', paint: (['blue', 'gold', 'green', 'red'] as const)[(i >> 1) % 4]!, worn: 0.022, seam: ([x, , z]: V3) => { const d = Math.atan2(z, x) + Math.PI - a, u = Math.atan2(Math.sin(d), Math.cos(d)) / (tau / 8); return (0.5 - Math.abs(u - 0.5)) * Math.hypot(x, z) * 0.78 + 0.003 },
      lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 10, arc: [a, a + tau / 8], rows: [[0.1, 0.61], [0.18, 0.6], [0.3, 0.55], [0.42, 0.46], [0.51, 0.33], [0.56, 0.18], [0.575, 0.04]] },
      // Each stands out a little between its seams.
      warp: ([x, y, z]: V3): V3 => { const d = Math.atan2(z, x) + Math.PI - a, u = Math.atan2(Math.sin(d), Math.cos(d)) / (tau / 8), k = 1 + 0.045 * Math.sin(clamp(u) * Math.PI) * smooth((0.56 - y) / 0.2); return [x * k, y, z * k] },
    } as const)),
    { stuff: 'cloth', paint: 'brim', worn: 0.02, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[0, 0], [0, 0.55], [0.01, 0.62], [0.05, 0.645], [0.11, 0.64], [0.135, 0.61]] } },
    ...each([0.03, 0.115], (y) => ({ stuff: 'yarn', paint: 'gold', near: 1, line: { path: ring(0.643, y), r: 0.009, steps: 60, sides: 5, closed: true } } as const)),
    { stuff: 'tin', paint: 'yellow', worn: 0.15, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 22, rows: [[0.55, 0.14], [0.585, 0.135], [0.61, 0.08], [0.62, 0.04]] } },
    { stuff: 'wire', paint: 'brass', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 14, rows: [[0.6, 0.032], [0.79, 0.032], [0.795, 0.06], [0.81, 0.06]] } },
    { stuff: 'tin', paint: 'yellow', worn: 0.2, bone: 'prop', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 22, rows: [[0.805, 0.06], [0.81, 0.11], [0.87, 0.125], [0.93, 0.115], [0.975, 0.085], [0.995, 0.03], [0.995, 0]] } },
    ...each(round(3), (a, i) => ({
      stuff: 'tin', paint: i ? 'blade' : 'yellow', worn: ([x, , z]: V3) => 0.32 * smooth((Math.hypot(x, z) - 0.88) / 0.1), bone: 'prop', sheet: { at: spot(a, 0.52, 0.86), out: [0, 1, 0], up: spot(a, 1, 0), outline: [[0.06, -0.43], [0.13, -0.2], [0.18, 0.1], [0.16, 0.34], [0.08, 0.46], [-0.02, 0.48], [-0.12, 0.4], [-0.16, 0.2], [-0.12, -0.15], [-0.06, -0.43]], thick: 0.028 },
      // Twisted, as a blade is.
      warp: ([x, y, z]: V3): V3 => { const across = -x * Math.sin(a) + z * Math.cos(a), far = x * Math.cos(a) + z * Math.sin(a); return [x, y + across * 0.5 * smooth(far / 0.35), z] },
    } as const)),
  ],
}, ({ top, t, m }) => {
  // At work it is so quick that one sees through it.
  const angle = 1.34 + (m.works ? t * 31 * Math.min(1, m.works * 2) : m.turn !== undefined ? m.turn * 3 : t * (m.speed ?? 0) * 3)
  return { bones: { prop: at(top, [0, 0.841, 0], angle) } }
})

/** From a small airfield: nylon that has seen weather, on an aluminium pole that somebody stuck into a buoy. */
export const wind = hat('windsock', 1.249, 0.73, 0.4, {
  cell: 0.045, reach: 1.9, bones: { mouth: [0, 0, 0], belly: [0, 0, 0], tail: [0, 0, 0], ring: [-0.244, 0.96, 0] }, paints: { orange: 0xff5a1a, white: 0xfff3e0, pole: 0xc2cad6, navy: 0x2e2b4a, gold: GOLD, cord: 0x2a2438 },
  skins: [
    { stuff: 'rubber', paint: ['orange', 'navy'], worn: 0.12, patch: (p) => p[1] - 0.045, seam: (p) => p[1] - 0.09, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 36, rows: [[0, 0], [0, 0.32], [0.02, 0.35], [0.09, 0.372], [0.14, 0.35], [0.165, 0.27], [0.19, 0.12], [0.24, 0.07], [0.25, 0.045]] } },
    { stuff: 'wire', paint: 'pole', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 14, rows: [[0.2, 0.042], [0.7, 0.042], [0.71, 0.034], [1.16, 0.034]] } },
    { stuff: 'tin', paint: 'gold', worn: 0.2, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 20, rows: [[1.1, 0.045], [1.115, 0.08], [1.16, 0.1], [1.21, 0.088], [1.243, 0.05], [1.249, 0]] } },
    ...each([0.9, 2.3, 4, 5.3], (a) => ({ stuff: 'yarn', paint: 'cord', line: { path: straight([-0.02, 0.985 + 0.02 * Math.sin(a), 0.03 * Math.cos(a)], [-0.244, 0.96 + 0.21 * Math.sin(a), 0.23 * Math.cos(a)]), r: 0.011, steps: 2, sides: 5 } } as const)),
    { stuff: 'wire', paint: 'pole', bone: 'ring', line: { path: (t) => [-0.244, 0.96 + 0.226 * Math.sin(t * tau), 0.226 * Math.cos(t * tau)], r: 0.016, steps: 40, sides: 7, closed: true } },
    { stuff: 'cloth', paint: ['orange', 'white'], worn: 0.022, patch: (p) => Math.sin((p[1] / 1.5) * Math.PI * 5) * 0.09, seam: (p) => Math.abs(p[2]) + (p[0] < 0 ? 0.004 : 9), limb: { bones: ['mouth', 'belly', 'tail'], long: 1.5, r: (t) => 0.228 - 0.115 * t, flush: true } },
  ],
}, ({ hat, t, m: { speed = 0, lean = 0, works = 0 } }) => {
  // At work the wind comes from behind him: round it goes on its pole, and points ahead.
  const f = at(hat, WORLD.o, Math.PI * smooth(works * 1.4))
  const out = clamp(Math.abs(speed) / 7 + works), flaps = (u: number) => Math.sin(t * (5 + 4 * out) - u * 6)
  const p = (u: number): V3 => [-0.244 - (0.84 + 0.64 * out) * u, 0.96 - (0.678 - 0.626 * out) * u * u + 0.1 * u * flaps(u), -lean * 0.55 * u + 0.06 * flaps(u + 0.3) * u]
  // Its middle is where the two ends point to.
  const [mouth, belly, tail] = bow(p(0), p(0.5), p(1)).map((g) => within(f, g)), ring = at(f, [-0.244, 0.96, 0])
  return { bones: { mouth, belly, tail, ring, ...({ hat: f } as object) } }
})

/** One of the race's, half as large (cast/figures/duck.ts): it squeaks when he does, and its own squeak blows it up. Its head stays where it is, for the next hat stands on it: on
 * the end of a brass pin that goes all the way through, out of a cork. */
export const duck = hat('duck', 1.138, 0.49, 0.6, {
  cell: 0.05, reach: 1.2, paints: { cork: 0xc98f56, brass: 0xe8b13a, mat: 0x11808c, foam: 0xfff3dc },
  skins: [
    // It sits on its bath mat: yellow on the yellow of the helmet, the two of them had been one lump.
    { stuff: 'knit', paint: ['mat', 'foam'], gauge: 0.07, patch: (p) => Math.abs(Math.hypot(p[0], p[2]) - 0.43) - 0.032, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 34, rows: [[0.004, 0], [0.004, 0.3], [0.004, 0.5], [0.03, 0.55], [0.07, 0.545], [0.09, 0.49], [0.095, 0.3], [0.095, 0]] },
      // Soft: its edge hangs, but not as deep as what the hat below it needs (hats.test.ts).
      warp: ([x, y, z]: V3): V3 => [x, y - 0.07 * (x * x + z * z), z] },
    { stuff: 'cake', paint: ['cork', 'cork'], worn: 0.6, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 24, rows: [[0, 0], [0, 0.24], [0.012, 0.252], [0.075, 0.268], [0.09, 0.255], [0.09, 0]] } },
    { stuff: 'wire', paint: 'brass', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 14, rows: [[0.084, 0.03], [1.115, 0.03], [1.12, 0.055], [1.13, 0.05], [1.138, 0.02], [1.138, 0]] } },
  ],
}, undefined, (s, { t, m: { squeak = 0, thunk = 0 } }) => {
  const q = clamp(squeak), g = sized(at(WORLD, [-0.18 * scale, 0.06 * scale, 0]), 0.565 * scale), wide = 1 + 0.16 * q + 0.07 * clamp(thunk) * Math.cos(thunk * 14)
  rubber(s, { ...g, x: mul(g.x, wide), z: mul(g.z, wide) }, { quack: q, flap: q * 0.5, live: { now: t, seed: 8, him: null, me: ON_HIS_HEAD } })
})
const ON_HIS_HEAD = {}

/** Lime wood, carved and stained in the Black Forest, with shingles and a paper face. The round of the cheese does one round of the clock: its missing wedge is at the bottom on a whole turn. */
export const cuckoo = hat('cuckoo', 1.456, 1.12, 0.1, {
  yaw: -1.2, cell: 0.06, reach: 1.45, bones: { long: [0.4, 0.434, 0], short: [0.4, 0.434, 0], bird: [0, 0, 0], beak: [0, 0, 0] },
  paints: { wood: 0xd98f4c, oak: 0x8a4630, roof: 0xd6303a, dark: 0x1c1420, face: PAPER, brass: 0xe8b13a, ink: 0x2a2140, bird: 0xffcc19, bill: 0xff6a18 },
  skins: [
    // Boards, upright; the front one goes up into the gable.
    { stuff: 'wood', paint: 'wood', worn: 0.18, soft: 0.01, seam: (p) => Math.sin(p[2] * 15) * 0.06, lumps: [{ at: [0, 0.62, 0], r: [0.306, 0.5, 0.462], box: 0.02 }] },
    ...each(sides, (k) => ({ stuff: 'wood', paint: 'wood', worn: 0.18, up: [0, 1, 0], sheet: { at: [0.285 * k, 1.21, 0], out: [k, 0, 0], outline: [[0.46, -0.12], [0.44, -0.08], [0, 0.18], [-0.44, -0.08], [-0.46, -0.12]], thick: 0.04 } } as const)),
    { stuff: 'wood', paint: 'oak', up: [0, 0, 1], worn: 0.35, soft: 0.01, lumps: [{ at: [0, 0.072, 0], r: [0.338, 0.072, 0.509], box: 0.03 }] },
    // Three rows of shingles a side.
    ...sides.flatMap((k) => [0, 1, 2].flatMap((row) => each([-2, -1, 0, 1, 2], (i) => ({
      stuff: 'wood', paint: 'roof', worn: 0.2 + 0.12 * ((i * 7 + row * 3 + 20) % 4),
      sheet: { at: [i * 0.162 + (row % 2 ? 0.02 : -0.02), 1.048 + row * 0.128, k * (0.53 - row * 0.2)] as V3, out: [0.02 * ((i * 5 + row * 2 + 10) % 3 - 1), 0.84, k * (0.54 + 0.03 * ((i * 3 + row + 9) % 3))] as V3, up: [0, 0.54, -k * 0.84] as V3, outline: oblong(0.077, 0.155, 0.022), thick: 0.046 },
    } as const)))),
    { stuff: 'wood', paint: 'oak', up: [1, 0, 0], worn: 0.3, line: { path: straight([-0.42, 1.41, 0], [0.42, 1.41, 0]), r: 0.046, steps: 3, sides: 10 } },
    // Its face.
    { stuff: 'wood', paint: 'oak', worn: 0.2, lathe: { at: [0.306, 0.434, 0], axis: [1, 0, 0], sides: 40, rows: [[0, 0.31], [0.04, 0.315], [0.06, 0.29], [0.055, 0.25]] } },
    { stuff: 'card', paint: 'face', worn: 0.05, lathe: { at: [0.306, 0.434, 0], axis: [1, 0, 0], sides: 36, rows: [[0.045, 0.262], [0.046, 0]] } },
    ...each(round(12), (a, i) => ({ stuff: 'wire', paint: 'brass', near: 1, bead: { at: [0.355, 0.434 + 0.21 * Math.sin(a), 0.21 * Math.cos(a)], r: i % 3 ? 0.012 : 0.024, out: [1, 0, 0] } } as const)),
    { stuff: 'wire', paint: 'brass', bead: { at: [0.385, 0.434, 0], r: 0.03, out: [1, 0, 0] } },
    { stuff: 'tin', paint: 'ink', bone: 'long', table: 'hand', sheet: { at: [0.378, 0.434, 0], out: [1, 0, 0], outline: [[0.016, -0.04], [0.02, 0.1], [0.032, 0.13], [0, 0.205], [-0.032, 0.13], [-0.02, 0.1], [-0.016, -0.04]], thick: 0.012 } },
    { stuff: 'tin', paint: 'ink', bone: 'short', table: 'hand', sheet: { at: [0.366, 0.434, 0], out: [1, 0, 0], outline: [[0.02, -0.03], [0.024, 0.07], [0.04, 0.09], [0, 0.145], [-0.04, 0.09], [-0.024, 0.07], [-0.02, -0.03]], thick: 0.012 } },
    // The door, and the board in front of it.
    { stuff: 'wood', paint: 'oak', worn: 0.2, lathe: { at: [0.307, 0.963, 0], axis: [1, 0, 0], sides: 28, rows: [[0, 0.215], [0.03, 0.212], [0.04, 0.185], [0.02, 0.17]] } },
    { stuff: 'dark', paint: 'dark', sheet: { at: [0.318, 0.963, 0], out: [1, 0, 0], outline: disc(0.178, 24), thick: 0.01 } },
    { stuff: 'wood', paint: 'oak', up: [0, 0, 1], worn: 0.4, soft: 0.01, cell: 0.7, lumps: [{ at: [0.44, 0.751, 0], r: [0.17, 0.03, 0.267], box: 0.02 }] },
    // Fir cones on chains.
    ...each(sides, (k) => ({ stuff: 'iron', paint: 'oak', worn: 0.1, near: 1, cell: 0.5, soft: 0.02, rough: ([x, y, z]: V3) => 0.012 * Math.sin(y * 90 + Math.atan2(z - 0.36 * k, x + 0.33) * 2), lumps: [{ at: [-0.33, 0.25, 0.36 * k], r: [0.05, 0.1, 0.05] }] } as const)),
    ...each(sides, (k) => ({ stuff: 'wire', paint: 'brass', near: 1, line: { path: straight([-0.33, 0.34, 0.36 * k], [-0.33, 0.95, 0.36 * k]), r: 0.009, steps: 2, sides: 5 } } as const)),
    { stuff: 'hard', paint: 'bird', bone: 'bird', table: 'hand', soft: 0.05, cell: 0.7, worn: 0.1, lumps: [{ at: [0, 0, 0], r: [0.2, 0.15, 0.15] }, { at: [0.09, 0.07, 0], r: 0.12 }, { at: [-0.18, 0.03, 0], r: [0.1, 0.04, 0.07], turn: [0, 0, -0.4] }] },
    ...each(sides, (k) => ({ stuff: 'dark', paint: 'dark', bone: 'bird', bead: { at: [0.165, 0.095, 0.075 * k], r: 0.026, out: [1, 0, k] } } as const)),
    ...each(['bird', 'beak'] as const, (bone, i) => ({ stuff: 'hard', paint: 'bill', bone, cell: 0.5, table: 'hand', soft: 0.02, lumps: [{ at: [0.18, 0.062 - i * 0.03, 0], to: [0.29, 0.045 - i * 0.03, 0], r: 0.034, thin: 0.01 }] } as const)),
  ],
}, ({ hat: f, t, m: { turn, thunk } }) => {
  const phase = turn ?? t * 3.4, pop = smooth(thunk ?? 1 - 3 * Math.abs(Math.sin(phase / 2)))
  const hand = (a: number) => at(f, [0.4, 0.434, 0], 0, -a)
  const bird = at(f, [-0.06 + 0.62 * pop, 0.951, 0], 0, 0, 0.23 * pop)
  return { bones: { long: hand(phase), short: hand(phase / 12 - 1.3), bird, beak: at(bird, [0.1 * pop * 0.2, -0.012 * pop, 0], 0, 0, -0.35 * pop) } }
})

/** Four hundred little mirrors on a ball, a motor, and a hook that it does not need any more. */
export const disco = hat('disco', 1.237, 1, 0.05, {
  reach: 1.2, cell: 0.05, bones: { ball: [0, 0.636, 0] }, paints: { glass: 0xffffff, navy: 0x2a2742, metal: 0xb7c0cc },
  skins: [
    { stuff: 'tin', paint: 'navy', worn: 0.2, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 32, rows: [[0, 0], [0, 0.285], [0.015, 0.302], [0.07, 0.3], [0.085, 0.27], [0.1, 0.19], [0.15, 0.17]] } },
    { stuff: 'mirror', paint: 'glass', bone: 'ball', worn: 26, round: [0, 0.636, 0], up: [0, 1, 0], lathe: { at: [0, 0.636, 0], axis: [0, 1, 0], sides: 48, rows: Array.from({ length: 25 }, (_, i) => { const a = (i / 24 - 0.5) * Math.PI; return [0.538 * Math.sin(a), Math.max(0.001, 0.538 * Math.cos(a))] as const }) } },
    { stuff: 'tin', paint: 'navy', worn: 0.15, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 24, rows: [[1.13, 0.17], [1.16, 0.175], [1.21, 0.155], [1.232, 0.12], [1.237, 0.08], [1.237, 0]] } },
    { stuff: 'wire', paint: 'metal', near: 1, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 24, rows: [[1.165, 0.17], [1.17, 0.182], [1.19, 0.18], [1.195, 0.165]] } },
  ],
}, ({ hat: f, t }) => ({ bones: { ball: at(f, [0, 0.636, 0], t * 1.1) } }), (s, { hat: f, t }) => {
  for (let i = 0; i < 4; i++) sparkle(s, at(at(f, [0, 0.636, 0], (i * tau) / 4 + 0.18, i % 2 ? 0.465 : -0.473), [0, 0, 0.56]), Math.max(0.01, 0.1 + 0.09 * Math.sin(t * 5 + 2.3 * i)))
})

/** A tin box with paper stars on it, a spring, and a little man with a wooden head and wool behind his ears, who has been in there for years. */
export const jack = hat('jack', 1.47, 0.99, 0.15, {
  yaw: 0.45 - tau / 4, cell: 0.05, reach: 2.8, bones: { head: [0, 0, 0], coil: [0, 0, 0], crank: [0, 0.306, 0] },
  paints: { blue: 0x2c7be0, red: 0xd8283c, gold: 0xf4b820, lemon: 0xffe45e, dark: 0x1f1a30, face: 0xffe6c4, nose: 0xee2436, wool: 0xff7f9c, steel: 0xb8c2d0, ink: INK },
  skins: [
    { stuff: 'tin', paint: 'blue', soft: 0.01, worn: (p) => 0.42 * bump(Math.abs(p[0]) - 0.44, 0.03) * bump(Math.abs(p[2]) - 0.48, 0.03) + 0.06, lumps: [{ at: [0, 0.33, 0], r: [0.44, 0.27, 0.48], box: 0.02 }] },
    { stuff: 'tin', paint: 'red', soft: 0.01, worn: 0.18, lumps: [{ at: [0, 0.063, 0], r: [0.488, 0.063, 0.524], box: 0.025 }] },
    { stuff: 'tin', paint: 'gold', worn: 0.16, line: { path: (t) => { const a = t * tau + tau / 8, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [0.435 * Math.cos(a) * k, 0.607, 0.48 * Math.sin(a) * k] }, r: 0.046, steps: 56, sides: 10, closed: true } },
    { stuff: 'dark', paint: 'dark', sheet: { at: [0, 0.62, 0], out: [0, 1, 0], up: [1, 0, 0], outline: oblong(0.44, 0.395), thick: 0.01 } },
    // The lid leans forward over the spring: the next one stands on its edge.
    { stuff: 'tin', paint: 'red', worn: (p) => 0.3 * bump(p[1] - 1.4, 0.06) + 0.08, sheet: { at: [-0.209, 1.032, 0], out: [0.89, -0.45, 0], up: [0.45, 0.89, 0], outline: oblong(0.488, 0.44, 0.03), thick: 0.07 } },
    { stuff: 'tin', paint: 'gold', worn: 0.2, lathe: { at: [0, 1.429, -0.498], axis: [0, 0, 1], sides: 14, rows: [[0, 0], [0, 0.034], [0.006, 0.041], [0.99, 0.041], [0.996, 0.034], [0.996, 0]] } },
    ...each(sides, (k) => ({ stuff: 'wire', paint: 'steel', near: 1, line: { path: straight([-0.44, 0.645, 0.3 * k - 0.07], [-0.44, 0.645, 0.3 * k + 0.07]), r: 0.03, steps: 2, sides: 8 } } as const)),
    ...each([[0.442, 0, 1, 0], [0, 0.482, 0, 1], [0, -0.482, 0, -1]] as const, ([x, z, ox, oz]) => ({ stuff: 'foil', paint: 'lemon', worn: 0.1, sheet: { at: [x, 0.336, z], out: [ox, 0, oz], outline: star(0.205, 5, 0.5), thick: 0.012 } } as const)),
    // The spring, as long as one metre: its bone makes it as long as it is.
    { stuff: 'wire', paint: 'steel', bone: 'coil', aside: true, line: { path: (t) => { const a = t * tau * 5; return [0.125 * Math.cos(a), t, 0.125 * Math.sin(a)] }, r: 0.024, steps: 90, sides: 6 } },
    // He was turned on a lathe, all but his ears.
    { stuff: 'cloth', paint: 'wool', bone: 'head', aside: true, table: 'hand', worn: 0.03, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 72, every: 24, rows: [[-0.2, 0.09], [-0.23, 0.2], [-0.215, 0.27], [-0.19, 0.2], [-0.17, 0.1]] }, warp: ([x, y, z]) => [x, y + 0.03 * Math.sin(Math.atan2(z, x) * 12) * smooth((Math.hypot(x, z) - 0.1) / 0.15), z] },
    { stuff: 'wood', paint: 'face', worn: 0, bone: 'head', aside: true, table: 'hand', lumps: [{ at: [0, 0, 0], r: [0.222, 0.232, 0.24] }] },
    { stuff: 'hard', paint: 'nose', worn: 0.12, bone: 'head', aside: true, table: 'hand', bead: { at: [0.235, 0.0, 0], r: 0.085, out: [1, 0, 0] } },
    ...each(sides, (k) => ({ stuff: 'hard', paint: 'ink', bone: 'head', aside: true, worn: -0.5, bead: { at: [0.197, 0.075, 0.092 * k], r: [0.02, 0.045, 0.028], out: [1, 0.2, 0.4 * k] } } as const)),
    ...each(sides, (k) => ({ stuff: 'hard', paint: 'nose', bone: 'head', aside: true, worn: -0.4, near: 1, bead: { at: [0.168, -0.045, 0.142 * k], r: [0.014, 0.036, 0.036], out: [1, -0.2, 0.8 * k] } } as const)),
    { stuff: 'hard', paint: 'ink', bone: 'head', aside: true, worn: -0.5, line: { path: (t) => { const a = (t - 0.5) * 1.5; return [0.212 * Math.cos(a) * 0.98, -0.095 - 0.035 * Math.cos(a * 2), 0.222 * Math.sin(a) * 0.72] }, r: 0.014, steps: 14, sides: 6 } },
    ...each(sides, (k) => ({ stuff: 'yarn', paint: 'wool', bone: 'head', aside: true, table: 'hand', wound: true, gauge: 0.035, cell: 0.75, rough: ([x, y, z]: V3) => 0.014 * Math.sin(x * 50) * Math.sin(y * 48) * Math.sin(z * 52), lumps: [{ at: [-0.02, 0.09, 0.24 * k], r: 0.105 }, { at: [-0.06, 0.0, 0.225 * k], r: 0.07 }] } as const)),
    { stuff: 'wire', paint: 'steel', bone: 'crank', line: { path: through([0, 0.306, -0.47], [0, 0.306, -0.6], [0, 0.32, -0.63], [0, 0.45, -0.635], [0, 0.48, -0.66], [0, 0.48, -0.7]), r: 0.022, steps: 22, sides: 8 } },
    { stuff: 'wood', paint: 'red', worn: 0.35, up: [0, 0, 1], bone: 'crank', lathe: { at: [0, 0.48, -0.69], axis: [0, 0, -1], sides: 16, rows: [[0, 0.03], [0.01, 0.05], [0.08, 0.062], [0.13, 0.045], [0.135, 0]] } },
  ],
}, ({ hat: f, t, m: { works, look = 0 } }) => {
  // On top of all he waits in there for the landing, and then he is out as far as his spring lets him, twice his size and beside himself.
  const a = works === undefined ? (t + 0.26) % 2.6 : 0.9, up = works ?? smooth(a / 0.204) * smooth((1.87 - a) / 0.629)
  const far = works ? works * (0.72 + 0.24 * Math.sin(t * 21) * works) : 0, sway = works ? 0.5 * works * Math.sin(t * 9) : 0
  const y = 0.27 + up * (0.78 + 0.063 * Math.sin(16 * a)) + far
  // Clear the lip before leaning forward, so his nose never sticks through the side.
  const lean = 0.03 + smooth((y - 0.669) / 0.35) * 0.21, o: V3 = [lean, y, 0.07 * Math.sin(t * 9) + sway * 0.8]
  const head = sized(at(f, o, look * up, -0.2 * Math.cos(t * 14) + sway * 0.5, -0.12), 1 + 0.8 * (works ?? 0)), foot: V3 = [0.06, 0.2, 0], long = mix3(foot, o, 0.86)
  const coil = { o: at(f, foot).o, x: f.x, z: f.z, y: dirIn(f, sub(long, foot)) }
  return { bones: { head, coil, crank: at(f, [0, 0.306, 0], 0, 0, t * 4) } }
})
