import { add, clamp, dice, mix3, mul, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hash, hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { skin, slab } from './form'
import { paving, type Point } from './lay'

// The ground floor of the hut: field stones, whitewashed once, with an arch in it that somebody taller than a cow has to stoop for. The wall is hut's from y = 46 on.

export const FLOOR = 22.4
/** The way out: from where to where, how high at its sides and in its middle, and how deep the wall is. */
export const DOOR = { from: 9, to: 19, side: 36.6, top: 39.6, in: 41, out: 48.3 } as const
export const ROOM = { x0: -18, x1: 38, z0: -40, z1: 41, spring: 30.4, crown: 41.4 } as const
const LIMEWASH = ALP.lime
const LIME: RGB = [0.7, 0.68, 0.63], BARE: RGB = [0.42, 0.4, 0.37], DAMP: RGB = [0.27, 0.29, 0.2], GREY: RGB = [0.52, 0.485, 0.42]

const midX = (DOOR.from + DOOR.to) / 2, halfX = (DOOR.to - DOOR.from) / 2
/** How high the opening is there. */
export const arch = (x: number): number => DOOR.side + (DOOR.top - DOOR.side) * Math.sqrt(Math.max(0, 1 - ((x - midX) / halfX) ** 2))
/** What is left of the lime: it goes first at the foot, where the rain splashes, and in patches. */
const washed = (x: number, y: number, z: number, damp: number): RGB => {
  const patch = hills(x * 0.21 + 3, y * 0.24 + z * 0.17, 61) * 0.55 + hills(x * 0.7, y * 0.8 + z * 0.6, 62) * 0.3, foot = rise(9, 0, y - 22)
  const bare = clamp(rise(0.28, 0.62, patch + foot * 0.55))
  const c = mix3(LIME, mix3(BARE, GREY, dice(Math.floor(x * 0.4) + Math.floor(y * 0.6) * 7)), bare)
  return mul(mix3(c, DAMP, clamp(damp * rise(3.4, 0, y - 22) * (0.8 + 0.6 * patch))), 1 + 0.07 * hills(x * 1.3, y * 1.3 + z, 63))
}
/** Field stones under many coats of lime: how far one stands out, in metres, at so many metres along the wall and up it, and how light it is there. Between two of them the lime lies deeper, and is darker. */
const COURSE = 2.4
function limed(along: number, up: number, n: number): { out: number; light: number } {
  const t = up / COURSE + 0.3 * hills(along / 9, n, 3), row = Math.floor(t), long = 2.9 + 1.9 * hash(row, n, 5), s = along / long + hash(row, n, 7) + 0.12 * hills(up / 2, along / 5, n), i = Math.floor(s), u = s - i, v = t - row
  const k = rise(0, 0.62, Math.min(Math.min(u, 1 - u) * long, Math.min(v, 1 - v) * COURSE)), own = hash(i, row, n)
  return { out: 0.3 * k + 0.2 * (own - 0.5) * k + 0.05 * hills(along * 1.3, up * 1.3, n), light: 0.66 + 0.34 * k + 0.09 * (own - 0.5) }
}
/** How far a stone of the wall stands out. */
const bulge = (x: number, y: number): number => 0.26 * hills(x * 0.32, y * 0.46, 71) + 0.13 * hills(x * 0.9, y * 1.1, 72)

/** A stone that was cut for its place: from the inside of the arch outwards. */
function cut(s: Sink, p: readonly [V3, V3, V3, V3], deep: number, n: number): void {
  const c = mix3(GREY, LIME, 0.25 + 0.3 * dice(n)), mid = mul(add(add(p[0], p[1]), add(p[2], p[3])), 0.25), k = 0.965
  const at = (u: number, v: number): V3 => {
    const q = mix3(mix3(p[0], p[1], u), mix3(p[3], p[2], u), v), w = add(mid, [q[0] - mid[0], q[1] - mid[1], 0], k)
    // Its face is pillowed, its edges are worn.
    const e = Math.min(u, 1 - u, v, 1 - v)
    return [w[0], w[1], q[2] + deep * (0.45 + 0.55 * rise(0, 0.16, e)) + 0.08 * hills(q[0] * 1.6 + n, q[1] * 1.6, n)]
  }
  skin(s, 7, 7, (u, v) => (u === 0 || v === 0 || u === 1 || v === 1 ? add(at(u, v), [0, 0, -deep * 1.4]) : at((u * 7 - 1) / 5, (v * 7 - 1) / 5)), { c: (_u, _v, q) => mul(c, 1 + 0.1 * hills(q[0] * 0.9, q[1] * 0.9, n)), stuff: ALP.rock })
}

export function* walls(site: Site): Generator<void, void, void> {
  // The wall to the south, in three pieces round its door. Its stones are the painter's (ALP.wall): courses of them, each another; here is only how the whole of it bulges, and where the lime has held.
  const face = (x: number, y: number): V3 => [x, y, DOOR.out + 0.8 * bulge(x, y) + 0.05]
  const wall = (x0: number, x1: number, low: (x: number) => number, nu: number, nv: number) => (s: Sink): void =>
    skin(s, nu, nv, (u, v) => { const x = x0 + (x1 - x0) * u, y = low(x) + (46.4 - low(x)) * v; return face(x, y) }, { c: (_u, _v, p) => mul(washed(p[0], p[1], 48, 1), 0.98), stuff: ALP.wall })
  site.draw(wall(-42.4, DOOR.from - 0.9, () => 20.5, 44, 22), { floor: 'stone', seen: 600 })
  site.draw(wall(DOOR.to + 0.9, 42.4, () => 20.5, 20, 22), { floor: 'stone', seen: 600 })
  site.draw(wall(DOOR.from - 0.9, DOOR.to + 0.9, (x) => arch(clamp(x, DOOR.from, DOOR.to)) + 0.9, 14, 8), { floor: 'stone', seen: 600 })
  yield
  // Plain to bump into.
  site.draw((s) => {
    const g: RGB = [0.5, 0.5, 0.5], q = (x0: number, x1: number, y0: number, y1: number, z: number, n: V3): void => s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], n, g, 0)
    for (const [z, n] of [[DOOR.out, 1], [DOOR.in, -1]] as const) {
      q(-42.4, DOOR.from, 18, 46.4, z, [0, 0, n])
      q(DOOR.to, 42.4, 18, 46.4, z, [0, 0, n])
      q(DOOR.from, DOOR.to, DOOR.top - 0.4, 46.4, z, [0, 0, n])
    }
    for (const [x, n] of [[DOOR.from, 1], [DOOR.to, -1]] as const) s.quad([x, 18, DOOR.in], [x, 18, DOOR.out], [x, 41, DOOR.out], [x, 41, DOOR.in], [n, 0, 0], g, 0)
  }, { solid: 'only', floor: 'stone' })
  // Round the door it is cut stone: at its sides long ones and short ones in turn, over it an arch of eleven.
  site.draw((s) => {
    let y = 21.6, i = 0
    for (; y < DOOR.side - 0.3; i++) {
      const h = Math.min(2.3 + 0.9 * dice(i + 40), DOOR.side - y)
      for (const [x, k] of [[DOOR.from, -1], [DOOR.to, 1]] as const) {
        const long = (i + (k > 0 ? 1 : 0)) % 2 ? 3.1 : 1.9, z = DOOR.out + 0.1, a: V3 = [x, y, z], b: V3 = [x + k * (long + 0.4 * dice(i * 3 + k)), y, z], up: V3 = [0, h, 0]
        cut(s, k > 0 ? [a, b, add(b, up), add(a, up)] : [b, a, add(a, up), add(b, up)], 0.42, i * 2 + (k > 0 ? 1 : 0) + 90)
      }
      y += h
    }
    const N = 11, p = (j: number, r: number): V3 => { const a = Math.PI * (1 - j / N); return [midX + Math.cos(a) * (halfX + r), DOOR.side + Math.sin(a) * (DOOR.top - DOOR.side + r), DOOR.out + 0.1] }
    for (let j = 0; j < N; j++) cut(s, [p(j, 0), p(j + 1, 0), p(j + 1, j === 5 ? 3 : 2.3), p(j, j === 5 ? 3 : 2.3)].reverse() as unknown as [V3, V3, V3, V3], j === 5 ? 0.62 : 0.42, j + 130)
  }, { floor: 'stone', seen: 400 })
  yield
  // The way through it: its sides and what is over one's head, white, rubbed grey at the height of a hip and a milk can.
  site.draw((s) => {
    const deep = (u: number): number => DOOR.out + 0.3 + (DOOR.in - DOOR.out - 0.6) * u, rubbed = (y: number): number => 1 - 0.2 * Math.exp(-(((y - 27) / 2.6) ** 2))
    const side = (x: number, k: 1 | -1): void => skin(s, 14, 30, (u, v) => { const y = 21.5 + (DOOR.side - 21.5) * v, z = deep(u); return [x + k * (limed(z, y, 11 + k).out - 0.3), y, z] }, { c: (_u, _v, p) => mul(LIME, limed(p[2], p[1], 11 + k).light * rubbed(p[1]) * 0.94), stuff: LIMEWASH, flip: k < 0 })
    side(DOOR.from, 1)
    side(DOOR.to, -1)
    skin(s, 10, 22, (u, v) => { const a = Math.PI * v; return [midX - Math.cos(a) * halfX, DOOR.side + Math.sin(a) * (DOOR.top - DOOR.side), deep(u)] }, { c: (_u, _v, p) => mul(LIME, limed(p[2], p[0] * 1.4, 15).light * 0.94), stuff: LIMEWASH })
  }, { floor: 'stone', seen: 300 })
  // Its sill, hollow from two hundred years of boots.
  site.draw((s) => {
    const y = (x: number, z: number): number => FLOOR + 0.02 - 0.16 * Math.exp(-(((x - 13.4) / 2.6) ** 2)) - 0.25 * rise(49.2, 50.6, z)
    skin(s, 14, 8, (u, v) => { const x = DOOR.from - 0.7 + (halfX * 2 + 1.4) * u, z = DOOR.in + 0.2 + (50.7 - DOOR.in) * v; return [x, y(x, z) + 0.03 * hills(x * 0.8, z * 0.8, 83), z] }, { c: (_u, _v, p) => mul(GREY, 1 + 0.12 * hills(p[0] * 0.6, p[2] * 0.6, 84)), stuff: ALP.flag, flip: true })
  }, { solid: true, floor: 'stone', seen: 300 })
}

/** The cellar's own stone: what is under one's wheel, the vault and its four arches. */
// It is limed over and over again: one still sees the stones under it, but no moss gets hold there.
export function* cellar(site: Site): Generator<void, void, void> {
  const { x0, x1, z0, z1, spring, crown } = ROOM, mid = (x0 + x1) / 2, half = (x1 - x0) / 2
  const inner = (_u: number, _v: number, p: V3): RGB => mul(mix3(washed(p[0] + 90, p[1] * 0.8 + 6, p[2], 0), [0.36, 0.34, 0.31], 0.5 * rise(31, 41, p[1])), 0.84)
  // Under the walls too: a stone whose middle lies behind one is there all the same, and where it was left out he stood on black (2027-01-01).
  // And under the sill, cut off there: between the last of them and the sill he had rolled over black earth.
  const stones = paving([x0 - 5, z0 - 5, x1 + 5, z1 + 5], 6.4, 0.16, 11).map((it) => ({ ...it, round: it.round.map(([x, z]): Point => [x, Math.min(z, z1 + 0.7)]) })).filter(({ round }) => round.some(([, z]) => z < z1 + 0.5))
  for (let i = 0; i < stones.length; i += 24) {
    site.draw(function* (s) {
      for (const [k, { at, round }] of stones.slice(i, i + 24).entries()) {
        slab(s, round, [at[0], FLOOR - 0.12, at[1]], 0.1, [0.004 * (dice(i + k) - 0.5), 0.004 * (dice(i + k + 9) - 0.5)], mul(GREY, 0.86 + 0.26 * dice(i + k + 3)), ALP.flag, i + k)
        if (k % 8 === 7) yield
      }
    }, { floor: 'stone', seen: 120, flat: true })
    yield
  }
  site.draw((s) => s.quad([x0 - 1.4, FLOOR - 0.02, z0 - 1.4], [x0 - 1.4, FLOOR - 0.02, z1 + 1.4], [x1 + 1.4, FLOOR - 0.02, z1 + 1.4], [x1 + 1.4, FLOOR - 0.02, z0 - 1.4], [0, 1, 0], GREY, 0), { solid: 'only', floor: 'stone' })
  // In the joints lies what a broom has left there in two hundred years: grit and dust, a finger below their edge, here more and there less. Farther down and darker it had been a black gap under his wheel in the very first picture (two art directors, 2027-01-02).
  site.draw((s) => skin(s, 26, 34, (u, v) => { const x = x0 - 1.4 + (x1 - x0 + 2.8) * u, z = z0 - 1.4 + (z1 - z0 + 2.8) * v; return [x, FLOOR - 0.125 + 0.03 * hills(x * 0.7, z * 0.7, 85), z] }, { c: (_u, _v, p) => mul([0.46, 0.385, 0.3], 1 + 0.25 * hills(p[0] * 0.5, p[2] * 0.5, 86)), stuff: ALP.soil, flip: true }), { seen: 120, flat: true })
  const vault = (z: number, r: number) => (u: number): V3 => {
    // Up one wall, over, and down the other.
    const wall = 0.17
    if (u < wall) return [x0 + r, FLOOR - 0.6 + (spring - FLOOR + 0.6) * (u / wall), z]
    if (u > 1 - wall) return [x1 - r, FLOOR - 0.6 + (spring - FLOOR + 0.6) * ((1 - u) / wall), z]
    const a = Math.PI * (1 - (u - wall) / (1 - 2 * wall))
    return [mid + Math.cos(a) * (half - r), spring + Math.sin(a) * (crown - spring - r), z]
  }
  const ROUND = 82, under = (u: number, z: number): { out: number; light: number } => limed(z, u * ROUND, 3)
  const lies = (u: number, z: number): V3 => {
    const p = vault(z, 0)(u), k = under(u, z).out, [nx, ny] = p[1] <= spring ? [Math.sign(mid - p[0]), 0] : [(mid - p[0]) / half, (spring - p[1]) / (crown - spring)], l = Math.hypot(nx, ny) || 1
    return [p[0] + (nx / l) * k, p[1] + (ny / l) * k, z]
  }
  for (let i = 0; i < 8; i++) {
    const a = z0 + ((z1 - z0) * i) / 8, deep = (z1 - z0) / 8
    site.draw((s) => skin(s, 126, 15, (u, v) => lies(u, a + deep * v), { c: (u, v, p) => mul(inner(u, v, p), under(u, a + deep * v).light), stuff: LIMEWASH, flip: true }), { floor: 'stone', seen: 95 })
    yield
  }
  // The stone behind it, plain, and there from any distance: on a weak machine the far end of the vault is not drawn, and there one had looked out into the meadow; nor is it for the far shadow, and without the house over it the sun
  // had shone through it (a stranger, 2027-01-01).
  site.draw((s) => {
    skin(s, 30, 6, (u, v) => vault(z0 - 0.5 + (z1 - z0 + 0.3) * v, -0.7)(u), { c: (u, v, p) => mul(inner(u, v, p), 0.8), stuff: LIMEWASH, flip: true })
    // Behind the wall with the door the sun lies on it, and one looked out past its end through each crack along the arch: there it is as dark as a crack, and has a ring that closes it.
    const dark: RGB = [0.012, 0.011, 0.01]
    skin(s, 30, 1, (u, v) => vault(z1 - 0.2 + 1.1 * v, -0.7)(u), { c: dark, stuff: LIMEWASH, flip: true })
    skin(s, 30, 1, (u, v) => vault(z1 + 0.9, -0.7 + 1.9 * v)(u), { c: dark, stuff: LIMEWASH, flip: true })
  }, { seen: 600 })
  // Its arches: they carry the house.
  for (const z of [-31, -13.5, 4, 21.5]) site.draw((s) => {
    for (const [dz, k] of [[-1, 1], [1, -1]] as const) skin(s, 34, 1, (u, v) => { const p = vault(z + dz, v * 1.1)(u); return p }, { c: (_u, _v, p) => mul(GREY, 0.8 + 0.12 * hills(p[1] * 0.8, p[2] + p[0], 87)), stuff: LIMEWASH, flip: k < 0 })
    skin(s, 34, 2, (u, v) => vault(z - 1 + v * 2, 1.1)(u), { c: (_u, _v, p) => mul(GREY, 0.86 + 0.2 * hills(p[1] * 0.45, p[0] * 0.45, 88)), stuff: LIMEWASH, flip: true })
  }, { floor: 'stone', seen: 130 })
  // Its two ends: the wall with the door from inside, and the one at the back.
  site.draw((s) => {
    const top = (x: number): number => spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)) + 0.6
    const end = (a: number, b: number, low: (x: number) => number, z: number, flip: boolean, nu: number): void =>
      skin(s, nu * 3, 28, (u, v) => { const x = a + (b - a) * u, y = low(x) + Math.max(0.05, top(x) - low(x)) * v; return [x, y, z + (flip ? -1 : 1) * limed(x, y, 9).out] }, { c: (u, v, p) => mul(inner(u, v, p), limed(p[0], p[1], 9).light), stuff: LIMEWASH, flip })
    end(x0 - 0.5, DOOR.from, () => FLOOR - 0.6, z1, true, 14)
    end(DOOR.to, x1 + 0.5, () => FLOOR - 0.6, z1, true, 10)
    end(DOOR.from, DOOR.to, arch, z1, true, 12)
    end(x0 - 0.5, x1 + 0.5, () => FLOOR - 0.6, z0, false, 24)
  }, { floor: 'stone', seen: 130 })
  site.draw((s) => {
    const g: RGB = [0.5, 0.5, 0.5]
    s.quad([x0 - 1, 20, z0], [x1 + 1, 20, z0], [x1 + 1, 43, z0], [x0 - 1, 43, z0], [0, 0, 1], g, 0)
    for (const [x, n] of [[x0, 1], [x1, -1]] as const) s.quad([x, 20, z0], [x, 20, z1], [x, 33, z1], [x, 33, z0], [n, 0, 0], g, 0)
    // What is over one's head, for the eye.
    skin(s, 10, 1, (u, v) => vault(z0 + (z1 - z0) * v, 0)(0.17 + 0.66 * u), { c: g, stuff: 0, flip: true })
  }, { solid: 'only', floor: 'stone' })
}

/** The stones of the yard: whole before the door, fewer the farther from it, and where they end the grass has them. */
export const YARD: { at: Point; round: Point[] }[] = paving([-52, 49.4, 56, 92], 6.2, 0.62, 5, (x, z) => {
  const out = Math.max(0, z - 76 + 6 * hills(x / 13, 2, 9)) / 14 + Math.max(0, Math.abs(x - 4) - 40 + 5 * hills(z / 9, 4, 9)) / 14
  return x > 8 && x < 20 && z < 52.6 ? 0 : 1.05 - out
})
export function* yard(site: Site): Generator<void, void, void> {
  // (What grows in the joints is the ground's own, `paint` and `flora` in index.ts: a sheet of moss laid over it ended in the path as if cut with a ruler.)
  const y = (x: number, z: number): number => Math.max(site.land(x, z), 21.4)
  for (let i = 0; i < YARD.length; i += 20) {
    const some = YARD.slice(i, i + 20)
    const lie = (k: number): { up: number; tilt: Point } => ({ up: 0.12 + 0.1 * dice(i + k + 5), tilt: [0.02 * (dice(i + k) - 0.5), 0.02 * (dice(i + k + 9) - 0.5)] })
    site.draw((s) => some.forEach(({ at: [x, z], round }, k) => {
      const { up, tilt } = lie(k), old = dice(i + k + 3), tone: RGB = old < 0.2 ? [0.66, 0.57, 0.43] : old < 0.4 ? [0.55, 0.52, 0.46] : [0.63, 0.57, 0.46]
      slab(s, round, [x, y(x, z), z], up, tilt, mul(tone, 0.9 + 0.22 * dice(i + k + 13)), ALP.flag, i + k)
    }), { floor: 'stone', seen: 260 })
    site.draw((s) => some.forEach(({ at: [x, z], round }, k) => {
      const { up, tilt } = lie(k), h = y(x, z) + up - 0.05, p = (q: Point): V3 => [x + q[0], h + q[0] * tilt[0] + q[1] * tilt[1], z + q[1]]
      s.room(round.length * 3)
      round.forEach((q, m) => { for (const c of [[x, h, z] as V3, p(round[(m + 1) % round.length]!), p(q)]) s.corner(...c, 0, 1, 0, [0.5, 0.5, 0.5], 0) })
    }), { solid: 'only', floor: 'stone' })
    yield
  }
}
