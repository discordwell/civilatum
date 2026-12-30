import { clamp, cross, dice, hex, mix3, smooth, unit, within } from '../../deadwatch/ending/mesh'
import { figure, show } from '../cast/craft/figure'
import { at, bump, disc, each, edge, flare, GOLD, hat, INK, lit, oblong, PAPER, ring, round, sides, spot, straight, tau, through, WORLD, type V3 } from './millinery'

// What nobody would call a hat: a cloud, a bowl with fish in it, a breakfast, a lamp, a teapot, an anvil.

/** Cotton wool round a torch battery, on a bolt cut out of gold card; its rain is glass. It means it. */
const WOOL = 0x7c76a4
const BOLT: readonly [number, number][] = [[0, 0], [0.235, 0.33], [0.1, 0.31], [0.25, 0.62], [-0.06, 0.62], [-0.22, 0.2], [-0.075, 0.235]]
const drops = [[-0.568, 0.1], [-0.311, 0.22], [0.393, -0.02], [0.636, 0.12]] as const
/** Tufts, as they come out of the bag: all over it, but not before its eyes. */
const puffs = Array.from({ length: 64 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 64, r = Math.sqrt(1 - y * y), a = i * 2.39996, k = 0.09 + 0.12 * dice(i * 3 + 1) ** 1.5
  return { at: [0.4 * r * Math.cos(a), 0.7 + 0.25 * y, 0.73 * r * Math.sin(a)] as V3, r: Math.min(k, 1.075 - (0.7 + 0.25 * y)) }
}).filter(({ at: [x, y, z] }) => !(x > 0.2 && Math.abs(z) < 0.42 && y < 0.88))
export const storm = hat('storm', 1.09, 0.36, 0.9, {
  yaw: -1.2, bends: [0.45, 1.09], cell: 0.05, reach: 1.15, easy: 1.2, bones: { drop1: [0, 0, 0], drop2: [0, 0, 0], drop3: [0, 0, 0], drop4: [0, 0, 0] },
  paints: { wool: WOOL, bolt: 0xffc21c, brow: 0x241f38, eye: WOOL, rain: 0x2fb6ee, copper: 0xd8854a, black: 0x23212b },
  skins: [
    { stuff: 'cotton', paint: 'wool', soft: 0.03, cell: 0.85, lumps: [{ at: [0, 0.71, 0], r: [0.42, 0.3, 0.7] }, { at: [0.12, 0.72, 0], r: [0.38, 0.27, 0.46] }, ...puffs, { at: [0, 0.975, 0], r: [0.24, 0.115, 0.24] }] },
    { stuff: 'foil', paint: 'bolt', worn: 0.1, stiff: true, sheet: { at: [0.02, 0, 0], out: [1, 0, 0], outline: BOLT.map(([x, y]) => [-x, y] as const), thick: 0.075 } },
    ...each(sides, (k) => ({ stuff: 'eye', paint: 'eye', bead: { at: [0.45, 0.68, 0.18 * k], r: [0.085, 0.14, 0.128], out: [1, 0.02, 0.22 * k] } } as const)),
    // Pipe cleaners.
    ...each(sides, (k) => ({ stuff: 'plush', paint: 'brow', line: { path: through([0.565, 0.765, 0.05 * k], [0.55, 0.845, 0.19 * k], [0.46, 0.95, 0.35 * k]), r: 0.036, steps: 10, sides: 9 } } as const)),
    // The battery sticks out behind.
    { stuff: 'tin', paint: ['black', 'copper'], patch: (p) => -0.7 - p[0], worn: 0.2, lathe: { at: [-0.34, 0.74, 0.1], axis: [-1, 0.12, 0.1], sides: 24, rows: [[0, 0.115], [0.33, 0.115], [0.34, 0.117], [0.4, 0.117], ...edge(0.46, 0.115), [0.46, 0.045], ...edge(0.495, 0.042), [0.495, 0]] } },
    ...each([1, 2, 3, 4] as const, (i) => ({ stuff: 'gel', paint: 'rain', bone: `drop${i}`, aside: true, worn: 0.1, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 14, rows: [[-0.056, 0], [-0.045, 0.034], [-0.01, 0.055], [0.025, 0.048], [0.075, 0.022], [0.125, 0]] } } as const)),
  ],
}, ({ hat: f, t }) => {
  const falls = (i: number) => { const [z, x] = drops[i]!, d = (t * 1.1 + i * 0.37) % 1; return at(f, [x, 0.44 - 0.38 * d * d, z]) }
  // Now and then the battery makes contact.
  const flash = dice(Math.floor(t * 9)) > 0.6 && t % 4.3 < 0.8, c = hex(WOOL)
  return { bones: { drop1: falls(0), drop2: falls(1), drop3: falls(2), drop4: falls(3) }, mien: { shut: 0.3, seed: 2, gaze: [Math.sin(t * 0.9) * 0.5, -0.35] }, paint: flash ? { wool: [c[0] * 2.3, c[1] * 2.3, c[2] * 1.9], bolt: lit(0xffc21c, 1.6) } : undefined }
})

/** Off a crossing, both faces of it: sheet metal under yellow paint, glass lenses with a lamp behind each. */
const LENS = [0x28ff60, 0xffc400, 0xff2a2e]
export const light = hat('light', 1.46, 1.7, 0.05, {
  yaw: 0.75, reach: 1.35, paints: { yellow: 0xf6b416, black: 0x26242e, green: 0, amber: 0, red: 0, iron: 0x3d3b4c },
  skins: [
    { stuff: 'iron', paint: 'iron', worn: (p) => 0.6 * bump(p[1] - 0.09, 0.02), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 28, rows: [[0, 0], [0, 0.25], [0.05, 0.25], [0.085, 0.23], [0.1, 0.12], [0.13, 0.095], [0.25, 0.095]] } },
    {
      stuff: 'tin', paint: 'yellow', cell: 0.8, soft: 0.02, worn: (p) => 0.27 * smooth((Math.abs(p[2]) - 0.26) / 0.035) * smooth((Math.abs(p[1] - 0.79) - 0.5) / 0.15) + 0.1 + 0.2 * bump(p[1] - 0.14, 0.05),
      lumps: [{ at: [0, 0.793, 0], r: [0.175, 0.667, 0.295], box: 0.07 }],
    },
    ...each(sides, (k) => ({ stuff: 'tin', paint: 'black', worn: 0, sheet: { at: [0.172 * k, 0.77, 0], out: [k, 0, 0], outline: oblong(0.235, 0.6, 0.06), thick: 0.034 } } as const)),
    ...sides.flatMap((k) => each([0, 1, 2], (i) => ({ stuff: 'gel', paint: (['green', 'amber', 'red'] as const)[i]!, worn: 0.1, lathe: { at: [0.18 * k, 0.365 + 0.404 * i, 0], axis: [k, 0, 0], sides: 24, rows: [[0, 0.158], [0.02, 0.156], [0.05, 0.12], [0.066, 0.06], [0.07, 0]] } } as const))),
    // A visor over each: a tube, cut off aslant below.
    ...sides.flatMap((k) => each([0, 1, 2], (i) => ({
      stuff: 'tin', paint: 'black', worn: (p: V3) => 0.42 * smooth((Math.abs(p[0]) - 0.36) / 0.05), lathe: { at: [0, 0.365 + 0.404 * i, 0], axis: [k, 0, 0], sides: 40, rows: [[0.17, 0.176], [0.3, 0.18], [0.42, 0.184], [0.425, 0.176], [0.42, 0.168], [0.17, 0.164]] },
      warp: ([x, y, z]: V3): V3 => { const low = smooth((0.365 + 0.404 * i + 0.1 - y) / 0.2), far = Math.abs(x) - 0.17; return [k * (0.17 + far * (1 - 0.93 * low)), y, z] },
    } as const))),
    ...each([-0.2, 0.2], (z) => ({ stuff: 'wire', paint: 'iron', near: 1, bead: { at: [0, 1.452, z * 0.8], r: [0.03, 0.008, 0.03], out: [1, 0, 0] } } as const)),
  ],
}, ({ t, m: { works } }) => {
  const on = works !== undefined ? (works > 0.5 ? 2 : 0) : t % 5 < 2.12 ? 2 : t % 5 < 4.22 ? 0 : 1
  // At work the other two are out.
  const c = (i: number) => (i === on ? lit(LENS[i]!, 2) : mix3(hex(0x1a1722), hex(LENS[i]!), works === undefined ? 0.34 : 0.12))
  return { paint: { green: c(0), amber: c(1), red: c(2) } }
}, (s, { hat: f, t, m: { works = 0 } }) => {
  // Red, one sees it from afar: a glare that turns a little.
  if (works > 0.5) for (const k of sides) flare(s, at(f, [0.44 * k, 1.173, 0], (k * tau) / 4, 0, 0.3 * Math.sin(t * 2.2)), 0.72 + 0.07 * Math.sin(t * 11), [1.35, 0.035, 0.03])
})

// ---- the bowl: what one sees through is a figure of its own, for that throws no shadow

/** How wide the bowl is inside at a height. */
const BOWL: readonly [number, number][] = [[0.088, 0.38], [0.11, 0.43], [0.17, 0.5], [0.26, 0.565], [0.4, 0.625], [0.55, 0.65], [0.7, 0.648], [0.83, 0.61], [0.93, 0.545], [1, 0.47], [1.03, 0.45]]
/** The middle of the water, how large a ball it is, and how far above its middle it ends. */
const DEEP: V3 = [0, 0.6, 0], BALL = 0.615, LEVEL = 0.26
const WATER = figure({
  id: 'hat water', cell: 0.05, reach: 0.95, easy: 1.7, clear: true, bones: { water: DEEP, glass: [0, 0, 0], fishR: [0, 0, 0], tailR: [-0.2, 0, 0], fishL: [0, 0, 0], tailL: [-0.2, 0, 0] },
  paints: { water: 0x59d5e6, glass: 0xd6fff4, fish: 0xff6416, fin: 0xff9a2e, belly: 0xffd27a },
  skins: [
    // The ball of water turns in the bowl when it slops: so nothing of it comes through the glass.
    { stuff: 'water', paint: 'water', lathe: { at: DEEP, axis: [0, 1, 0], sides: 40, rows: Array.from({ length: 12 }, (_, i) => { const a = -tau / 4 + (i / 11) * (Math.asin(LEVEL / BALL) + tau / 4); return [BALL * Math.sin(a), i ? BALL * Math.cos(a) : 0] as const }) } },
    { stuff: 'water', paint: 'water', lathe: { at: DEEP, axis: [0, 1, 0], sides: 40, rows: [[LEVEL, 0.56], [LEVEL + 0.001, 0.3], [LEVEL + 0.001, 0]] } },
    { stuff: 'glass', paint: 'glass', bone: 'glass', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: BOWL } },
    {
      stuff: 'rubber', paint: ['fish', 'belly'], bone: 'fishR', pair: true, cell: 0.55, soft: 0.06, patch: (p) => p[1] + 0.05, table: 'hand',
      lumps: [{ at: [0, 0, 0], r: [0.2, 0.135, 0.085] }, { at: [-0.12, 0, 0], to: [-0.23, 0.01, 0], r: 0.075, thin: 0.03 }, { at: [0.17, -0.02, 0], r: [0.05, 0.04, 0.04] }],
    },
    ...each(sides, (k) => ({ stuff: 'eye', paint: 'fish', bone: 'fishR', pair: true, bead: { at: [0.115, 0.035, 0.068 * k], r: 0.042, out: [0.35, 0.1, k] } } as const)),
    { stuff: 'silk', paint: 'fin', bone: 'tailR', pair: true, worn: 0.01, sheet: { at: [-0.31, 0.01, 0], out: [0, 0, 1], outline: [[0.11, 0.015], [0.02, 0.05], [-0.13, 0.17], [-0.1, 0.02], [-0.14, -0.15], [0.02, -0.05], [0.11, -0.015]], thick: 0.014 } },
    { stuff: 'silk', paint: 'fin', bone: 'fishR', pair: true, worn: 0.01, sheet: { at: [-0.02, 0.15, 0], out: [0, 0, 1], outline: [[0.09, -0.03], [-0.02, 0.075], [-0.13, 0.06], [-0.1, -0.05]], thick: 0.014 } },
  ],
})
/** A goldfish bowl, full: thick glass, a painted stand and a lid with holes for air. */
export const bowl = hat('fish', 1.148, 1.23, 0.1, {
  reach: 1.15, paints: { teal: 0x139a9c, mint: 0x5fe8cc, sand: 0xf2cf92, pink: 0xff8a9a, blue: 0x3b8fe0, dark: INK },
  skins: [
    { stuff: 'tin', paint: 'teal', worn: 0.05, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0, 0], [0, 0.37], [0.012, 0.4], [0.05, 0.445], [0.09, 0.46], [0.115, 0.455], [0.118, 0.42]] } },
    { stuff: 'tin', paint: 'teal', worn: 0.12, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[1.0, 0.45], [0.995, 0.487], [1.015, 0.508], [1.055, 0.508], [1.06, 0.49]] } },
    { stuff: 'hard', paint: 'mint', worn: 0.12, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[1.055, 0.47], [1.06, 0.5], [1.1, 0.512], [1.13, 0.505], [1.146, 0.48], [1.148, 0.4], [1.148, 0]] } },
    ...each([[0, 0.3], [1.05, 0.3], [2.1, 0.3], [3.14, 0.3], [4.19, 0.3], [5.24, 0.3]] as const, ([a, r]) => ({ stuff: 'dark', paint: 'dark', near: 1, bead: { at: spot(a, r, 1.146), r: [0.038, 0.006, 0.038], out: [1, 0, 0] } } as const)),
    // Gravel.
    ...each(['sand', 'pink', 'blue'] as const, (paint, i) => ({ stuff: 'stone', paint, cell: 0.75, soft: 0.01, lumps: Array.from({ length: 9 }, (_, j) => ({ at: spot((j * 3 + i) * 2.4, 0.06 + 0.075 * Math.sqrt(j * 3 + i), 0.15), r: [0.07, 0.045, 0.06] as const, turn: [j] as const })) } as const)),
  ],
}, undefined, (s, { hat: f, t, m: { up = WORLD.y, lean = 0, speed = 0, thunk = 0 } }) => {
  // It lies level however the bowl is held, and slops about that.
  const slops = 0.05 * Math.sin(t * 5.2) * clamp(speed / 6) + 0.12 * thunk * Math.sin(thunk * 16)
  const fish = (k: number) => {
    const a = t * 0.55 * (k > 0 ? 1 : 1.3) + (k > 0 ? 0 : 2.6) - lean * 1.2, o: V3 = [0.32 * Math.cos(a), 0.5 + 0.12 * k + 0.05 * Math.sin(t * 1.3 + k), 0.32 * Math.sin(a)]
    return at(f, o, -a - tau / 4, 0, 0.1 * Math.sin(t * 2 + k))
  }
  const [a, b] = [fish(1), fish(-1)], wags = (g: typeof a, k: number) => at(g, [-0.2, 0, 0], 0.5 * Math.sin(t * 8 + k))
  const x = unit(cross(up, WORLD.z)), level = within(f, { o: DEEP, x, y: up, z: cross(x, up) })
  show(s, WATER, { water: at(level, WORLD.o, 0, slops, slops * 0.6), glass: f, fishR: a, tailR: wags(a, 0), fishL: b, tailL: wags(b, 2) }, { gaze: [0.3, 0], seed: 4 })
})

/** Three of them, out of a pan with butter, on somebody's good plate. The syrup is still running, and the butter does not like it there. */
const cakes = [[0.015, 0.122, 0, 0.672], [-0.05, 0.332, 0.02, 0.655], [0.015, 0.542, -0.032, 0.64]] as const
const runs = [[0.3, 0.3], [1.55, 0.13], [2.5, 0.42], [3.7, 0.2], [4.6, 0.36], [5.6, 0.16]] as const
export const pancakes = hat('pancakes', 0.894, 1.13, 0.85, {
  reach: 1.1, bones: { one: [0, 0, 0], two: [0, 0, 0], three: [0, 0, 0] }, paints: { china: 0xfff6ea, blue: 0x2f7fae, brown: 0xc8702a, crumb: 0xf7d79a, syrup: 0xc67a1a, butter: 0xffe27a, melted: 0xffd04a },
  skins: [
    { stuff: 'hard', paint: ['china', 'blue'], worn: 0.08, patch: (p) => Math.abs(Math.hypot(p[0], p[2]) - 0.79) - 0.021, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 60, rows: [[0, 0], [0, 0.43], [0.018, 0.46], [0.045, 0.6], [0.085, 0.76], [0.118, 0.86], [0.132, 0.875], [0.146, 0.865], [0.137, 0.83], [0.13, 0.81], [0.12, 0.77], [0.095, 0.66], [0.085, 0.55], [0.085, 0]] } },
    ...each(cakes, ([x, y, z, r], i) => ({
      stuff: 'cake', paint: ['brown', 'crumb'], bone: (['one', 'two', 'three'] as const)[i]!, worn: r, round: [x, y, z],
      lathe: { at: [x, y, z], axis: [0, 1, 0], sides: 48, rows: [[0, 0], [-0.002, r * 0.6], [0.006, r * 0.86], [0.04, r * 0.965], [0.1, r], [0.16, r * 0.975], [0.2, r * 0.9], [0.213, r * 0.8], [0.213, r * 0.4], [0.213, 0]] },
      warp: ([u, v, w]: V3): V3 => { const a = Math.atan2(w - z, u - x), k = 1 + 0.028 * Math.sin(a * 3 + i * 2) + 0.014 * Math.sin(a * 7 + i), sags = 0.03 * Math.sin(a * 2 + i * 1.7) * smooth((Math.hypot(u, w) - 0.35) / 0.3); return [x + (u - x) * k, v + sags * (i ? 1 : 0.2), z + (w - z) * k] },
    } as const)),
    {
      stuff: 'gel', paint: 'syrup', bone: 'three', worn: 0.45, soft: 0.07, cell: 0.8,
      lumps: [{ at: [0.02, 0.763, -0.03], r: [0.5, 0.03, 0.47] }, { at: [0.2, 0.763, 0.16], r: [0.34, 0.026, 0.33] },
        ...runs.flatMap(([a, long]) => [{ at: spot(a, 0.4, 0.768), to: spot(a, 0.63, 0.744), r: 0.05, thin: 0.052 }, { at: spot(a, 0.63, 0.744), to: spot(a + 0.03, 0.676, 0.7 - long), r: 0.05, thin: 0.044 }, { at: spot(a + 0.03, 0.678, 0.69 - long), r: [0.055, 0.075, 0.055] as const }])],
    },
    { stuff: 'gel', paint: 'melted', bone: 'three', worn: 0.1, cell: 0.7, soft: 0.05, lumps: [{ at: [0.03, 0.797, 0.01], r: [0.29, 0.022, 0.25] }, { at: [0.2, 0.79, 0.16], r: [0.13, 0.02, 0.11] }] },
    { stuff: 'cheese', paint: 'butter', cell: 0.6, soft: 0.05, lumps: [{ at: [0, 0.848, 0], r: [0.17, 0.046, 0.155], box: 0.022, turn: [0.36, 0, 0] }, { at: [0, 0.812, 0], r: [0.225, 0.026, 0.205] }] },
  ],
}, ({ hat: f, t, m: { lean = 0, speed = 0 } }) => {
  // Each slides on the one below it.
  const slides = (i: number) => at(f, [-0.012 * i * clamp(speed / 8), 0, (0.03 * lean + 0.008 * Math.sin(t * 3.1 - i) * clamp(speed / 4)) * i])
  return { bones: { one: slides(0.4), two: slides(1), three: slides(1.7) } }
})

/** Nylon and plastic, and it has been used: that is foam. Its pot is enamel. */
const tufts = Array.from({ length: 6 * 18 }, (_, i) => {
  const row = Math.floor(i / 18), a = ((i % 18) / 18 + (row % 2) / 36) * tau
  return { a: a + 0.1 * Math.sin(i * 7.1), y: 0.8 + row * 0.092, r: [0.3, 0.37, 0.4, 0.4, 0.37, 0.3][row]! * (1 + 0.09 * Math.sin(i * 5.3)), up: (row - 2) * 0.05, row }
})
export const brush = hat('brush', 1.48, 0.68, 0.55, {
  bends: [0.3, 1.48], reach: 1.4, paints: { blue: 0x2a72d8, mint: 0x3fdcc4, teal: 0x129c9a, white: 0xf4fbff, pale: 0x9fe8ee, foam: 0xfffaf2, core: 0x2f9fa6 },
  skins: [
    { stuff: 'tin', paint: ['mint', 'blue'], patch: (p) => 0.085 - Math.abs(p[1] - 0.17), worn: (p) => 0.25 + 0.4 * bump(p[1] - 0.285, 0.03), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[0, 0], [0, 0.31], [0.015, 0.335], [0.08, 0.36], [0.2, 0.385], [0.265, 0.402], [0.285, 0.405], [0.296, 0.39], [0.285, 0.365], [0.24, 0.34], [0.235, 0]] } },
    { stuff: 'hard', paint: 'teal', seam: (p) => p[2], lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 18, rows: [[0.2, 0.09], [0.32, 0.082], [0.36, 0.105], [0.4, 0.082], [0.6, 0.068], [0.8, 0.07], [1.3, 0.066]] } },
    { stuff: 'hard', paint: 'core', worn: -0.7, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 16, rows: [[0.74, 0.07], [0.76, 0.1], [1.3, 0.1], [1.32, 0.07]] } },
    // Each tuft is a bundle of hairs, cut off straight.
    ...each(tufts, ({ a, y, r, up, row }, i) => ({ stuff: 'yarn', paint: row === 0 ? 'mint' : i % 3 ? 'white' : 'pale', worn: 17.02, lathe: { at: spot(a, 0.06, y - up * 0.2), axis: [Math.cos(a), (up * 1.2) / r, Math.sin(a)], sides: 10, rows: [[0, 0.01], [r - 0.06, 0.03], [r - 0.056, 0]] } } as const)),
    // Single ones, that have gone their own way.
    ...each(Array.from({ length: 70 }, (_, i) => i), (i) => { const a = i * 2.4, y = 0.86 + 0.37 * ((i * 0.618) % 1), r = 0.42 + 0.05 * Math.sin(i * 9); return { stuff: 'hard', paint: i % 4 ? 'white' : 'mint', near: 2, worn: -0.5, line: { path: straight(spot(a, 0.2, y), spot(a + 0.1 * Math.sin(i), r, y + (y - 1.02) * 0.45)), r: 0.007, steps: 1, sides: 4 } } as const }),
    {
      stuff: 'rubber', paint: 'foam', soft: 0.05, cell: 0.75,
      lumps: [{ at: [0, 1.36, 0], r: [0.17, 0.12, 0.17] }, { at: [0.13, 1.33, 0.07], r: 0.085 }, { at: [-0.12, 1.34, 0.08], r: 0.08 }, { at: [0.02, 1.33, -0.15], r: 0.085 }],
    },
    ...each(sides, (k) => ({ stuff: 'rubber', paint: 'foam', soft: 0.04, cell: 0.75, lumps: [{ at: [0.05 * k, 0.55, 0.11 * k], r: 0.1 }, { at: [-0.03 * k, 0.5, 0.12 * k], r: 0.075 }, { at: [0.09 * k, 0.46, 0.07 * k], r: 0.06 }] } as const)),
  ],
})

/** From beside a bed: pleated silk that the lamp shines through, brass, and a cord of beads. */
const PLEATS = 28
const pleated = ([x, y, z]: V3): V3 => { const k = 1 + 0.024 * Math.cos(Math.atan2(z, x) * PLEATS); return [x * k, y, z * k] }
const shade = (y: number): number => 0.655 - ((y - 0.6) / 0.64) * 0.245 - 0.035 * Math.sin(((y - 0.6) / 0.64) * Math.PI)
export const lamp = hat('lamp', 1.341, 0.89, 0.3, {
  bends: [0.45, 1.341], reach: 1.35, paints: { silk: 0xffd23a, pale: 0xffe98a, brass: 0xe8a62e, red: 0xc51746, braid: 0xd12a3e, bulb: 0xffe9b0 },
  skins: [
    { stuff: 'wire', paint: 'brass', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 36, rows: [[0, 0], [0, 0.32], [0.02, 0.385], [0.05, 0.4], [0.075, 0.385], [0.085, 0.33]] } },
    { stuff: 'tin', paint: 'red', worn: 0.1, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 36, rows: [[0.075, 0.355], [0.12, 0.33], [0.165, 0.2], [0.2, 0.125], [0.24, 0.15], [0.31, 0.215], [0.38, 0.2], [0.44, 0.12], [0.47, 0.085]] } },
    { stuff: 'wire', paint: 'brass', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 20, rows: [[0.45, 0.1], [0.47, 0.115], [0.49, 0.1], [0.5, 0.055], [0.62, 0.05], [0.63, 0.085], [0.7, 0.085], [0.71, 0.05]] } },
    { stuff: 'gel', paint: 'bulb', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 18, rows: [[0.69, 0.06], [0.76, 0.11], [0.84, 0.15], [0.92, 0.135], [0.98, 0.06], [0.99, 0]] } },
    { stuff: 'cloth', paint: ['silk', 'pale'], worn: 0.017, patch: (p) => Math.sin(Math.atan2(p[2], p[0]) * 7 + 0.4) * 0.09, warp: pleated, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 168, every: 56, rows: [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.245].map((y) => [y, shade(y)] as const) } },
    { stuff: 'yarn', paint: 'braid', line: { path: ring(0.672, 0.61), r: 0.034, steps: 72, sides: 7, closed: true } },
    { stuff: 'yarn', paint: 'braid', line: { path: ring(0.42, 1.243), r: 0.034, steps: 56, sides: 7, closed: true } },
    // Little tassels all round it.
    ...each(round(28), (a) => ({ stuff: 'yarn', paint: 'braid', near: 1, line: { path: straight(spot(a, 0.672, 0.6), spot(a, 0.676, 0.515)), r: (t: number) => 0.013 + 0.012 * t, steps: 2, sides: 5 } } as const)),
    { stuff: 'cloth', paint: 'pale', worn: 0.02, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 40, rows: [[1.245, 0.41], [1.262, 0.36], [1.27, 0.2], [1.272, 0]] } },
    { stuff: 'wire', paint: 'brass', lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 16, rows: [[1.26, 0.07], [1.285, 0.075], [1.295, 0.04], [1.31, 0.075], [1.334, 0.07], [1.341, 0.03], [1.341, 0]] } },
    { stuff: 'wire', paint: 'brass', line: { path: straight([0, 0.78, 0.08], [0, 0.78, 0.45]), r: 0.014, steps: 2, sides: 6 } },
    ...each(Array.from({ length: 11 }, (_, i) => i), (i) => ({ stuff: 'wire', paint: 'brass', near: 1, bead: { at: [0, 0.765 - i * 0.036, 0.45], r: 0.018, out: [1, 0, 0] } } as const)),
    { stuff: 'hard', paint: 'red', worn: 0.2, bead: { at: [0, 0.31, 0.45], r: [0.062, 0.082, 0.062], out: [1, 0, 0] } },
  ],
}, ({ m: { works = 0 } }) => (works < 0.02 ? {} : { paint: { silk: lit(0xffd23a, 1 + 1.15 * works), pale: lit(0xffe98a, 1 + 1.15 * works), bulb: lit(0xfff0c0, 1 + 3 * works) } }))

/** Enamel on tin, forty years old: it has been dropped once, and one sees where. */
const HIT: V3 = [-0.24, 0.5, 0.53]
const dented = (p: V3): V3 => { const d = Math.hypot(p[0] - HIT[0], p[1] - HIT[1], p[2] - HIT[2]), k = 0.18 * Math.exp(-((d / 0.23) ** 2)) + 0.02 * Math.exp(-(((d - 0.3) / 0.07) ** 2)) * -1, l = Math.hypot(...HIT); return [p[0] - (HIT[0] / l) * k, p[1] - 0.25 * k, p[2] - (HIT[2] / l) * k] }
const chips = (p: V3): number => 0.66 * Math.exp(-((Math.hypot(p[0] - HIT[0], p[1] - HIT[1] - 0.06, p[2] - HIT[2]) / 0.12) ** 2)) + 0.5 * bump(p[1] - 0.02, 0.03)
/** A place on its belly and the way out there: so far along, so high, on that side. */
const onPot = (x: number, y: number, k: number, by = 0): { at: V3; out: V3 } => { const r = 0.602 - 0.62 * (y - 0.4) ** 2 / 0.32 + by, z = Math.sqrt(r * r - x * x); return { at: [x, y, z * k], out: [x, (y - 0.4) * 1.2, z * k] } }
export const teapot = hat('teapot', 1.02, 1.17, 0.08, {
  reach: 1.45, paints: { red: 0xe3202f, dark: 0xb01230, white: PAPER, gold: GOLD, leaf: 0x2aa56a },
  skins: [
    { stuff: 'tin', paint: 'red', worn: chips, warp: dented, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 56, rows: [[0, 0], [0, 0.32], [0.02, 0.345], [0.05, 0.345], [0.075, 0.37], [0.14, 0.47], [0.24, 0.555], [0.36, 0.6], [0.48, 0.595], [0.58, 0.545], [0.66, 0.465], [0.7, 0.42], [0.72, 0.42]] } },
    { stuff: 'tin', paint: ['red', 'white'], patch: (p) => p[1] - 0.785, worn: (p) => 0.5 * bump(p[1] - 0.76, 0.03), lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 48, rows: [[0.715, 0.4], [0.73, 0.425], [0.755, 0.42], [0.8, 0.37], [0.845, 0.27], [0.875, 0.15], [0.885, 0.07]] } },
    { stuff: 'tin', paint: 'gold', worn: 0.2, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 24, rows: [[0.87, 0.07], [0.9, 0.06], [0.925, 0.1], [0.96, 0.13], [0.995, 0.12], [1.015, 0.07], [1.02, 0]] } },
    { stuff: 'tin', paint: ['red', 'white'], patch: (p) => 1.02 - p[0], worn: (p) => 0.62 * smooth((p[0] - 1.1) / 0.08), line: { path: through([0.42, 0.3, 0], [0.68, 0.38, 0], [0.85, 0.62, 0], [0.98, 0.8, 0], [1.18, 0.86, 0]), r: (t) => 0.19 - 0.1 * t ** 0.6, steps: 30, sides: 20 } },
    { stuff: 'dark', paint: 'dark', bead: { at: [1.178, 0.86, 0], r: [0.02, 0.072, 0.072], out: [1, 0.2, 0] } },
    { stuff: 'tin', paint: 'dark', worn: (p) => 0.42 * bump(p[0] + 0.88, 0.05), line: { path: through([-0.38, 0.62, 0], [-0.64, 0.72, 0], [-0.86, 0.66, 0], [-0.91, 0.46, 0], [-0.8, 0.27, 0], [-0.5, 0.19, 0]), r: 0.062, steps: 34, sides: 14 } },
    // Painted on by hand, both sides: a daisy and two leaves.
    ...sides.flatMap((k) => [
      ...each(round(6), (a) => ({ stuff: 'tin', paint: 'white', worn: 0.05, sheet: { ...onPot(0.04 + 0.1 * Math.cos(a), 0.43 + 0.1 * Math.sin(a), k), outline: disc(0.054, 7, 0.05), thick: 0.016 } } as const)),
      { stuff: 'tin', paint: 'gold', sheet: { ...onPot(0.04, 0.43, k, 0.008), outline: disc(0.058, 14), thick: 0.016, bulge: 0.01 } } as const,
      ...each(sides, (u) => ({ stuff: 'tin', paint: 'leaf', sheet: { ...onPot(0.04 + 0.2 * u, 0.32, k), up: [u, 0.5, 0], outline: [[0, -0.1], [0.045, 0], [0, 0.1], [-0.045, 0]], thick: 0.014 } } as const)),
    ]),
  ],
})

/** Iron. It has never been anything else. */
export const anvil = hat('anvil', 0.857, 6, 0, {
  cell: 0.045, reach: 1.6, paints: { iron: 0x5a5d70, dark: 0x1c1a22 },
  skins: [
    {
      stuff: 'iron', paint: 'iron', soft: 0.1, rough: ([x, y, z]) => 0.005 * Math.sin(x * 19 + z * 13) * Math.sin(y * 23 + x * 7),
      lumps: [
        { at: [-0.05, 0.085, 0], r: [0.58, 0.085, 0.38], box: 0.025 }, { at: [-0.03, 0.19, 0], r: [0.42, 0.06, 0.28], box: 0.05, soft: 0.08 }, { at: [0, 0.38, 0], r: [0.27, 0.3, 0.2], box: 0.08, soft: 0.16 }, { at: [-0.05, 0.6, 0], r: [0.52, 0.06, 0.3], box: 0.05, soft: 0.17 },
        // Arches between its feet.
        { at: [-0.05, 0, 0.42], r: [0.28, 0.09, 0.1], cut: true, soft: 0.04 }, { at: [-0.05, 0, -0.42], r: [0.28, 0.09, 0.1], cut: true, soft: 0.04 },
      ],
    },
    // Its face is planed, and has been hammered bright; so is the horn, on top.
    { stuff: 'iron', paint: 'iron', worn: (p) => 0.85 * smooth((p[1] - 0.84) / 0.012), sheet: { at: [-0.1, 0.727, 0], out: [0, 1, 0], up: [1, 0, 0], outline: oblong(0.345, 0.67, 0.012), thick: 0.26 } },
    { stuff: 'iron', paint: 'iron', worn: (p) => 0.62 * smooth((p[1] - 0.72) / 0.09) + 0.3 * smooth((p[0] - 1.05) / 0.25), line: { path: through([0.5, 0.65, 0], [0.8, 0.675, 0], [1.1, 0.735, 0], [1.38, 0.815, 0]), r: (t) => 0.195 * (1 - t ** 1.6) + 0.02 * t, steps: 22, sides: 22 } },
    { stuff: 'iron', paint: 'iron', worn: 0.7, bead: { at: [1.38, 0.815, 0], r: 0.021, out: [1, 0, 0] } },
    // The hole for the chisel.
    { stuff: 'dark', paint: 'dark', sheet: { at: [-0.55, 0.855, 0.12], out: [0, 1, 0], up: [1, 0, 0], outline: oblong(0.062, 0.062), thick: 0.006 } },
    // What it weighs, cast on both sides.
    ...sides.flatMap((k) => [
      { stuff: 'iron', paint: 'iron', worn: 0.45, near: 1, line: { path: through([-0.42 * k, 0.75, 0.347 * k], [-0.36 * k, 0.785, 0.349 * k], [-0.355 * k, 0.72, 0.349 * k], [-0.355 * k, 0.635, 0.347 * k]), r: 0.02, steps: 14, sides: 6 } } as const,
      ...each([-0.18, 0.05], (x) => ({ stuff: 'iron', paint: 'iron', worn: 0.45, near: 1, line: { path: (t: number): V3 => [x * k + 0.07 * Math.cos(t * tau), 0.71 + 0.075 * Math.sin(t * tau), 0.347 * k], r: 0.02, steps: 18, sides: 6, closed: true } } as const)),
    ]),
  ],
})
