import { add, clamp, cross, dice, mix3, mul, sub, unit, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { soft } from '../../../fx/memory'
import { say } from '../../../ride/moments'
import { lineOf, onLine } from '../../../ride/rails'
import type { Actor, Rail, Site, State } from '../../../types'
import { cushion } from '../../moss'
import { ALP } from '../../stuff'
import { cord, lid, plain, skin, stone } from './form'
import { piece, thing } from './lay'

// The water: it comes down from the slope in hollow logs, along the wall over the bench, round before the door and into the trough, which somebody has hewn out of one trunk. It never stops. Down there it is a bob run.

const GREY: RGB = [0.45, 0.41, 0.35], WET: RGB = [0.2, 0.165, 0.125], RINGS: RGB = [0.56, 0.45, 0.31], MOSS: RGB = [0.22, 0.3, 0.09]

// ---- the trough: along x, its head by the door, where the water comes in; at its foot it was hewn slanting, for the washing

export const TROUGH = { x0: -41, x1: -3, z: 78, rim: 29.6, water: 29.05, foot: 22.1, half: 4.65, inner: 3.1 } as const
/** Where its hollow begins and ends, and where its bottom begins to rise to the foot. */
const HOLLOW = { x0: -39.6, x1: -5, slant: -25 } as const
const BED = 24
/** The bottom of the hollow. */
const bed = (x: number): number => x < HOLLOW.slant ? BED + (TROUGH.rim - 0.02 - BED) * clamp((HOLLOW.slant - x) / (HOLLOW.slant - HOLLOW.x0)) : BED + (TROUGH.rim - BED) * rise(HOLLOW.x1 - 1.4, HOLLOW.x1, x)
/** Once over it: up one side, over the rim, through the hollow and down the other. */
function across(x: number, v: number, fine: boolean): V3 {
  const { rim, foot, half, inner, z } = TROUGH, b = bed(x), n = 18, i = v * n
  const side = i < n / 2 ? -1 : 1, k = Math.min(i, n - i), axe = fine ? 0.24 * hills(x * 0.17, side * 3 + k * 0.6, 30) + 0.13 * hills(x * 0.6, side * 3 + k * 1.1, 31) + 0.05 * hills(x * 1.5, side * 5 + k, 32) : 0
  // 0 to 4 outside, 4 to 6 the rim, 6 to 9 inside.
  // (What one bumps into is as broad as the laths that hold its planks; what one sees of the log stands behind the planks and is what is dark between them.)
  const O = fine ? [[0, foot + 0.3], [half * 0.56, foot + 0.3], [half - 0.5, foot + 0.5], [half - 0.5, foot + 4.7], [half - 0.5, rim - 0.12]] as const : [[0, foot], [half * 0.56, foot], [half + 0.16, foot + 0.1], [half + 0.16, rim - 0.9], [half, rim - 0.12]] as const
  let [w, y] = [0, 0]
  if (k <= 4) { const a = Math.min(3, Math.floor(k)), u = k - a; [w, y] = [O[a]![0] + (O[a + 1]![0] - O[a]![0]) * u, O[a]![1] + (O[a + 1]![1] - O[a]![1]) * u] }
  else if (k <= 6) { const u = (k - 4) / 2; [w, y] = [half - (fine ? 0.44 : 0.08) - (half - inner - (fine ? 0.46 : 0.1)) * u, rim + (u > 0.1 && u < 0.9 ? 0.03 : -0.04)] }
  else { const u = (k - 6) / 3; [w, y] = [inner * (1 - u ** 1.7), b + (rim - 0.14 - b) * (1 - u) ** 1.6] }
  return [x, y + axe * (k > 4 && k < 6 ? 0.35 : 1) * 0.5, z + side * (w + axe)]
}
function trough(site: Site): void {
  const { x0, x1, rim, foot, z } = TROUGH
  const along = (u: number): number => x0 + (x1 - x0) * u
  thing(site, 'trough', [0, 0, 0], 0, {
    draw(s) {
      skin(s, 58, 18, (u, v) => across(x0 + 0.95 + (x1 - x0 - 2.2) * u, v, true), { c: (_u, v, p, d) => {
        const wet = Math.abs(p[2] - z) < TROUGH.inner + 0.05 && p[1] < rim - 0.06 ? 1 : rise(rim - 2.6, rim - 0.3, p[1] + 1.6 * hills(p[0] * 0.5, 3, 33)) * 0.35
        const moss = clamp(rise(0.05, 0.5, hills(p[0] * 0.24, v * 5, 34)) * rise(foot + 5, foot + 0.6, p[1]) + (d[1] > 0.7 ? 0.35 * rise(0.2, 0.6, hills(p[0] * 0.5, p[2], 35)) : 0))
        // Behind the planks it is never dry, and no light gets there.
        const behind = Math.abs(p[2] - z) > TROUGH.half - 0.62 && p[1] < rim - 0.05 ? 0.22 : 1
        return mul(mix3(mix3(GREY, WET, wet), MOSS, moss * 0.8), (1 + 0.12 * hills(p[0] * 0.3, v * 19, 36)) * behind)
      }, stuff: ALP.beam, flip: true })
      for (const [x, k] of [[x0 + 0.95, -1], [x1 - 1.25, 1]] as const) lid(s, Array.from({ length: 19 }, (_, i) => across(x, i / 18, true)).filter((_, i) => i <= 5 || i >= 13), [k, 0, 0], WET, ALP.beam)
    },
    solid(s) {
      skin(s, 14, 18, (u, v) => across(along(u), v, false), { c: GREY, stuff: 0, flip: true })
      for (const [x, k] of [[x0, -1], [x1, 1]] as const) lid(s, Array.from({ length: 19 }, (_, i) => across(x, i / 18, false)).filter((_, i) => i <= 5 || i >= 13), [k, 0, 0], RINGS, 0)
    },
    floor: 'wood', seen: 500,
  })
  planks(site)
  // It lies on stones, or it would rot.
  site.draw((s) => { for (const [x, n] of [[-35, 1], [-22, 2], [-9, 3]] as const) for (const k of [-1, 1]) stone(s, [x + dice(n + k), foot - 0.1, z + k * 2.6], [2, 0.95, 1.3], [0.42, 0.41, 0.38], ALP.rock, n * 5 + k, 14) }, { solid: true, floor: 'stone', seen: 200 })
  site.water({ id: 'yard.trough', y: TROUGH.water, box: [HOLLOW.x0, z - 3.4, HOLLOW.x1, z + 3.4], inside: (x, pz) => x > HOLLOW.x0 + 1.2 && x < HOLLOW.x1 - 0.15 && Math.abs(pz - z) < TROUGH.inner - 0.12, flow: () => [-1.5, 0] })
}
/**
 * It leaks, as they all do, so somebody has boarded it up: four planks to a side, one on the other with a finger of dark between them, the long ones past the short ones at its corners; and laths, driven into the ground, hold them. Hewn out of one trunk and nothing else its side had been eight metres by forty of one grain, and
 * nobody saw how large it was (two art directors, 2027-01-02). Mended once: one plank is new.
 */
function planks(site: Site): void {
  const { x0, x1, rim, foot, half, z } = TROUGH, lies = [0, 0.235, 0.515, 0.745, 1].map((u) => foot + (rim - foot) * u), WOOD: RGB = [0.47, 0.45, 0.41], NEW: RGB = [0.56, 0.49, 0.38]
  // The lower one lies the nearer it is to black with the wet that gets out at the joints.
  const tone = (i: number, n: number): RGB => mul(i === 2 && n === 1 ? NEW : mix3(WET, WOOD, [0.4, 0.68, 0.94, 0.88][i]!), 1 + (i % 2 ? 0.08 : -0.08))
  const plank = (a: V3, b: V3, i: number, n: number): void => piece(site, a, b, { c: tone(i, n), end: RINGS, stuff: ALP.board, cut: ALP.cut, high: (lies[i + 1]! - lies[i]!) / 2 - 0.005 - 0.025 * dice(i * 3 + n), wide: 0.2, square: 9, rough: i < 3 ? 0.75 : 0.45, bow: i < 3 ? 0.05 : 0.02, along: n > 1 ? 4 : 22, n: 41 + i + n * 5, solid: false, seen: 500 })
  for (let i = 0; i < 4; i++) {
    const y = (lies[i]! + lies[i + 1]!) / 2
    for (const k of [-1, 1]) { const w = z + k * (half - 0.18 + 0.05 * (dice(i * 7 + k) - 0.5)), from = x0 + 0.3 * dice(i + k + 3), to = x1 - 0.35 * dice(i + k + 8); plank([from, y, w], [to, y + 0.05 * (dice(i + k) - 0.5), w], i, k) }
    // (As far in as the way along the rim goes over them.)
    for (const [x, n] of [[x0 + 0.7, 2], [x1 - 1, 3]] as const) plank([x, y, z - half + 0.42], [x, y, z + half - 0.42], i, n)
  }
  for (const k of [-1, 1]) for (const [n, x] of [-34.6, -27.2, -19.4, -12.2].entries()) piece(site, [x, foot - 1.4, z + k * (half + 0.14)], [x + 0.06 + 0.16 * dice(n + k + 5), rim - 0.85 - 0.5 * dice(n * 3 + k), z + k * (half + 0.14)], { c: [0.36, 0.33, 0.285], end: RINGS, stuff: ALP.beam, cut: ALP.cut, high: 0.36 + 0.12 * dice(n * 5 + k), wide: 0.15, square: 5, rough: 1.1, bow: 0.12, thin: 0.84, n: 61 + n + k * 4, solid: false, seen: 320 })
  // Two nails to a plank, and not one of them where the other is.
  site.draw((s) => { for (const k of [-1, 1]) for (const [n, x] of [-34.6, -27.2, -19.4, -12.2].entries()) for (let i = 0; i < 6; i++) { const d = dice(n * 7 + i * 3 + k); stone(s, [x + 0.2 + 0.26 * (d - 0.5), lies[i >> 1]! + (lies[(i >> 1) + 1]! - lies[i >> 1]!) * (0.28 + 0.44 * (i % 2) + 0.1 * (d - 0.5)), z + k * (half + 0.27)], [0.1, 0.1, 0.06], [0.16, 0.13, 0.11], ALP.iron, n + i, 6) } }, { seen: 90 })
  // Where it gets out it is green: flat in the joints, along them, most of it in the lowest.
  site.draw((s) => {
    for (let n = 0; n < 30; n++) {
      const k = n % 2 ? 1 : -1, row = dice(n * 3) < 0.66 ? 1 : 2, x = x0 + 1.5 + (x1 - x0 - 3) * ((n + 1.6 * dice(n + 20)) / 31), up = unit([0, 0.5, 0.87 * k])
      cushion(s, { o: [x, lies[row]! - 0.03, z + k * (half - 0.06)], x: [1, 0, 0], y: up, z: cross([1, 0, 0], up) }, { along: 0.3 + 1.5 * dice(n + 40) ** 2.4, across: 0.09 + 0.2 * dice(n + 50) ** 2, high: 0.1 + 0.05 * dice(n + 70), seed: n + 400, c: mul([0.34, 0.41, 0.14], 0.85 + 0.3 * dice(n + 60)) })
    }
  }, { seen: 120 })
}

// ---- the logs it comes in

/** Half a circle round here, before the door. */
const BOW = { x: -6, z: 67, r: 11 } as const
const bow = (deg: number, y: number): V3 => { const a = (deg * Math.PI) / 180; return [BOW.x + BOW.r * Math.cos(a), y, BOW.z + BOW.r * Math.sin(a)] }
/** Its floor. */
const RUN: readonly V3[] = [
  [-60, 45.9, -33], [-60, 44.1, -22], [-59.6, 42.4, -10], [-59.3, 41.1, 4], [-59, 40, 20], [-58.4, 39.1, 34], [-55.6, 38.4, 46], [-48.6, 37.9, 53.4], [-38, 37.4, 56], [-26, 36.9, 56.4], [-14, 36.4, 56], bow(-90, 36), bow(-62, 35.6), bow(-33, 35.2), bow(0, 34.75), bow(33, 34.3), bow(62, 33.9), bow(90, 33.5), [-10.4, 33.2, 78],
]
export const CHUTE: Rail = { id: 'yard.chute', kind: 'slide', points: RUN, reach: 3, speed: 0.4, wide: 0.45, floor: 'wood' }
const R = 1.62, THICK = 0.42
/** Metres along it where one log ends in the next: each lies a hand lower than the one before. */
function logs(site: Site): void {
  const l = lineOf(CHUTE), n = 11, long = l.long / n
  for (let i = 0; i < n; i++) {
    const from = i * long - (i ? 0.7 : 0), to = (i + 1) * long, m = Math.max(4, Math.round((to - from) / 1.7)), up = (u: number): number => 0.16 - 0.3 * u
    const tone = mul(GREY, 0.88 + 0.26 * dice(i + 3))
    const at = (v: number, a: number, r: number): V3 => { const d = from + (to - from) * v, f = frameAt(d), g = r > R ? 1 + 0.05 * hills(v * 9 + i * 5, a * 2.2, 41) : 1; return add(add(add(f.o, f.side, Math.sin(a) * r * g), f.up, R - Math.cos(a) * r * g), f.up, up(v) - 0.05) }
    // Its lip is a little higher than half of it.
    const most = Math.PI * 0.54
    site.draw((s) => {
      skin(s, 9, m, (u, v) => at(v, (u * 2 - 1) * most, R), { c: (_u, v, _p) => mul(mix3(tone, WET, 0.9), 1 + 0.1 * hills(v * 12, i, 42)), stuff: ALP.beam })
      skin(s, 11, m, (u, v) => at(v, (u * 2 - 1) * most, R + THICK), { c: (u, v, p, d) => mul(mix3(tone, MOSS, clamp(0.75 * rise(0.1, 0.6, hills(p[0] * 0.3 + p[2] * 0.3, u * 4, 43)) * (0.4 - 0.6 * d[1]))), 1 + 0.12 * hills(v * 9, u * 14 + i, 44)), stuff: ALP.bark, flip: true })
      for (const k of [-1, 1]) skin(s, 1, m, (u, v) => at(v, k * most, R + THICK * u), { c: mul(tone, 1.12), stuff: ALP.beam, flip: k < 0 })
      for (const v of [0, 1]) skin(s, 11, 1, (u, w) => at(v, (u * 2 - 1) * most, R + THICK * w), { c: RINGS, stuff: ALP.cut, flip: v > 0 })
    }, { floor: 'wood', seen: 420 })
    // Plain below, for whoever comes against it from outside; he himself is on its line.
    site.draw((s) => skin(s, 6, Math.ceil(m / 2), (u, v) => at(v, (u * 2 - 1) * most, R + THICK), { c: tone, stuff: 0, flip: true }), { solid: 'only', floor: 'wood', airy: true })
  }
}
interface Frame { o: V3; go: V3; side: V3; up: V3 }
function frameAt(d: number): Frame {
  const { at, go } = onLine(lineOf(CHUTE), clamp(d, 0, lineOf(CHUTE).long)), side = unit(cross(go, [0, 1, 0]))
  return { o: at, go, side, up: cross(side, go) }
}

/** What holds it up: a trunk with a fork, as it had grown. */
function fork(site: Site, d: number, lean: number, n: number): void {
  const f = frameAt(d), top = add(f.o, f.up, -THICK - 0.1), y = site.land(top[0], top[2]), foot: V3 = [top[0] + lean * f.side[0], y - 1, top[2] + lean * f.side[2]]
  const crotch = add(top, [0, 1, 0], -1.5)
  site.draw((s) => {
    cord(s, ([foot, mix3(foot, crotch, 0.35), mix3(foot, crotch, 0.72), crotch] as V3[]).map((p, i) => add(p, [0.3 * (dice(n + i) - 0.5), 0, 0.3 * (dice(n + i + 9) - 0.5)], i && i < 3 ? 1 : 0)), (u) => 0.78 - 0.2 * u + 0.35 * (1 - u) ** 6, mul(GREY, 0.95), ALP.beam, 9)
    for (const k of [-1, 1]) cord(s, [add(crotch, [0, 1, 0], -0.5), add(add(crotch, f.side, k * 1.35), [0, 1, 0], 0.9), add(add(crotch, f.side, k * 2.25), [0, 1, 0], 2.6), add(add(crotch, f.side, k * 2.42), [0, 1, 0], 3.5)], (u) => 0.52 - 0.16 * u, GREY, ALP.beam, 8)
    stone(s, [foot[0] + 0.9, y + 0.2, foot[2] + 0.3], [0.9, 0.6, 0.8], [0.45, 0.44, 0.4], ALP.rock, n, 9)
    stone(s, [foot[0] - 0.7, y + 0.1, foot[2] - 0.7], [0.8, 0.55, 0.7], [0.4, 0.4, 0.38], ALP.rock, n + 1, 9)
  }, { floor: 'wood', seen: 420 })
  site.draw((s) => plain(s, foot, crotch, 0.5, 0.5, [1, 0, 0]), { solid: 'only', floor: 'wood', airy: true })
}
const BEAM = { c: GREY, end: RINGS, stuff: ALP.beam, cut: ALP.cut } as const
/** Along the wall it lies on beams that somebody has let into it. */
function bracket(site: Site, x: number, d: number, n: number): void {
  const y = frameAt(d).o[1] - THICK - 0.75, z = frameAt(d).o[2]
  piece(site, [x, y, 46.5], [x, y, z + 2.9], { ...BEAM, high: 0.62, wide: 0.58, n, solid: false })
  piece(site, [x, y - 5, 46.5], [x, y - 0.3, z - 0.3], { ...BEAM, high: 0.42, wide: 0.42, n: n + 1, solid: false })
}

// ---- the board, the post with the bell, and the ladder at the foot

/** From the stones before the door up to the rim: one gets up there without being asked. */
export const BOARD: readonly [V3, V3] = [[6.6, 22.15, 61.8], [-10.4, 30.1, 74.4]]
export const LADDER: readonly [V3, V3] = [[-41.2, 29.55, 78], [-60.5, 21.6, 79.4]]
/** Where the lantern hangs from the arm of the post, over the rim: low enough for his helmet. */
export const HOOK: V3 = [-11.2, 36.1, 73.6]
function boards(site: Site): void {
  const [a, b] = BOARD, f = 0.2
  // Two of them side by side, and one has slipped a little.
  const aside = unit(cross([0, 1, 0], sub(b, a)))
  for (const k of [-1, 1]) { const [o, e] = [a, b].map((p) => add(add(p, aside, k * 1.02), unit(sub(b, a)), k * 0.35)) as [V3, V3]; piece(site, [o[0], o[1] - f, o[2]], [e[0], e[1] - f, e[2]], { c: [0.5, 0.44, 0.35], end: RINGS, stuff: ALP.board, cut: ALP.cut, high: 0.2, wide: 0.99, square: 9, bow: 0.05, rough: 0.3, n: 21 + k * 3, floor: 'wood' }) }
  site.way({ id: 'board', points: [add(a, sub(a, b), 0.12), a, mix3(a, b, 0.5), b, [b[0] - 0.4, TROUGH.rim, 74.15] as V3].map((p, i): V3 => (i ? p : [p[0], 22.2, p[2]])), pull: 3.6 })
  // Along the rim, all the way round: a hand wide.
  const mid = (TROUGH.half + TROUGH.inner) / 2, [w0, e0] = [(TROUGH.x0 + HOLLOW.x0) / 2, (TROUGH.x1 + HOLLOW.x1) / 2], [n0, s0] = [TROUGH.z - mid, TROUGH.z + mid]
  site.way({ id: 'rim', pull: 1.5, loop: true, points: ([[-12, n0], [-24, n0], [w0 + 2, n0], [w0, n0 + 1.6], [w0, s0 - 1.6], [w0 + 2, s0], [-24, s0], [e0 - 2, s0], [e0, s0 - 1.6], [e0, n0 + 1.6], [e0 - 2, n0]] as const).map(([px, pz]): V3 => [px, TROUGH.rim, pz]) })
  // The other one has rungs nailed across it: it is for the hens.
  const [p, q] = LADDER, go = unit(sub(q, p))
  piece(site, [q[0], q[1] - f, q[2]], [p[0], p[1] - f, p[2]], { c: [0.42, 0.37, 0.3], end: RINGS, stuff: ALP.board, cut: ALP.cut, high: 0.2, wide: 1.75, square: 9, bow: 0.05, rough: 0.3, n: 22, floor: 'wood' })
  for (let i = 1; i < 12; i++) { const m = add(p, go, 1.72 * i + 0.3 * (dice(i) - 0.5)); piece(site, [m[0], m[1] + 0.04, m[2] - 1.6], [m[0] + 0.1 * (dice(i + 5) - 0.5), m[1] + 0.04, m[2] + 1.6], { c: [0.5, 0.42, 0.31], end: RINGS, stuff: ALP.board, cut: ALP.cut, high: 0.07, wide: 0.19, square: 9, n: 23 + (i % 3), solid: false, seen: 120 }) }
  site.way({ id: 'ladder', points: [p, mix3(p, q, 0.5), q, add(q, go, 3)].map((v, i): V3 => (i === 3 ? [v[0], q[1], v[2]] : v)), pull: 3 })
}
function post(site: Site): void {
  const { z } = TROUGH, x = -4.7, y = 32.1
  for (const k of [-1, 1]) piece(site, [x, 21.4, z + k * 5.5], [x + 0.1 * k, k < 0 ? 38.6 : 34.6, z + k * 5.42], { ...BEAM, high: 0.72, wide: 0.7, thin: 0.86, n: 31 + k, rough: 0.6, solid: true })
  piece(site, [x + 0.05, y, z - 6.6], [x - 0.05, y, z + 6.7], { ...BEAM, high: 0.5, wide: 0.5, n: 33, solid: false })
  // An arm, with a strut under it, and there hangs a lantern (lamp.ts): the first bell is in the cellar door (doorbell.ts).
  piece(site, [x + 1.3, 37.2, z - 5.05], [HOOK[0] - 1.1, 37.05, HOOK[2] + 0.08], { ...BEAM, high: 0.4, wide: 0.42, n: 34, solid: false })
  piece(site, [x - 0.3, 33.9, z - 5.3], [x - 3.2, 36.75, z - 4.75], { ...BEAM, high: 0.26, wide: 0.26, n: 35, solid: false })
  site.draw((s) => cord(s, Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return [HOOK[0] + 0.08 * Math.sin(a * 2), HOOK[1] + 0.42 + Math.cos(a) * 0.86, HOOK[2] + Math.sin(a) * 0.5] as V3 }), 0.11, [0.24, 0.15, 0.09], ALP.wool, 6), { seen: 200 })
}

// ---- what moves

export interface WaterMe { /** The last splash: where along the trough, when, how hard. */ x: number; tick: number; hard: number; was: boolean; in: number }
const FALL = 3.75
let laid: { d: number; f: Frame }[] | null = null
/** Where the water lies in the logs, every metre and a half of it: worked out once. */
const beds = (long: number): { d: number; f: Frame }[] => laid ??= Array.from({ length: 111 }, (_, i) => { const d = (long * i) / 110; return { d, f: frameAt(d) } })
const water: Actor<WaterMe> = {
  id: 'yard.water', at: [-14, 30, 72], wakes: 150, seen: 260,
  begin: () => ({ x: -20, tick: -9999, hard: 0, was: false, in: 0 }),
  step(me, s) {
    const { at } = s.ride, rides = s.rail?.id === CHUTE.id
    if (rides && s.tick % 9 === 0) say(s, 'wash', 1, at, 0.5)
    const wet = at[1] < TROUGH.water + 0.2 && at[1] > BED - 1 && Math.abs(at[2] - TROUGH.z) < TROUGH.inner && at[0] > HOLLOW.x0 && at[0] < HOLLOW.x1
    if (wet && !me.was) {
      Object.assign(me, { x: at[0], tick: s.tick, hard: clamp(Math.abs(s.ride.kind === 'wheel' ? s.ride.vy : 4) / 7 + 0.4) })
      say(s, 'splash', 3, at, me.hard)
    }
    me.was = wet
    // Whoever pushes on at its wall is shot up out of it (ride/water.ts), and comes down nine metres below: he is wet through, and it does him no harm.
    if (wet) me.in = s.tick
    else if (s.ride.kind === 'wheel' && s.ride.air && s.tick - me.in < 150 && me.in) s.ride.soft = true
  },
  draw(me, sink, s, shot) {
    const l = lineOf(CHUTE), t = s.tick / 60, near = (p: V3): number => Math.hypot(...sub(p, shot.at))
    // In the logs: a finger of it, that runs. Light and dark bits of it go down with it.
    const bed_ = beds(l.long), near_ = shot.at
    let last: [V3, V3] | null = null
    for (const { d, f } of bed_) {
      // Far off nobody sees it run, and it is one strip.
      const run = Math.abs(f.o[0] - near_[0]) + Math.abs(f.o[2] - near_[2]) < 90 ? 1 : 0, w = 0.98 + 0.08 * run * Math.sin(d * 1.7 - t * 9), up = 0.3 + run * (0.035 * Math.sin(d * 2.6 - t * 13) + 0.03 * Math.sin(d * 0.9 - t * 7)), k = 1 + 0.35 * run * Math.sin(d * 1.9 - t * 11) * Math.sin(d * 0.63 - t * 6)
      const [x, y, z] = [f.o[0] + f.up[0] * up, f.o[1] + f.up[1] * up, f.o[2] + f.up[2] * up], now: [V3, V3] = [[x - f.side[0] * w, y - f.side[1] * w, z - f.side[2] * w], [x + f.side[0] * w, y + f.side[1] * w, z + f.side[2] * w]]
      if (last) sink.quad(last[0], last[1], now[1], now[0], f.up, [0.34 * k, 0.5 * k, 0.52 * k], ALP.dew)
      last = now
    }
    // Out of the last one, in a bow, into the trough: four strands of it that turn about one another.
    const end = frameAt(l.long), v0 = 3.4
    for (let k = 0; k < 4; k++) {
      const line = Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.sqrt((2 * FALL) / 14.5), turn = k * 1.57 + a * 5 + t * 3, w = 0.55 * (1 - a * 0.6); return add(add(add(end.o, end.go, v0 * a - 0.2), end.side, Math.cos(turn) * w), [0, 1, 0], 0.32 - 7.25 * a * a + Math.sin(turn) * 0.14) })
      cord(sink, line, (u) => 0.26 - 0.08 * u + 0.05 * Math.sin(u * 14 - t * 21 + k), [0.6, 0.72, 0.74], ALP.dew, 6)
    }
    const hits: V3 = [end.o[0] + end.go[0] * 2.45, TROUGH.water, end.o[2]]
    if (near(hits) < 90) for (let i = 0; i < 9; i++) {
      const u = (t * (1.3 + dice(i) * 0.5) + dice(i + 3)) % 1, a = dice(i + Math.floor(t * 1.3 + dice(i + 3)) * 7) * 6.28
      soft({ at: [hits[0] + Math.cos(a) * u * 1.3, hits[1] + 0.1 + 1.3 * u * (1 - u) * 2, hits[2] + Math.sin(a) * u * 1.3], size: 0.3 + 0.4 * u, tint: [0.95, 0.98, 1], thick: 0.85 * (1 - u), odd: dice(i + 8), kind: 'water' })
    }
    // In the morning it steams.
    if (near(hits) < 130) for (let i = 0; i < 16; i++) {
      const life = 5 + 3 * dice(i + 20), u = (t / life + dice(i + 30)) % 1, n = Math.floor(t / life + dice(i + 30)), x = HOLLOW.x0 + 4 + (HOLLOW.x1 - HOLLOW.x0 - 6) * dice(i * 3 + n * 11)
      soft({ at: [x - u * 2.4 + Math.sin(t * 0.5 + i) * 0.5, TROUGH.water + 0.4 + u * 6.5, TROUGH.z + (dice(i + n) - 0.5) * 4 - u * 2], size: 1.1 + 2.6 * u, tint: [1, 0.97, 0.93], thick: 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 1.2, odd: dice(i + 40) })
    }
    // Where he has come down it goes up on both sides.
    const age = (s.tick - me.tick) / 60
    if (age < 1.1) for (let i = 0; i < 34; i++) {
      const a = dice(i) * 6.28, v = (3 + 6 * dice(i + 5)) * me.hard, y = TROUGH.water + 0.3 + v * 0.95 * age - 7.25 * age * age
      if (y > TROUGH.water - 0.2) soft({ at: [me.x + Math.cos(a) * v * 0.42 * age * 1.6, y, TROUGH.z + Math.sin(a) * v * 0.5 * age], size: 0.35 + 0.55 * dice(i + 9) + age * 0.5, tint: [0.96, 0.98, 1], thick: 1 - age * 0.75, odd: dice(i + 60), kind: 'water' })
    }
  },
}
/** A leaf that has come down with the water. It sails to the foot, turns there, and somebody else's comes. */
const leaf: Actor<{ t: number; x: number; z: number; a: number; by: number }> = {
  id: 'yard.leaf', at: [-20, 29, 78], wakes: 120, seen: 160,
  begin: () => ({ t: 300, x: -16, z: 0.6, a: 1, by: 0 }),
  step(me, s) {
    me.t++
    const from = s.ride.at, dx = me.x - from[0], dz = TROUGH.z + me.z - from[2], d = Math.hypot(dx, dz)
    // He is a wave to it.
    if (d < 3 && Math.abs(from[1] - TROUGH.water) < 3) { me.x += (dx / d) * 0.06; me.z += (dz / d) * 0.05; me.by = 0.05 }
    me.x -= 0.011 + 0.004 * Math.sin(me.t / 90)
    me.z += 0.004 * Math.sin(me.t / 130 + 1) - me.z * 0.0006
    me.z = clamp(me.z, -2, 2)
    me.a += 0.003 + me.by
    me.by *= 0.97
    if (me.x < -35.5) Object.assign(me, { x: -13.5, z: 0.9, t: 0 })
  },
  draw(me, sink) {
    const up = rise(0, 40, me.t), c = Math.cos(me.a), n = Math.sin(me.a), at = (x: number, z: number): V3 => [me.x + x * c - z * n, TROUGH.water + 0.07 + (0.13 * (x * x) + 0.2 * Math.abs(z)) * 0.6 + 0.03 * Math.sin(me.t / 17 + x) + (1 - up) * 3.4, TROUGH.z + me.z + x * n + z * c]
    for (const k of [-1, 1]) for (const flip of [false, true]) skin(sink, 8, 3, (u, v) => { const x = (u - 0.5) * 3, w = Math.sin(Math.PI * clamp(u * 0.96 + 0.02)) ** 0.75 * 0.95; return at(x, k * w * v * (1 + 0.1 * Math.sin(u * 22))) }, { c: (_u, v) => mix3([0.62, 0.42, 0.07], [0.42, 0.46, 0.09], v), stuff: ALP.leaf, flip: flip !== k < 0 })
    cord(sink, [at(1.45, 0), at(1.9, 0.1), at(2.4, 0.4)], 0.05, [0.4, 0.3, 0.1], ALP.stalk, 4)
  },
}
/** The sun in the water of the trough, thrown on the wall: it never holds still. */
const dances: Actor<{ on: true }> = {
  id: 'yard.dances', at: [-24, 34, 49], wakes: 110, seen: 150,
  begin: () => ({ on: true }),
  step() {},
  draw(_me, _sink, s: State) {
    const t = s.tick / 60, much = 1 - (s.night ?? 0)
    if (much < 0.05) return
    for (let i = 0; i < 46; i++) {
      const u = dice(i), v = dice(i + 50), w = t * (0.5 + 0.4 * dice(i + 9)), x = -40 + 30 * u + 0.7 * Math.sin(w * 1.7 + i), y = 25.5 + 8.5 * v + 0.45 * Math.sin(w * 2.3 + i * 2), a = 0.5 * Math.sin(w + i * 1.3) + (i % 2 ? 0.55 : -0.5), long = 0.9 + 0.8 * dice(i + 4) + 0.4 * Math.sin(w * 2 + i)
      const lit = Math.max(0, Math.sin(w * 1.9 + i * 0.7)) * (1 - Math.abs(u - 0.5)) * much
      if (lit > 0.05) soft({ at: [x, y, 49.1], size: 0.2, tint: [1, 0.9, 0.66], thick: 0.5 * lit, odd: 0, way: [Math.cos(a) * long, Math.sin(a) * long, 0] })
    }
  },
}

export function* comes(site: Site): Generator<void, void, void> {
  trough(site)
  yield
  logs(site)
  yield
  for (const [d, lean, n] of [[19, 0.4, 1], [36, -0.5, 2], [55, 0.6, 3], [76, 1.2, 4], [141, 0.9, 6], [157, 0.9, 7]] as const) fork(site, d, lean, n)
  yield
  for (const x of [-40, -27.5, -15, -5]) bracket(site, x, nearest(x), Math.abs(Math.round(x)))
  boards(site)
  post(site)
  site.rail(CHUTE)
  site.actor(water)
  site.actor(leaf)
  site.actor(dances)
}
/** Where along the logs it is over this point of the wall. */
function nearest(x: number): number {
  const l = lineOf(CHUTE)
  let best = 0
  for (let d = 80; d < 130; d += 0.5) if (Math.abs(onLine(l, d).at[0] - x) < Math.abs(onLine(l, best).at[0] - x)) best = d
  return best
}
