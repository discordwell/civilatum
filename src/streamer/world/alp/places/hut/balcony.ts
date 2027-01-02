import { add, clamp, dice, mix3, mul, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { hills, rise } from '../../../land/noise'
import { mouths } from '../../../isle/mouth'
import { say } from '../../../ride/moments'
import { DT } from '../../../ride/tuning'
import type { Prop, Rail, Site } from '../../../types'
import { hung as lantern } from '../../hung'
import { ALP } from '../../stuff'
import { cord, flowing } from '../yard/form'
import { rope } from './hoist'
import { BALCONY, LEANS, lineAt, LANES, roofAt, WALL } from './plan'
import { bead, between, cap, DRY, each, GREY, hewn, HONEY, once, paler, place, pole, SILVER, skin, stone, twelve } from './timber'

// The balcony along the southern gable: boards with hearts sawn into them, through which the morning throws hearts onto the floor; on its rail the geraniums, red, a wood of them for whoever is as small as he is; and from its western post a line with the wash over to the apple tree.

const { y: Y, front, x: W, rail: TOP } = BALCONY, BACK = WALL.z + 0.3
/** The outline of a heart, one across: how far it reaches from its middle, by the angle from the right, going up. */
const heart = (a: number): readonly [number, number] => {
  // The usual one of sines, looked up by its angle: it is not round, but every ray from its middle meets it once.
  const t = Math.PI / 2 - a, s = Math.sin(t)
  return [0.5 * s * s * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 32 + 0.06]
}
/** A board that stands, with a heart in it: `f` in the middle of the heart, x to the right, y up, z to whoever stands before it. */
function hearted(s: Sink, f: Frame, w: number, up: number, down: number, c: RGB, seed: number, N = 30): void {
  const t = 0.17, k = 1.75 + 0.1 * dice(seed)
  const inner = Array.from({ length: N }, (_, i) => heart((i / N) * Math.PI * 2)).map(([x, y]) => [x * k, y * k] as const)
  // From the middle through each point of the heart out to the edge of the board.
  const outer = inner.map(([x, y]) => { const r = Math.min(w / Math.max(1e-6, Math.abs(x)), (y > 0 ? up : down) / Math.max(1e-6, Math.abs(y))); return [x * r, y * r] as const })
  // Its corners have to be corners.
  for (const [cx, cy] of [[w, up], [-w, up], [-w, -down], [w, -down]] as const) { let [best, at] = [Infinity, 0]; outer.forEach(([x, y], i) => { const d = Math.hypot(x - cx, y - cy); if (d < best) [best, at] = [d, i] }); outer[at] = [cx, cy] }
  const ring = (pts: readonly (readonly [number, number])[], z: number): V3[] => pts.map(([x, y]) => place(f, [x, y, z]))
  const [fi, fo, bi, bo] = [ring(inner, t), ring(outer, t), ring(inner, -t), ring(outer, -t)], back = mul(f.z, -1), edge = paler(mix3(c, HONEY, 0.35), 1.05)
  // Not as four corners: those would be taken for a board of their own, and the grain ran round the heart like rays.
  const face = (a: V3, b: V3, d: V3, e: V3, n: V3, tint: RGB, stuff: number): void => { s.room(6); for (const p of [a, b, d, d, e, a]) s.corner(p[0], p[1], p[2], n[0], n[1], n[2], tint, stuff) }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, [ax, ay] = inner[i]!, [bx, by] = inner[j]!, n = unit(add(mul(f.x, -(by - ay)), mul(f.y, bx - ax)))
    face(fi[i]!, fo[i]!, fo[j]!, fi[j]!, f.z, c, ALP.board)
    face(bi[j]!, bo[j]!, bo[i]!, bi[i]!, back, c, ALP.board)
    face(fi[j]!, bi[j]!, bi[i]!, fi[i]!, n, edge, ALP.cut)
    face(fo[i]!, bo[i]!, bo[j]!, fo[j]!, unit(sub(fo[i]!, f.o)), edge, ALP.board)
  }
}
function* boards(site: Site): Generator<void, void, void> {
  // The floor: long boards on beams that come out of the wall.
  once(site, 'floor', [0, Y, 52.5], 0, 0, (s) => {
    for (let r = 0; r < 3; r++) for (let i = 0, x = -W - 0.6; x < W; i++) { const l = Math.min(W + 0.6 - x, 24 + 14 * dice(r * 5 + i)); hewn(s, turned([x + l / 2, Y - 0.2 + 0.02 * dice(i + r), BACK + 1.52 + r * 2.98], 0), { half: [l / 2 - 0.04, 0.2, 1.44], c: each(mix3(SILVER, [0.5, 0.4, 0.3], 0.55), r * 7 + i, 0.12), seed: r * 9 + i + 5, stuff: ALP.board, e: 0.06, rough: 0.03, every: 4 }); x += l }
    // Round the corner to the wood.
    for (let i = 0; i < 3; i++) hewn(s, turned([-45.7, Y - 0.18, 48.3 + i * 2.98], 0), { half: [4.7 + 0.12 * i, 0.2, 1.44], c: each(SILVER, i + 40), seed: i + 41, stuff: ALP.board, e: 0.06 })
    // The rails above and below, and the board on top, worn round by elbows.
    for (const [y, h, d, z] of [[Y + 1.7, 0.5, 0.42, front], [TOP - 1.35, 0.5, 0.42, front], [TOP - 0.2, 0.2, 1.02, front]] as const) for (const [a, b] of [[-W - 0.6, -21], [-21, 1], [1, 21], [21, W + 0.6]] as const) hewn(s, turned([(a + b) / 2, y, z], 0), { half: [(b - a) / 2, h, d], c: each(h < 0.3 ? [0.58, 0.49, 0.36] : [0.43, 0.3, 0.175], a + y, 0.1), seed: a + y, e: h < 0.3 ? 0.09 : 0.12, rough: 0.03 })
  }, { seen: 800 })
  yield
  once(site, 'beams', [0, Y - 1.8, 50], -Math.PI / 2, 0, (s) => {
    for (let i = 0; i < 7; i++) { const x = -39 + i * 13; for (let k = 0; k < 2; k++) hewn(s, { o: [x, Y - 1.75 - k * 2.4, (46 + [front + 1, 53.4][k]!) / 2], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] }, { half: [([front + 1, 53.4][k]! - 46) / 2, 1.3, 1.15], c: each([0.4, 0.28, 0.165], i + k * 9), seed: i + k * 9, e: 0.26, every: 4 }) }
    for (const x of [W, -W]) for (const [y, h, d] of [[Y + 1.7, 0.5, 0.42], [TOP - 1.35, 0.5, 0.42], [TOP - 0.2, 0.2, 1.02]] as const) if (x > 0) hewn(s, { o: [x, y, front - 1.4], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] }, { half: [1.2, h, d], c: each([0.43, 0.3, 0.175], x + y), seed: x + y, e: 0.1 })
  }, { seen: 800 })
  yield
  // The hearts.
  const all: { f: Frame; seed: number }[] = [], step = 3.36, N = Math.floor((2 * W) / step)
  for (let i = 0; i < N; i++) all.push({ f: turned([-W + (i + 0.5) * ((2 * W) / N), Y + 5.6, front + 0.05], 0, 0, 0.01 * (dice(i) - 0.5)), seed: i })
  // The gate to the east stands open: it is hooked back beside the corner of the house.
  for (let i = 0; i < 2; i++) all.push({ f: turned([W + 2.2 + i * 3.3, Y + 5.6, BACK - 0.1 - i * 0.7], -0.21), seed: i + 50 })
  // Round the corner to the wood it is lower, and somebody has saved himself the hearts but for one.

  const tint = (n: number): RGB => each(mix3([0.5, 0.355, 0.21], SILVER, 0.14 * dice(n + 3)), n, 0.14)
  for (let from = 0; from < all.length; from += 7) {
    const some = all.slice(from, from + 7)
    once(site, 'hearts', some[0]!.f.o, 0, Math.PI / 2, (s) => some.forEach(({ f, seed }) => hearted(s, f, 1.55, 6.6 + 0.1 * dice(seed), 3.7 + 0.1 * dice(seed + 1), tint(seed), seed)), { seen: 800, plain: 120, far: (s) => some.forEach(({ f, seed }) => hearted(s, f, 1.55, 6.6, 3.7, tint(seed), seed, 12)) })
    yield
  }
  once(site, 'corner', [-46, Y + 4, 52], 0, Math.PI / 2, (s) => {
    for (let i = 0; i < 6; i++) { const west = i > 2, o: V3 = west ? [-50.25, Y + 4.1, 48.9 + (i - 3) * 2.75] : [-42.9 - i * 2.75, Y + 4.1, 55.55], f = turned(o, west ? -Math.PI / 2 : 0, 0, 0.012 * (dice(i) - 0.5)); hewn(s, { o: f.o, x: f.y, y: [-f.x[0], -f.x[1], -f.x[2]], z: f.z }, { half: [5.1 + 0.15 * dice(i + 3), 1.27, 0.17], c: each(mix3([0.42, 0.33, 0.25], SILVER, 0.5), i + 70), seed: i + 70, stuff: ALP.board, e: 0.05, ragged: 0.14 }) }
  }, { seen: 600 })
  site.draw((s) => {
    hewn(s, turned([-46, Y + 8.4, 55.2], 0), { half: [4.7, 0.45, 0.3], c: GREY, seed: 71, e: 0.1 })
    hewn(s, turned([-49.9, Y + 8.4, 51.6], Math.PI / 2), { half: [4.3, 0.45, 0.3], c: GREY, seed: 72, e: 0.1 })
    hewn(s, turned([-50, Y + 3.6, 55.3], 0, 0, Math.PI / 2), { half: [6.4, 0.6, 0.6], c: GREY, seed: 73, e: 0.15 })
    // Two stout beams carry it, and one leans on the wall.
    for (const z of [49, 54]) hewn(s, turned([-45.4, Y - 1.1, z], 0), { half: [5, 0.65, 0.6], c: GREY, seed: z, e: 0.16 })
  }, { seen: 600 })
  once(site, 'stand', [0, 60, front], 0, Math.PI / 2, (s) => {
    for (const x of [W, 21, -21, -W]) { const top = Math.abs(x) > 30 ? roofAt(x) - 8.7 : TOP - 0.42, low = Y - 2.6; hewn(s, turned([x, (top + low) / 2, Math.abs(x) > 30 ? front - 0.95 : front], 0, 0, Math.PI / 2), { half: [(top - low) / 2, 0.75, Math.abs(x) > 30 ? 0.75 : 0.5], c: each(DRY, x), seed: x, e: 0.22, every: 3 }) }
  }, { seen: 800, floor: 'wood', solid: true })
  yield
  // To roll on, and to bump into.
  site.draw((s) => {
    s.quad([-W - 0.6, Y, BACK], [W + 0.4, Y, BACK], [W + 0.4, Y, front], [-W - 0.6, Y, front], [0, 1, 0], GREY, ALP.board)
    s.quad([-50.4, Y, 46.8], [-W - 0.6, Y, 46.8], [-W - 0.6, Y, 55.8], [-50.4, Y, 55.8], [0, 1, 0], GREY, ALP.board)
    // The rail of the corner.
    for (const [x0, z0, x1, z1, n] of [[-50.2, 55.3, -W, 55.3, [0, 0, -1]], [-50.2, 55.8, -W, 55.8, [0, 0, 1]], [-50, 47.2, -50, 55.8, [1, 0, 0]], [-50.5, 47.2, -50.5, 55.8, [-1, 0, 0]]] as const) s.quad([x0, Y - 1, z0], [x1, Y - 1, z1], [x1, Y + 9.4, z1], [x0, Y + 9.4, z0], n as unknown as V3, GREY, ALP.board)
    s.quad([-50, Y - 0.6, 46.8], [W, Y - 0.6, 46.8], [W, Y - 0.6, front], [-50, Y - 0.6, front], [0, -1, 0], GREY, ALP.board)
    const thick = 0.45
    for (const [z, k] of [[front - thick, -1], [front + thick, 1]] as const) s.quad([-W - 0.4, Y - 1, z], [W + 0.4, Y - 1, z], [W + 0.4, TOP - 0.4, z], [-W - 0.4, TOP - 0.4, z], [0, 0, k], GREY, ALP.board)
    for (const k of [1, -1]) s.quad([W - k * thick, Y - 1, front - 2.4], [W - k * thick, Y - 1, front], [W - k * thick, TOP - 0.4, front], [W - k * thick, TOP - 0.4, front - 2.4], [-k, 0, 0], GREY, ALP.board)
    s.quad([-W - 0.6, TOP, front - 1.02], [W + 0.6, TOP, front - 1.02], [W + 0.6, TOP, front + 1.02], [-W - 0.6, TOP, front + 1.02], [0, 1, 0], GREY, ALP.board)
  }, { solid: 'only', floor: 'wood' })
}
/** Somebody has leant a long plank there to dry. */
function leaning(site: Site): void {
  const [a, b] = LEANS, onto: readonly [V3, V3] = [[b[0] + 1.8, TOP + 0.26, b[2] + 0.2], [-13, TOP + 0.12, front - 0.1]]
  for (const [i, [p, q]] of [[a, b] as const, onto].entries()) {
    const { f, half, yaw, roll } = between(p, q), g: Frame = { ...f, o: add(f.o, f.y, -0.2) }, w = i ? 1.45 : 2.1
    for (const k of i ? [0] : [1, -1]) once(site, 'leans', g.o, yaw, roll, (s) => hewn(s, { ...g, o: place(g, [0.5 * k, 0, k * 1.06]) }, { half: [half + 0.6, 0.2, i ? w : 1.02], c: i ? SILVER : each([0.6, 0.52, 0.41], k + 4), seed: 77 + i + k, stuff: ALP.board, e: 0.06, bow: i ? 0 : -0.2, every: 3, ragged: 0.25 }), { seen: 500 })
    site.draw((s) => s.quad(place(f, [-half - 0.5, 0, -w]), place(f, [half + 0.5, 0, -w]), place(f, [half + 0.5, 0, w]), place(f, [-half - 0.5, 0, w]), f.y, GREY, ALP.board), { solid: 'only', floor: 'wood', airy: true })
  }
  // They lie on a pole from the rail to a peg in the wall.
  site.draw((s) => pole(s, turned([b[0] - 1.2, TOP - 0.44, 53], Math.PI / 2, 0, 0.012), { half: 5, r: [0.42, 0.34], c: GREY, seed: 6, sides: 8, crook: 0.12, stuff: ALP.bark }), { seen: 400 })
  site.way({ id: 'hut.leans', pull: 3.6, points: [add(a, sub(a, b), 0.03), a, b, ...onto, [-15, TOP + 0.02, front]] })
  // Along the top of the rail he goes as on any narrow way.
  site.way({ id: 'hut.rail', pull: 2.1, points: [[W - 1.4, TOP + 0.02, front], [21, TOP + 0.02, front], [-12, TOP + 0.02, front], [-21, TOP + 0.02, front], [-W + 0.4, TOP + 0.02, front]] })
  site.way({ id: 'hut.balcony', pull: 5.4, points: [[LANES.out, Y + 0.1, 44], [LANES.out + 0.5, Y + 0.05, 48.2], [-44, Y + 0.02, 50.4], [-38, Y + 0.02, 52.2], [-22, Y + 0.02, 53.7], [-4, Y + 0.02, 54], [10, Y + 0.02, 52.4], [20, Y + 0.02, 51], [33, Y + 0.02, 50.6]] })
  // Out of the wood and round the corner.
  mouths(site, 'hut.corner.mouth', [{ at: [-41.6, Y, 51.4], yaw: 0, seen: [-46, Y, 50.6], deep: 9, run: 1.5, most: 4.4 }], (s) => s.ride.at[0] < -42 && s.input.lean >= -0.1)
  // At its eastern end he comes round onto it.
  mouths(site, 'hut.leans.mouth', [{ at: add(a, [0.6, 0, 0]), yaw: Math.PI, seen: [a[0] - 3, Y, a[2]], deep: 19, run: 2.5, most: 3.8 }], (s) => s.input.lean > 0.1 || Math.cos(s.ride.yaw) < 0.8)
}

// ---- the geraniums

const RED: RGB = [0.74, 0.075, 0.06], GREEN: RGB = [0.23, 0.4, 0.12]
/** A leaf: round, with a scalloped edge and a dark ring, on its stalk's end; it looks along the y of its frame. */
function round(s: Sink, f: Frame, r: number, seed: number, n = 11): void {
  const c = each(GREEN, seed, 0.2), at = (k: number, i: number, h: number): V3 => { const a = 0.35 + (i / n) * (Math.PI * 2 - 0.5), q = k * r * (k > 0.9 ? (i % 2 ? 1.04 : 0.93) : 1); return place(f, [Math.cos(a) * q, h * r + 0.1 * r * Math.sin(a * 3 + seed) * k, Math.sin(a) * q]) }
  const rows = [[0.05, 0], [0.5, 0.05], [0.72, 0.13], [1, 0.14]].map(([k, h]) => Array.from({ length: n + 1 }, (_, i) => at(k!, i, h!)))
  skin(s, rows, (i) => (i === 1 ? paler(mix3(c, [0.24, 0.16, 0.06], 0.45), 0.7) : i === 2 ? paler(c, 1.16) : c), ALP.leaf, false)
}
/** How near one is to it: 0 before one's nose, 1 across the balcony, 2 from the yard. */
type Near = 0 | 1 | 2
/** A petal, by how far out from the middle of its star: half of how wide it is there, and how far it stands up. */
const PETAL = [[0.05, 0.05, 0.02], [0.5, 0.42, 0.2], [0.84, 0.43, 0.2], [1.04, 0.2, 0.06]] as const
/** A head of flowers: a ball of little stars with five petals, so close that they lie over one another. */
function umbel(s: Sink, o: V3, r: number, seed: number, near: Near): void {
  // From the yard it is a ball that is not quite one, light above and dark below.
  if (near === 2) return stone(s, turned([o[0], o[1] + r * 0.12, o[2]], seed), [r * 1.02, r * 0.86, r * 1.02], (i, j) => each(paler(RED, 0.75 + 0.5 * dice(seed + i * 7 + j * 3)), i * 9 + j + seed, 0.2), seed, { stuff: ALP.petal, fine: 7, flat: 0 })
  // What one sees between them is more of them, in their own shade.
  stone(s, turned(o, seed), [r * 0.72, r * 0.66, r * 0.72], paler(RED, 0.5), seed, { stuff: ALP.petal, fine: 7, flat: 0 })
  const n = near ? 15 : 21
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) * (1.5 / n), a = i * 2.39996 + seed, q = Math.sqrt(Math.max(0, 1 - y * y)), out = unit([Math.cos(a) * q + 0.3 * (dice(seed + i * 3) - 0.5), y, Math.sin(a) * q + 0.3 * (dice(seed + i * 5) - 0.5)]), c = each(RED, seed * 7 + i, 0.2), p = add(o, [Math.cos(a) * q, y, Math.sin(a) * q], r * (0.8 + 0.14 * dice(seed + i)))
    const x = unit(Math.abs(out[1]) > 0.9 ? [1, 0, 0] : [-out[2], 0, out[0]]), z: V3 = [out[1] * x[2] - out[2] * x[1], out[2] * x[0] - out[0] * x[2], out[0] * x[1] - out[1] * x[0]], k = r * (near ? 0.58 : 0.5)
    const at = (b: number, l: number, w: number, h: number): V3 => add(add(add(p, x, (Math.cos(b) * l - Math.sin(b) * w) * k), z, (Math.sin(b) * l + Math.cos(b) * w) * k), out, h * k)
    for (let j = 0; j < 5; j++) {
      const b = (j / 5) * Math.PI * 2 + i, tint = paler(c, [1, 1.1, 0.94, 1.06, 0.98][j]!), n1 = unit(add(out, sub(at(b, 1, 0, 0), p), 0.35 / k))
      if (near) { s.quad(at(b, 0.06, 0, 0), at(b, 0.66, -0.46, 0.14), at(b, 1.04, 0, 0.03), at(b, 0.66, 0.46, 0.14), n1, tint, ALP.petal); continue }
      for (let m = 1; m < PETAL.length; m++) { const [l0, w0, h0] = PETAL[m - 1]!, [l1, w1, h1] = PETAL[m]!; s.quad(at(b, l0, -w0, h0), at(b, l1, -w1, h1), at(b, l1, w1, h1), at(b, l0, w0, h0), unit(add(out, sub(at(b, 1, 0, 0), p), ([-0.3, 0.2, 0.7][m - 1]!) / k)), m === 1 ? paler(tint, 0.86) : tint, ALP.petal) }
    }
    // Its eye, and the stalk on which it stands.
    const eye = add(p, out, 0.06 * k), e = 0.13 * k
    s.quad(add(eye, x, e), add(eye, z, e), add(eye, x, -e), add(eye, z, -e), out, [0.8, 0.66, 0.5], ALP.petal)
  }
}
/** Three points, and a soft bend through them. */
const bow = (pts: readonly V3[]): V3[] => (pts.length < 3 ? [...pts] : [0, 0.25, 0.5, 0.75, 1].map((u) => mix3(mix3(pts[0]!, pts[1]!, u), mix3(pts[1]!, pts[2]!, u), u)))
const bush = (n: number): Prop => {
  const grown = (s: Sink, near: Near): void => {
    const plain = near === 2
    const stem = (way: readonly V3[], r: number, c: RGB): void => { const pts = near ? way : bow(way); if (!plain) skin(s, pts.map((p, i) => { const go = unit(sub(pts[Math.min(pts.length - 1, i + 1)]!, pts[Math.max(0, i - 1)]!)), x = unit([go[1], -go[0], 0.001]), z: V3 = [go[1] * x[2] - go[2] * x[1], go[2] * x[0] - go[0] * x[2], go[0] * x[1] - go[1] * x[0]]; return Array.from({ length: 5 }, (_, j): V3 => { const a = (j / 5) * Math.PI * 2, k = r * (1 - 0.4 * (i / pts.length)); return add(add(p, x, Math.cos(a) * k), z, -Math.sin(a) * k) }) }), c, ALP.stalk) }
    for (let i = 0; i < 3; i++) stem([[0, -0.3, 0], [0.4 * Math.cos(i * 2.1 + n), 1.6, 0.4 * Math.sin(i * 2.1 + n)], [Math.cos(i * 2.1 + n) * 1.1, 3 + 0.5 * i, Math.sin(i * 2.1 + n) * 1]], 0.17, [0.33, 0.36, 0.16])
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996 + n, h = 0.7 + 4 * ((i + 0.5) / 24), out = (1.1 + 1.1 * dice(i + n * 9)) * (1.12 - 0.12 * h), p: V3 = [Math.cos(a) * out, h + 0.5 * dice(i + n), Math.sin(a) * out * 0.86], r = 0.52 + 0.34 * dice(i * 3 + n)
      stem([[Math.cos(a) * 0.35, h * 0.75, Math.sin(a) * 0.35], p], 0.05, [0.36, 0.45, 0.18])
      if (!plain || i % 2 === 0) round(s, turned(p, -a, 0.35 * (dice(i + 5) - 0.5), -0.5 - 0.5 * dice(i + 2)), plain ? r * 1.35 : r, i + n * 30, near ? 11 : 17)
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.35 + n * 2, q = 0.5 + 0.95 * dice(i + n * 4), p: V3 = [Math.cos(a) * q * 1.35, 5.1 + 1.7 * dice(i * 3 + n), Math.sin(a) * q]; stem([[Math.cos(a) * 0.4, 2.8, Math.sin(a) * 0.4], add(p, [0, -1.2, 0]), p], 0.06, [0.4, 0.5, 0.2]); umbel(s, p, 0.62 + 0.24 * dice(i + n), i + n * 6, near) }
    if (!plain) for (let i = 0; i < 2; i++) { const p: V3 = [1.3 * Math.cos(i * 3 + n), 4.6 + i * 0.6, 1.1 * Math.sin(i * 3 + n)]; stem([[0.2, 2.6, 0], p], 0.05, [0.4, 0.5, 0.2]); for (let j = 0; j < 7; j++) stone(s, turned(add(p, [0.2 * Math.cos(j * 2.4), -0.05 - 0.1 * dice(j), 0.2 * Math.sin(j * 2.4)]), j), [0.07, 0.14, 0.07], mix3(GREEN, RED, 0.25 + 0.4 * dice(j)), j, { stuff: ALP.petal, fine: 5, flat: 0 }) }
  }
  return { id: `hut.geranium${n}`, draw: (s) => grown(s, 0), plain: 26, between: { upto: 78, draw: (s) => grown(s, 1) }, far: (s) => grown(s, 2), seen: 700 }
}
/** Where their boxes hang, on the outer side of the rail: from x to x. */
export const BOXES: readonly (readonly [number, number])[] = [[-40.4, -34.6], [-23, -7.6], [9.2, 23], [34.6, 40.4]]
interface Shy { hit: number; x: number }
function* flowers(site: Site): Generator<void, void, void> {
  const z = front + 2.75, kinds = [bush(0), bush(1), bush(2)], tall = 1.45
  once(site, 'boxes', [0, TOP, z], 0, 0, (s) => { for (const [i, [a, b]] of BOXES.entries()) { for (const k of [1, -1]) hewn(s, turned([(a + b) / 2, TOP - tall, z + k * 1.45], 0), { half: [(b - a) / 2, tall, 0.17], c: each([0.44, 0.33, 0.21], i + k), seed: i + k + 3, stuff: ALP.board, e: 0.06 }); hewn(s, turned([(a + b) / 2, TOP - 2 * tall, z], 0), { half: [(b - a) / 2, 0.16, 1.4], c: GREY, seed: i, stuff: ALP.board }) } }, { seen: 600 })
  site.draw((s) => {
    for (const [a, b] of BOXES) {
      for (const x of [a, b]) hewn(s, turned([x, TOP - tall, z], Math.PI / 2), { half: [1.6, tall, 0.17], c: each([0.44, 0.33, 0.21], x), seed: x, stuff: ALP.board, e: 0.06 })
      const n = Math.round((b - a) / 1.6), rows = Array.from({ length: 5 }, (_, i) => Array.from({ length: n + 1 }, (_, j): V3 => [a + ((b - a) * j) / n, TOP - 0.45 + 0.16 * hills(i * 1.3, j * 1.1 + a, 87), z - 1.3 + i * 0.65]).reverse())
      skin(s, rows, [0.16, 0.115, 0.085], ALP.soil, false)
      // Hooks of iron, over the rail.
      for (const x of [a + 1.6, b - 1.6]) hewn(s, turned([x, TOP + 0.06, front + 1], Math.PI / 2), { half: [1.4, 0.05, 0.22], c: [0.17, 0.16, 0.155], seed: x, stuff: ALP.iron, e: 0.02, every: 9 })
    }
  }, { seen: 420 })
  site.draw((s) => { for (const [a, b] of BOXES) s.quad([a, TOP - 0.45, front + 0.9], [b, TOP - 0.45, front + 0.9], [b, TOP - 0.45, z + 1.6], [a, TOP - 0.45, z + 1.6], [0, 1, 0], GREY, ALP.soil) }, { solid: 'only', floor: 'dirt', airy: true })
  yield
  for (const [i, [a, b]] of BOXES.entries()) { const n = Math.round((b - a) / 2.15); for (let j = 0; j < n; j++) site.put(kinds[(i + j * 2) % 3]!, a + ((j + 0.5) * (b - a)) / n + 0.3 * (dice(i * 9 + j) - 0.5), z + 0.55 * (dice(i * 7 + j) - 0.5), { y: TOP - 0.5, abs: true, yaw: dice(i * 5 + j) * 6.28, size: 0.86 + 0.3 * dice(i * 3 + j) }) }
  site.actor<Shy>({
    id: 'hut.petals', at: [0, TOP, front], wakes: 70, seen: 60, begin: () => ({ hit: 0, x: 0 }),
    step(me, s) {
      // Where he brushes along them they let go of their petals.
      const [x, y, q] = s.ride.at
      if (y > TOP - 1.5 && y < TOP + 4 && Math.abs(q - front) < 4 && Math.abs(s.ride.v) > 1.5 && BOXES.some(([a, b]) => x > a - 0.5 && x < b + 0.5) && s.tick - me.hit > 14) { me.hit = s.tick; me.x = x; say(s, 'leaf', 1, s.ride.at, 0.7) }
    },
    draw(me, _sink, s) {
      const t = s.tick * DT
      for (let i = 0; i < 26; i++) {
        // A few always, on their way down to the yard; many when he goes by.
        const own = dice(i * 3), many = i > 5, age = many ? (s.tick - me.hit) * DT * (0.7 + 0.5 * own) - 0.05 * own : (t * 0.13 + own) % 1 * 6
        if (many && (!me.hit || age < 0 || age > 3)) continue
        const x = many ? me.x + (dice(i) - 0.3) * 3 : -36 + own * 72, y = TOP + (many ? 3 + 2.4 * dice(i + 9) : 4.5) - age * (1.5 + 0.7 * own), k = 0.16
        soft({ at: [x + 0.5 * Math.sin(age * 2.6 + i), y, front + 0.6 + (dice(i + 4) - 0.4) * 3 + 0.4 * Math.cos(age * 2.1 + i)], size: 0.15, tint: RED, thick: many ? 1 - rise(2.2, 3, age) : 1, odd: (age * (0.8 + own) + own) % 1, way: [k * Math.cos(i), k * 0.4, k * Math.sin(i)], kind: 'flake' })
      }
    },
  })
}

// ---- the line with the wash

export const WASH = 'hut.line'
const washRail: Rail = { id: WASH, kind: 'slide', reach: 1.5, speed: 0.6, both: true, keen: 0.26, floor: 'cloth', points: Array.from({ length: 15 }, (_, i): V3 => { const p = lineAt(i / 14); return [p[0], p[1] + 0.12, p[2]] }) }
type What = 'sock' | 'cloth' | 'johns' | 'mitten'
const HANGS: readonly (readonly [u: number, what: What, tint: RGB])[] = [
  [0.16, 'sock', [0.5, 0.48, 0.45]], [0.195, 'sock', [0.5, 0.48, 0.45]], [0.28, 'cloth', [0.76, 0.73, 0.66]], [0.375, 'sock', [0.62, 0.55, 0.44]], [0.41, 'sock', [0.62, 0.55, 0.44]], [0.49, 'johns', [0.72, 0.67, 0.58]],
  [0.6, 'cloth', [0.66, 0.68, 0.68]], [0.69, 'sock', [0.38, 0.38, 0.4]], [0.725, 'mitten', [0.55, 0.5, 0.42]], [0.76, 'mitten', [0.55, 0.5, 0.42]], [0.84, 'cloth', [0.76, 0.73, 0.66]],
]
/** Those that look alike, and which of them they are. */
const KINDS: readonly { prop: Prop; who: number[] }[] = (() => {
  const all = new Map<string, { prop: Prop; who: number[] }>()
  HANGS.forEach(([, what, tint], i) => {
    const key = `${what} ${tint.join()}`, had = all.get(key)
    if (had) had.who.push(i)
    else all.set(key, { prop: { id: `hut.${what}${i}`, seen: 320, draw: (s) => hung(s, what, tint, i) }, who: [i] })
  })
  return [...all.values()]
})()
/** `along`: how far out on the line he was, and whether he is on his way home. */
interface Wash { a: number[]; v: number[]; was: number; along: number; home: boolean }
const L = ((): number => { let d = 0; for (let i = 1; i <= 40; i++) d += Math.hypot(...sub(lineAt(i / 40), lineAt((i - 1) / 40))); return d })()
function wash(site: Site): void {
  site.rail(washRail)
  once(site, 'rope', [-90, 60, 18], Math.atan2(77.4, -98.4), 0, (s) => { for (let i = 0; i < 24; i++) rope(s, lineAt(i / 24), lineAt((i + 1) / 24), 0.15, 0, [0.6, 0.54, 0.44], 3, 6) }, { seen: 700 })
  site.draw((s) => { for (let i = 0; i < 4; i++) { const o = lineAt(0), a = i * 0.22 - 0.3; rope(s, [o[0] + 1.6, o[1] - 0.2 + a, front - 1.9], [o[0] - 0.4, o[1] - 0.2 + a, front - 1.9], 0.15, 0, [0.6, 0.54, 0.44], 2); rope(s, [o[0] - 0.4, o[1] - 0.2 + a, front - 1.9], [o[0] - 0.35, o[1] - 0.2 + a, front - 0.05], 0.15, 0, [0.6, 0.54, 0.44], 2) } }, { seen: 200 })
  const go = unit([lineAt(1)[0] - lineAt(0)[0], 0, lineAt(1)[2] - lineAt(0)[2]]), out: V3 = [-go[2], 0, go[0]]
  site.actor<Wash>({
    id: 'hut.wash', at: lineAt(0.5), wakes: 170, seen: 300,
    begin: () => ({ a: HANGS.map(() => 0), v: HANGS.map(() => 0), was: 0, along: 0, home: false }),
    step(me, s) {
      const on = s.rail?.id === WASH ? s.rail : null, u = on ? on.along / L : -1, t = s.tick * DT
      if (on && !me.was) say(s, 'creak', 1, s.ride.at, 0.5)
      // On the way home it goes more and more slowly, and he stands on the rail again, where he set out: he had shot past the balcony into the yard.
      const home = on && on.along !== me.along ? on.along < me.along : me.home
      if (on && home) on.v = Math.sign(on.v) * Math.min(Math.abs(on.v), Math.sqrt(20 + 14 * on.along))
      if (!on && me.was && s.ride.kind === 'wheel' && s.ride.air) s.ride.soft = true
      me.home = home
      if (on) me.along = on.along
      for (const [i, [at, what]] of HANGS.entries()) {
        if (on && Math.abs(u - at) * L < 0.35 + Math.abs(on.v) * DT && Math.abs(me.v[i]!) < 1.4) { me.v[i]! += (on.back ? -1 : 1) * (1 + 0.16 * Math.abs(on.v)) * (i % 2 ? 1 : -1); say(s, 'knock', 1, s.ride.at, 0.5, 'pin'); if (what === 'johns') say(s, 'flap', 2, s.ride.at, 1) }
        // All of it goes with the wind a little.
        const wind = 0.09 * Math.sin(t * 0.7 + at * 9) + 0.05 * Math.sin(t * 1.9 + i)
        me.v[i]! += (-7.5 * (me.a[i]! - wind) - 0.75 * me.v[i]!) * DT
        me.a[i]! += me.v[i]! * DT
      }
      me.was = on ? 1 : 0
    },
    // Each piece is made once and swings as a whole: built anew for every picture it had cost three milliseconds of our own time.
    copies: (me) => KINDS.map(({ prop, who }) => ({ prop, n: who.length, at: Float32Array.from(who.flatMap((i) => { const [c, d] = [Math.cos(me.a[i]!), Math.sin(me.a[i]!)]; return twelve(lineAt(HANGS[i]![0]), go, [-out[0] * d, c, -out[2] * d], [out[0] * c, d, out[2] * c]) })) })),
    draw() {},
  })
}
/** Something that hangs from the line by two pegs, in a frame of its own: x along the line, y up, z out of the plane. */
function hung(s: Sink, what: What, c: RGB, n: number): void {
  // u along the line, v down, w out of the plane.
  const at = (u: number, v: number, w: number): V3 => [u, -0.1 - v, w + 0.03 * v * Math.sin(v * 0.9 + u + n)]
  const peg = (u: number): void => { for (const k of [1, -1]) { const g = between(at(u, -0.55, k * 0.1), at(u, 0.75, k * 0.17)); hewn(s, g.f, { half: [g.half, 0.1, 0.08], c: each(HONEY, n + u, 0.1), seed: n, e: 0.02, rough: 0, every: 9, stuff: ALP.board }) } }
  /** A tube of cloth, flat: rows of a middle, half a width and half a depth. */
  const flat = (rows: readonly (readonly [u: number, v: number, wide: number, deep: number])[], tint: (i: number) => RGB): void => {
    const all = rows.map(([u, v, w, d], i) => Array.from({ length: 12 }, (_, j): V3 => { const b = (j / 12) * Math.PI * 2; return at(u + Math.cos(b) * w, v + 0.05 * w * Math.sin(b * 2 + i), Math.sin(b) * d) }))
    skin(s, all, tint, ALP.wool)
    cap(s, all.at(-1)!, [0, -1, 0], tint(rows.length - 1), ALP.wool)
  }
  if (what === 'sock') {
    // Knitted; the cuff ribbed, the heel and the toe darned with another wool.
    const stripe = mix3(c, [0.5, 0.15, 0.11], 0.7)
    flat([[0, 0.15, 0.92, 0.12], [0, 0.95, 0.9, 0.24], [0, 1.1, 0.86, 0.2], [0, 1.4, 0.86, 0.2], [0, 2.8, 0.84, 0.24], [0.05, 3.9, 0.86, 0.27], [0.25, 4.6, 1.06, 0.3], [0.75, 5.15, 1.12, 0.3], [1.35, 5.55, 0.95, 0.27], [2, 5.95, 0.74, 0.22], [2.3, 6.15, 0.35, 0.12]], (i) => (i === 1 || i === 2 ? stripe : i === 6 || i >= 9 ? paler(c, 0.72) : i === 0 ? paler(c, 1.12) : c))
    peg(-0.6)
    peg(0.6)
  } else if (what === 'mitten') {
    flat([[0, 0.15, 0.6, 0.12], [0, 0.9, 0.55, 0.2], [0, 1.1, 0.72, 0.22], [0.02, 2.2, 0.82, 0.25], [0.02, 2.9, 0.66, 0.22], [0.02, 3.3, 0.3, 0.12]], (i) => (i === 0 ? paler(c, 1.15) : c))
    flat([[0.62, 1.4, 0.2, 0.17], [0.95, 1.95, 0.24, 0.18], [1.08, 2.35, 0.12, 0.09]], () => c)
    peg(0)
  } else if (what === 'johns') {
    // Somebody's long underpants. Nobody says whose.
    const leg = (k: number): void => flat([[k * 0.95, 0.12, 0.98, 0.14], [k * 0.98, 1.4, 1.05, 0.32], [k * 1.15, 3, 1.02, 0.4], [k * 1.4, 5.5, 0.86, 0.36], [k * 1.55, 8.4, 0.72, 0.32], [k * 1.6, 9.4, 0.6, 0.26], [k * 1.6, 9.5, 0.66, 0.26], [k * 1.6, 10.3, 0.64, 0.22]], (i) => (i === 0 || i > 5 ? paler(c, 1.1) : c))
    leg(1)
    leg(-1)
    for (let i = 0; i < 3; i++) stone(s, turned(at(0.02, 0.5 + i * 0.75, 0.36), 0), [0.13, 0.13, 0.06], [0.76, 0.74, 0.68], i, { stuff: ALP.horn, fine: 7, flat: 0 })
    peg(-1.6)
    peg(0)
    peg(1.6)
  } else {
    const w = 3.4, h = 6.4, N = 12, M = 7, grid = (k: number): V3[][] => Array.from({ length: M + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j): V3 => { const [u, v] = [(j / N) * 2 - 1, i / M], fold = 0.24 * Math.sin(u * 7 + n) * (0.35 + 0.65 * v) + 0.1 * Math.sin(u * 13 + v * 3); return at(u * w * (1 - 0.03 * v), 0.1 + v * h + 0.28 * (1 - u * u) * (1 - v), fold + k * 0.02) }))
    // Two blue stripes woven in along its edge.
    const tint = (i: number, j: number): RGB => (j === 1 || j === N - 2 || i === M - 1 ? mix3(c, [0.2, 0.3, 0.5], 0.45) : c)
    skin(s, grid(1), tint, ALP.wool, false)
    skin(s, grid(-1).map((r) => [...r].reverse()), tint, ALP.wool, false)
    for (const u of [-3.1, 0, 3.1]) peg(u)
  }
}

// ---- what has been left standing about

function* left(site: Site): Generator<void, void, void> {
  // Clogs before the door, as somebody has stepped out of them. (For the wheel the inner one begins at the wall: whoever came along that was wedged in behind it, and pushed through the wall into the house.)
  const clog = (s: Sink, f: Frame, n: number): void => {
    const c = each([0.56, 0.45, 0.32], n, 0.06), rows = [[-2.6, 0.55, 0.35, 0.9], [-2.4, 1, 0.15, 1.5], [-1.4, 1.12, 0.05, 1.45], [-0.3, 1.1, 0.12, 1.55], [0.7, 1.22, 0.05, 1.85], [1.7, 1.12, 0.05, 1.6], [2.4, 0.7, 0.3, 1.3], [2.85, 0.16, 0.75, 1.1]].map(([x, w, y0, y1]) => Array.from({ length: 14 }, (_, j): V3 => { const a = (j / 14) * Math.PI * 2, [cy, sz] = [Math.cos(a), Math.sin(a)]; return place(f, [x!, y0! + (y1! - y0!) * (0.5 + 0.5 * Math.sign(cy) * Math.abs(cy) ** 0.6), sz * w!]) }))
    skin(s, rows, c, ALP.board)
    cap(s, [...rows[0]!].reverse(), mul(f.x, -1), c, ALP.board)
    // Where the foot goes in: dark, with a worn rim.
    const hole = (k: number, y: number): V3[] => Array.from({ length: 14 }, (_, j): V3 => { const a = (j / 14) * Math.PI * 2; return place(f, [-0.95 + Math.cos(a) * 1.25 * k, y + 0.1 * Math.cos(a), -Math.sin(a) * 0.86 * k]) })
    skin(s, [hole(1.08, 1.5), hole(0.98, 1.62), hole(0.86, 1.5)], paler(c, 1.12), ALP.board)
    cap(s, hole(0.92, 1.53), f.y, [0.05, 0.04, 0.035], ALP.board)
  }
  for (const [i, [x, z, a]] of ([[-9.4, 49.7, 0.05], [-10.1, 51.9, -0.16]] as const).entries()) once(site, 'clog', [x, Y, z], a, 0, (s) => clog(s, turned([x, Y + 0.02, z], a), i), { seen: 200, floor: 'wood', solid: (s) => stone(s, turned([x, Y + 0.8, i ? z : WALL.z], a), [2.7, 0.8, i ? 1.1 : z + 1.1 - WALL.z], GREY, 1, { flat: 0, fine: 8 }) })
  yield
  // A broom of birch twigs against the wall, and a strap for a cow bell on its peg.
  const b = between([-40.3, Y + 5.6, 50.4], [-39.9, Y + 21, BACK + 0.4])
  once(site, 'broom', b.f.o, b.yaw, b.roll, (s) => {
    pole(s, b.f, { half: b.half, r: [0.34, 0.27], c: [0.52, 0.44, 0.33], seed: 8, sides: 8, crook: 0.2, knots: 4 })
    const foot = place(b.f, [-b.half, 0, 0])
    for (let i = 0; i < 90; i++) { const a = i * 2.4, u = Math.sqrt(dice(i)), top = add(foot, [Math.cos(a) * 0.55 * u, 1.6 + dice(i + 1), Math.sin(a) * 0.5 * u]), end: V3 = [foot[0] - 0.4 + Math.cos(a) * 1.9 * u, Y + 0.1 + 0.5 * dice(i + 2), foot[2] + 0.2 + Math.sin(a) * 1.3 * u], g = between(top, end); pole(s, g.f, { half: g.half, r: [0.055, 0.025], c: each([0.3, 0.2, 0.14], i, 0.25), seed: i, sides: 3, knots: 0, crook: 0.12, every: 1.5, stuff: ALP.straw }) }
    for (const y of [1.9, 2.5]) for (let i = 0; i < 8; i++) { const [p, q] = [i, i + 1].map((v) => (v / 8) * Math.PI * 2), at = (g: number): V3 => add(foot, [Math.cos(g) * 0.62, y, Math.sin(g) * 0.58]); rope(s, at(p!), at(q!), 0.09, 0, [0.5, 0.38, 0.2], 1) }
  }, { seen: 260 })
  site.draw((s) => {
    const o: V3 = [16, Y + 23, BACK + 0.5]
    pole(s, turned([o[0], o[1] + 0.2, o[2] + 0.4], -Math.PI / 2, 0, 0.12), { half: 1.1, r: [0.28, 0.22], c: HONEY, seed: 2, sides: 7, knots: 0, crook: 0 })
    const N = 22, band = (k: number, d: number): V3[] => Array.from({ length: N + 1 }, (_, i): V3 => { const a = Math.PI * 0.5 + (i / N) * Math.PI * 2; return [o[0] + Math.cos(a) * 1.9 * (1 + 0.1 * Math.sin(a)) * k, o[1] - 3 + Math.sin(a) * 3.1 * k, o[2] + 0.3 + d] })
    const c: RGB = [0.27, 0.15, 0.085]
    skin(s, [band(0.97, -0.4), band(1, -0.42), band(1, 0.42), band(0.97, 0.4)], c, ALP.hide, false)
    skin(s, [band(0.97, 0.4), band(0.93, 0.36), band(0.93, -0.36), band(0.97, -0.4)], paler(c, 1.3), ALP.hide, false)
    for (let i = 2; i < N - 1; i += 2) { const p = band(1.015, 0)[i]!; stone(s, turned(p, 0), [0.16, 0.16, 0.16], [0.62, 0.47, 0.18], i, { stuff: ALP.brass, fine: 7, flat: 0 }) }
  }, { seen: 200 })
  yield
  web(site)
}
/** Between the post and the beam over it: a web, and the night's dew on it. She sits in its middle until somebody comes. */
function web(site: Site): void {
  const c: V3 = [-37.1, TOP + 5.6, front - 0.95], N = 15, R = 3.3, far = (i: number): number => R * (0.86 + 0.24 * dice(i * 3)), at = (i: number, r: number): V3 => { const a = (i / N) * Math.PI * 2 + 0.12 * Math.sin(i * 5); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + 0.1 * Math.sin(r)] }
  const thread = (s: Sink, a: V3, b: V3, w = 0.016): void => { const d = unit(sub(b, a)), n: V3 = [-d[1] * w, d[0] * w, 0]; s.quad(add(a, n, -1), add(b, n, -1), add(b, n), add(a, n), [0, 0, 1], [0.76, 0.79, 0.83], ALP.dew); s.quad(add(a, [0, 0, w], -1), add(b, [0, 0, w], -1), add(b, [0, 0, w]), add(a, [0, 0, w]), [0, 1, 0], [0.76, 0.79, 0.83], ALP.dew) }
  for (const half of [0, 1]) site.draw((s) => {
    if (!half) for (let i = 0; i < N; i++) thread(s, at(i, 0.12), at(i, far(i) + 0.5))
    for (let r = 0.45, k = 0; r < R; r += 0.235, k++) if (k % 2 === half) for (let i = 0; i < N; i++) {
      if (r > far(i) * 0.96 || r > far((i + 1) % N) * 0.96) continue
      const [p, q] = [at(i, r), at((i + 1) % N, r + 0.02)], mid = add(mul(add(p, q), 0.5), [0, -0.03 - 0.02 * r, 0])
      thread(s, p, mid, 0.011)
      thread(s, mid, q, 0.011)
      for (const u of [0.2, 0.5, 0.8]) if (dice(i * 7 + k * 3 + u * 10) > 0.35) { const d = u < 0.5 ? mix3(p, mid, u * 2) : mix3(mid, q, u * 2 - 1), z = 0.026 + 0.034 * dice(i + k * 5 + u); bead(s, [d[0], d[1] - z * 0.6, d[2]], [z, z, z], [0.8, 0.84, 0.88], ALP.dew) }
    }
  }, { seen: 90, flat: true })
  site.actor<{ up: number }>({
    id: 'hut.spider', at: c, wakes: 60, seen: 26, begin: () => ({ up: 0 }),
    step(me, s) { const near = Math.hypot(...sub(add(s.ride.at, [0, 2, 0]), c)) < 9 ? 1 : 0; me.up += clamp(near - me.up, -0.006, 0.05) },
    draw(me, sink, s) {
      const go = me.up * (R + 0.6), a = Math.PI * 0.42, o: V3 = [c[0] + Math.cos(a) * go, c[1] + Math.sin(a) * go, c[2] + 0.12], run = me.up > 0.02 && me.up < 0.98, f: Frame = { o, x: [Math.cos(a), Math.sin(a), 0], y: [0, 0, 1], z: [Math.sin(a), -Math.cos(a), 0] }, brown: RGB = [0.24, 0.17, 0.11]
      stone(sink, { ...f, o: place(f, [-0.24, 0.12, 0]) }, [0.32, 0.24, 0.26], (i, j) => ((j + i) % 5 === 0 ? [0.6, 0.55, 0.45] : brown), 1, { stuff: ALP.fur, fine: 12, flat: 0 })
      stone(sink, { ...f, o: place(f, [0.15, 0.1, 0]) }, [0.17, 0.12, 0.14], brown, 2, { stuff: ALP.fur, fine: 9, flat: 0 })
      for (const k of [1, -1]) for (let i = 0; i < 4; i++) { const b = 0.45 + i * 0.68, m = run ? 0.16 * Math.sin(s.tick * 0.9 + i * 2 + k) : 0.02 * Math.sin(s.tick * 0.05 + i), knee: V3 = [Math.cos(b + m) * 0.42 + 0.1, 0.34, k * Math.sin(b + m) * 0.42], foot: V3 = [Math.cos(b + m) * 0.86 + 0.1, 0, k * Math.sin(b + m) * 0.8]; for (const [p, q] of [[[0.14, 0.1, k * 0.08], knee], [knee, foot]] as const) { const g = between(place(f, p as V3), place(f, q as V3)); pole(sink, g.f, { half: g.half, r: [0.026, 0.018], c: i % 2 ? brown : paler(brown, 1.5), seed: 1, sides: 4, knots: 0, crook: 0, every: 9, stuff: ALP.fur, end: brown }) } }
    },
  })
}
export function* balcony(site: Site): Generator<void, void, void> {
  yield* boards(site)
  leaning(site)
  yield* flowers(site)
  wash(site)
  yield
  yield* left(site)
  lamps(site)
}
/** Two lanterns on irons in the wall, one by the window and one by the door: from dusk on it is a passage without any light, and one saw a brown tunnel (an art director, twice). */
function lamps(site: Site): void {
  const iron = [0.13, 0.12, 0.115] as const, y = Y + 11.4, z = BACK + 2.5
  for (const [i, x] of [-21, 10.5].entries()) {
    site.draw((s) => {
      cord(s, flowing([[x, y + 0.6, BACK - 0.3], [x, y + 0.72, z - 0.9], [x, y + 0.5, z - 0.05], [x, y + 0.1, z + 0.14], [x, y - 0.05, z]], 4), 0.1, iron, ALP.iron, 6)
      cord(s, flowing([[x, y - 1.3, BACK - 0.3], [x, y - 0.3, BACK + 0.9], [x, y + 0.66, z - 0.9]], 4), 0.08, iron, ALP.iron, 6)
    }, { seen: 160 })
    lantern(site, { id: `hut.balcony.lamp${i}`, at: [x, y, z], pool: [x - 2, Y, z + 1.6], r: 15, strong: 1.5, seen: 260 })
  }
}
