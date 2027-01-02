import { add, box, cross, dice, mix3, mul, tube, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { bell } from '../../bells'
import { ALP } from '../../stuff'
import { aged, beam, BLACK, board, CUT, GREEN, HOLLOW, moss, shingles, stones, trough } from './timber'
import { CHANNEL, MILL, onMill, RIDGE, WHEEL } from './works'

// The mill: as small as a cupboard for people, grey boards on dry stone, one gable to the brook. Whoever built it did it in a summer; the wheel is older than the house.

const { axis, down } = WHEEL, up: V3 = [0, 1, 0], back = mul(down, -1) as V3
const IRON: RGB = [0.16, 0.145, 0.135]
/** Things on the mill, by its own axes: out towards the wheel, up, up the brook. */
const inMill = (x: number, y: number, z: number, turn: 'x' | 'z' = 'x'): Frame => (turn === 'x' ? { o: onMill(x, y, z), x: axis, y: up, z: back } : { o: onMill(x, y, z), x: back, y: up, z: mul(axis, -1) as V3 })

/** The two slopes of the roof: the middle of the eave, x along it, y out of it, z up to the ridge; half as long as it is, and how far up it goes. */
const WIDE = MILL.long + 2.3, SLOPE = Math.hypot(MILL.deep + MILL.over, (MILL.deep + MILL.over) * MILL.steep)
const slopeOf = (k: 1 | -1): Frame => { const z = unit([-axis[0] * k, MILL.steep, -axis[2] * k]), x = k > 0 ? down : back, y = unit(cross(z, x)); return { o: onMill((MILL.deep + MILL.over) * k, MILL.eave, 0), x, y: y[1] > 0 ? y : (mul(y, -1) as V3), z } }
/** Moss on the shingles: one sees it, and nobody bumps into it. */
function mossy(s: Sink): void {
  for (const k of [1, -1] as const) { const g = slopeOf(k); for (let i = 0; i < 16; i++) moss(s, add(add(add(g.o, g.x, (dice(i + k * 9) * 2 - 1) * WIDE), g.z, dice(i * 3 + k) ** 1.6 * SLOPE), g.y, 0.52), g.y, 0.35 + 0.8 * dice(i * 7 + k) ** 2, i + k * 40) }
}
/** What he rolls on up there: smooth where one sees shingle upon shingle. */
function roof(s: Sink): void {
  for (const k of [1, -1] as const) { const { o, x, y, z } = slopeOf(k), p = (u: number, v: number): V3 => add(add(add(o, x, u * WIDE), z, v), y, 0.4); s.quad(p(-1, -0.2), p(1, -0.2), p(1, SLOPE), p(-1, SLOPE), y, BLACK, ALP.board); s.quad(add(p(-1, -0.2), y, -0.8), add(p(1, -0.2), y, -0.8), p(1, -0.2), p(-1, -0.2), mul(z, -1) as V3, BLACK, ALP.board) }
}
function* house(s: Sink): Generator<void, void, void> {
  const { deep, long, foot, stone, eave, steep } = MILL
  // Inside it is dark, and through the joints one sees that.
  box(s, { o: onMill(0, (foot + eave) / 2, 0), x: axis, y: up, z: back }, [deep - 0.75, (eave - foot) / 2 - 0.3, long - 0.75], BLACK, ALP.board)
  const sides: readonly [Frame, number, boolean][] = [
    [{ o: onMill(deep, foot, -long), x: back, y: up, z: axis }, long * 2, false], [{ o: onMill(-deep, foot, long), x: down, y: up, z: mul(axis, -1) as V3 }, long * 2, false],
    [{ o: onMill(-deep, foot, -long), x: axis, y: up, z: down }, deep * 2, true], [{ o: onMill(deep, foot, long), x: mul(axis, -1) as V3, y: up, z: back }, deep * 2, true],
  ]
  for (const [i, [f, wide]] of sides.entries()) {
    stones(s, f, wide, stone - foot, 100 + i * 40)
    yield
  }
  // The sill on the stone, the posts at the corners, and the plate under the roof.
  for (const [i, [f, wide]] of sides.entries()) for (const [y, w] of [[stone + 0.6, 0.62], [eave - 0.75, 0.5]] as const)
    beam(s, { a: add(add(add(f.o, f.x, -0.9), up, y - foot), f.z, -0.35), b: add(add(add(f.o, f.x, wide + 0.9), up, y - foot), f.z, -0.35), w, h: 0.62, c: aged(i + y, 0.15), seed: i * 3 + y, cracks: 5 })
  for (const x of [-deep, deep]) for (const z of [-long, long]) beam(s, { a: onMill(x * 0.965, stone, z * 0.97), b: onMill(x * 0.965, eave - 0.2, z * 0.97), w: 0.75, h: 0.75, c: aged(x + z), seed: x * 3 + z, cracks: 4, ends: null })
  // Boards that stand, each as the trunk gave it, with a lath over every joint.
  for (const [i, [f, wide, gable]] of sides.entries()) for (let u = 0.15, k = 0; u < wide - 0.4; k++) {
    const n = i * 71 + k * 3.1, w = Math.min(2.3 + 1.5 * dice(n), wide - u - 0.1), mid = u + w / 2, off = Math.abs(mid - wide / 2), top = gable ? RIDGE - 0.5 - off * steep : eave - 0.3, low = stone + 0.75 - 0.5 * dice(n + 1)
    // Two of them are gone at the back, and one is newer than the others.
    const c = i === 1 && k === 4 ? mix3(aged(n), CUT, 0.6) : aged(n, 0.12 + 0.5 * clamp((k % 5) / 5 - 0.6))
    u += w + 0.07
    const door = i === 2 && Math.abs(mid - wide / 2 + 3.2) < 4.4
    if (door) { board(s, { o: add(add(add(f.o, f.x, mid), up, (top + stone + 13.4) / 2 - foot), f.z, 0.16), x: up, y: f.z, z: f.x }, [(top - stone - 13.4) / 2, 0.17, w / 2], c, n); continue }
    board(s, { o: add(add(add(f.o, f.x, mid), up, (top + low) / 2 - foot), f.z, 0.16), x: up, y: f.z, z: f.x }, [(top - low) / 2, 0.17, w / 2], c, n)
    if (u < wide - 1) board(s, { o: add(add(add(f.o, f.x, u - 0.03), up, (top + low) / 2 - foot - 0.2), f.z, 0.4), x: up, y: f.z, z: f.x }, [(top - low) / 2 - 0.3, 0.1, 0.32], aged(n + 9, 0.05, 0.85), n + 5)
  }
  yield
  door(s)
  hatch(s)
  yield
  // The roof: two slopes, a rafter's end under each metre and a half of the eaves, poles across it and stones that keep it where it is.
  const wide = WIDE, length = SLOPE
  for (const k of [1, -1] as const) {
    const g = slopeOf(k), n = g.y
    s.quad(add(add(g.o, g.x, -wide), n, 0.05), add(add(g.o, g.x, wide), n, 0.05), add(add(add(g.o, g.x, wide), g.z, length), n, 0.05), add(add(add(g.o, g.x, -wide), g.z, length), n, 0.05), n, BLACK, ALP.board)
    s.quad(add(add(g.o, g.x, -wide), n, -0.2), add(add(g.o, g.x, wide), n, -0.2), add(add(add(g.o, g.x, wide), g.z, length), n, -0.2), add(add(add(g.o, g.x, -wide), g.z, length), n, -0.2), mul(n, -1) as V3, aged(k, 0.2, 1.6), ALP.board)
    // (Seen from below, its corner was the black end of a gutter in the sky, an art director, 2027-01-02: under the eaves too the wood is old and grey.)
    for (let i = -6; i <= 6; i++) { const o = add(add(g.o, g.x, i * 2.4), n, -0.75); beam(s, { a: add(o, g.z, -0.5), b: add(o, g.z, length * 0.55), w: 0.32, h: 0.42, c: aged(i + k, 0.2, 1.6), seed: i * 2 + k, cracks: 0 }) }
    // Towards the wheel they leave a gap that goes up to the bell: there somebody has always come up to see to it, and whoever the wheel throws off comes there too.
    for (const [i, v] of [0.22, 0.68].entries()) for (const [from, to] of k > 0 ? [[-wide - 0.4, -4.6], [i ? 11.4 : 8, wide + 0.4]] as const : [[-wide - 0.4, wide + 0.4]] as const) {
      const o = add(add(g.o, g.z, length * v), n, 0.72), long = to - from
      tube(s, [0, 0.33, 0.67, 1].map((u, q) => ({ o: add(add(o, g.x, from + u * long), n, 0.1 * Math.sin(q * 2 + i)), x: n, z: g.z, rx: 0.29 - q * 0.02, rz: 0.29 - q * 0.02 })), { c: aged(i + 7 + from, 0, 0.9), stuff: ALP.beam, segs: 8 })
      for (let q = 0.6; q < long / 6.4; q++) rockOn(s, add(add(add(o, g.x, from + q * 6.4 + dice(q + i * 5 + k) * 1.6 - 0.8), g.z, 0.95), n, -0.05), n, 0.95 + 0.4 * dice(q * 3 + i + k), q + i * 7 + k * 3)
    }
    // Boards along the gable's edge.
    for (const e of [-1, 1]) beam(s, { a: add(add(add(g.o, g.x, e * wide), g.z, -0.3), n, 0.1), b: add(add(add(g.o, g.x, e * wide), g.z, length + 0.2), n, 0.1), w: 0.14, h: 0.6, c: aged(e + k * 2, 0.1, 1.5), seed: e + k * 3, cracks: 3, up: n })
  }
  yield
  // The ridge: two boards that lean on each other as the roof does, and a narrow one on top, on which one can go.
  for (const k of [1, -1]) for (let i = -3; i <= 3; i++) { const n = unit([axis[0] * k * steep, 1, axis[2] * k * steep]), z = unit([axis[0] * k, -steep, axis[2] * k]); board(s, { o: add(add(onMill(0, RIDGE, i * 4.35), z, 0.95), n, 0.34), x: back, y: n, z }, [2.2, 0.09, 0.95], aged(k + 70 + i, 0, 0.96), k + 70 + i) }
  for (let i = -3; i <= 3; i++) board(s, { o: onMill(0, RIDGE + 0.47, i * 4.35 + 0.4), x: back, y: up, z: axis }, [2.2, 0.1, 0.5], aged(i * 5 + 60, 0, 1.06), i + 60)
}
/** A stone somebody has laid on the roof. */
function rockOn(s: Sink, o: V3, n: V3, r: number, seed: number): void {
  const g = 0.42 + 0.16 * dice(seed), x = unit(cross(n, [dice(seed + 1) - 0.5, 0.2, dice(seed + 2) - 0.5])), was = s.bevel
  s.bevel = 0.3
  box(s, { o: add(o, n, r * 0.4), x, y: n, z: cross(x, n) }, [r, r * 0.48, r * 0.72], [g, g * 0.98, g * 0.93], ALP.rock)
  s.bevel = was
}
/** The door in the gable that looks down the brook: three boards, two straps of iron, a latch worn bright, and it stands a hand open. */
function door(s: Sink): void {
  const { stone, long } = MILL, x0 = -3.2 - 3.4, o = onMill(x0, stone + 1.2, -long - 0.3), a = 0.34, along: V3 = unit(add(mul(axis, Math.cos(a)), down, Math.sin(a))), out = unit(cross(along, up)), face = out[0] * down[0] + out[2] * down[2] > 0 ? out : (mul(out, -1) as V3)
  for (const [i, x] of [-7.4, 0.9].entries()) beam(s, { a: onMill(x, stone, -long - 0.15), b: onMill(x, stone + 13.6, -long - 0.15), w: 0.5, h: 0.45, c: aged(i + 80, 0.35), seed: i + 80, up: down, cracks: 2, ends: null })
  beam(s, { a: onMill(-8, stone + 13.4, -long - 0.15), b: onMill(1.5, stone + 13.4, -long - 0.15), w: 0.5, h: 0.6, c: aged(83, 0.35), seed: 83, cracks: 3 })
  box(s, { o: onMill(-3.2, stone + 6.8, -long + 0.5), x: axis, y: up, z: down }, [3.7, 6.3, 0.1], [0.05, 0.045, 0.04], ALP.board)
  for (let i = 0; i < 3; i++) board(s, { o: add(add(o, along, 1.15 + i * 2.3), up, 5.9), x: up, y: face, z: along }, [5.8 + 0.1 * dice(i), 0.17, 1.12], aged(i + 90, 0.45), i + 90)
  for (const y of [2.6, 9.6]) box(s, { o: add(add(add(o, along, 2.7), up, y), face, 0.24), x: along, y: up, z: face }, [2.7, 0.24, 0.07], IRON, ALP.iron)
  tube(s, [[0, 0.1], [0.12, 0.24], [0.4, 0.2]].map(([d, r]) => ({ o: add(add(add(o, along, 6.2), up, 5.6), face, 0.2 + d!), x: along, z: up, rx: r!, rz: r! })), { c: [0.4, 0.37, 0.33], stuff: ALP.iron, segs: 10 })
  // The stone one steps up on.
  for (const [y, z] of [[-1.1, 1.7], [-3.6, 3.6]] as const) { s.bevel = 0.3; box(s, { o: onMill(-3.2, stone + y - 0.2, -long - z), x: axis, y: up, z: down }, [4.4 - y * 0.2, 1.3, 1.9], [0.47, 0.455, 0.43], ALP.flag); s.bevel = 0 }
}
/** A window no larger than a hand, with a cross in it, in the wall to the wheel; and the hole through which the axle goes. */
function hatch(s: Sink): void {
  const { deep } = MILL
  for (const [x, y, z, turn] of [[deep + 0.36, 64.4, -8.4, 'x'], [2.6, 65.2, -MILL.long - 0.36, 'z']] as const) {
    const f = inMill(x, y, z, turn), side = turn === 'x' ? back : axis, out = turn === 'x' ? axis : down
    box(s, { ...f, x: side, z: out }, [1.35, 1.6, 0.08], [0.09, 0.075, 0.05], ALP.glass)
    for (const k of [-1, 1]) { beam(s, { a: add(add(f.o, side, k * 1.5), up, -1.9), b: add(add(f.o, side, k * 1.5), up, 1.9), w: 0.2, h: 0.22, c: aged(k + x, 0.5), seed: k + x, cracks: 0, up: out }); beam(s, { a: add(add(f.o, side, -1.9), up, k * 1.75), b: add(add(f.o, side, 1.9), up, k * 1.75), w: 0.22, h: 0.2, c: aged(k + y, 0.5), seed: k + y, cracks: 0 }) }
    beam(s, { a: add(f.o, up, -1.6), b: add(f.o, up, 1.6), w: 0.09, h: 0.1, c: aged(3, 0.4), seed: 3, cracks: 0, up: out })
    beam(s, { a: add(f.o, side, -1.4), b: add(f.o, side, 1.4), w: 0.1, h: 0.09, c: aged(4, 0.4), seed: 4, cracks: 0 })
  }
}

/** So small a wheel hangs on its axle alone: that lies in a block of oak on the wall, held from below by two struts. Before the wheel there is nothing that would stand between it and whoever looks. */
function bearing(s: Sink): void {
  const x = MILL.deep + 0.9, y = WHEEL.at[1]
  for (const k of [-1, 1]) beam(s, { a: onMill(MILL.deep + 0.2, y - 6.2, k * 2.4), b: onMill(x, y - 1.5, k * 0.9), w: 0.6, h: 0.6, c: mix3(aged(k + 20), GREEN[2]!, 0.2), seed: k + 20, cracks: 3, ends: null })
  beam(s, { a: onMill(x, y - 1.45, -2.2), b: onMill(x, y - 1.45, 2.2), w: 0.8, h: 0.75, c: aged(24), seed: 24, cracks: 3 })
  for (let i = 0; i < 7; i++) moss(s, onMill(x + (dice(i) - 0.5) * 0.9, y - 1.02, (dice(i + 9) - 0.5) * 3.8), up, 0.3 + 0.4 * dice(i + 5), i)
}

// ---- the wheel, about its own middle: x out along the axle, and its foot at -y, from where it goes to -z

export const wheel: Prop = {
  id: 'mill.wheel', seen: 420,
  draw(s) {
    const { r, sole, half, scoops } = WHEEL, wet = (seed: number): RGB => mix3(mul(aged(seed, 0.3), 0.8) as RGB, BLACK, 0.1 + 0.26 * dice(seed + 3)), at = (a: number, d: number, x: number): V3 => [x, -Math.cos(a) * d, -Math.sin(a) * d], pitch = (Math.PI * 2) / scoops
    const out = (a: number): V3 => at(a, 1, 0), go = (a: number): V3 => [0, Math.sin(a), -Math.cos(a)]
    tube(s, [[-4.4, 1.0], [-3.2, 1.05], [-3.1, 1.35], [2.9, 1.3], [3, 1], [3.25, 0.94]].map(([x, k]) => ({ o: [x!, 0, 0] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: k!, rz: k! })), { c: mix3(aged(2), BLACK, 0.35), stuff: ALP.beam, segs: 8 })
    for (const x of [-2.6, 2.6, 3.1]) tube(s, [-0.18, 0.18].map((d) => ({ o: [x + d, 0, 0] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: 1.46, rz: 1.46 })), { c: IRON, stuff: ALP.iron, segs: 12 })
    for (const [k, x] of [-half + 0.35, half - 0.35].entries()) for (let i = 0; i < scoops; i++) {
      const a = i * pitch, b = a + pitch, seed = i * 3.3 + k * 50
      // The rim, piece by piece, each let into the next.
      beam(s, { a: at(a - 0.03, sole - 0.62, x), b: at(b + 0.03, sole - 0.62, x), w: 0.3, h: 0.62, c: wet(seed), seed, up: out(a + pitch / 2), cracks: 1, ends: null })
      if (i % 2 === 0) {
        // Four pairs of arms, crossed at the axle.
        const q = i / 2, side = q % 2 ? 0.55 : -0.55, turn = a + pitch / 2
        beam(s, { a: add(at(turn, 0.9, x * 0.86), go(turn), side), b: add(at(turn, sole - 0.9, x), go(turn), side * 0.4), w: 0.3, h: 0.46, c: wet(seed + 7), seed: seed + 7, up: go(turn), cracks: 3, ends: null })
        for (let m = 0; m < 3; m++) moss(s, add(at(turn, 2.4 + 5.6 * dice(seed + m), x + (k ? 0.32 : -0.32)), go(turn), side * 0.6 + 0.3 * (dice(seed + m * 3) - 0.5)), [k ? 1 : -1, 0, 0], 0.28 + 0.5 * dice(seed + m * 7) ** 2, seed + m)
      }
      moss(s, at(a + pitch * dice(seed + 4), sole - 1.28, x), mul(out(a), -1) as V3, 0.3 + 0.5 * dice(seed + 5), seed + 5)
    }
    for (let i = 0; i < scoops; i++) {
      const a = i * pitch, seed = i * 2.7 + 200
      // The scoop: a board that stands, one across its end that keeps the water in, and the two one can stand on when it is at the top.
      board(s, { o: at(a, (sole + r) / 2, 0), x: [1, 0, 0], y: go(a), z: out(a) }, [half + 0.12, 0.13, (r - sole) / 2 + 0.15], wet(seed), seed)
      const lip = a + 0.075
      board(s, { o: at(lip, r - 0.12, 0), x: [1, 0, 0], y: unit(add(out(lip), go(lip), -0.35)), z: unit(add(go(lip), out(lip), 0.35)) }, [half + 0.1, 0.1, 0.75], wet(seed + 1), seed + 1)
      for (const v of [0.29, 0.75]) { const b = a + pitch * v; board(s, { o: at(b, sole - 0.06, 0), x: [1, 0, 0], y: out(b), z: go(b) }, [half + 0.02, 0.1, pitch * sole * 0.225], wet(seed + v), seed + v) }
      for (const x of [-half + 0.1, half - 0.1]) beam(s, { a: add(at(a + 0.02, sole - 0.2, x), go(a), 0.35), b: add(at(a + 0.01, r - 0.35, x), go(a), 0.22), w: 0.12, h: 0.16, c: wet(seed + 2), seed: seed + 2, up: go(a), cracks: 0, ends: null })
    }
  },
  far(s) {
    const { r, sole, half, scoops } = WHEEL, c = mix3(mul(aged(2, 0.3), 0.8) as RGB, BLACK, 0.2), at = (a: number, d: number, x: number): V3 => [x, -Math.cos(a) * d, -Math.sin(a) * d], pitch = (Math.PI * 2) / scoops
    for (const x of [-half + 0.35, half - 0.35]) for (let i = 0; i < scoops; i++) {
      beam(s, { a: at(i * pitch, sole - 0.62, x), b: at((i + 1) * pitch, sole - 0.62, x), w: 0.3, h: 0.62, c, seed: i, up: at((i + 0.5) * pitch, 1, 0), cracks: 0, ends: null })
      if (i % 2 === 0) beam(s, { a: at((i + 0.5) * pitch, 0.5, x), b: at((i + 0.5) * pitch, sole - 0.9, x), w: 0.3, h: 0.46, c, seed: i, up: [0, Math.sin(i * pitch), -Math.cos(i * pitch)], cracks: 0, ends: null })
    }
    for (let i = 0; i < scoops; i++) board(s, { o: at(i * pitch, (sole + r) / 2, 0), x: [1, 0, 0], y: [0, Math.sin(i * pitch), -Math.cos(i * pitch)], z: at(i * pitch, 1, 0) }, [half + 0.12, 0.13, (r - sole) / 2 + 0.15], c, i)
    tube(s, [-4.4, 3.25].map((x) => ({ o: [x, 0, 0] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: 1.1, rz: 1.1 })), { c, stuff: ALP.beam, segs: 8 })
  },
  plain: 90,
}

/** Where along a trunk a trestle stands, for those under which somebody goes. */
const UNDER: Readonly<Record<number, readonly number[]>> = { 1: [0.96], 4: [0.5], 5: [0.28, 0.97] }
/** The channel: trunks on trestles, the lower end of each in the mouth of the next. */
function* channel(s: Sink, land: (x: number, z: number) => number): Generator<void, void, void> {
  for (let i = 1; i < CHANNEL.length; i++) {
    trough(s, CHANNEL[i - 1]!, CHANNEL[i]!, i * 7 + 3)
    yield
  }
  for (let i = 1; i < CHANNEL.length; i++) for (const u of UNDER[i] ?? [0.45, 0.97]) {
    const a = CHANNEL[i - 1]!, b = CHANNEL[i]!, o = mix3(a, b, u), go = unit([b[0] - a[0], 0, b[2] - a[2]]), side = cross(go, up), y = o[1] - (HOLLOW.out - HOLLOW.in) - 0.5, foot = land(o[0], o[2]), seed = i * 5 + u * 3
    beam(s, { a: add([o[0], y, o[2]], side, -2.9), b: add([o[0], y, o[2]], side, 2.9), w: 0.45, h: 0.45, c: aged(seed), seed, cracks: 2 })
    for (const k of [-1, 1]) beam(s, { a: add([o[0], y, o[2]], side, k * 2.1), b: add([o[0], y + 2.5, o[2]], side, k * 2.25), w: 0.3, h: 0.3, c: aged(seed + k), seed: seed + k, up: go, cracks: 1 })
    if (y - foot < 0.7) continue
    const spread = (h: number): number => 1.75 + (y - h) * 0.17
    for (const k of [-1, 1]) {
      const p = add([o[0], 0, o[2]], side, k * spread(foot)), low = Math.min(foot, land(p[0], p[2])) - 0.8
      beam(s, { a: [p[0], low, p[2]], b: add([o[0], y - 0.3, o[2]], side, k * 1.75), w: 0.42, h: 0.42, c: mix3(aged(seed + k * 2), GREEN[2]!, 0.14), seed: seed + k * 2, up: go, cracks: 3 })
      // A stone under each foot.
      rockOn(s, [p[0], Math.max(low + 0.7, land(p[0], p[2]) - 0.35), p[2]], up, 1.1, seed + k * 9)
    }
    if (y - foot > 3.4) for (const k of [-1, 1]) {
      const hi = y - 0.8, lo = Math.max(foot + 0.8, y - 7)
      beam(s, { a: add(add([o[0], lo, o[2]], side, k * spread(lo)), go, 0.42 * k), b: add(add([o[0], hi, o[2]], side, -k * spread(hi)), go, 0.42 * k), w: 0.2, h: 0.3, c: aged(seed + k * 4), seed: seed + k * 4, up: go, cracks: 1 })
    }
  }
  yield
  // Moss where it has run over for years.
  for (let i = 0; i < 46; i++) { const k = 1 + Math.floor(dice(i) * (CHANNEL.length - 1)), o = mix3(CHANNEL[k - 1]!, CHANNEL[k]!, dice(i + 5)), a = CHANNEL[k - 1]!, b = CHANNEL[k]!, side = cross(unit([b[0] - a[0], 0, b[2] - a[2]]), up), e = dice(i + 9) < 0.5 ? 1 : -1; moss(s, add(add(o, side, e * 1.9), up, 0.7 + 0.8 * dice(i + 2)), unit(add(mul(side, e), up, 0.7)), 0.3 + 0.6 * dice(i + 3) ** 2, i) }
}
/** Its bell hangs over the end of the ridge, between two posts under a little roof of its own, as on every farm: that is what calls people in for dinner. */
export const BELFRY = { z: -MILL.long + 1.6, high: 7.3 } as const
function belfry(s: Sink): void {
  const { z, high } = BELFRY, y = RIDGE
  for (const k of [-1, 1]) {
    beam(s, { a: onMill(k * 2.2, y - 1.5, z), b: onMill(k * 1.85, y + high, z), w: 0.3, h: 0.3, c: aged(k + 40, 0.1), seed: k + 40, up: down, cracks: 3 })
    beam(s, { a: onMill(k * 2.1, y + 0.2, z - 1.9), b: onMill(k * 1.95, y + 4, z - 0.2), w: 0.16, h: 0.2, c: aged(k + 42), seed: k + 42, up: axis, cracks: 1 })
    const n = unit([axis[0] * k * 0.75, 1, axis[2] * k * 0.75])
    shingles(s, { o: onMill(k * 2.7, y + high - 0.55, z), x: k > 0 ? down : back, y: n, z: unit([-axis[0] * k, 0.75, -axis[2] * k]) }, 1.7, 3.3, 500 + k, 0.5)
  }
  beam(s, { a: onMill(-2.3, y + high - 0.15, z), b: onMill(2.3, y + high - 0.15, z), w: 0.3, h: 0.34, c: aged(44, 0.2), seed: 44, cracks: 2 })
}

export function* mill(site: Site): Generator<void> {
  site.draw(house, { solid: true, floor: 'wood', seen: 460 })
  site.draw((s) => { mossy(s); for (const k of [1, -1] as const) shingles(s, slopeOf(k), WIDE, SLOPE + 0.1, 300 + k * 50, k > 0 ? 0.75 : 1.15) }, { seen: 460 })
  site.draw(roof, { solid: 'only', floor: 'wood' })
  yield
  site.draw((s) => { bearing(s); belfry(s) }, { solid: true, floor: 'wood', seen: 460 })
  site.draw((s) => channel(s, site.land), { solid: true, floor: 'wood', seen: 460 })
  yield
  bell(site, { id: 'mill', at: onMill(0, RIDGE + BELFRY.high - 0.45, BELFRY.z), note: 8, size: 2, yaw: -Math.PI * 0.75 })
}
