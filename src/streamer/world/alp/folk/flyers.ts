import { add, clamp, dice, mix3, smooth, sub, unit, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import type { Vane } from '../../cast/craft/clay'
import { figure, show, type Figure, type Skin } from '../../cast/craft/figure'
import { at, atIn } from '../../cast/paint'
import { say } from '../../ride/moments'
import type { Site, State, V3 as P, World } from '../../types'
import { BUTTERFLIES } from './insects'
import { looking, Pen, rolled, sizedBy } from './pen'
import { fliesNear } from './staged'

// Those who are in the air: a swallow, who has four mouths to fill under the eaves; and at night the glow-worms, who come to whoever stands still, and a moth that will not leave the lantern.

// ---- the swallows

const ELBOW: V3 = [0.42, 0.5, 0.62], SHOULDER: V3 = [0.42, 0.5, 0.2]
const vanes = (n: number, from: V3, to: V3, first: V3, last: V3, long: (u: number) => number, wide: number): Vane[] => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = add(mix3(from, to, u), [0, 1, 0], 0.006 * i); return { at: a, to: add(a, unit(mix3(first, last, u)), long(u)), up: [0.05, 1, 0.08], wide, droops: 0.03 } })
type SwallowBone = 'body' | 'head' | 'bill' | 'w1R' | 'w1L' | 'w2R' | 'w2L' | 'tail'
const blue = ['blue', 'cream', 'gloss'] as const
export const SWALLOW = figure({
  id: 'alp.swallow', cell: 0.062, folds: 0.6, easy: 0.6, reach: 2.6,
  bones: { body: [0, 0.4, 0], head: [0.72, 0.46, 0], bill: [0.98, 0.42, 0], w1R: SHOULDER, w1L: [SHOULDER[0], SHOULDER[1], -SHOULDER[2]], w2R: ELBOW, w2L: [ELBOW[0], ELBOW[1], -ELBOW[2]], tail: [-0.6, 0.38, 0] },
  paints: { blue: 0x1d2a4e, cream: 0xeadcc4, gloss: 0x3f63b4, rust: 0x9a4322, horn: 0x17161a, gape: 0xe0a13a, iris: 0x1a100c },
  skins: [
    { stuff: 'plume', paint: blue, bone: 'body', soft: 0.16, patch: (p) => p[1] - 0.36 - 0.05 * p[0], lumps: [{ at: [0.05, 0.42, 0], r: [0.72, 0.25, 0.27] }, { at: [0.42, 0.42, 0], r: [0.32, 0.26, 0.27] }], hair: { many: 520, long: 0.2, wide: 0.1, stands: 0.1, wild: 0.14, form: 'feather', way: () => [-1, 0, 0] } },
    { stuff: 'plume', paint: ['blue', 'rust', 'gloss'], bone: 'head', soft: 0.1, patch: (p) => Math.max(p[1] - 0.42 - 0.1 * clamp((p[0] - 0.82) * 5), 0.56 - p[0]), lumps: [{ at: [0.74, 0.47, 0], r: [0.27, 0.22, 0.22] }], hair: { many: 260, long: 0.13, wide: 0.07, stands: 0.1, wild: 0.14, form: 'feather', way: () => [-1, 0, 0] } },
    { stuff: 'pearl', paint: ['blue', 'iris'], bone: 'head', pair: true, table: 'eye', worn: -1, bead: { at: [0.86, 0.5, 0.168], r: [0.055, 0.06, 0.04], out: [0.5, 0.1, 0.85] } },
    { stuff: 'chitin', paint: 'horn', bone: 'head', worn: 0.4, lathe: { at: [0.96, 0.445, 0], axis: [1, -0.12, 0], rows: [[0, 0.06], [0.08, 0.035], [0.17, 0.003]], sides: 7 } },
    { stuff: 'chitin', paint: 'horn', bone: 'bill', worn: 0.4, near: 1, lathe: { at: [0.95, 0.415, 0], axis: [1, -0.05, 0], rows: [[0, 0.055], [0.08, 0.03], [0.15, 0.003]], sides: 7 } },
    { stuff: 'plume', paint: ['blue', 'blue', 'gloss'], bone: 'w1R', pair: true, table: 'wing', vanes: [...vanes(6, [0.3, 0.49, 0.22], [0.34, 0.49, 0.66], [-1, 0, 0.05], [-1, 0, 0.2], () => 0.62, 0.22), ...vanes(5, [0.46, 0.505, 0.2], [0.48, 0.505, 0.62], [-1, 0, 0.05], [-1, 0, 0.2], () => 0.34, 0.2)] },
    // A hand as long and as narrow as a scythe.
    { stuff: 'plume', paint: ['blue', 'blue', 'gloss'], bone: 'w2R', pair: true, table: 'wing', vanes: [...vanes(8, [0.34, 0.49, 0.66], [0.5, 0.49, 0.92], [-1, 0, 0.35], [-0.5, 0, 1], (u) => 0.66 + 1.0 * u * u, 0.17), ...vanes(4, [0.5, 0.505, 0.62], [0.54, 0.505, 0.9], [-1, 0, 0.3], [-0.6, 0, 0.9], () => 0.36, 0.17)] },
    // Two streamers, as long as she is.
    { stuff: 'plume', paint: ['blue', 'blue', 'gloss'], bone: 'tail', table: 'tail', vanes: [1, -1].flatMap((k) => [[0.05, 0.5, 0.15], [0.12, 0.62, 0.15], [0.2, 0.8, 0.13], [0.3, 1.45, 0.09]].map(([z, l, w]): Vane => ({ at: [-0.55, 0.4 - z! * 0.05, 0.06 * k], to: [-0.55 - l!, 0.38, (0.06 + z! * l! * 0.62) * k], up: [0, 1, 0], wide: w! }))) },
  ],
  afar: [
    { stuff: 'plume', paint: blue, bone: 'body', patch: (p) => p[1] - 0.36, line: { path: (t) => [0.95 - 1.9 * t, 0.42, 0], r: (t) => 0.24 * Math.sin(Math.PI * Math.min(0.97, t + 0.05)) + 0.01, steps: 5, sides: 6 } },
    { stuff: 'plume', paint: 'blue', bone: 'w2R', pair: true, line: { path: (t) => [0.4 - 0.55 * t * t, 0.5, 0.2 + 1.9 * t], r: 0.012, wide: (t) => 18 * (1 - t) + 1, steps: 3, sides: 4 } },
  ],
})
/** The mouths. Each is all mouth. */
const HEADS = [0, 1, 2, 3] as const
type Mouth = 'nest' | `h${0 | 1 | 2 | 3}` | `j${0 | 1 | 2 | 3}`
const o4: V3 = [0, 0, 0]
export const NEST = figure({
  id: 'alp.nest', cell: 0.1, reach: 1.9,
  bones: { nest: o4, h0: o4, h1: o4, h2: o4, h3: o4, j0: o4, j1: o4, j2: o4, j3: o4 },
  paints: { mud: 0x8d7a60, straw: 0xc2ab74, down: 0x4a4650, gape: 0xe8942c, lip: 0xf2d25e, iris: 0x120c0a },
  skins: [
    // Mud, a mouthful at a time.
    { stuff: 'clay', paint: 'mud', bone: 'nest', soft: 0.06, worn: 0.5, lumps: Array.from({ length: 78 }, (_, i) => { const v = i / 78, a = i * 2.4, y = -0.95 + 0.95 * Math.sqrt(v), r = 0.95 * Math.sqrt(Math.max(0.02, 1 - (y / 1.05) ** 2)); return { at: [Math.max(-0.1, Math.cos(a) * r * 0.9), y, Math.sin(a) * r] as V3, r: 0.15 + 0.04 * dice(i) } }) },
    ...Array.from({ length: 9 }, (_, i): Skin<Mouth, 'straw'> => ({ stuff: 'pelt', paint: 'straw', bone: 'nest', near: 1, line: { path: (t) => [0.75 + 0.35 * t * dice(i), -0.15 - 0.4 * dice(i + 9) + (dice(i + 5) - 0.7) * t * 0.9, (dice(i + 3) - 0.5) * 1.5 + (dice(i + 7) - 0.5) * t], r: 0.016, steps: 4, sides: 4 } })),
    ...HEADS.flatMap((i): Skin<Mouth, 'down' | 'gape' | 'lip' | 'iris'>[] => [
      { stuff: 'pelt', paint: 'down', bone: `h${i}`, table: `h${i}`, lumps: [{ at: [0, 0, 0], r: [0.25, 0.22, 0.24] }, { at: [-0.1, -0.25, 0], r: 0.2 }], soft: 0.1, hair: { many: 90, long: 0.16, wide: 0.02, stands: 0.8, wild: 0.6, way: () => [-1, 0.6, 0] } },
      { stuff: 'pearl', paint: ['down', 'iris'], bone: `h${i}`, table: `h${i}`, pair: false, worn: -1, near: 1, bead: { at: [0.1, 0.08, 0.2], r: [0.05, 0.055, 0.035], out: [0.4, 0.2, 0.9] } },
      { stuff: 'pearl', paint: ['down', 'iris'], bone: `h${i}`, table: `h${i}`, worn: -1, near: 1, bead: { at: [0.1, 0.08, -0.2], r: [0.05, 0.055, 0.035], out: [0.4, 0.2, -0.9] } },
      { stuff: 'wetskin', paint: 'gape', bone: `h${i}`, table: `h${i}`, bead: { at: [0.2, 0.02, 0], r: [0.17, 0.07, 0.2], out: [1, 0.2, 0] } },
      { stuff: 'wetskin', paint: 'lip', bone: `h${i}`, table: `h${i}`, line: { path: (t) => { const a = (t * 2 - 1) * 1.75; return [0.22 + 0.2 * Math.cos(a), 0.07 + 0.02 * Math.cos(a), 0.2 * Math.sin(a)] }, r: 0.032, steps: 12, sides: 6 } },
      { stuff: 'wetskin', paint: 'lip', bone: `j${i}`, table: `j${i}`, line: { path: (t) => { const a = (t * 2 - 1) * 1.75; return [0.2 + 0.18 * Math.cos(a), -0.02, 0.2 * Math.sin(a)] }, r: 0.034, steps: 12, sides: 6 } },
      { stuff: 'wetskin', paint: 'gape', bone: `j${i}`, table: `j${i}`, bead: { at: [0.18, -0.005, 0], r: [0.17, 0.17, 0.03], out: [0, 1, 0] } },
    ]),
  ],
})
/** Under the eaves on the morning side, over the short way down: its middle, and which way is out. */
const EAVES = { at: [43.1, 62.6, 24] as V3, yaw: 0 }
/** She comes home so often, in seconds, and stays so long. */
const ROUND = 23, FEEDS = 2.3
interface AirMe { tick: number; him: V3; fed: number }
/** Nearer to the lens than that, in metres, she does not come while the jackdaw is in the air before it. */
const APART = 34
/** Where she is, a time ago or now: out over the yard and the edge, low over the path, up again, and in under the roof. */
function flight(now: number): { o: V3; home: number } {
  const slot = Math.floor(now / ROUND), w = now - slot * ROUND, a = slot * 2.4, out: V3 = add(EAVES.at, [1.5, -0.5, -0.9])
  if (w < FEEDS) return { o: out, home: 1 }
  const u = (w - FEEDS) / (ROUND - FEEDS), loose = smooth(u / 0.1) * smooth((1 - u) / 0.1), b = u * Math.PI * 2
  const far: V3 = [92 + 26 * Math.cos(b * 2 + a) + 18 * Math.sin(b * 3), 41 + 15 * Math.sin(b * 3 + a) + 7 * Math.sin(b * 7), 58 + 62 * Math.sin(b + 0.6 * Math.sin(a)) + 14 * Math.cos(b * 4)]
  return { o: mix3(out, far, loose), home: 0 }
}
function swallow(site: Site): void {
  const pen = new Pen(SWALLOW as unknown as Figure)
  let lens: V3 = [0, 0, 0], away = 0
  site.actor<AirMe>({
    id: 'swallows', at: [92, 45, 58], wakes: 280, seen: 320, roams: true,
    begin: () => ({ tick: 0, him: [0, 0, 0], fed: 0 }),
    step(me, s) {
      me.tick = s.tick
      me.him = s.ride.at
      if (flight(s.tick / 60).home && !flight((s.tick - 1) / 60).home) say(s, 'nestlings', 1, EAVES.at, 1, 'swallow')
    },
    draw(me, sink, s, shot) {
      lens = shot.at
      away += ((fliesNear(s) ? 1 : 0) - away) * 0.08
      if (Math.hypot(shot.at[0] - EAVES.at[0], shot.at[1] - EAVES.at[1], shot.at[2] - EAVES.at[2]) > 130) return
      // Somebody comes: all of them are mouth. Nobody comes: four beaks over the edge.
      const now = me.tick / 60, f: Frame = at({ ...WORLD, o: EAVES.at }, [0, 0, 0], EAVES.yaw), p = flight(now + 0.6).o, calls = smooth(1 - Math.hypot(p[0] - EAVES.at[0], p[1] - EAVES.at[1], p[2] - EAVES.at[2]) / 16)
      const heads = HEADS.map((i) => { const z = (i - 1.5) * 0.4, up = 0.3 * calls + 0.05 * Math.sin(now * 3 + i * 2) + 0.06 * calls * Math.sin(now * 19 + i); return at(f, [0.42 + 0.1 * Math.cos(i * 2), 0.1 + up, z], -z * 0.5 + 0.3 * calls * Math.sin(now * 2 + i), 0, 0.15 + 0.75 * calls) })
      show(sink, NEST, { nest: f, ...Object.fromEntries(HEADS.flatMap((i) => [[`h${i}`, heads[i]!], [`j${i}`, at(heads[i]!, [0, -0.03, 0], 0, 0, -0.95 * calls - 0.04)]])) } as never, { shut: calls > 0.3 ? 0 : 0.5 + 0.5 * Math.sin(now * 0.7) })
    },
    herds(me) {
      pen.n = 0
      const now = me.tick / 60
      const { o: o0, home } = flight(now), d = sub(o0, lens), far = Math.hypot(...d) || 1, o = home ? o0 : add(o0, d, (Math.max(0, APART - far) / far) * away), b = flight(now + 0.06).o, c = flight(now + 0.2).o, way: V3 = home ? [-1, 0.75, 0] : [b[0] - o0[0] + 1e-3, b[1] - o0[1], b[2] - o0[2]], next: V3 = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]
      // She leans into every bend, and strokes only when she climbs.
      const bend = home ? 0 : clamp((way[0] * next[2] - way[2] * next[0]) / ((Math.hypot(way[0], way[2]) * Math.hypot(next[0], next[2]) || 1) * 0.16), -1.2, 1.2), beat = home ? 0.9 : 0.12 + (0.18 + 0.75 * smooth(0.5 + way[1] * 2.5)) * Math.sin(now * 31), f = rolled(looking(o, way), bend * 0.9), k = 1.12
      const wing = (side: 1 | -1): [Frame, Frame] => { const g = sizedBy(f, k), w1 = rolled({ ...g, o: atIn(g, [SHOULDER[0], SHOULDER[1], SHOULDER[2] * side]) }, -side * beat), w2 = rolled({ ...w1, o: atIn(w1, [0, 0, (ELBOW[2] - SHOULDER[2]) * side]) }, -side * (home ? -1.4 : 0.1 + 0.4 * beat)); return [w1, w2] }
      const [r1, r2] = wing(1), [l1, l2] = wing(-1)
      pen.put(sizedBy(f, k), (n) => (n === 'w1R' ? r1 : n === 'w2R' ? r2 : n === 'w1L' ? l1 : n === 'w2L' ? l2 : 0), 0)
      return [pen.done()]
    },
  })
}

// ---- at night

/** A small beetle, and at the end of him a lamp: brighter than white, so the film round it glows (draw/film.ts). */
const WORM = figure({
  id: 'alp.glowworm', cell: 0.03, reach: 0.34, folds: 0.15,
  bones: { body: [0, 0, 0], lamp: [-0.15, -0.02, 0], wingR: [0.04, 0.05, 0.03], wingL: [0.04, 0.05, -0.03] },
  paints: { brown: 0x6a5238, lamp: 0xd8ff8a, glass: 0x9a8c6c },
  skins: [
    { stuff: 'chitin', paint: 'brown', bone: 'body', worn: 0.6, soft: 0.03, lumps: [{ at: [0, 0, 0], r: [0.17, 0.045, 0.055] }, { at: [0.15, 0.005, 0], r: [0.05, 0.035, 0.045] }] },
    { stuff: 'hard', paint: 'lamp', bone: 'lamp', bead: { at: [-0.15, -0.02, 0], r: [0.04, 0.038, 0.055], out: [-1, 0, 0] } },
    { stuff: 'wing', paint: 'glass', bone: 'wingR', pair: true, aside: true, worn: 0.6, sheet: { at: [-0.03, 0.055, 0.14], out: [0, 1, 0], up: [-0.3, 0, 1], outline: Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * 0.05, Math.sin(a) * 0.12] as const }), thick: 0.005 } },
  ],
  afar: [{ stuff: 'hard', paint: 'lamp', bone: 'lamp', line: { path: (t) => [-0.1 - 0.1 * t, -0.02, 0], r: (t) => 0.055 * Math.sin(Math.PI * (0.12 + 0.76 * t)), steps: 4, sides: 7 } }],
})
const SQUARE = 15, WORMS = 1, NEAR = 3
interface WormMe { tick: number; night: number; him: V3; /** How long he has stood still, and how far they have come to him: 0 to 1. */ still: number; come: number }
/** One here, one there, over the grass, wherever it is dark. Each goes out and on again, and whoever stands still has them round him. A dark one nobody sees: he would only be a fly. */
function glowworms(site: Site): void {
  let world: World | null = null
  const pen = new Pen(WORM as unknown as Figure, { lamp: [2.4, 3.6, 0.9] })
  site.actor<WormMe>({
    id: 'glowworms', at: [0, 0, 0], wakes: 1e5, seen: 1e5, roams: true,
    begin: () => ({ tick: 0, night: 0, him: [0, 0, 0], still: 0, come: 0 }),
    step(me, s, w) {
      world = w
      me.tick = s.tick
      me.night = clamp(((s.night ?? 0) - 0.35) * 2)
      me.him = s.fall?.him.at ?? s.ride.at
      me.still = Math.abs(s.ride.v) < 0.8 && !s.fall && me.night > 0.5 ? me.still + 1 : 0
      me.come += ((me.still > 50 ? 1 : 0) - me.come) * (me.still > 50 ? 0.008 : 0.05)
    },
    draw() {},
    herds(me) {
      pen.n = 0
      const w = world
      if (me.night > 0.02 && w) {
        const now = me.tick / 60, [i, j] = [Math.floor(me.him[0] / SQUARE), Math.floor(me.him[2] / SQUARE)]
        for (let b = j - NEAR; b <= j + NEAR; b++) for (let a = i - NEAR; a <= i + NEAR; a++) for (let k = 0; k < WORMS; k++) {
          const id = Math.abs(a * 131 + b * 47 + k * 17) + 5, lit = me.night * smooth(0.5 + 0.75 * Math.sin(now * (0.9 + 0.5 * dice(id + 7)) + id)) * (0.75 + 0.5 * dice(id + 8))
          if (lit < 0.06) continue
          const x0 = (a + dice(id + 1)) * SQUARE, z0 = (b + dice(id + 2)) * SQUARE, g = w.solid.under(x0, me.him[1] + 40, z0), y0 = g?.y ?? 0
          if (g?.floor !== 'grass' || y0 < 4) continue
          // Those from close by get to him; from farther away they are still on their way.
          const come = smooth(me.come * 1.5 - Math.hypot(x0 - me.him[0], z0 - me.him[2]) / 95), wide = 2.2 + 3.4 * dice(id + 5)
          const go = (at_: number): V3 => {
            const t = at_ * 0.22 + dice(id) * 40, turn = id * 2.4 + at_ * (0.25 + 0.2 * dice(id + 4))
            return mix3([x0 + 3 * Math.sin(t * 1.3), y0 + 1.1 + 1.6 * dice(id + 3) + 0.7 * Math.sin(t * 3.1), z0 + 3 * Math.cos(t)], [me.him[0] + Math.cos(turn) * wide, me.him[1] + 0.8 + 3.6 * dice(id + 6) + 0.4 * Math.sin(t * 4), me.him[2] + Math.sin(turn) * wide], come)
          }
          const o = go(now), q = go(now + 0.1), f = looking(o, [q[0] - o[0] + 1e-4, (q[1] - o[1]) * 0.5 + 0.004, q[2] - o[2]]), beat = 0.5 + 0.9 * Math.sin(now * 119 + id)
          pen.put(sizedBy(f, 0.6), (n) => (n === 'lamp' ? sizedBy({ ...f, o: atIn(f, [-0.09, -0.012, 0]) }, lit * 1.25) : n === 'wingR' ? -beat : n === 'wingL' ? beat : 0), id)
        }
      }
      return [pen.done()]
    },
  })
}
/** Where the lantern hangs by the door, until the yard says it itself (a spot called `lantern`). */
const LANTERN: P = [-9, 38.5, 50.6]
function moth(site: Site): void {
  const pen = new Pen(BUTTERFLIES[1] as unknown as Figure, { wing: [0.4, 0.33, 0.25], edge: [0.24, 0.19, 0.14], mark: [0.62, 0.54, 0.42], tips: [0.7, 0.62, 0.5] })
  site.actor<{ tick: number; night: number; lamp: P | null }>({
    id: 'moth', at: LANTERN, wakes: 160, seen: 110, roams: true,
    begin: () => ({ tick: 0, night: 0, lamp: null }),
    step(me, s: State, w) {
      me.lamp ??= Object.entries(w.spots).find(([n]) => n.endsWith('.lantern'))?.[1].at ?? LANTERN
      me.tick = s.tick
      me.night = clamp(((s.night ?? 0) - 0.4) * 3)
    },
    draw() {},
    herds(me) {
      pen.n = 0
      if (me.night > 0.5 && me.lamp) {
        // Round it, and into it, and round it.
        const go = (t: number): V3 => { const r = 0.7 + 1.6 * Math.abs(Math.sin(t * 0.83)) + 0.4 * Math.sin(t * 5.1), a = t * 3.4 + 1.2 * Math.sin(t * 0.9); return [me.lamp![0] + Math.cos(a) * r, me.lamp![1] + 0.9 * Math.sin(t * 2.3) + 0.3 * Math.sin(t * 9), me.lamp![2] + 0.9 + Math.sin(a) * r] }
        const now = me.tick / 60, o = go(now), b = go(now + 0.05), open = 0.3 + 1.0 * Math.sin(now * 57), f = sizedBy(looking(o, [b[0] - o[0], b[1] - o[1] + 0.02, b[2] - o[2]]), 0.9)
        pen.put(f, (n) => (n === 'foreR' ? -open : n === 'foreL' ? open : n === 'hindR' ? -open * 0.9 : n === 'hindL' ? open * 0.9 : 0), 3)
      }
      return [pen.done()]
    },
  })
}
export function flyers(site: Site): void {
  swallow(site)
  glowworms(site)
  moth(site)
}
