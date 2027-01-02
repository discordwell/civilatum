import { add, cross as crossed, dice, mix3, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { bell } from '../../bells'
import { ALP } from '../../stuff'
import { cord, flowing, plain, skin, stone } from '../yard/form'
import { piece, thing } from '../yard/lay'

// What somebody has put up here to look from: a bench, a rail, and the cross with its little roof. All of it has stood in the wind for a hundred years and is silver.

const SILVER: RGB = [0.55, 0.53, 0.49], RINGS: RGB = [0.48, 0.42, 0.34], ROCK: RGB = [0.5, 0.49, 0.46], LICHEN: RGB = [0.56, 0.52, 0.2]
const WOOD = { c: SILVER, end: RINGS, stuff: ALP.beam, cut: ALP.cut } as const

/** The bench: a plank on two stumps, and it looks to the south. */
export const SEAT = { x0: -43.7, x1: -17, z: 217.4, y: 21.1 } as const
/** The rail: from the end of the bench over the gap to the cross. A little lower in its middle. */
export const RAIL: readonly V3[] = [[SEAT.x0 + 0.6, SEAT.y - 0.36, SEAT.z], [-49, 20.6, 217.4], [-57.5, 20.62, 217.4], [-65, 21, 217.4], [-72.6, 21.75, 217.4]]
const THICK = 0.5, APART = 0.47
export const CROSS: V3 = [-76.2, 20.6, 216.3]
export const BELL: V3 = [-72.4, 28, 217.1]

/** Lichen sits on the side the rain comes from. */
const weathered = (n: number) => (_u: number, _v: number, p: V3, d: V3): RGB => mul(mix3(SILVER, LICHEN, 0.75 * rise(0.2, 0.6, hills(p[0] * 0.8 + n, p[2] * 0.8 + p[1] * 0.5, n)) * rise(-0.1, 0.6, d[1] - d[0] * 0.4)), 1 + 0.12 * hills(p[0] * 0.4, p[1] * 0.5 + n, n + 1))

/** A root, as it has grown: strands that go round one another, with furrows between them in which it is dark, and here and there a strip of its bark is left. (As a pipe with a grain painted on it, it had been turned on a lathe: an art director, 2027-01-02.) Nothing of it stands out farther than `r`: one rolls along it. */
function gnarled(s: Sink, line: readonly V3[], r: (u: number) => number, n: number, segs: number): void {
  const m = line.length - 1
  let x: V3 = [0.31, 0.02, 0.95]
  const frames = line.map((o, i) => { const t = unit(sub(line[Math.min(i + 1, m)]!, line[Math.max(i - 1, 0)]!)), d = t[0] * x[0] + t[1] * x[1] + t[2] * x[2]; x = unit(sub(x, mul(t, d))); return { o, x, y: crossed(t, x) } })
  /** How deep a furrow is there, 0 to 1. */
  const furrow = (a: number, v: number): number => { const w = a + v * m * 0.045 + 0.5 * hills(v * 9, n, 91); return 0.5 * (0.5 + 0.5 * Math.sin(w * 4 + n)) ** 3 + 0.5 * (0.5 + 0.5 * Math.sin(w * 7 - v * 11 + n * 2)) ** 4 }
  skin(s, segs, m, (u, v) => {
    const f = frames[Math.round(v * m)]!, a = (u === 1 ? 0 : u) * 2 * Math.PI, k = r(v) * (1.03 - 0.2 * furrow(a, v) + 0.05 * hills(v * 17 + n, Math.cos(a) * 1.5, 92))
    return add(add(f.o, f.x, Math.cos(a) * k), f.y, Math.sin(a) * k)
  }, { c: (u, v, p, d) => mul(mix3(weathered(n)(u, v, p, d), [0.44, 0.35, 0.265], 0.75 * rise(0.1, 0.7, furrow(u * 2 * Math.PI, v)) + 0.35 * rise(0, -0.8, d[1])), 1 - 0.3 * furrow(u * 2 * Math.PI, v)), stuff: ALP.beam, flip: false })
}

/** Where the root comes out of the ground, on the way to the edge. */
export const ROOT: V3 = [0.7, 16.8, 189.5]
export function* stands(site: Site): Generator<void, void, void> {
  const { x0, x1, z, y } = SEAT, ground = (x: number, pz: number): number => site.land(x, pz)
  for (const [k, n] of [[-1, 71], [1, 72]] as const) piece(site, [x0, y - 0.42, z + k * 1.5], [x1, y - 0.42 + 0.04 * k, z + k * 1.44], { ...WOOD, high: 0.42, wide: 1.4, n, square: 8, bow: 0.06, floor: 'wood' })
  for (const x of [x0 + 4.4, x1 - 5]) for (const k of [-1, 1]) piece(site, [x + 0.4 * k, ground(x, z) - 1, z + k * 2.1], [x + 0.1 * k, y - 0.7, z + k * 1.3], { ...WOOD, high: 0.62, wide: 0.6, n: 73 + k, square: 3 })
  yield
  // A stone that has always lain there, as high as the seat; somebody had put the bench beside it for that.
  const S: V3 = [x1 + 5.4, ground(x1 + 5.4, z - 1.6), z - 1.6]
  site.draw((s) => {
    const high = y - 0.27 - S[1]
    skin(s, 30, 16, (u, v) => {
      const a = u * 2 * Math.PI, r = v, k = 1 + 0.16 * Math.sin(a * 2 + 1) + 0.1 * Math.sin(a * 3.1) + 0.08 * hills(Math.cos(a) * 2, Math.sin(a) * 2, 95)
      const px = Math.cos(a) * r * 11 * k, pz = Math.sin(a) * r * 7.4 * k
      return [S[0] + px, S[1] - 1.4 + (high + 1.4) * (1 - rise(0.78, 1.06, r)) - 0.03 + 0.06 * hills(px * 0.5, pz * 0.5, 96) - (r > 0.85 ? 0.25 * hills(px * 0.9, pz * 0.9, 97) : 0), S[2] + pz]
    }, { c: (_u, _v, p, d) => mul(mix3(ROCK, LICHEN, 0.6 * rise(0.25, 0.7, hills(p[0] * 0.6, p[2] * 0.6 + p[1] * 0.4, 98)) * rise(0.1, 0.8, d[1])), 1 + 0.16 * hills(p[0] * 0.7, p[2] * 0.7 + p[1], 99)), stuff: ALP.rock })
  }, { solid: true, floor: 'stone', seen: 420 })
  // And a root of the pine that stood here once: up over it.
  const foot: V3 = [0, ground(0, 194) + 0.1, 194], up = (x: number, u: number, pz: number): V3 => [x, foot[1] + (y - 1.02 - foot[1]) * u, pz]
  const line = flowing([[1, foot[1] - 2.2, 188.5], [0.5, foot[1] - 0.85, 192], up(-0.4, 0.13, 197), up(-1.8, 0.38, 202.4), up(-4.6, 0.76, 207.6), up(-8.9, 1, 212.2), up(-14.4, 1.01, 215.6), [-18.4, y - 1.9, 216.6], [-21.6, y - 5, 216.2]], 5)
  thing(site, 'edge.root', [0, 0, 0], 0, {
    draw(s) {
      const many = 8, leaves = Array.from({ length: many }, (_, i) => (8 + i * 4) / (line.length - 1))
      gnarled(s, line, (u) => 1.25 - 0.45 * u + 0.1 * Math.sin(u * 23) + 0.1 * Math.max(...leaves.map((v) => Math.exp(-(((u - v) / 0.045) ** 2)))), 3, 24)
      for (let i = 0; i < many; i++) {
        // It comes out of the thick one in a shoulder (and begins deep enough in there that nobody sees where), and has gone its own way ever since.
        // (Its end goes into the ground: over it they had been the tusks of something.)
        const into = (...p: V3[]): V3[] => p.map(([x, y, pz], n) => [x, Math.min(y, (site.land(x, pz) || y) + (n ? -0.7 : 0.25)), pz])
        const at = line[8 + i * 4]!, a = dice(i) * 6.28, k = i % 2 ? 1 : -1, off = (q: number): number => 0.5 * (dice(i * 3 + q) - 0.5)
        gnarled(s, flowing([at, add(at, [Math.cos(a) * 1.2, -0.5, k * 1.6]), add(at, [Math.cos(a) * 2.2 + off(1), -1.3 - 0.6 * dice(i + 3), k * 2.6 + off(2)]), ...into(add(at, [Math.cos(a) * 2.7 + off(3), -2.5, k * 3.1 + off(4)]), add(at, [Math.cos(a) * 3.2, -3.9, k * 3.6]))], 5), (u) => (0.46 - 0.34 * u) * (0.7 + 0.5 * dice(i + 8)) * (1 + 0.8 * Math.exp(-(((u - 0.16) / 0.1) ** 2))) * (1 + 0.1 * Math.sin(u * 19 + i)), i + 5, 11)
      }
    },
    solid: (s) => cord(s, line, (u) => 1.25 - 0.45 * u, SILVER, 0, 10), floor: 'wood', seen: 420,
  })
  site.way({ id: 'root', points: [[0.8, foot[1] + 0.1, 189.5] as V3, ...line.filter((_, i) => i >= 9 && i <= 29 && i % 4 === 1).map((p): V3 => add(p, [0, 1.05, 0])), [x1 - 1.5, y, z - 0.7]], pull: 3.4 })
  site.way({ id: 'bench', points: [[x1 - 1, y, z - 0.6], [x1 - 7, y, z], [x0 + 2, y + 0.05, z], add(RAIL[0]!, [-5, THICK, 0])], pull: 5.2 })
  yield
  rail(site)
  yield
  cross(site)
}
function rail(site: Site): void {
  const line = flowing(RAIL, 6), foot = (x: number, z: number): number => Math.max(site.land(x, z) || 0, 8)
  // Two poles side by side, and a wheel runs in the groove between them.
  const pole = (k: number, out: number): V3[] => [add(line[0]!, [1.2 + out * (k > 0 ? 0.7 : 0.2), -0.14, k * APART]), ...line.map((p, i): V3 => add(p, [0, 0.05 * Math.sin(i * 0.9 + k), k * (APART + 0.05 * Math.sin(i * 0.6 + k * 2))])), add(line.at(-1)!, [-1.4 - out * (k > 0 ? 0.3 : 1), 0.05, k * APART])]
  thing(site, 'edge.rail', [0, 0, 0], 0, {
    draw(s) { for (const k of [-1, 1]) cord(s, pole(k, 1), (u) => THICK - 0.07 * (k > 0 ? u : 1 - u) + 0.035 * Math.sin(u * 40 + k), weathered(11 + k), ALP.beam, 12) },
    solid(s) { const p = line.map((q): V3 => add(q, [0, THICK - 0.2, 0])); for (let i = 1; i < p.length; i++) plain(s, p[i - 1]!, p[i]!, 0.14, APART + THICK - 0.12) },
    floor: 'wood', seen: 420,
  })
  site.way({ id: 'rail', points: line.filter((_, i) => i % 4 === 0).map((p): V3 => add(p, [0, THICK, 0])), pull: 1.7 })
  // Its posts: one at each side of the gap, and one that has nothing under it any more.
  for (const [i, n, deep] of [[2, 81, 0], [line.length - 5, 82, 0]] as const) { const p = line[i]!; piece(site, [p[0] + 0.3, foot(p[0], p[2] + 1.5) - 1.5 - deep, p[2] + 1.6], [p[0], p[1] + 1.5, p[2] + 1.55], { ...WOOD, high: 0.62, wide: 0.6, thin: 0.85, n, square: 3.4 }) }
  const p = line[13]!
  piece(site, [p[0] + 0.7, p[1] - 6.2, p[2] + 1.75], [p[0], p[1] + 1.3, p[2] + 1.55], { ...WOOD, high: 0.6, wide: 0.58, thin: 0.9, n: 83, square: 3.4 })
  site.draw((s) => {
    // What it stood in still hangs on it.
    const o: V3 = [p[0] + 0.7, p[1] - 6, p[2] + 1.75]
    stone(s, o, [1.3, 1, 1.2], [0.4, 0.3, 0.19], ALP.soil, 5, 12)
    for (let i = 0; i < 16; i++) { const a = i * 2.4; cord(s, flowing([o, add(o, [Math.cos(a) * 1.1, -0.9, Math.sin(a) * 1.1]), add(o, [Math.cos(a) * 1.5 + dice(i) - 0.5, -2 - 1.6 * dice(i + 4), Math.sin(a) * 1.5])], 3), 0.05, [0.46, 0.38, 0.25], ALP.straw, 4) }
    // Tied on with withies.
    for (const j of [2, 13, line.length - 5]) { const q = line[j]!; for (let k = 0; k < 4; k++) cord(s, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 2 * Math.PI; return add(q, [(k - 1.5) * 0.19 + 0.12 * Math.sin(a), Math.sin(a) * 0.68, 0.55 + Math.cos(a) * 1.72]) }), 0.1, [0.36, 0.26, 0.16], ALP.bark, 5) }
  }, { seen: 260 })
}
function cross(site: Site): void {
  const [x, , z] = CROSS, y = site.land(x, z), top = y + 25.5, beam = y + 16
  piece(site, [x, y - 2, z], [x + 0.1, top, z + 0.1], { ...WOOD, high: 0.86, wide: 0.84, thin: 0.9, n: 91, square: 8, along: 14, up: [0, 0, 1] })
  piece(site, [x - 6.4, beam, z + 0.05], [x + 6.2, beam + 0.1, z], { ...WOOD, high: 0.66, wide: 0.72, n: 92, square: 8 })
  // Its roof: two boards that lean on one another, shingles on them, moss on those.
  for (const k of [-1, 1]) {
    const ridge: V3 = [x, top + 1.1, z], eave: V3 = [x + k * 7.4, top - 5.2, z]
    piece(site, [ridge[0] - k * 0.3, ridge[1] - 0.2, z - 1.7], [eave[0], eave[1], z - 1.7], { ...WOOD, stuff: ALP.board, high: 0.16, wide: 1.7, n: 93, square: 9, along: 5 })
    piece(site, [ridge[0] - k * 0.3, ridge[1] - 0.2, z + 1.7], [eave[0], eave[1], z + 1.7], { ...WOOD, stuff: ALP.board, high: 0.16, wide: 1.7, n: 94, square: 9, along: 5 })
    const go = unit(sub(eave, ridge)), out: V3 = [-go[1] * k, go[0] * k, 0]
    site.draw((s) => {
      for (let row = 0; row < 5; row++) for (let i = 0; i < 5; i++) {
        const w = 1.55, at = add(add(ridge, go, 9.6 - row * 1.85 + 0.3 * (dice(row * 5 + i) - 0.5)), out, 0.24 + 0.05 * dice(i + row)), pz = z - 3.7 + i * w + (row % 2) * 0.4, c = mul(mix3([0.42, 0.4, 0.37], [0.24, 0.31, 0.11], rise(0.45, 0.9, dice(row * 7 + i * 3)) * 0.8), 0.85 + 0.3 * dice(row + i * 9))
        skin(s, 6, 4, (u, v) => { const q = add(at, go, -2.6 * v), lift = 0.2 * (1 - v) + 0.04 * Math.sin(u * 9 + i); return [q[0] + out[0] * lift, q[1] + out[1] * lift, pz + u * (w - 0.08)] }, { c, stuff: ALP.shingle, flip: k > 0 })
        skin(s, 6, 1, (u, v) => { const lift = 0.2 + 0.04 * Math.sin(u * 9 + i) - 0.14 * v; return [at[0] + out[0] * lift, at[1] + out[1] * lift, pz + u * (w - 0.08)] }, { c: mul(c, 0.7), stuff: ALP.cut, flip: k < 0 })
      }
      // The ridge has a cap, or it would rain in.
      if (k > 0) cord(s, [[x, top + 1.35, z - 3.7], [x, top + 1.42, z], [x, top + 1.35, z + 3.7]], 0.36, SILVER, ALP.beam, 9)
    }, { solid: false, floor: 'wood', seen: 420 })
    // Two struts under it.
    piece(site, [x + k * 0.6, top - 6.5, z], [x + k * 4.6, top - 3.3, z], { ...WOOD, high: 0.3, wide: 0.34, n: 95, solid: false })
  }
  // Somebody comes here every summer: a bunch of flowers, long dry, tied to the wood.
  site.draw((s) => {
    const o: V3 = [x - 0.5, y + 10.6, z + 1.05]
    for (let i = 0; i < 26; i++) {
      const a = (dice(i) - 0.5) * 1.5, long = 2.4 + 1.9 * dice(i + 3), out = 0.3 + 0.9 * dice(i + 6), end = add(o, [Math.sin(a) * long * 0.62, -long, out])
      cord(s, flowing([add(o, [-Math.sin(a) * 0.5, 1.3 + 0.8 * dice(i + 9), 0.15]), o, end], 3), 0.045, [0.42, 0.35, 0.2], ALP.straw, 4)
      const c: RGB = i % 5 === 0 ? [0.42, 0.24, 0.36] : i % 5 === 1 ? [0.62, 0.5, 0.2] : i % 5 === 2 ? [0.36, 0.38, 0.52] : [0.58, 0.5, 0.36]
      for (let k = 0; k < 7; k++) { const b = (k / 7) * 6.28; skin(s, 2, 2, (u, v) => add(end, [Math.cos(b + (u - 0.5) * 0.9 * v) * 0.42 * v, -0.18 - 0.2 * v + 0.06 * Math.sin(k), Math.sin(b + (u - 0.5) * 0.9 * v) * 0.42 * v]), { c: mul(c, 0.8 + 0.3 * dice(i + k)), stuff: ALP.petal }) }
    }
    for (let k = 0; k < 4; k++) cord(s, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 2 * Math.PI; return [x - 0.25 + Math.cos(a) * 1.08, o[1] - 0.2 + k * 0.17, z + 0.1 + Math.sin(a) * 1.15] as V3 }), 0.08, [0.55, 0.48, 0.34], ALP.rope, 5)
  }, { seen: 200 })
  // A strap round the beam, and the bell.
  site.draw((s) => { for (const k of [-0.22, 0.22]) cord(s, flowing([[BELL[0] + k, beam + 0.75, z + 0.4], [BELL[0] + k * 0.8, beam - 1.4, BELL[2] + 0.1], [BELL[0] + k * 0.4, BELL[1] + 0.15, BELL[2]]], 4), 0.13, [0.25, 0.16, 0.1], ALP.wool, 6) }, { seen: 200 })
  bell(site, { id: 'edge', at: BELL, note: 4, size: 2.4 })
  site.draw((s) => {
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.4 + 3.4 * Math.sqrt(dice(i)), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, k = 0.7 + 0.8 * dice(i + 5); stone(s, [px, (site.land(px, pz) || y) + 0.1, pz], [k, k * 0.55, k * 0.8], mul(ROCK, 0.8 + 0.35 * dice(i + 9)), ALP.rock, i, 10) }
  }, { solid: true, floor: 'stone', seen: 300 })
}
